/**
 * useFullscreenPhoto.ts
 * ---------------------
 * Estado del visor a pantalla completa (FullscreenPhotoModal) del flujo de
 * captura: qué foto se muestra, con qué título y nombre de descarga, y si
 * debe ofrecer los botones de aprobar / volver a tomar.
 */
import { useState } from 'react';

export interface FullscreenPhoto {
  url: string;
  upc?: string | null;
  title?: string | null;
  /** Muestra los botones "Aprobar" y "Volver a tomar". */
  showApproval?: boolean;
  /** Nombre del archivo al descargar desde el visor. */
  fileName?: string;
}

export interface FullscreenPhotoState {
  photo: FullscreenPhoto | null;
  isOpen: boolean;
  open: (photo: FullscreenPhoto) => void;
  close: () => void;
}

export function useFullscreenPhoto(): FullscreenPhotoState {
  const [photo, setPhoto] = useState<FullscreenPhoto | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  return {
    photo,
    isOpen,
    open: (next: FullscreenPhoto) => {
      setPhoto(next);
      setIsOpen(true);
    },
    close: () => setIsOpen(false),
  };
}
