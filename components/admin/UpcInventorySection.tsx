/**
 * UpcInventorySection.tsx
 * -----------------------
 * Sección Inventario de UPCs del panel admin: total de productos publicados y
 * carga masiva de códigos (archivo CSV/TXT o texto pegado) con progreso en vivo.
 * Un UPC en el inventario ya no se puede fotografiar.
 */
import React from 'react';
import { AlertCircle, CheckCircle2, Database, FileText, Loader2, RefreshCw } from 'lucide-react';
import UpcUploadProgressCard from './UpcUploadProgressCard';
import { NUMBER_LOCALE } from '../../constants';
import type { PublishedCountState } from '../../hooks/usePublishedCount';
import type { UpcUploadState } from '../../hooks/useUpcUpload';

interface UpcInventorySectionProps {
  published: PublishedCountState;
  upload: UpcUploadState;
  isLoading: boolean;
}

const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE);

const PublishedCountCard: React.FC<{ published: PublishedCountState }> = ({ published }) => (
  <div className="w-full md:w-auto glass-card border border-white/60 rounded-[20px] px-5 py-3 flex items-center gap-3 shrink-0">
    <div className="p-2.5 bg-slate-900 text-white rounded-full shrink-0">
      <Database size={18} />
    </div>
    <div className="min-w-0">
      <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none">Productos publicados</p>
      <p
        className={`text-2xl md:text-3xl font-black leading-tight tabular-nums ${published.error ? 'text-rose-500' : 'text-slate-900'}`}
      >
        {published.isLoading && published.count === null ? '…' : published.count === null ? '—' : fmt(published.count)}
      </p>
      {published.error ? (
        <p className="text-[9px] font-bold text-rose-500 leading-tight mt-0.5 max-w-[220px]">{published.error}</p>
      ) : (
        published.breakdown && (
          <p className="text-[9px] font-bold text-slate-400 leading-tight mt-0.5 uppercase tracking-tight">
            {fmt(published.breakdown.inventory)} inventario + {fmt(published.breakdown.photosOnly)} fotos nuevas
          </p>
        )
      )}
    </div>
    <button
      onClick={published.reload}
      disabled={published.isLoading}
      title="Actualizar total"
      className="ml-auto md:ml-2 p-2 glass-panel border border-white/60 text-slate-500 hover:text-slate-900 rounded-full transition-all shrink-0"
    >
      <RefreshCw size={13} className={published.isLoading ? 'animate-spin text-slate-900' : ''} />
    </button>
  </div>
);

const UpcInventorySection: React.FC<UpcInventorySectionProps> = ({ published, upload, isLoading }) => {
  const isUploading = Boolean(upload.progress?.isActive);

  return (
    <div className="p-4 md:p-8">
      <div className="glass-card border border-white/60 rounded-[32px] overflow-hidden">
        <div className="p-4 md:p-6 bg-slate-100/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="min-w-0">
            <h3 className="text-slate-800 font-bold text-base md:text-lg">Inventario de Productos (UPC)</h3>
            <p className="text-xs text-slate-500 mt-1">
              Sube los UPCs que ya están publicados en el sitio web para evitar que los operadores los vuelvan a fotografiar.
            </p>
          </div>
          <PublishedCountCard published={published} />
        </div>

        <div className="p-4 md:p-6 space-y-6">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-500 uppercase block tracking-widest">Carga de Códigos</label>

            {/* Selección de archivo */}
            <div className="glass-card p-4 rounded-[20px] border border-white/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-3 bg-emerald-100 text-emerald-700 rounded-full shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800">Subir archivo CSV, TXT o Excel exportado</p>
                  <p className="text-[10px] text-slate-500">Recomendado para 35,000+ o cientos de miles de códigos</p>
                  {upload.fileSummary && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                      <CheckCircle2 size={13} className="text-emerald-600" />
                      <span>
                        {upload.fileSummary.fileName}: <strong>{fmt(upload.fileSummary.count)}</strong> códigos listos
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <input
                key={upload.fileInputKey}
                type="file"
                accept=".txt,.csv"
                disabled={isUploading}
                onChange={e => upload.selectFile(e.target.files?.[0] ?? null)}
                className="text-xs max-w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-slate-900 file:text-white hover:file:bg-slate-800 cursor-pointer disabled:opacity-50"
              />
            </div>

            <div className="text-center text-xs text-slate-400 font-bold uppercase tracking-widest">
              O pega manualmente los datos:
            </div>

            <div className="space-y-1.5">
              <textarea
                value={upload.pastedText}
                onChange={e => upload.setPastedText(e.target.value)}
                disabled={isUploading}
                placeholder="Pega aquí los UPCs o las columnas copiadas de Excel / Supabase (se limpian fechas y encabezados automáticamente)..."
                className="w-full h-32 glass-input px-4 py-3 rounded-[20px] text-xs text-slate-700 font-mono focus:border-slate-900 outline-none resize-none disabled:opacity-50"
              ></textarea>
              <p className="text-[10px] text-slate-400 font-medium px-2">
                Tip: Si copiaste columnas con fecha como en Supabase Studio, el sistema detecta y extrae únicamente los números de
                código.
              </p>
            </div>
          </div>

          {upload.progress && (
            <UpcUploadProgressCard
              progress={upload.progress}
              onCancel={upload.requestCancel}
              onDismiss={upload.dismissProgress}
            />
          )}

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={upload.start}
              disabled={isLoading || isUploading}
              className="w-full sm:w-auto px-6 py-3 bg-slate-900 text-white rounded-full text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm cursor-pointer"
            >
              {isUploading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Subiendo {upload.progress?.percentage}%...</span>
                </>
              ) : (
                <>
                  <Database size={14} />
                  <span>Subir Códigos al Inventario</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-[20px] flex gap-3">
            <AlertCircle size={18} className="text-emerald-700 shrink-0" />
            <p className="text-xs text-emerald-700 leading-relaxed font-medium">
              Una vez que un código esté en el inventario, los operadores no podrán subir fotos para ese producto. Se les mostrará
              una alerta indicando que ya está publicado.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpcInventorySection;
