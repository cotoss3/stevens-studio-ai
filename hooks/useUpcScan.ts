/**
 * useUpcScan.ts
 * -------------
 * Paso 1 del flujo: identificar el UPC del producto.
 *
 *  - captureUpc: con la foto del código corre en paralelo el lector de barras
 *    del navegador y la lectura con IA (Gemini). Si coinciden, o si solo uno
 *    leyó y su dígito verificador GS1 es válido, se confirma solo; si no, se
 *    abre el modal para que el operador confirme o corrija. Se corta a los
 *    UPC_SCAN_TIMEOUT_MS para que el operador nunca quede atrapado.
 *  - Modal de UPC (manual / confirmar / editar) con validación GS1 en vivo.
 *  - Antes de avanzar se verifica que el UPC no esté ya publicado; si lo está,
 *    se muestra el aviso de duplicado (AppState.error con prefijo DUPLICATE_UPC:).
 */
import { useState } from 'react';
import { geminiService } from '../services/geminiService';
import { detectBarcodeNatively, validateBarcodeCode } from '../services/barcodeUtils';
import { isUpcRegistered } from '../services/productService';
import { compressImage } from '../utils/imageCompression';
import { getErrorMessage } from '../utils/errors';
import { UPC_SCAN_TIMEOUT_MS } from '../constants';
import { AppStep } from '../types';
import type { CaptureFlow } from './useCaptureFlow';

export const DUPLICATE_UPC_PREFIX = 'DUPLICATE_UPC:';

export type UpcModalMode = 'manual' | 'confirm' | 'edit';
export type UpcReadSource = 'native' | 'ai' | 'manual';
export interface UpcCandidates {
  nativeCode?: string;
  aiCode?: string;
}

export interface UpcModalState {
  isOpen: boolean;
  mode: UpcModalMode;
  readSource: UpcReadSource | null;
  candidates: UpcCandidates | null;
  input: string;
  error: string | null;
  allowInvalidCheckDigit: boolean;
  isChecking: boolean;
}

export interface UpcScan {
  modal: UpcModalState;
  /** UPC ya publicado que disparó el aviso de duplicado, o null. */
  duplicateUpc: string | null;
  captureUpc: (image: string) => Promise<void>;
  openModal: (mode: UpcModalMode, initialCode?: string, source?: UpcReadSource | null, candidates?: UpcCandidates | null) => void;
  closeModal: () => void;
  setInput: (value: string) => void;
  chooseCandidate: (source: 'native' | 'ai') => void;
  setAllowInvalidCheckDigit: (allow: boolean) => void;
  submitModal: () => Promise<void>;
  /** Interrumpe la lectura automática y abre la captura manual. */
  switchToManual: () => void;
  /** Cierra el aviso de duplicado y deja el escáner listo para el siguiente producto. */
  scanAnother: () => void;
}

const CLOSED_MODAL: UpcModalState = {
  isOpen: false,
  mode: 'manual',
  readSource: null,
  candidates: null,
  input: '',
  error: null,
  allowInvalidCheckDigit: false,
  isChecking: false,
};

export function useUpcScan(flow: CaptureFlow): UpcScan {
  const { state, setState, setProcessingMessage, abortRef, restartCamera, setPhotoSlot } = flow;
  const [modal, setModal] = useState<UpcModalState>(CLOSED_MODAL);
  const patchModal = (patch: Partial<UpcModalState>) => setModal(prev => ({ ...prev, ...patch }));

  const duplicateUpc = state.error?.startsWith(DUPLICATE_UPC_PREFIX) ? state.error.slice(DUPLICATE_UPC_PREFIX.length) : null;

  const abortCurrent = () => {
    try {
      abortRef.current?.abort();
    } catch {
      /* ya estaba cancelado */
    }
  };

  /** Avanza al paso de fotos con el UPC confirmado. */
  const acceptUpc = (code: string) => {
    setState(prev => ({ ...prev, upcCode: code, step: AppStep.PRODUCT_PHOTO, isProcessing: false, error: null }));
  };

  const showDuplicate = (code: string) => {
    setState(prev => ({ ...prev, error: DUPLICATE_UPC_PREFIX + code, isProcessing: false }));
  };

  const openModal: UpcScan['openModal'] = (mode, initialCode = '', source = null, candidates = null) => {
    setModal({ ...CLOSED_MODAL, isOpen: true, mode, readSource: source, candidates, input: initialCode });
  };

  const closeModal = () => {
    patchModal({ isOpen: false });
    restartCamera();
  };

  const captureUpc = async (image: string) => {
    abortCurrent();
    const controller = new AbortController();
    abortRef.current = controller;

    setProcessingMessage('VERIFICANDO CÓDIGO (BARRAS + IA)...');
    setState(prev => ({ ...prev, isProcessing: true, error: null, upcImage: image }));
    const timeoutId = setTimeout(() => controller.abort(new Error('TIMEOUT')), UPC_SCAN_TIMEOUT_MS);

    try {
      const compressed = await compressImage(image, 1600, 0.92);
      const [nativeResult, aiResult] = await Promise.allSettled([
        detectBarcodeNatively(image),
        geminiService.extractUPC(
          compressed,
          (attempt, delayMs) => setProcessingMessage(`REINTENTANDO LECTURA (${attempt}/2) EN ${Math.round(delayMs / 1000)}s...`),
          controller.signal,
        ),
      ]);
      clearTimeout(timeoutId);

      const nativeCode =
        nativeResult.status === 'fulfilled' && nativeResult.value?.code
          ? validateBarcodeCode(nativeResult.value.code).cleanCode
          : '';
      const aiCode = aiResult.status === 'fulfilled' && aiResult.value ? validateBarcodeCode(aiResult.value).cleanCode : '';

      if (!nativeCode && !aiCode) {
        if (aiResult.status === 'rejected') throw aiResult.reason;
        throw new Error('No se detectó el código UPC. Intenta de nuevo o digítalo.');
      }

      const nativeCheck = nativeCode ? validateBarcodeCode(nativeCode) : null;
      const aiCheck = aiCode ? validateBarcodeCode(aiCode) : null;

      // Confirmación automática: barras e IA coinciden, o solo uno leyó con dígito verificador válido
      const bothAgree = Boolean(nativeCode && aiCode && nativeCode === aiCode && nativeCheck?.status !== 'invalid_check_digit');
      const nativeOnlyValid = Boolean(nativeCode && !aiCode && nativeCheck?.status === 'valid');
      const aiOnlyValid = Boolean(!nativeCode && aiCode && aiCheck?.status === 'valid');

      if (bothAgree || nativeOnlyValid || aiOnlyValid) {
        const confirmedCode = nativeCode || aiCode;
        setProcessingMessage('VALIDANDO UPC CON BASE DE DATOS...');
        if (await isUpcRegistered(confirmedCode, controller.signal)) {
          showDuplicate(confirmedCode);
          return;
        }
        acceptUpc(confirmedCode);
        return;
      }

      // Lecturas distintas o sin dígito verificador válido: confirmación rápida del operador
      setState(prev => ({ ...prev, isProcessing: false }));
      const preferredCode = (nativeCheck?.status === 'valid' ? nativeCode : '') || nativeCode || aiCode;
      const preferredSource: UpcReadSource = preferredCode === nativeCode && nativeCode ? 'native' : 'ai';
      const mismatch = nativeCode && aiCode && nativeCode !== aiCode ? { nativeCode, aiCode } : null;
      openModal('confirm', preferredCode, preferredSource, mismatch);
    } catch (error) {
      clearTimeout(timeoutId);
      if (controller.signal.aborted) {
        const reason = controller.signal.reason as Error | undefined;
        const timedOut =
          (error as Error)?.name === 'AbortError' || (error as Error)?.message === 'TIMEOUT' || reason?.message === 'TIMEOUT';
        if (timedOut) {
          setState(prev => ({
            ...prev,
            error: `La lectura del código tomó más de ${UPC_SCAN_TIMEOUT_MS / 1000}s. Puedes escribir el código manualmente o reintentar con mejor luz.`,
            isProcessing: false,
          }));
        }
        return;
      }
      setState(prev => ({ ...prev, error: getErrorMessage(error, 'Error al leer el código.'), isProcessing: false }));
    }
  };

  const submitModal = async () => {
    const validation = validateBarcodeCode(modal.input);
    const code = validation.cleanCode;

    if (validation.status === 'invalid_empty') {
      patchModal({ error: 'Por favor ingresa un código UPC válido (al menos 3 dígitos).' });
      return;
    }
    if (validation.status === 'invalid_check_digit' && !modal.allowInvalidCheckDigit) {
      patchModal({
        error: `${validation.message} Corrige el número o marca la casilla si estás seguro de que la etiqueta es así.`,
      });
      return;
    }

    abortCurrent();
    // Editando sin cambios: solo se cierra
    if (modal.mode === 'edit' && code === state.upcCode) {
      patchModal({ isOpen: false });
      return;
    }

    patchModal({ isChecking: true, error: null });
    try {
      const exists = await isUpcRegistered(code);
      setModal(CLOSED_MODAL);
      if (exists) showDuplicate(code);
      else acceptUpc(code);
    } catch (error) {
      patchModal({ isChecking: false, error: getErrorMessage(error, 'Error al validar el código UPC.') });
    }
  };

  const chooseCandidate = (source: 'native' | 'ai') => {
    const code = (source === 'native' ? modal.candidates?.nativeCode : modal.candidates?.aiCode) || '';
    patchModal({ input: code, readSource: source, error: null });
  };

  const switchToManual = () => {
    abortCurrent();
    setState(prev => ({ ...prev, isProcessing: false }));
    openModal('manual', '', 'manual');
  };

  const scanAnother = () => {
    abortCurrent();
    setState(prev => ({ ...prev, error: null, step: AppStep.SCAN_UPC, upcImage: null, upcCode: null, isProcessing: false }));
    setPhotoSlot(1);
    restartCamera();
  };

  return {
    modal,
    duplicateUpc,
    captureUpc,
    openModal,
    closeModal,
    setInput: (value: string) => patchModal({ input: value, error: null, allowInvalidCheckDigit: false }),
    chooseCandidate,
    setAllowInvalidCheckDigit: (allow: boolean) => patchModal({ allowInvalidCheckDigit: allow }),
    submitModal,
    switchToManual,
    scanAnother,
  };
}
