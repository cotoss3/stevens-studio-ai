/**
 * CreateUserForm.tsx
 * ------------------
 * Formulario "Agregar Nuevo Colaborador" de la sección Colaboradores.
 * El borrador y el envío viven en useAdminUsers.
 */
import React from 'react';
import { Plus } from 'lucide-react';
import type { UserForm } from '../../hooks/useAdminUsers';
import type { UserRole } from '../../types';

interface CreateUserFormProps {
  form: UserForm;
  onChange: (form: UserForm) => void;
  onSubmit: () => void;
  isLoading: boolean;
}

const INPUT_CLASS =
  'w-full px-4 py-3 glass-panel border border-slate-200 rounded-full text-sm focus:border-brand-gold outline-none text-slate-700';
const LABEL_CLASS = 'text-[9px] font-black text-slate-500 uppercase mb-2 block tracking-widest';

const CreateUserForm: React.FC<CreateUserFormProps> = ({ form, onChange, onSubmit, isLoading }) => (
  <div className="glass-card border border-white/60 rounded-[32px] p-6">
    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-5 flex items-center gap-2">
      <Plus size={15} /> Agregar Nuevo Colaborador
    </h3>
    <form
      onSubmit={e => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={LABEL_CLASS}>Nombre completo</label>
          <input
            type="text"
            value={form.name}
            onChange={e => onChange({ ...form, name: e.target.value })}
            placeholder="Juan Pérez"
            required
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Correo electrónico</label>
          <input
            type="email"
            value={form.email}
            onChange={e => onChange({ ...form, email: e.target.value })}
            placeholder="jperez@stevens.com.pa"
            required
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Contraseña</label>
          <input
            type="password"
            value={form.password}
            onChange={e => onChange({ ...form, password: e.target.value })}
            placeholder="Mínimo 8 caracteres"
            required
            minLength={8}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Rol</label>
          <select
            value={form.role}
            onChange={e => onChange({ ...form, role: e.target.value as UserRole })}
            className={INPUT_CLASS}
          >
            <option value="user">Operador (toma fotos)</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="px-8 py-3 bg-slate-900 text-brand-navy font-black text-xs uppercase tracking-widest rounded-full hover:bg-slate-900-light transition-all disabled:opacity-50"
      >
        {isLoading ? 'Registrando...' : 'Registrar Colaborador'}
      </button>
    </form>
  </div>
);

export default CreateUserForm;
