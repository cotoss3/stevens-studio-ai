/**
 * UsersSection.tsx
 * ----------------
 * Sección Colaboradores del panel admin: alta de usuarios, lista con rol y
 * botones de editar y eliminar (no se puede eliminar al usuario actual).
 */
import React from 'react';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import CreateUserForm from './CreateUserForm';
import EditUserModal from './EditUserModal';
import type { AdminUsersState } from '../../hooks/useAdminUsers';

interface UsersSectionProps {
  users: AdminUsersState;
  currentUserId: string;
  isLoading: boolean;
}

const UsersSection: React.FC<UsersSectionProps> = ({ users, currentUserId, isLoading }) => (
  <div className="p-8 space-y-8">
    <CreateUserForm form={users.newUser} onChange={users.setNewUser} onSubmit={users.submitNewUser} isLoading={isLoading} />

    <div className="glass-card border border-white/60 rounded-[32px] overflow-hidden">
      <div className="p-6 border-b border-white/60">
        <h3 className="text-xs font-black text-slate-600 uppercase tracking-wider">Lista de Colaboradores</h3>
      </div>
      <div className="p-6">
        {isLoading && users.users.length === 0 ? (
          <div className="flex justify-center p-12">
            <Loader2 className="animate-spin text-slate-900" size={28} />
          </div>
        ) : users.users.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-8 font-bold">Sin registros aún.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.users.map(usr => (
              <div key={usr.$id} className="py-4 flex justify-between items-center first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-black text-slate-800">
                    {usr.name}
                    <span
                      className={`ml-2 text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        usr.role === 'admin'
                          ? 'bg-amber-100 border border-amber-300 text-amber-900 font-bold'
                          : 'bg-slate-100 border border-slate-200 text-slate-600'
                      }`}
                    >
                      {usr.role === 'admin' ? 'Administrador' : 'Operador'}
                    </span>
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 font-mono mt-0.5">{usr.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => users.startEditing(usr)}
                    className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full transition-all border border-slate-200"
                    title="Editar Perfil del Colaborador"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => users.remove(usr)}
                    disabled={usr.userId === currentUserId}
                    className="p-2.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 rounded-full transition-all disabled:opacity-30 disabled:pointer-events-none"
                    title="Eliminar"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {users.editingUser && (
      <EditUserModal
        form={users.editForm}
        onChange={users.setEditForm}
        onSubmit={users.submitEdit}
        onClose={users.cancelEditing}
        isLoading={isLoading}
      />
    )}
  </div>
);

export default UsersSection;
