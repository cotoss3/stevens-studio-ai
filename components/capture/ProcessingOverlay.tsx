/**
 * ProcessingOverlay.tsx
 * ---------------------
 * Pantalla de espera sobre la tarjeta central mientras se lee el UPC, se crea
 * la foto de estudio, se guarda o se inicia sesión. Muestra la etapa, una barra
 * de progreso y, pasados unos segundos, salidas para que el operador no quede
 * esperando: digitar el UPC, usar la foto directa o cancelar.
 */
import React from 'react';
import { Barcode, CheckCircle, Keyboard, Loader2, Package, Sparkles, X } from 'lucide-react';
import { getProcessingStageInfo } from '../../utils/processingStages';
import { AppStep } from '../../types';

/** Segundos de espera antes de ofrecer "usar foto directa" y "cancelar". */
const DIRECT_PHOTO_AFTER_S = 5;
const CANCEL_AFTER_S = 8;

interface ProcessingOverlayProps {
  /** Paso en curso, o null cuando es el inicio de sesión. */
  step: AppStep | null;
  elapsedSeconds: number;
  message: string;
  onManualUpc?: () => void;
  onCancel?: () => void;
  /** Solo se pasa si hay una foto original para usar sin IA. */
  onUseDirectPhoto?: () => void;
}

const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({
  step,
  elapsedSeconds,
  message,
  onManualUpc,
  onCancel,
  onUseDirectPhoto,
}) => {
  const stage = getProcessingStageInfo(step, elapsedSeconds, message);
  const isScanning = step === AppStep.SCAN_UPC;

  return (
    <div className="absolute inset-0 bg-white/95 backdrop-blur-2xl z-50 flex flex-col items-center justify-center animate-in fade-in duration-300 px-6 sm:px-10 text-center">
      {/* Halo con el ícono del paso */}
      <div className="relative mb-6 flex items-center justify-center">
        <div className="absolute w-28 h-28 rounded-full bg-amber-400/20 animate-ping opacity-30" />
        <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-amber-100 via-amber-50 to-emerald-50 border-2 border-amber-400/40 shadow-xl flex items-center justify-center relative">
          {isScanning ? (
            <Barcode className="text-slate-900 animate-pulse" size={38} />
          ) : step === AppStep.PRODUCT_PHOTO ? (
            <Sparkles className="text-amber-500 animate-pulse" size={38} />
          ) : (
            <Package className="text-slate-900 animate-pulse" size={38} />
          )}
          <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-full shadow-md border border-slate-200">
            <Loader2 className="animate-spin text-amber-500" size={16} />
          </div>
        </div>
      </div>

      {/* Etapa */}
      <div className="max-w-md space-y-2 mb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 border border-amber-300/60 text-amber-900 text-[10px] font-black uppercase tracking-wider">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          {stage.badge} · {elapsedSeconds}s
        </span>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-display">{stage.title}</h3>
        <p className="text-xs text-slate-600 font-medium leading-relaxed">{stage.subtitle}</p>
      </div>

      {/* Barra de progreso */}
      <div className="w-full max-w-xs space-y-1.5 mb-5">
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/80 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 rounded-full transition-all duration-700 ease-out"
            style={{ width: `${stage.progress}%` }}
          />
        </div>
        <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold">
          <span>Análisis en curso</span>
          <span>{stage.progress}%</span>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-2.5 max-w-xs flex items-center gap-2.5 shadow-sm text-left">
        <span className="text-base select-none">✨</span>
        <p className="text-[11px] text-slate-600 leading-tight font-medium">
          Todo va bien. La aplicación avanzará automáticamente al siguiente paso.
        </p>
      </div>

      {/* Opciones de contingencia */}
      <div className="mt-5 flex flex-col sm:flex-row items-center gap-2.5 animate-in fade-in duration-300">
        {isScanning && onManualUpc && (
          <button
            type="button"
            onClick={onManualUpc}
            className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Keyboard size={15} className="text-amber-400" />
            Digitar UPC manualmente
          </button>
        )}
        {isScanning && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all border border-slate-300/70 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <X size={14} className="text-slate-500" />
            Cancelar y reintentar foto
          </button>
        )}

        {step === AppStep.PRODUCT_PHOTO && onUseDirectPhoto && elapsedSeconds >= DIRECT_PHOTO_AFTER_S && (
          <button
            type="button"
            onClick={onUseDirectPhoto}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 animate-in fade-in duration-300 cursor-pointer"
          >
            <CheckCircle size={14} className="text-amber-400" />
            ¿Tienes prisa? Usar foto directa sin esperar
          </button>
        )}

        {step !== null && !isScanning && onCancel && elapsedSeconds >= CANCEL_AFTER_S && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold transition-all border border-slate-300/70 flex items-center gap-1.5 cursor-pointer"
          >
            <X size={13} /> Cancelar proceso
          </button>
        )}
      </div>
    </div>
  );
};

export default ProcessingOverlay;
