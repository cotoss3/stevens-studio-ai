/**
 * AppHeader.tsx
 * -------------
 * Encabezado de las pantallas del operador (login y escáner): logo Stevens,
 * versión, usuario conectado, acceso al panel (solo admins) y cierre de sesión.
 */
import React from 'react';
import { LogOut, User as UserIcon } from 'lucide-react';
import { APP_VERSION } from '../../constants';
import type { User } from '../../types';

interface AppHeaderProps {
  user: User | null;
  isAdmin: boolean;
  onGoToDashboard: () => void;
  onLogout: () => void;
}

const AppHeader: React.FC<AppHeaderProps> = ({ user, isAdmin, onGoToDashboard, onLogout }) => (
  <header className="w-full max-w-4xl mb-4 sm:mb-6 md:mb-8 glass-card/90 rounded-2xl sm:rounded-3xl shadow-xl shadow-black/40 border border-white/60/80 ring-1 ring-slate-900/15 backdrop-blur-md overflow-hidden">
    {/* Rayas oficiales de Stevens (#6CCAD0, #06BAB8, #E4716B, #FFFFFF) */}
    <div className="stevens-brand-stripe"></div>

    <div className="px-3 py-2.5 sm:p-4 flex items-center justify-between">
      <div className="flex items-center gap-2.5 sm:gap-4">
        <div className="bg-slate-900 px-3 py-2 rounded-xl sm:rounded-[18px] shadow-lg shadow-slate-900/20 border border-slate-800 flex items-center justify-center">
          <img src="/stevens-logo-white.png" alt="Stevens" className="h-5 sm:h-6 w-auto object-contain" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-xl font-black text-slate-900 tracking-tight leading-none font-display">Studio AI</h1>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-900 text-amber-400 border border-amber-400/30">
              v{APP_VERSION}
            </span>
          </div>
          <p className="text-[8px] sm:text-[10px] text-slate-600 font-black uppercase tracking-widest mt-0.5 sm:mt-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#06BAB8] animate-pulse inline-block"></span> Catalogación E-commerce
          </p>
        </div>
      </div>

      {user && (
        <div className="flex items-center gap-1.5 sm:gap-3">
          <div className="flex items-center gap-2 glass-panel border border-white/60 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full sm:rounded-[20px]">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-black text-slate-900 leading-none">{user.name}</p>
              <p className="text-[8px] font-bold text-slate-500 uppercase tracking-tighter">{user.email}</p>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full glass-card border border-white/60 shadow-sm flex items-center justify-center text-slate-900">
              <UserIcon size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={onGoToDashboard}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-slate-900/10 hover:bg-slate-900/25 border border-brand-gold/20 text-slate-900 font-bold text-[10px] sm:text-xs uppercase tracking-wider rounded-xl sm:rounded-[20px] transition-all cursor-pointer"
            >
              Admin
            </button>
          )}
          <button
            onClick={onLogout}
            className="p-2 sm:p-2.5 rounded-xl sm:rounded-[20px] glass-panel text-slate-500 hover:text-red-400 border border-white/60 transition-all cursor-pointer"
            title="Cerrar Sesión"
          >
            <LogOut size={16} className="sm:w-5 sm:h-5" />
          </button>
        </div>
      )}
    </div>
  </header>
);

export default AppHeader;
