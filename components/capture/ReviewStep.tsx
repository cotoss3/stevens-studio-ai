/**
 * ReviewStep.tsx
 * --------------
 * Paso 4: confirmación final. Muestra las fotos en su orden de guardado, la
 * ficha generada (UPC, título, descripción, transcripción) y permite guardar
 * en Supabase, descargar las fotos o cancelar. Tras guardar ofrece pasar al
 * siguiente producto.
 */
import React from 'react';
import { CheckCircle, Cloud, Download, Maximize2, Package, Sparkles } from 'lucide-react';
import { PRODUCT_PHOTO_SIZE } from '../../services/imageProcessor';
import type { CaptureFlow } from '../../hooks/useCaptureFlow';
import type { FullscreenPhoto } from '../../hooks/useFullscreenPhoto';
import type { User } from '../../types';

interface ReviewStepProps {
  flow: CaptureFlow;
  user: User | null;
  onOpenFullscreen: (photo: FullscreenPhoto) => void;
}

const GRID_BY_COUNT: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

const ReviewStep: React.FC<ReviewStepProps> = ({ flow, user, onOpenFullscreen }) => {
  const { state, orderedPhotos, uploadStatus } = flow;
  const upc = state.upcCode;
  const count = orderedPhotos.length;

  return (
    <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-6 duration-500">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 bg-slate-900/10 text-slate-900 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-brand-gold/30 mb-3 font-sans">
          <Sparkles size={14} className="text-slate-900" /> Ficha de Producto Lista
        </div>
        <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase font-display">Paso 4: Confirmación Final</h2>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Fotos en orden de guardado (la de medidas siempre al final) */}
        <div className="flex flex-col items-center gap-4">
          <div className={`w-full grid gap-4 ${GRID_BY_COUNT[count] ?? 'grid-cols-3'}`}>
            {orderedPhotos.map((photoSrc, index) => {
              const fileName = `${upc ?? 'foto'}_${index + 1}.jpg`;
              return (
                <div key={index} className="flex flex-col items-center">
                  <div
                    onClick={() =>
                      onOpenFullscreen({ url: photoSrc, upc, title: `${state.productTitle || ''} (Foto ${index + 1})`, fileName })
                    }
                    className="relative w-full aspect-square rounded-[1.8rem] overflow-hidden border-2 border-slate-700 shadow-xl p-2 bg-white cursor-pointer group"
                    title={`Toca para ampliar Foto ${index + 1} (_${index + 1}.jpg)`}
                  >
                    <img src={photoSrc} alt={`Foto ${index + 1}`} className="w-full h-full object-contain" />
                    <div className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="px-2.5 py-1 rounded-full bg-slate-900/90 text-white text-[11px] font-bold flex items-center gap-1 shadow-md">
                        <Maximize2 size={12} /> Ampliar
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 text-center">
                    <span className="text-[10px] font-mono font-bold text-slate-300 bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
                      {upc}_{index + 1}.jpg
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
              ✓ {count} {count === 1 ? 'Fotografía Lista' : 'Fotografías Listas'} ({PRODUCT_PHOTO_SIZE}×{PRODUCT_PHOTO_SIZE} px)
            </span>
          </div>
        </div>

        {/* Ficha técnica */}
        <div className="space-y-4 text-left">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">UPC del Producto</span>
              <p className="text-lg font-mono font-bold text-white">{upc}</p>
            </div>
            {state.productTitle && (
              <div>
                <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider block mb-1">Título Generado</span>
                <p className="text-sm font-semibold text-slate-100">{state.productTitle}</p>
              </div>
            )}
            {state.productDescription && (
              <div>
                <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider block mb-1">
                  Descripción Detallada
                </span>
                <p className="text-xs text-slate-300 leading-relaxed max-h-32 overflow-y-auto">{state.productDescription}</p>
              </div>
            )}
            {state.transcription && (
              <div className="pt-2 border-t border-slate-800">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                  Transcripción de Audio
                </span>
                <p className="text-[11px] text-slate-400 italic">"{state.transcription}"</p>
              </div>
            )}
          </div>

          {user && (
            <div className="bg-slate-900/60 rounded-2xl p-4 border border-slate-800 flex items-center gap-3">
              <Cloud size={20} className="text-amber-400 shrink-0" />
              <div>
                <p className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Destino en la Nube</p>
                <p className="text-xs font-semibold text-slate-200">Catálogo Supabase • {user.name}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col w-full gap-4">
        {uploadStatus === 'success' ? (
          <div className="w-full bg-emerald-950/40 border border-emerald-500/30 p-8 rounded-[2.5rem] flex flex-col items-center gap-4 animate-in zoom-in duration-500 text-center">
            <div className="w-16 h-16 bg-emerald-500 text-slate-950 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20 border-4 border-slate-900 animate-bounce">
              <CheckCircle size={36} />
            </div>
            <div>
              <h4 className="font-black text-emerald-400 text-xl uppercase tracking-tight font-display">¡Producto Publicado!</h4>
              <p className="text-slate-300 text-xs mt-1">
                La foto optimizada y la ficha descriptiva fueron registradas exitosamente.
              </p>
            </div>
            <button
              onClick={flow.reset}
              className="px-8 py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-2xl font-bold transition-all shadow-lg active:scale-95 uppercase text-xs tracking-widest mt-2"
            >
              Siguiente Producto
            </button>
          </div>
        ) : (
          <>
            <button
              onClick={() => flow.save(user)}
              disabled={uploadStatus === 'uploading'}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-4 sm:py-5 rounded-2xl flex items-center justify-center gap-2 sm:gap-3 shadow-xl shadow-amber-500/20 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Package size={20} className="sm:w-6 sm:h-6" />
              <span className="text-sm sm:text-base uppercase tracking-wider font-display">Guardar Producto</span>
            </button>
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <button
                onClick={flow.download}
                className="glass-panel border border-white/60 text-slate-900 hover:text-slate-900 font-bold py-3 sm:py-3.5 px-2 rounded-xl flex items-center justify-center gap-1.5 uppercase text-[9px] sm:text-[10px] tracking-wider hover:bg-slate-800/60 shadow-sm cursor-pointer"
              >
                <Download size={14} className="sm:w-4 sm:h-4 text-amber-500" />
                <span>{count > 1 ? 'Descargar Todas' : 'Descargar Foto'}</span>
              </button>
              <button
                onClick={flow.reset}
                className="glass-panel border border-white/60 text-slate-500 font-bold py-3 sm:py-3.5 px-2 rounded-xl flex items-center justify-center gap-1.5 uppercase text-[9px] sm:text-[10px] tracking-wider hover:bg-slate-800/60 shadow-sm cursor-pointer"
              >
                <span>Cancelar</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ReviewStep;
