/**
 * adminUsersService.ts
 * --------------------
 * Gestión de colaboradores desde el panel admin: listar, crear, editar y borrar.
 * El trabajo real (Supabase Auth + tabla profiles con service role) lo hace el
 * backend en /api/admin/*-user; aquí solo se arman las peticiones.
 */
import { apiGet, apiPost } from './apiClient';
import type { AdminUser, UserRole } from '../types';

export interface NewUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UserUpdateInput {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  /** Solo se envía si se quiere cambiar. */
  password?: string;
}

export function listUsers(): Promise<AdminUser[]> {
  return apiGet<AdminUser[]>('/api/admin/users');
}

export function createUser(input: NewUserInput): Promise<unknown> {
  return apiPost('/api/admin/create-user', input);
}

export function updateUser(input: UserUpdateInput): Promise<unknown> {
  return apiPost('/api/admin/update-user', input);
}

export function deleteUser(user: Pick<AdminUser, 'userId' | '$id'>): Promise<unknown> {
  return apiPost('/api/admin/delete-user', { userId: user.userId, docId: user.$id });
}
