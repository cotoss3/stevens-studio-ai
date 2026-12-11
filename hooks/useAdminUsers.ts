/**
 * useAdminUsers.ts
 * ----------------
 * Estado y acciones de la sección Colaboradores: lista, formulario de alta,
 * modal de edición y borrado. Los formularios guardan su borrador aquí para
 * poder limpiarlos al terminar.
 */
import { useCallback, useEffect, useState } from 'react';
import { createUser, deleteUser, listUsers, updateUser } from '../services/adminUsersService';
import type { AdminStatus } from './useAdminStatus';
import type { AdminUser, UserRole } from '../types';

export interface UserForm {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const EMPTY_FORM: UserForm = { name: '', email: '', password: '', role: 'user' };

export interface AdminUsersState {
  users: AdminUser[];
  newUser: UserForm;
  setNewUser: (form: UserForm) => void;
  editingUser: AdminUser | null;
  editForm: UserForm;
  setEditForm: (form: UserForm) => void;
  reload: () => Promise<void>;
  submitNewUser: () => Promise<void>;
  startEditing: (user: AdminUser) => void;
  cancelEditing: () => void;
  submitEdit: () => Promise<void>;
  remove: (user: AdminUser) => Promise<void>;
}

export function useAdminUsers(status: AdminStatus, isActive: boolean): AdminUsersState {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [newUser, setNewUser] = useState<UserForm>(EMPTY_FORM);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState<UserForm>(EMPTY_FORM);
  const { runAction, setErrorMsg, setSuccessMsg } = status;

  const fetchUsers = useCallback(async () => setUsers(await listUsers()), []);

  const reload = useCallback(async () => {
    await runAction(fetchUsers, 'Error al cargar datos administrativos.');
  }, [runAction, fetchUsers]);

  useEffect(() => {
    if (isActive) void reload();
  }, [isActive, reload]);

  const submitNewUser = async () => {
    if (!newUser.email || !newUser.password || !newUser.name) {
      setErrorMsg('Faltan campos obligatorios para el nuevo usuario.');
      return;
    }
    const ok = await runAction(async () => {
      await createUser(newUser);
      await fetchUsers();
    }, 'Error al crear usuario.');
    if (ok) {
      setSuccessMsg(`Usuario ${newUser.name} creado correctamente.`);
      setNewUser({ ...EMPTY_FORM, role: newUser.role });
    }
  };

  const startEditing = (user: AdminUser) => {
    setEditingUser(user);
    setEditForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role === 'admin' ? 'admin' : 'user',
    });
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const cancelEditing = () => setEditingUser(null);

  const submitEdit = async () => {
    if (!editingUser) return;
    const name = editForm.name.trim();
    const email = editForm.email.trim();
    const password = editForm.password.trim();
    if (!name || !email) {
      setErrorMsg('Nombre y correo son obligatorios.');
      return;
    }
    const ok = await runAction(async () => {
      await updateUser({ userId: editingUser.userId, name, email, role: editForm.role, password: password || undefined });
      await fetchUsers();
    }, 'Error al actualizar perfil de colaborador.');
    if (ok) {
      setSuccessMsg(`Perfil de ${name} actualizado correctamente.`);
      setEditingUser(null);
    }
  };

  const remove = async (user: AdminUser) => {
    if (!confirm('¿Estás seguro de eliminar este usuario? Perderá acceso inmediatamente.')) return;
    const ok = await runAction(async () => {
      await deleteUser(user);
      await fetchUsers();
    }, 'Error al eliminar usuario.');
    if (ok) setSuccessMsg('Usuario eliminado.');
  };

  return {
    users,
    newUser,
    setNewUser,
    editingUser,
    editForm,
    setEditForm,
    reload,
    submitNewUser,
    startEditing,
    cancelEditing,
    submitEdit,
    remove,
  };
}
