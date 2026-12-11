/**
 * useSession.ts
 * -------------
 * Sesión del usuario y pantalla principal (login, escáner o panel admin).
 *
 * La pantalla se sincroniza con la URL: /dashboard es el panel (solo admins) y
 * / es el escáner. Los botones atrás/adelante del navegador también cambian de
 * pantalla. Un usuario que no es admin y entra a /dashboard vuelve a /.
 */
import { useCallback, useEffect, useState } from 'react';
import { isAdmin, loadStoredUser, signIn, signOut } from '../services/authService';
import { getErrorMessage } from '../utils/errors';
import type { AppView, User } from '../types';

const DASHBOARD_PATH = '/dashboard';

const isDashboardPath = () => window.location.pathname.replace(/\/$/, '').includes('dashboard');

/** Pantalla que corresponde al usuario y a la URL actual (corrige la URL si hace falta). */
function resolveView(user: User | null): AppView {
  if (!user) return 'login';
  if (!isDashboardPath()) return 'scanner';
  if (isAdmin(user)) return 'dashboard';
  window.history.replaceState({}, '', '/');
  return 'scanner';
}

export interface SessionState {
  user: User | null;
  view: AppView;
  isAdmin: boolean;
  isLoggingIn: boolean;
  loginMessage: string;
  loginError: string | null;
  clearLoginError: () => void;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  goToDashboard: () => void;
  goToScanner: () => void;
}

/**
 * @param onEnterScanner se llama cada vez que se vuelve al escáner desde otra
 *        pantalla, para reiniciar el paso del flujo de captura.
 * @param onLogout se llama al cerrar sesión, para descartar el producto en curso.
 */
export function useSession(onEnterScanner: () => void, onLogout: () => void): SessionState {
  const [user, setUser] = useState<User | null>(loadStoredUser);
  const [view, setView] = useState<AppView>(() => resolveView(loadStoredUser()));
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginMessage, setLoginMessage] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      if (!user) return;
      const next = resolveView(user);
      if (next === 'scanner') onEnterScanner();
      setView(next);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user, onEnterScanner]);

  const login = async (identifier: string, password: string) => {
    if (!identifier || !password) {
      setLoginError('Por favor, ingresa usuario y contraseña.');
      return;
    }
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const loggedIn = await signIn(identifier, password, setLoginMessage);
      const admin = isAdmin(loggedIn);
      window.history.pushState({}, '', admin ? DASHBOARD_PATH : '/');
      onEnterScanner();
      setUser(loggedIn);
      setView(admin ? 'dashboard' : 'scanner');
    } catch (error) {
      console.error('Login error:', error);
      setLoginError(getErrorMessage(error, 'Credenciales incorrectas. Verifica tu usuario y contraseña.'));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = async () => {
    await signOut();
    window.history.replaceState({}, '', '/');
    onLogout();
    setUser(null);
    setView('login');
  };

  const goToDashboard = useCallback(() => {
    window.history.pushState({}, '', DASHBOARD_PATH);
    setView('dashboard');
  }, []);

  const goToScanner = useCallback(() => {
    window.history.pushState({}, '', '/');
    onEnterScanner();
    setView('scanner');
  }, [onEnterScanner]);

  return {
    user,
    view,
    isAdmin: isAdmin(user),
    isLoggingIn,
    loginMessage,
    loginError,
    clearLoginError: () => setLoginError(null),
    login,
    logout,
    goToDashboard,
    goToScanner,
  };
}
