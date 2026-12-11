/**
 * ProductPhotoStep.tsx
 * --------------------
 * Paso 2: fotos de estudio. Encabezado con el UPC (editable), pestañas
 * Foto 1 / Foto 2 y, según el hueco activo, la cámara o la revisión de la foto.
 */
import React from 'react';
import { ArrowLeft } from 'lucide-react';
import Camera from '../Camera';
import PhotoSlotTabs from './PhotoSlotTabs';
import PhotoSlotReview from './PhotoSlotReview';
import type { CaptureFlow } from '../../hooks/useCaptureFlow';
import type { ProductPhotoCapture } from '../../hooks/useProductPhotoCapture';
import type { FullscreenPhoto } from '../../hooks/useFullscreenPhoto';

interface ProductPhotoStepProps {
  flow: CaptureFlow;
  photos: ProductPhotoCapture;
  onEditUpc: () => void;
  onOpenFullscreen: (photo: FullscreenPhoto) => void;
}

const ProductPhotoStep: React.FC<ProductPhotoStepProps> = ({ flow, photos, onEditUpc, onOpenFullscreen }) => {
  const { state, photoSlot } = flow;
  const slotIsEmpty = photoSlot === 1 ? !state.productImage : !state.productImage2;

  return (
    <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-6 duration-500">
      <div className="w-full flex items-center justify-between mb-4 sm:mb-6">
        <button
          onClick={flow.backToScan}
          className="p-2 sm:p-3 hover:glass-panel rounded-xl sm:rounded-[20px] transition-all text-slate-500 cursor-pointer"
          title="Regresar al escáner UPC"
        >
          <ArrowLeft size={20} className="sm:w-[22px] sm:h-[22px]" />
        </button>
        <div className="text-center">
          <h2 className="text-lg sm:text-2xl font-black text-slate-900 uppercase tracking-tight font-display">
            Paso 2: Fotos de Estudio
          </h2>
          <div className="mt-0.5 sm:mt-1 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onEditUpc}
              className="text-slate-900 font-mono font-black text-[9px] sm:text-[10px] bg-slate-900/10 hover:bg-slate-900/20 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-brand-gold/30 flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Toca para corregir o validar el código UPC"
            >
              <span>UPC: {state.upcCode}</span>
              <span className="text-[8px] uppercase text-amber-700 underline">Editar</span>
            </button>
          </div>
        </div>
        <div className="w-8 sm:w-10" />
      </div>

      <PhotoSlotTabs
        activeSlot={photoSlot}
        hasPhoto1={Boolean(state.productImage)}
        hasPhoto2={Boolean(state.productImage2)}
        onSelect={flow.setPhotoSlot}
      />

      {slotIsEmpty ? (
        <>
          <Camera
            key={`product-camera-${photoSlot}-${flow.cameraKey}`}
            isActive={!state.isProcessing}
            onCapture={photos.captureProduct}
            label={`FOTO ${photoSlot} (${photoSlot === 1 ? 'PRINCIPAL _1.jpg' : 'OPCIONAL _2.jpg'})`}
            mode="product"
          />
          <p className="mt-6 text-[10px] text-slate-500 font-black uppercase tracking-widest text-center">
            Fondo Blanco Puro • Sin Sombras • Remoción Automática IA
          </p>
        </>
      ) : (
        <PhotoSlotReview flow={flow} photos={photos} onOpenFullscreen={onOpenFullscreen} />
      )}
    </div>
  );
};

export default ProductPhotoStep;
