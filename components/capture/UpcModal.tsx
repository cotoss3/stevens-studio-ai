/**
 * UpcModal.tsx
 * ------------
 * Modal para ingresar, confirmar o corregir el UPC del producto.
 *  - manual: el operador escribe el código.
 *  - confirm: la lectura automática no fue concluyente; se muestra la foto del
 *    código y, si barras e IA leyeron distinto, ambos candidatos para elegir.
 *  - edit: corrección del UPC desde el paso de fotos.
 * Valida el dígito verificador GS1 en vivo; un código con dígito inválido solo
 * se acepta si el operador confirma que la etiqueta es así.
 */
import React from 'react';
import { AlertCircle, Barcode, CheckCircle2, Keyboard, Loader2, X } from 'lucide-react';
import { validateBarcodeCode } from '../../services/barcodeUtils';
import type { UpcScan } from '../../hooks/useUpcScan';

interface UpcModalProps {
  scan: UpcScan;
  /** Foto del código escaneado (se muestra al confirmar). */
  upcImage: string | null;
}

const TITLES = {
  confirm: 'Confirmar y Validar UPC',
  edit: 'Corregir UPC del Producto',
  manual: 'Ingresar UPC Manualmente',
} as const;

const UpcModal: React.FC<UpcModalProps> = ({ scan, upcImage }) => {
  const { modal } = scan;
  if (!modal.isOpen) return null;

  const validation = validateBarcodeCode(modal.input);
  const isValid = validation.status === 'valid';
  const hasInvalidCheck = validation.status === 'invalid_check_digit';
  const isConfirmBlocked =
    !modal.input.trim() || validation.status === 'invalid_empty' || (hasInvalidCheck && !modal.allowInvalidCheckDigit);
  const isConfirmMode = modal.mode === 'confirm';
  const tone = isValid ? 'valid' : hasInvalidCheck ? 'invalid' : 'neutral';

  const candidateButton = (source: 'native' | 'ai', label: string, code?: string) => (
    <button
      type="button"
      onClick={() => scan.chooseCandidate(source)}
      className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
        modal.input === code
          ? 'bg-slate-900 text-white border-slate-900'
          : 'bg-white text-slate-800 border-amber-200 hover:border-slate-400'
      }`}
    >
      <span className="block text-[9px] font-bold uppercase opacity-75">{label}</span>
      <span className="font-mono font-bold text-xs">{code}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white rounded-[32px] p-6 sm:p-8 max-w-md w-full flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100 my-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${
                tone === 'valid'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : tone === 'invalid'
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-600'
              }`}
            >
              {isConfirmMode ? <Barcode size={22} /> : <Keyboard size={22} />}
            </div>
            {modal.readSource && isConfirmMode && (
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  modal.readSource === 'native'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {modal.readSource === 'native' ? 'Lectura Directa (Barras)' : 'Lectura IA (Verifica dígitos)'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={scan.closeModal}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <h3 className="text-xl font-black text-slate-900 font-display tracking-tight mb-1">{TITLES[modal.mode]}</h3>
        <p className="text-xs text-slate-500 font-medium mb-4">
          {isConfirmMode
            ? 'Compara el número detectado con la etiqueta antes de tomar las fotos.'
            : 'Escribe o corrige los dígitos del código de barras del producto.'}
        </p>

        {upcImage && isConfirmMode && (
          <div className="mb-4 rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 max-h-40 flex items-center justify-center">
            <img src={upcImage} alt="Código escaneado" className="max-h-40 w-auto object-contain" />
          </div>
        )}

        {modal.candidates && isConfirmMode && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
            <p className="text-[11px] font-black text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
              <AlertCircle size={14} className="text-amber-600 shrink-0" />
              Barras e IA leyeron códigos distintos — elige o corrige:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {candidateButton('native', 'Barras', modal.candidates.nativeCode)}
              {candidateButton('ai', 'IA', modal.candidates.aiCode)}
            </div>
          </div>
        )}

        <form
          onSubmit={e => {
            e.preventDefault();
            void scan.submitModal();
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
              Código de Barras / UPC
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              value={modal.input}
              onChange={e => scan.setInput(e.target.value)}
              placeholder="Ej. 7501031311309"
              className={`w-full px-4 py-3.5 bg-slate-50 border-2 focus:bg-white rounded-2xl text-slate-900 font-mono font-bold text-xl tracking-wider outline-none transition-all ${
                tone === 'valid'
                  ? 'border-emerald-400 focus:border-emerald-500'
                  : tone === 'invalid'
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-200 focus:border-amber-500'
              }`}
            />

            {/* Estado en vivo de la validación GS1 */}
            {modal.input.trim().length > 0 && (
              <div
                className={`mt-2 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  tone === 'valid'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : tone === 'invalid'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : validation.status === 'custom'
                        ? 'bg-slate-50 text-slate-700 border-slate-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isValid ? (
                  <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle size={15} className="shrink-0" />
                )}
                <span>{validation.message}</span>
              </div>
            )}

            {hasInvalidCheck && (
              <label className="mt-2.5 flex items-start gap-2 cursor-pointer text-[11px] font-semibold text-slate-600 select-none bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  checked={modal.allowInvalidCheckDigit}
                  onChange={e => scan.setAllowInvalidCheckDigit(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-slate-900"
                />
                <span>Confirmé visualmente la etiqueta y este código es exacto (excepción de dígito verificador).</span>
              </label>
            )}

            {modal.error && (
              <p className="mt-2 text-xs font-bold text-red-600 flex items-center gap-1">
                <AlertCircle size={14} className="shrink-0" /> {modal.error}
              </p>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={scan.closeModal}
              className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
            >
              {isConfirmMode ? 'Re-escanear' : 'Cancelar'}
            </button>
            <button
              type="submit"
              disabled={modal.isChecking || isConfirmBlocked}
              className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              {modal.isChecking ? (
                <>
                  <Loader2 size={14} className="animate-spin text-amber-400" />
                  Validando...
                </>
              ) : (
                'Confirmar UPC'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpcModal;
