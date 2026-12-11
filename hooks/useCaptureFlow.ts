/**
 * useCaptureFlow.ts
 * -----------------
 * Núcleo del flujo de catalogación del operador: el producto en curso
 * (AppState), el paso actual y las acciones comunes a todos los pasos.
 *
 *  - Navegación entre pasos y reinicio para el siguiente producto.
 *  - Mensaje de la pantalla de espera y cancelación del proceso en curso.
 *  - cameraKey: al cambiarlo se vuelve a montar la cámara (reinicia el stream).
 *  - Guardado en Supabase y descarga local de las fotos.
 *
 * La lectura del UPC vive en useUpcScan y la foto de estudio en
 * useProductPhotoCapture; ambos reciben este objeto para actualizar el estado.
 */
import { useCallback, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { saveProduct } from '../services/productService';
import { downloadCapturedPhotos } from '../services/productExport';
import { getOrderedPhotos } from '../services/photoSlots';
import { getErrorMessage } from '../utils/errors';
import { AppStep, type AppState, type PhotoSlot, type User } from '../types';

const INITIAL_STATE: AppState = {
  step: AppStep.SCAN_UPC,
  upcCode: null,
  upcImage: null,
  productImage: null,
  productImage2: null,
  measurementImage: null,
  audioBase64: null,
  transcription: null,
  productTitle: null,
  productDescription: null,
  isProcessing: false,
  error: null,
};

export type UploadStatus = 'idle' | 'uploading' | 'success';

export interface CaptureFlow {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  /** Fotos en el orden en que se guardan (_1, _2, _3); la de medidas siempre al final. */
  orderedPhotos: string[];
  processingMessage: string;
  setProcessingMessage: (message: string) => void;
  uploadStatus: UploadStatus;
  cameraKey: number;
  restartCamera: () => void;
  /** Hueco de foto activo en el paso de fotos. */
  photoSlot: PhotoSlot;
  setPhotoSlot: (slot: PhotoSlot) => void;
  /** Foto original (sin procesar) de cada hueco, para reintentar la IA o usarla directa. */
  rawPhotos: Record<PhotoSlot, string | null>;
  setRawPhoto: (slot: PhotoSlot, image: string | null) => void;
  /** Permite cancelar lo que esté en curso (lectura de UPC); lo registra useUpcScan. */
  abortRef: MutableRefObject<AbortController | null>;
  goToStep: (step: AppStep) => void;
  /** Vuelve al escáner descartando el UPC leído. */
  backToScan: () => void;
  clearError: () => void;
  cancelProcessing: () => void;
  /** Quita una foto del hueco indicado (la Foto 1 arrastra la foto con medidas). */
  removePhoto: (slot: PhotoSlot) => void;
  reset: () => void;
  /** Guarda el producto a nombre del usuario indicado. */
  save: (user: User | null) => Promise<void>;
  download: () => Promise<void>;
}

export function useCaptureFlow(): CaptureFlow {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [processingMessage, setProcessingMessage] = useState('');
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const [cameraKey, setCameraKey] = useState(0);
  const [photoSlot, setPhotoSlot] = useState<PhotoSlot>(1);
  const [rawPhotos, setRawPhotos] = useState<Record<PhotoSlot, string | null>>({ 1: null, 2: null });
  const abortRef = useRef<AbortController | null>(null);

  const orderedPhotos = getOrderedPhotos(state);
  const restartCamera = useCallback(() => setCameraKey(k => k + 1), []);

  const abortCurrent = useCallback(() => {
    try {
      abortRef.current?.abort();
    } catch {
      /* ya estaba cancelado */
    }
  }, []);

  const setRawPhoto = useCallback(
    (slot: PhotoSlot, image: string | null) => setRawPhotos(prev => ({ ...prev, [slot]: image })),
    [],
  );

  const goToStep = useCallback((step: AppStep) => setState(prev => ({ ...prev, step })), []);

  const backToScan = () => {
    setState(prev => ({ ...prev, step: AppStep.SCAN_UPC, upcCode: null, upcImage: null }));
    restartCamera();
  };

  const clearError = () => {
    setState(prev => ({ ...prev, error: null }));
    restartCamera();
  };

  const cancelProcessing = () => {
    abortCurrent();
    setState(prev => ({ ...prev, isProcessing: false, error: null }));
    restartCamera();
  };

  const removePhoto = (slot: PhotoSlot) => {
    setState(prev => (slot === 1 ? { ...prev, productImage: null, measurementImage: null } : { ...prev, productImage2: null }));
    restartCamera();
  };

  const reset = useCallback(() => {
    abortCurrent();
    setState(INITIAL_STATE);
    setPhotoSlot(1);
    setRawPhotos({ 1: null, 2: null });
    setUploadStatus('idle');
    setProcessingMessage('');
    restartCamera();
  }, [abortCurrent, restartCamera]);

  const save = async (user: User | null) => {
    if (!state.productImage || !state.upcCode) return;
    setUploadStatus('uploading');
    setState(prev => ({ ...prev, isProcessing: true, error: null }));
    try {
      await saveProduct(
        {
          upc: state.upcCode,
          photos: orderedPhotos,
          title: state.productTitle,
          description: state.productDescription,
          transcription: state.transcription,
        },
        user,
        setProcessingMessage,
      );
      setUploadStatus('success');
      setState(prev => ({ ...prev, isProcessing: false }));
    } catch (error) {
      console.error('Supabase save error:', error);
      setState(prev => ({
        ...prev,
        error: 'Error al guardar en Supabase: ' + getErrorMessage(error, String(error)),
        isProcessing: false,
      }));
      setUploadStatus('idle');
    }
  };

  const download = async () => {
    if (state.upcCode) await downloadCapturedPhotos(orderedPhotos, state.upcCode);
  };

  return {
    state,
    setState,
    orderedPhotos,
    processingMessage,
    setProcessingMessage,
    uploadStatus,
    cameraKey,
    restartCamera,
    photoSlot,
    setPhotoSlot,
    rawPhotos,
    setRawPhoto,
    abortRef,
    goToStep,
    backToScan,
    clearError,
    cancelProcessing,
    removePhoto,
    reset,
    save,
    download,
  };
}
