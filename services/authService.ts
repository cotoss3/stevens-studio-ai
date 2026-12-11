/**
 * authService.ts
 * --------------
 * Inicio y cierre de sesión con Supabase Auth, y recuerdo de la sesión en
 * localStorage para que el operador no tenga que volver a entrar al recargar.
 *
 * El usuario puede entrar con su correo o con su nombre: si no escribe "@",
 * se busca el correo en la tabla `profiles` por nombre (sin distinguir mayúsculas).
 * El rol y el nombre también salen de `profiles`; sin perfil no hay acceso.
 */
import { supabase } from './supabase';
import { SESSION_STORAGE_KEY } from '../constants';
import type { User, UserRole } from '../types';

/** Normaliza el rol guardado en la base de datos ('Admin ', 'ADMIN'...) a 'admin' | 'user'. */
export function normalizeRole(role: unknown): UserRole {
  return String(role).toLowerCase().trim() === 'admin' ? 'admin' : 'user';
}

export function isAdmin(user: User | null): boolean {
  return Boolean(user && normalizeRole(user.role) === 'admin');
}

/** Sesión recordada en este navegador, o null si no hay (o está corrupta). */
export function loadStoredUser(): User | null {
  const saved = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!saved) return null;
  try {
    const user = JSON.parse(saved) as User;
    return { ...user, role: normalizeRole(user.role) };
  } catch {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

async function resolveEmail(identifier: string, onProgress: (message: string) => void): Promise<string> {
  if (identifier.includes('@')) return identifier;

  onProgress('BUSCANDO USUARIO EN BASE DE DATOS...');
  const { data, error } = await supabase.from('profiles').select('email').ilike('name', identifier).limit(1);
  if (error) throw new Error('Error al buscar usuario: ' + error.message);
  if (!data || data.length === 0) {
    throw new Error(`No se encontró el usuario "${identifier}". Verifica el nombre o usa tu correo completo.`);
  }
  return data[0].email as string;
}

/** Autentica, valida que tenga perfil y guarda la sesión. */
export async function signIn(
  identifier: string,
  password: string,
  onProgress: (message: string) => void = () => {},
): Promise<User> {
  onProgress('VERIFICANDO USUARIO...');
  const email = await resolveEmail(identifier.trim(), onProgress);

  onProgress('INICIANDO SESIÓN EN SUPABASE...');
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
  if (authError) throw authError;
  if (!authData.user) throw new Error('No se pudo iniciar sesión.');

  onProgress('VERIFICANDO ROL DE USUARIO...');
  const { data: profiles, error: profileErr } = await supabase
    .from('profiles')
    .select('role, name')
    .eq('id', authData.user.id)
    .limit(1);
  if (profileErr) throw new Error('Error al consultar perfiles: ' + profileErr.message);

  const profile = profiles?.[0];
  if (!profile) {
    await supabase.auth.signOut();
    throw new Error('Tu usuario no tiene acceso a Stevens Studio AI. Contacta al administrador.');
  }

  const user: User = {
    id: authData.user.id,
    name: profile.name || authData.user.email?.split('@')[0] || 'Operador',
    email: authData.user.email || email,
    role: normalizeRole(profile.role),
  };
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  return user;
}

/** Cierra la sesión en Supabase (si existe) y olvida la sesión local. */
export async function signOut(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    console.warn('No había sesión activa de Supabase al cerrar sesión.');
  }
  localStorage.removeItem(SESSION_STORAGE_KEY);
}
