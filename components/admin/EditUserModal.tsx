/**
 * EditUserModal.tsx
 * -----------------
 * Modal para editar nombre, correo, rol y (opcionalmente) contraseña de un
 * colaborador. Se cierra al tocar fuera o con Cancelar.
 */
import React from 'react';
import { X } from 'lucide-react';
import type { UserForm } from '../../hooks/useAdminUsers';
import type { UserRole } from '../../types';

interface EditUserModalProps {
  form: UserForm;
  onChange: (form: UserForm) => void;
  onSubmit: () => void;
  onClose: () => void;
  isLoading: boolean;
}

const INPUT_CLASS =
  'w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-brand-gold outline-none text-slate-800';
const LABEL_CLASS = 'text-[10px] font-black text-slate-500 uppercase mb-1.5 block tracking-wider';

const EditUserModal: React.FC<EditUserModalProps> = ({ form, onChange, onSubmit, onClose, isLoading }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
    <div
      className="glass-card border border-white/60 rounded-[28px] overflow-hidden w-full max-w-lg bg-white shadow-2xl p-6"
      onClick={e => e.stopPropagation()}
    >
      <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">Editar Colaborador</h3>
          <p className="text-xs text-slate-500 font-medium">Actualiza el nombre, correo o rol del usuario</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-4"
      >
        <div>
          <label className={LABEL_CLASS}>Nombre Completo</label>
          <input
            type="text"
            value={form.name}
            onChange={e => onChange({ ...form, name: e.target.value })}
            required
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Correo Electrónico</label>
          <input
            type="email"
            value={form.email}
            onChange={e => onChange({ ...form, email: e.target.value })}
            required
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className={LABEL_CLASS}>Rol de Acceso</label>
          <select
            value={form.role}
            onChange={e => onChange({ ...form, role: e.target.value as UserRole })}
            className={INPUT_CLASS}
          >
            <option value="user">Operador (Toma fotos y cataloga)</option>
            <option value="admin">Administrador (Acceso completo a métricas y catálogo)</option>
          </select>
        </div>

        <div>
          <label className={LABEL_CLASS}>
            Nueva Contraseña{' '}
            <span className="text-slate-400 font-normal lowercase">(opcional, deja en blanco para no cambiarla)</span>
          </label>
          <input
            type="password"
            value={form.password}
            onChange={e => onChange({ ...form, password: e.target.value })}
            placeholder="Mínimo 8 caracteres"
            minLength={8}
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors uppercase tracking-wider"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors uppercase tracking-wider disabled:opacity-50"
          >
            {isLoading ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </form>
    </div>
  </div>
);

export default EditUserModal;
