/**
 * AdminTopbar.tsx
 * ---------------
 * Encabezado fijo del panel admin: título de la sección, subtítulo (en
 * Inventario muestra el total publicado) y botones de escáner, actualizar y
 * cerrar sesión (los dos últimos visibles en móvil).
 */
import React from 'react';
import { Barcode, LogOut, RefreshCw } from 'lucide-react';
import { ADMIN_NAV_ITEMS } from './adminNav';
import { NUMBER_LOCALE } from '../../constants';
import type { AdminSection } from '../../types';

interface AdminTopbarProps {
  section: AdminSection;
  publishedCount: number | null;
  isLoading: boolean;
  onRefresh: () => void;
  onGoToScanner: () => void;
  onLogout: () => void;
}

const AdminTopbar: React.FC<AdminTopbarProps> = ({ section, publishedCount, isLoading, onRefresh, onGoToScanner, onLogout }) => {
  const title = ADMIN_NAV_ITEMS.find(item => item.key === section)?.title;
  const subtitle =
    section !== 'upcs'
      ? 'Stevens Studio AI • Panel de Administrador'
      : publishedCount === null
        ? 'Total de productos publicados no disponible'
        : `${publishedCount.toLocaleString(NUMBER_LOCALE)} productos publicados`;

  return (
    <header className="flex items-center justify-between px-4 md:px-8 py-4 md:py-5 border-b border-white/60 glass-panel sticky top-0 z-10">
      <div className="min-w-0">
        <h2 className="text-base md:text-xl font-black text-slate-900 uppercase tracking-tight truncate">{title}</h2>
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5 truncate">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onGoToScanner}
          className="md:hidden p-2.5 glass-panel border border-white/60 text-slate-500 hover:text-slate-900 rounded-full transition-all"
          title="Modo Escáner"
        >
          <Barcode size={16} />
        </button>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-2.5 glass-panel border border-white/60 text-slate-500 hover:text-slate-900 rounded-full transition-all"
          title="Actualizar datos"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin text-slate-900' : ''} />
        </button>
        <button
          onClick={onLogout}
          className="md:hidden p-2.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-full transition-all"
          title="Cerrar sesión"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
};

export default AdminTopbar;
