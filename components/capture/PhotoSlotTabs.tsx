/**
 * PhotoSlotTabs.tsx
 * -----------------
 * Pestañas del paso de fotos: Foto 1 (_1.jpg, obligatoria) y Foto 2
 * (_2.jpg, opcional), con check verde cuando ya están listas.
 */
import React from 'react';
import { Camera as CameraIcon, CheckCircle2 } from 'lucide-react';
import type { PhotoSlot } from '../../types';

interface PhotoSlotTabsProps {
  activeSlot: PhotoSlot;
  hasPhoto1: boolean;
  hasPhoto2: boolean;
  onSelect: (slot: PhotoSlot) => void;
}

const tabClass = (active: boolean) =>
  `py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl sm:rounded-2xl border text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer shadow-sm ${
    active
      ? 'bg-slate-900 text-white border-amber-400 ring-2 ring-amber-400/30'
      : 'bg-white/80 hover:bg-white text-slate-700 border-slate-200'
  }`;

const PhotoSlotTabs: React.FC<PhotoSlotTabsProps> = ({ activeSlot, hasPhoto1, hasPhoto2, onSelect }) => (
  <div className="w-full max-w-md grid grid-cols-2 gap-2 sm:gap-3 mb-4 sm:mb-6">
    <button type="button" onClick={() => onSelect(1)} className={tabClass(activeSlot === 1)}>
      <CameraIcon size={14} className={hasPhoto1 ? 'text-emerald-500' : 'text-amber-400'} />
      <span className="truncate">Foto 1 (_1.jpg)</span>
      {hasPhoto1 ? (
        <CheckCircle2 size={13} className="text-emerald-500 shrink-0 ml-auto" />
      ) : (
        <span className="text-[8px] sm:text-[9px] font-mono uppercase bg-amber-500/20 text-amber-600 px-1 py-0.5 rounded-full ml-auto">
          Req.
        </span>
      )}
    </button>

    <button type="button" onClick={() => onSelect(2)} className={tabClass(activeSlot === 2)}>
      <CameraIcon size={14} className={hasPhoto2 ? 'text-emerald-500' : 'text-slate-400'} />
      <span className="truncate">Foto 2 (_2.jpg)</span>
      {hasPhoto2 ? (
        <CheckCircle2 size={13} className="text-emerald-500 shrink-0 ml-auto" />
      ) : (
        <span className="text-[8px] sm:text-[9px] font-mono uppercase bg-slate-200 text-slate-600 px-1 py-0.5 rounded-full ml-auto">
          Opc.
        </span>
      )}
    </button>
  </div>
);

export default PhotoSlotTabs;
