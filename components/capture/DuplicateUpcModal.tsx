/**
 * DuplicateUpcModal.tsx
 * ---------------------
 * Aviso cuando el UPC escaneado ya está publicado o fotografiado: el operador
 * no debe repetirlo y pasa directo al siguiente producto.
 */
import React from 'react';
import { Barcode, CheckCircle2 } from 'lucide-react';

interface DuplicateUpcModalProps {
  upc: string;
  onScanAnother: () => void;
}

const DuplicateUpcModal: React.FC<DuplicateUpcModalProps> = ({ upc, onScanAnother }) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
    <div className="bg-white rounded-[32px] p-8 max-w-sm w-full flex flex-col items-center text-center shadow-2xl border border-amber-200/60 animate-in zoom-in-95 duration-300">
      <div className="w-20 h-20 bg-amber-50 border-2 border-amber-200 rounded-full flex items-center justify-center mb-4 shadow-sm">
        <CheckCircle2 size={40} className="text-amber-500" />
      </div>
      <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-[10px] font-black uppercase tracking-wider mb-2">
        Producto en Catálogo
      </span>
      <h2 className="text-xl font-black text-slate-900 mb-2">¡Este producto ya está publicado!</h2>
      <p className="text-xs text-slate-600 mb-6 font-medium leading-relaxed">
        El código{' '}
        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">{upc}</span>{' '}
        ya cuenta con fotos y ficha en el catálogo activo.
        <br />
        <br />
        ¡Excelente! Te ahorraste este artículo. Puedes continuar directamente con el siguiente producto.
      </p>
      <button
        type="button"
        onClick={onScanAnother}
        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 rounded-full transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-xs uppercase tracking-wider"
      >
        <Barcode size={16} className="text-amber-400" />
        <span>Escanear siguiente producto</span>
      </button>
    </div>
  </div>
);

export default DuplicateUpcModal;
