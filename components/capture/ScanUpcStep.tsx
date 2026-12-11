/**
 * ScanUpcStep.tsx
 * ---------------
 * Paso 1: cámara apuntando al código de barras y opción de escribir el UPC a
 * mano si la lectura falla.
 */
import React from 'react';
import { Barcode, Keyboard } from 'lucide-react';
import Camera from '../Camera';

interface ScanUpcStepProps {
  cameraKey: number;
  isCameraActive: boolean;
  onCapture: (image: string) => void;
  onManualUpc: () => void;
}

const ScanUpcStep: React.FC<ScanUpcStepProps> = ({ cameraKey, isCameraActive, onCapture, onManualUpc }) => (
  <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-6 duration-500">
    <div className="text-center mb-8">
      <div className="glass-card w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-brand-gold/20 shadow-lg shadow-black/40">
        <Barcode className="text-slate-900" size={28} />
      </div>
      <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase font-display">Paso 1: Identificar UPC</h2>
      <p className="text-slate-500 font-medium text-xs mt-1">Apunta con la cámara al código de barras del producto</p>
    </div>
    <Camera
      key={`upc-camera-${cameraKey}`}
      isActive={isCameraActive}
      onCapture={onCapture}
      label="ESCÁNER UPC ACTIVO"
      mode="upc"
    />
    <button
      type="button"
      onClick={onManualUpc}
      className="mt-6 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 border border-slate-200/90 hover:border-slate-300 px-5 py-3 rounded-2xl shadow-sm transition-all cursor-pointer"
    >
      <Keyboard size={16} className="text-amber-500" />
      ¿Problemas con el código? Escribir UPC manualmente
    </button>
  </div>
);

export default ScanUpcStep;
