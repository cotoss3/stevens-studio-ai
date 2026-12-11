/**
 * PhotoPreviewModal.tsx
 * ---------------------
 * Vista previa de un producto del catálogo sin salir de la página: selector
 * entre sus fotos (_1, _2, _3), navegación anterior/siguiente, ficha con
 * título y descripción, y botones para descargar o abrir el original.
 * Esc cierra y las flechas del teclado navegan (ver usePhotoPreview).
 */
import React from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, X } from 'lucide-react';
import { getProductPhotoUrls } from '../../services/photoSlots';
import { downloadProduct } from '../../services/productExport';
import type { PhotoPreviewState, PreviewSlot } from '../../hooks/usePhotoPreview';

interface PhotoPreviewModalProps {
  preview: PhotoPreviewState;
}

const NAV_BUTTON_CLASS =
  'absolute top-1/2 -translate-y-1/2 p-2 rounded-full glass-card border border-slate-200 text-slate-600 hover:text-slate-900 shadow-sm transition-all';

const PhotoPreviewModal: React.FC<PhotoPreviewModalProps> = ({ preview }) => {
  const { product, list, index, slot, setSlot, close, showPrev, showNext } = preview;
  if (!product) return null;

  const urls = getProductPhotoUrls(product);
  const currentUrl = urls[slot - 1] ?? product.imageUrl;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={close}
    >
      <div
        className="glass-card border border-white/60 rounded-[24px] sm:rounded-[28px] overflow-hidden w-full max-w-3xl max-h-[90dvh] flex flex-col bg-white/95 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Encabezado */}
        <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 border-b border-white/60 bg-white/80 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-mono font-black text-slate-800 truncate">{product.upc}</p>
              {product.title && <span className="text-xs font-bold text-slate-700 truncate">· {product.title}</span>}
            </div>
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tight mt-0.5">
              {product.userName || 'Anónimo'} · {new Date(product.createdAt || '').toLocaleDateString()}
              {list.length > 1 && ` · ${(index ?? 0) + 1} de ${list.length}`}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            title="Cerrar (Esc)"
            className="p-2 rounded-full glass-card border border-slate-200 text-slate-500 hover:text-slate-900 transition-all shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Selector de fotos si el producto tiene más de una */}
        {urls.length > 1 && (
          <div className="flex items-center justify-center gap-3 px-4 sm:px-5 py-2.5 bg-slate-100/90 border-b border-slate-200 shrink-0">
            {urls.map((photoUrl, i) => (
              <button
                key={photoUrl}
                type="button"
                onClick={() => setSlot((i + 1) as PreviewSlot)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs ${
                  slot === i + 1
                    ? 'bg-slate-900 text-white ring-2 ring-amber-400/40'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
                }`}
              >
                <div className="w-4 h-4 rounded overflow-hidden bg-white border border-slate-300 shrink-0">
                  <img src={photoUrl} alt={String(i + 1)} className="w-full h-full object-contain" />
                </div>
                <span>
                  Foto {i + 1} (_{i + 1}.jpg)
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Imagen */}
        <div className="relative flex-1 min-h-0 overflow-hidden bg-white flex items-center justify-center p-3 sm:p-4">
          <img src={currentUrl} alt={product.upc} className="max-w-full max-h-[48vh] sm:max-h-[58vh] object-contain" />
          {list.length > 1 && (
            <>
              <button type="button" onClick={showPrev} title="Anterior (←)" className={`left-3 ${NAV_BUTTON_CLASS}`}>
                <ChevronLeft size={18} />
              </button>
              <button type="button" onClick={showNext} title="Siguiente (→)" className={`right-3 ${NAV_BUTTON_CLASS}`}>
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>

        {/* Ficha: título y descripción */}
        {(product.title || product.description) && (
          <div className="px-4 sm:px-5 py-3 bg-slate-50/90 border-t border-slate-200/70 max-h-28 sm:max-h-36 overflow-y-auto shrink-0">
            {product.title && <p className="text-xs font-bold text-slate-900 mb-1">{product.title}</p>}
            {product.description && (
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{product.description}</p>
            )}
          </div>
        )}

        {/* Acciones */}
        <div className="flex flex-wrap gap-2 px-4 sm:px-5 py-3 border-t border-white/60 bg-white/80 shrink-0">
          <button
            type="button"
            onClick={() => downloadProduct(product)}
            className="flex items-center justify-center gap-1 px-4 py-2 bg-slate-900 text-white rounded-full text-[10px] font-bold uppercase tracking-wider hover:bg-slate-800 transition-all cursor-pointer"
          >
            <Download size={12} /> Descargar {urls.length > 1 ? 'Todas las Fotos' : 'Foto'}
          </button>
          <a
            href={currentUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1 px-4 py-2 glass-card border border-slate-200 text-slate-600 hover:text-slate-900 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all"
          >
            <ExternalLink size={12} /> Abrir original (_{Math.min(slot, urls.length)}.jpg)
          </a>
        </div>
      </div>
    </div>
  );
};

export default PhotoPreviewModal;
