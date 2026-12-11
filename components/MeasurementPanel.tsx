/**
 * MeasurementPanel
 * ----------------
 * Panel del paso "Foto del producto" donde el operador escribe el ancho y el alto
 * del producto en centímetros. Al confirmar se crea la foto con medidas: una copia
 * de la Foto 1 con dos flechas (ancho debajo, alto al costado).
 *
 * La foto con medidas siempre queda al final: si el producto tiene Foto 2 será la _3,
 * y si no la tiene será la _2 (ver services/photoSlots.ts).
 *
 * Este componente solo valida los números y muestra la miniatura; el dibujo vive en
 * services/measurementOverlay.ts; el estado lo maneja hooks/useProductPhotoCapture.ts
 * y el guardado services/productService.ts.
 */
import React, { useState } from 'react';
import { Ruler, Maximize2, Trash2, Download } from 'lucide-react';

interface MeasurementPanelProps {
  /** Foto con medidas ya creada (base64), o null si aún no existe. */
  photo: string | null;
  /** Nombre con el que se descarga y se guardará (p. ej. 7412345_3.jpg). */
  fileName: string;
  isBusy: boolean;
  onGenerate: (widthCm: number, heightCm: number) => Promise<void> | void;
  onView: () => void;
  onRemove: () => void;
}

const MAX_CM = 999;

/** Convierte "22,5" o "22.5" a número; devuelve null si no es una medida válida. */
const parseCm = (raw: string): number | null => {
  const value = parseFloat(raw.replace(',', '.'));
  return Number.isFinite(value) && value > 0 && value <= MAX_CM ? value : null;
};

const inputClass =
  'w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400';

const MeasurementPanel: React.FC<MeasurementPanelProps> = ({ photo, fileName, isBusy, onGenerate, onView, onRemove }) => {
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');

  const widthCm = parseCm(width);
  const heightCm = parseCm(height);
  const canGenerate = widthCm !== null && heightCm !== null && !isBusy;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (widthCm !== null && heightCm !== null && !isBusy) onGenerate(widthCm, heightCm);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full p-3.5 rounded-xl sm:rounded-2xl border border-slate-200 bg-white/70 shadow-sm">
      <div className="flex items-center gap-2 mb-2.5">
        <Ruler size={15} className="text-amber-500" />
        <p className="text-[11px] font-black uppercase tracking-wider text-slate-700">Foto con medidas (opcional)</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase text-slate-500">Ancho (cm)</span>
          <input
            type="text"
            inputMode="decimal"
            value={width}
            onChange={e => setWidth(e.target.value)}
            placeholder="22"
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase text-slate-500">Alto (cm)</span>
          <input
            type="text"
            inputMode="decimal"
            value={height}
            onChange={e => setHeight(e.target.value)}
            placeholder="19"
            className={inputClass}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={!canGenerate}
        className="w-full mt-3 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Ruler size={15} className="text-amber-400" />
        {photo ? 'Actualizar foto con medidas' : 'Crear foto con medidas'}
      </button>

      {photo && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={onView}
            title="Ampliar foto con medidas"
            className="relative w-full max-w-[260px] aspect-square rounded-2xl border-2 border-slate-300 bg-white p-1.5 shadow-md cursor-pointer group"
          >
            <img src={photo} alt="Foto con medidas" className="w-full h-full object-contain" />
            <span className="absolute inset-0 rounded-2xl bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="px-2.5 py-1 rounded-full bg-slate-900/90 text-white text-[11px] font-bold flex items-center gap-1">
                <Maximize2 size={12} /> Ampliar
              </span>
            </span>
          </button>

          <p className="text-[11px] font-bold text-slate-700 text-center leading-tight">
            Foto con medidas lista
            <span className="block text-[10px] font-mono font-medium text-slate-500">Se guarda como {fileName}</span>
          </p>

          <div className="w-full grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onView}
              className="py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer transition-all"
            >
              <Maximize2 size={13} /> Ver
            </button>
            <a
              href={photo}
              download={fileName}
              className="py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer transition-all"
            >
              <Download size={13} /> Descargar
            </a>
            <button
              type="button"
              onClick={onRemove}
              className="py-2 rounded-lg bg-slate-100 hover:bg-red-100 text-slate-700 hover:text-red-600 text-[10px] font-bold uppercase flex items-center justify-center gap-1 cursor-pointer transition-all"
            >
              <Trash2 size={13} /> Quitar
            </button>
          </div>
        </div>
      )}
    </form>
  );
};

export default MeasurementPanel;
