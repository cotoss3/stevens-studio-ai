/**
 * AdminSidebar.tsx
 * ----------------
 * Barra lateral del panel admin (solo escritorio): logo, secciones, acceso al
 * modo escáner y tarjeta del usuario con cierre de sesión.
 */
import React from 'react';
import { Barcode, LogOut, User as UserIcon } from 'lucide-react';
import { ADMIN_NAV_ITEMS } from './adminNav';
import type { AdminSection, User } from '../../types';

interface AdminSidebarProps {
  user: User;
  section: AdminSection;
  onSectionChange: (section: AdminSection) => void;
  onGoToScanner: () => void;
  onLogout: () => void;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({ user, section, onSectionChange, onGoToScanner, onLogout }) => (
  <aside className="hidden md:flex w-64 min-h-screen glass-card border-r border-white/60 flex-col shadow-xl shadow-black/30 shrink-0">
    {/* Logo Stevens */}
    <div className="p-6 border-b border-white/60">
      <div className="flex items-center gap-3">
        <div className="bg-slate-900 px-3 py-2 rounded-2xl shadow-md border border-slate-800 flex items-center justify-center">
          <img src="/stevens-logo-white.png" alt="Stevens" className="h-6 w-auto object-contain" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-black text-slate-900 leading-tight uppercase tracking-tight font-display">Studio AI</p>
          <p className="text-[9px] text-[#06BAB8] font-black uppercase tracking-widest mt-0.5">Admin Panel</p>
        </div>
      </div>
      <div className="stevens-brand-stripe rounded-full mt-4 h-1"></div>
    </div>

    {/* Secciones */}
    <nav className="flex-1 p-4 space-y-1">
      {ADMIN_NAV_ITEMS.map(item => (
        <button
          key={item.key}
          onClick={() => onSectionChange(item.key)}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-[20px] text-sm font-bold transition-all ${
            section === item.key
              ? 'bg-slate-900 text-brand-navy shadow-lg shadow-slate-900/10'
              : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
          }`}
        >
          {item.icon}
          {item.label}
        </button>
      ))}

      <div className="pt-4 border-t border-white/60 mt-4">
        <button
          onClick={onGoToScanner}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-[20px] text-sm font-bold text-slate-500 hover:text-slate-900 hover:bg-white/50 transition-all"
        >
          <Barcode size={18} />
          Modo Escáner
        </button>
      </div>
    </nav>

    {/* Usuario + cierre de sesión */}
    <div className="p-4 border-t border-white/60">
      <div className="flex items-center gap-3 mb-3 glass-panel rounded-full p-3">
        <div className="w-8 h-8 bg-slate-900/10 border border-brand-gold/30 rounded-full flex items-center justify-center text-slate-900">
          <UserIcon size={15} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black text-slate-800 truncate">{user.name}</p>
          <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wide">Administrador</p>
        </div>
      </div>
      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-900/25 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
      >
        <LogOut size={14} /> Cerrar Sesión
      </button>
    </div>
  </aside>
);

export default AdminSidebar;
