/**
 * ConfigSection.tsx
 * -----------------
 * Sección Configuración del panel admin: datos del sistema (proyecto de
 * Supabase, bucket, motor de IA, versión) y la cuenta del admin actual.
 */
import React from 'react';
import { User as UserIcon } from 'lucide-react';
import { APP_VERSION, PRODUCT_PHOTOS_BUCKET } from '../../constants';
import type { User } from '../../types';

interface ConfigSectionProps {
  user: User;
}

const SYSTEM_INFO = [
  { label: 'Proyecto Supabase', value: import.meta.env.VITE_SUPABASE_URL || '—', breakAll: true },
  { label: 'Storage Bucket', value: PRODUCT_PHOTOS_BUCKET },
  { label: 'Motor de IA', value: 'Google Gemini (foto de estudio, UPC y fichas)' },
  { label: 'Versión App', value: `Stevens Studio AI v${APP_VERSION}` },
];

const ConfigSection: React.FC<ConfigSectionProps> = ({ user }) => (
  <div className="p-8 space-y-6">
    <div className="glass-card border border-white/60 rounded-[32px] p-6 space-y-4">
      <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2">Información del Sistema</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SYSTEM_INFO.map(info => (
          <div key={info.label} className="glass-panel border border-white/60 rounded-[20px] p-4">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">{info.label}</p>
            <p className={`text-xs font-mono text-slate-700 ${info.breakAll ? 'break-all' : ''}`}>{info.value}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="glass-card border border-white/60 rounded-[32px] p-6">
      <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-4">Tu Cuenta</h3>
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 bg-slate-900/10 border border-brand-gold/30 rounded-[20px] flex items-center justify-center text-slate-900">
          <UserIcon size={24} />
        </div>
        <div>
          <p className="text-lg font-black text-slate-900">{user.name}</p>
          <p className="text-xs text-slate-500 font-mono">{user.email}</p>
          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-900/35 border border-amber-500/20 text-slate-900 mt-1 inline-block">
            Administrador
          </span>
        </div>
      </div>
    </div>
  </div>
);

export default ConfigSection;
