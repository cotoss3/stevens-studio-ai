/**
 * PhotoSlotReview.tsx
 * -------------------
 * Revisión de la foto ya procesada del hueco activo: vista previa cuadrada
 * (clic para pantalla completa), miniaturas de las fotos listas, panel de la
 * foto con medidas y acciones (Foto 2, reintentar IA, volver a tomar, continuar).
 */
import React from 'react';
import { Camera as CameraIcon, CheckCircle2, Maximize2, RefreshCw, Sparkles } from 'lucide-react';
import MeasurementPanel from '../MeasurementPanel';
import { PRODUCT_PHOTO_SIZE } from '../../services/imageProcessor';
import type { CaptureFlow } from '../../hooks/useCaptureFlow';
import type { ProductPhotoCapture } from '../../hooks/useProductPhotoCapture';
import type { FullscreenPhoto } from '../../hooks/useFullscreenPhoto';
import { AppStep } from '../../types';

interface PhotoSlotReviewProps {
  flow: CaptureFlow;
  photos: ProductPhotoCapture;
  onOpenFullscreen: (photo: FullscreenPhoto) => void;
}

const thumbClass = (active: boolean) =>
  `w-12 h-12 rounded-xl border-2 p-1 bg-white cursor-pointer transition-all ${
    active ? 'border-amber-500 scale-105 shadow-md' : 'border-slate-200 opacity-70 hover:opacity-100'
  }`;

const PhotoSlotReview: React.FC<PhotoSlotReviewProps> = ({ flow, photos, onOpenFullscreen }) => {
  const { state, photoSlot, setPhotoSlot, orderedPhotos, rawPhotos } = flow;
  const upc = state.upcCode;
  const currentImage = (photoSlot === 1 ? state.productImage : state.productImage2) ?? '';
  const slotFile = `_${photoSlot}.jpg`;
  const measurementFile = `${upc ?? 'foto'}_${orderedPhotos.length}.jpg`;
  const photoCount = orderedPhotos.length;

  const openCurrent = () =>
    onOpenFullscreen({ url: currentImage, upc, title: `Foto ${photoSlot} (${slotFile})`, showApproval: true });
  const openMeasurement = () =>
    state.measurementImage &&
    onOpenFullscreen({
      url: state.measurementImage,
      upc,
      title: `${state.productTitle || ''} (Foto con medidas)`,
      fileName: measurementFile,
    });

  return (
    <div className="w-full flex flex-col items-center animate-in zoom-in-95 duration-300">
      <div className="w-full max-w-md flex items-center justify-between mb-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
          <CheckCircle2 size={12} className="text-emerald-600" /> Foto {photoSlot} Lista ({slotFile})
        </div>
        {photoSlot === 2 && state.productImage2 && (
          <button
            type="button"
            onClick={() => flow.removePhoto(2)}
            className="text-xs text-rose-600 hover:text-rose-700 font-bold underline cursor-pointer"
          >
            Eliminar Foto 2
          </button>
        )}
      </div>

      {/* Vista previa interactiva */}
      <div className="w-full max-w-md bg-white rounded-3xl p-4 sm:p-5 shadow-2xl border-2 border-slate-200/90 flex flex-col items-center relative group">
        <div
          onClick={openCurrent}
          className="relative w-full aspect-square bg-white rounded-2xl overflow-hidden border border-slate-200/80 cursor-pointer shadow-inner flex items-center justify-center group"
          title="Toca para ampliar a pantalla completa"
        >
          <img
            src={currentImage}
            alt={`Foto ${photoSlot}`}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-slate-950/25 group-hover:bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="px-4 py-2 bg-slate-950/90 text-white rounded-full text-xs font-bold flex items-center gap-2 shadow-xl backdrop-blur-md border border-white/20 transform group-hover:scale-105 transition-transform">
              <Maximize2 size={16} className="text-amber-400" />
              Toca para pantalla completa
            </span>
            <p className="text-[11px] text-white/95 font-medium drop-shadow">Revisa fondo blanco, nitidez y recorte al detalle</p>
          </div>
          <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-md border border-slate-700 text-white px-2 py-0.5 rounded-md text-[9px] font-mono font-bold">
            {upc}_{photoSlot}.jpg • {PRODUCT_PHOTO_SIZE} × {PRODUCT_PHOTO_SIZE} px
          </div>
        </div>

        <button
          type="button"
          onClick={openCurrent}
          className="mt-3.5 w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          <Maximize2 size={14} className="text-amber-400" />
          Ampliar a Pantalla Completa (Zoom e Inspección)
        </button>

        {/* Miniaturas */}
        <div className="w-full mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div onClick={() => setPhotoSlot(1)} className={thumbClass(photoSlot === 1)} title="Ver Foto 1">
              {state.productImage ? (
                <img src={state.productImage} alt="Foto 1" className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 font-bold">1</div>
              )}
            </div>
            <div onClick={() => setPhotoSlot(2)} className={thumbClass(photoSlot === 2)} title="Ver Foto 2">
              {state.productImage2 ? (
                <img src={state.productImage2} alt="Foto 2" className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 font-bold">+2</div>
              )}
            </div>
            {state.measurementImage && (
              <div onClick={openMeasurement} className={thumbClass(false)} title="Ver foto con medidas">
                <img src={state.measurementImage} alt="Foto con medidas" className="w-full h-full object-contain" />
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold text-slate-800">
              {photoCount > 1 ? `${photoCount} fotos listas` : '1 foto lista (2da opcional)'}
            </p>
            <p className="text-[9px] font-mono text-slate-500">
              {photoCount > 1 ? `${upc}_1.jpg a _${photoCount}.jpg` : `${upc}_1.jpg`}
            </p>
          </div>
        </div>
      </div>

      {/* Acciones del operador */}
      <div className="w-full max-w-md mt-4 sm:mt-5 flex flex-col gap-2.5">
        {/* Foto con medidas: siempre queda al final (_3 si hay Foto 2, _2 si no) */}
        {state.productImage && (
          <MeasurementPanel
            key={upc ?? 'sin-upc'}
            photo={state.measurementImage}
            fileName={measurementFile}
            isBusy={state.isProcessing}
            onGenerate={photos.generateMeasurementPhoto}
            onView={openMeasurement}
            onRemove={() => flow.setState(prev => ({ ...prev, measurementImage: null }))}
          />
        )}

        {photoSlot === 1 && !state.productImage2 && (
          <button
            type="button"
            onClick={() => setPhotoSlot(2)}
            className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider rounded-xl sm:rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md border border-amber-400/40"
          >
            <CameraIcon size={16} className="text-amber-400" />
            <span>Tomar Foto 2 (_2.jpg Opcional)</span>
          </button>
        )}

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          {rawPhotos[photoSlot] && (
            <button
              type="button"
              onClick={photos.retryWithAi}
              className="w-full sm:flex-1 py-3 sm:py-3.5 px-3 sm:px-4 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 font-bold text-xs uppercase tracking-wider rounded-xl sm:rounded-2xl transition-all border border-amber-400/50 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              title="Vuelve a procesar la misma foto original con IA sin tener que capturarla nuevamente"
            >
              <Sparkles size={14} className="text-amber-500" />
              Reintentar con IA
            </button>
          )}

          <button
            type="button"
            onClick={() => flow.removePhoto(photoSlot)}
            className="w-full sm:flex-1 py-3 sm:py-3.5 px-3 sm:px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl sm:rounded-2xl transition-all border border-slate-300/80 flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw size={14} className="text-slate-500" />
            Volver a Tomar
          </button>

          <button
            type="button"
            onClick={() => flow.goToStep(AppStep.RECORD_AUDIO)}
            disabled={!state.productImage}
            className="w-full sm:flex-1 py-3.5 sm:py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl sm:rounded-2xl transition-all shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
          >
            <CheckCircle2 size={16} />
            {photoCount > 1 ? `Continuar con ${photoCount} Fotos` : 'Continuar con 1 Foto'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PhotoSlotReview;
