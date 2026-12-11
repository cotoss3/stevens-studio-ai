/**
 * CaptureErrorBanner.tsx
 * ----------------------
 * Aviso de error dentro de la tarjeta del operador, con acciones según el paso:
 * en el escáner ofrece escribir el UPC; en fotos, reintentar la IA o usar la
 * foto directa (si hay una foto original guardada).
 */
import React from 'react';
import { AlertCircle, CheckCircle, Keyboard, RefreshCw, X } from 'lucide-react';

interface CaptureErrorBannerProps {
  message: string;
  onDismiss: () => void;
  onManualUpc?: () => void;
  onRetryAi?: () => void;
  onUseDirectPhoto?: () => void;
}

const ACTION_ROW = 'flex flex-wrap gap-2 pt-2 border-t border-rose-200/60 justify-end';

const CaptureErrorBanner: React.FC<CaptureErrorBannerProps> = ({
  message,
  onDismiss,
  onManualUpc,
  onRetryAi,
  onUseDirectPhoto,
}) => (
  <div className="w-full mb-8 p-6 bg-rose-50 border border-rose-200 rounded-3xl flex flex-col gap-3 text-rose-800 animate-in zoom-in duration-300 shadow-sm">
    <div className="flex gap-4 items-center">
      <AlertCircle size={32} className="shrink-0 text-rose-600" />
      <div className="flex-1">
        <p className="text-[10px] font-black uppercase mb-1 tracking-widest text-rose-600">Aviso</p>
        <p className="text-sm font-bold leading-tight">{message}</p>
      </div>
      <button onClick={onDismiss} className="glass-panel p-2 rounded-full border border-white/60 text-slate-700 cursor-pointer">
        <X size={16} />
      </button>
    </div>

    {onManualUpc && (
      <div className={ACTION_ROW}>
        <button
          type="button"
          onClick={onManualUpc}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow transition-colors cursor-pointer"
        >
          <Keyboard size={13} className="text-amber-400" /> Escribir UPC manualmente
        </button>
      </div>
    )}

    {onRetryAi && onUseDirectPhoto && (
      <div className={ACTION_ROW}>
        <button
          type="button"
          onClick={onRetryAi}
          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow transition-colors cursor-pointer"
        >
          <RefreshCw size={13} /> Reintentar Estudio IA
        </button>
        <button
          type="button"
          onClick={onUseDirectPhoto}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow transition-colors cursor-pointer"
        >
          <CheckCircle size={13} /> Usar Foto Directa
        </button>
      </div>
    )}
  </div>
);

export default CaptureErrorBanner;
