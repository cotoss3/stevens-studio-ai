/**
 * OperatorLayout.tsx
 * ------------------
 * Marco de las pantallas del operador (login y flujo de captura): fondo,
 * encabezado, un espacio opcional sobre la tarjeta (indicador de pasos) y la
 * tarjeta central donde se muestra cada paso.
 */
import React from 'react';
import AppHeader from './AppHeader';
import type { User } from '../../types';

interface OperatorLayoutProps {
  user: User | null;
  isAdmin: boolean;
  onGoToDashboard: () => void;
  onLogout: () => void;
  /** Contenido sobre la tarjeta central (p. ej. el indicador de pasos). */
  aboveCard?: React.ReactNode;
  children: React.ReactNode;
}

const OperatorLayout: React.FC<OperatorLayoutProps> = ({ user, isAdmin, onGoToDashboard, onLogout, aboveCard, children }) => (
  <div className="min-h-screen flex flex-col items-center px-3 py-3 sm:p-4 md:p-8 font-sans relative z-0">
    <div className="absolute inset-0 z-[-1] glass-panel opacity-95"></div>
    <AppHeader user={user} isAdmin={isAdmin} onGoToDashboard={onGoToDashboard} onLogout={onLogout} />
    {aboveCard}
    <main className="w-full max-w-2xl glass-card/95 rounded-[2rem] sm:rounded-[3rem] shadow-2xl shadow-black/60 border border-white/60/80 p-4 sm:p-6 md:p-10 min-h-[480px] sm:min-h-[550px] flex flex-col items-center relative overflow-visible ring-1 ring-slate-900/10">
      {children}
    </main>
  </div>
);

export default OperatorLayout;
