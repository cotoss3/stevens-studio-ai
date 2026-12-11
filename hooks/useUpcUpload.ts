/**
 * useUpcUpload.ts
 * ---------------
 * Carga masiva de UPCs al inventario (sección Inventario UPCs).
 * El admin elige un archivo CSV/TXT o pega texto; se extraen los códigos únicos
 * y se envían en lotes de UPC_UPLOAD_BATCH_SIZE con barra de progreso.
 * La carga se puede detener entre lotes; lo ya enviado queda guardado.
 */
import { useRef, useState } from 'react';
import { uploadUpcBatch } from '../services/upcInventoryService';
import { extractUniqueUpcs } from '../utils/upcText';
import { getErrorMessage } from '../utils/errors';
import { NUMBER_LOCALE, UPC_UPLOAD_BATCH_SIZE } from '../constants';
import type { AdminStatus } from './useAdminStatus';
import type { UpcUploadProgress } from '../types';

export interface UpcUploadState {
  progress: UpcUploadProgress | null;
  pastedText: string;
  setPastedText: (text: string) => void;
  selectedFile: File | null;
  /** Resumen del archivo elegido (nombre y cantidad de códigos únicos). */
  fileSummary: { fileName: string; count: number } | null;
  /** Cambia cada vez que hay que vaciar el <input type="file"> (se usa como key). */
  fileInputKey: number;
  selectFile: (file: File | null) => Promise<void>;
  start: () => Promise<void>;
  requestCancel: () => void;
  dismissProgress: () => void;
}

const fmt = (n: number) => n.toLocaleString(NUMBER_LOCALE);

export function useUpcUpload(status: AdminStatus, onUploaded: () => void): UpcUploadState {
  const [progress, setProgress] = useState<UpcUploadProgress | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileSummary, setFileSummary] = useState<UpcUploadState['fileSummary']>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const cancelRequested = useRef(false);
  const { runAction, setSuccessMsg } = status;

  const updateProgress = (patch: Partial<UpcUploadProgress>) => setProgress(prev => (prev ? { ...prev, ...patch } : prev));

  const selectFile = async (file: File | null) => {
    setSelectedFile(file);
    if (!file) {
      setFileSummary(null);
      return;
    }
    try {
      setFileSummary({ fileName: file.name, count: extractUniqueUpcs(await file.text()).length });
    } catch {
      setFileSummary(null);
    }
  };

  const readSource = async (): Promise<string | null> => {
    if (!selectedFile) return pastedText;
    try {
      return await selectedFile.text();
    } catch {
      alert('Error al leer el archivo seleccionado.');
      return null;
    }
  };

  const sendBatches = async (upcs: string[]) => {
    const totalBatches = Math.ceil(upcs.length / UPC_UPLOAD_BATCH_SIZE);
    setProgress({
      isActive: true,
      current: 0,
      total: upcs.length,
      percentage: 0,
      currentBatch: 1,
      totalBatches,
      statusText: `Iniciando carga de ${fmt(upcs.length)} códigos...`,
      isComplete: false,
      error: null,
    });

    for (let b = 0; b < totalBatches; b++) {
      const start = b * UPC_UPLOAD_BATCH_SIZE;
      if (cancelRequested.current) {
        throw new Error(`Carga detenida por el usuario. Se guardaron ${fmt(start)} de ${fmt(upcs.length)} códigos.`);
      }
      const end = Math.min(start + UPC_UPLOAD_BATCH_SIZE, upcs.length);
      const batchNum = b + 1;
      updateProgress({
        currentBatch: batchNum,
        statusText: `Guardando lote ${batchNum} de ${totalBatches} (${fmt(start + 1)} al ${fmt(end)})...`,
      });

      try {
        await uploadUpcBatch(upcs.slice(start, end));
      } catch (error) {
        throw new Error(getErrorMessage(error, `Error al procesar lote ${batchNum}`));
      }

      const percentage = Math.round((end / upcs.length) * 100);
      updateProgress({
        current: end,
        percentage,
        statusText:
          batchNum === totalBatches
            ? '¡Todos los lotes procesados exitosamente!'
            : `Lote ${batchNum} de ${totalBatches} completado (${percentage}%)`,
      });
    }
  };

  const start = async () => {
    const rawText = await readSource();
    if (rawText === null) return;

    const upcs = extractUniqueUpcs(rawText);
    if (upcs.length === 0) {
      alert(
        'No se encontraron códigos UPC válidos para subir. Selecciona un archivo CSV/TXT o pega los códigos en el campo de texto.',
      );
      return;
    }
    if (
      !confirm(
        `¿Deseas iniciar la carga de ${fmt(upcs.length)} códigos únicos al inventario?\n\n` +
          'Se procesará en lotes con barra de progreso en tiempo real.',
      )
    ) {
      return;
    }

    cancelRequested.current = false;
    const ok = await runAction(async () => {
      try {
        await sendBatches(upcs);
      } catch (error) {
        const message = getErrorMessage(error, 'Error durante la carga');
        updateProgress({ isActive: false, error: message, statusText: message });
        throw error;
      }
    }, 'Error al subir códigos al inventario.');

    onUploaded();
    if (!ok) return;

    updateProgress({
      isActive: false,
      isComplete: true,
      current: upcs.length,
      percentage: 100,
      statusText: `¡Éxito! Se procesaron ${fmt(upcs.length)} códigos correctamente.`,
    });
    setSuccessMsg(`Se procesaron ${fmt(upcs.length)} códigos correctamente.`);
    setPastedText('');
    setSelectedFile(null);
    setFileSummary(null);
    setFileInputKey(k => k + 1);
  };

  const requestCancel = () => {
    if (confirm('¿Seguro que deseas detener la carga? Los códigos ya procesados quedarán guardados en el inventario.')) {
      cancelRequested.current = true;
    }
  };

  return {
    progress,
    pastedText,
    setPastedText,
    selectedFile,
    fileSummary,
    fileInputKey,
    selectFile,
    start,
    requestCancel,
    dismissProgress: () => setProgress(null),
  };
}
