/**
 * UpcUploadProgressCard.tsx
 * -------------------------
 * Tarjeta con el progreso en vivo de la carga masiva de UPCs: estado, % y
 * conteo, barra de progreso, lote actual y botones para detener o cerrar.
 */
import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { NUMBER_LOCALE, UPC_UPLOAD_BATCH_SIZE } from '../../constants';
import type { UpcUploadProgress } from '../../types';

interface UpcUploadProgressCardProps {
  progress: UpcUploadProgress;
  onCancel: () => void;
  onDismiss: () => void;
}

const UpcUploadProgressCard: React.FC<UpcUploadProgressCardProps> = ({ progress, onCancel, onDismiss }) => {
  const { isComplete, error } = progress;

  return (
    <div className="glass-card border border-white/60 p-5 rounded-[24px] space-y-3 bg-white/80 shadow-md transition-all">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {isComplete ? (
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-full">
              <CheckCircle2 size={20} />
            </div>
          ) : error ? (
            <div className="p-2 bg-rose-100 text-rose-700 rounded-full">
              <AlertCircle size={20} />
            </div>
          ) : (
            <div className="p-2 bg-slate-900 text-white rounded-full">
              <Loader2 size={20} className="animate-spin text-white" />
            </div>
          )}
          <div>
            <p className="text-sm font-black text-slate-800">
              {isComplete
                ? '¡Carga de inventario completada!'
                : error
                  ? 'Carga interrumpida'
                  : 'Procesando e ingresando códigos al inventario...'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{progress.statusText}</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xl font-black text-slate-900 font-mono">{progress.percentage}%</span>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
            {progress.current.toLocaleString(NUMBER_LOCALE)} / {progress.total.toLocaleString(NUMBER_LOCALE)}
          </p>
        </div>
      </div>

      <div className="w-full bg-slate-200 rounded-full h-4 overflow-hidden p-0.5 border border-slate-300 shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out flex items-center justify-end pr-2 ${
            isComplete
              ? 'bg-emerald-500 shadow-sm'
              : error
                ? 'bg-rose-500'
                : 'bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900'
          }`}
          style={{ width: `${Math.max(3, progress.percentage)}%` }}
        >
          {!isComplete && !error && <span className="w-2 h-2 bg-white rounded-full animate-ping inline-block" />}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
        <span className="text-slate-500 font-semibold text-[11px]">
          Lote {progress.currentBatch} de {progress.totalBatches} ({Math.min(UPC_UPLOAD_BATCH_SIZE, progress.total)} códigos por
          lote)
        </span>
        <div className="flex items-center gap-2">
          {progress.isActive && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Detener carga
            </button>
          )}
          {isComplete && (
            <button
              type="button"
              onClick={onDismiss}
              className="px-3.5 py-1 bg-emerald-100 border border-emerald-300 text-emerald-800 hover:bg-emerald-200 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
            >
              Aceptar y Limpiar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpcUploadProgressCard;
