/**
 * AdminMobileNav.tsx
 * ------------------
 * Barra de navegación inferior del panel admin, solo en móvil
 * (en escritorio se usa AdminSidebar).
 */
import React from 'react';
import { ADMIN_NAV_ITEMS } from './adminNav';
import type { AdminSection } from '../../types';

interface AdminMobileNavProps {
  section: AdminSection;
  onSectionChange: (section: AdminSection) => void;
}

const AdminMobileNav: React.FC<AdminMobileNavProps> = ({ section, onSectionChange }) => (
  <nav
    className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-card border-t border-white/60 backdrop-blur-xl bg-white/85 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
    style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
  >
    <div className="flex items-stretch justify-around">
      {ADMIN_NAV_ITEMS.map(item => {
        const active = section === item.key;
        return (
          <button
            key={item.key}
            onClick={() => onSectionChange(item.key)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 py-2.5 transition-all ${
              active ? 'text-slate-900' : 'text-slate-400'
            }`}
          >
            <span
              className={`flex items-center justify-center w-11 h-7 rounded-full transition-all ${active ? 'bg-slate-900/10' : ''}`}
            >
              {item.icon}
            </span>
            <span className="text-[9px] font-black uppercase tracking-tight leading-none">{item.short}</span>
          </button>
        );
      })}
    </div>
  </nav>
);

export default AdminMobileNav;
