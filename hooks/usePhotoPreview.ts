/**
 * usePhotoPreview.ts
 * ------------------
 * Modal de vista previa del catálogo: qué producto se ve, cuál de sus fotos
 * (_1, _2, _3) y navegación anterior/siguiente. Con el modal abierto,
 * Esc cierra, las flechas navegan y se bloquea el scroll de la página.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Product } from '../types';

export type PreviewSlot = 1 | 2 | 3;

export interface PhotoPreviewState {
  product: Product | null;
  list: Product[];
  index: number | null;
  slot: PreviewSlot;
  setSlot: (slot: PreviewSlot) => void;
  open: (list: Product[], product: Product) => void;
  close: () => void;
  showPrev: () => void;
  showNext: () => void;
}

export function usePhotoPreview(): PhotoPreviewState {
  const [list, setList] = useState<Product[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const [slot, setSlot] = useState<PreviewSlot>(1);

  const open = (products: Product[], product: Product) => {
    const position = products.findIndex(p => p.$id === product.$id);
    setList(products);
    setIndex(position >= 0 ? position : 0);
    setSlot(1);
  };

  const close = useCallback(() => {
    setIndex(null);
    setSlot(1);
  }, []);

  const move = useCallback(
    (delta: number) => {
      setIndex(i => (i === null || list.length === 0 ? i : (i + delta + list.length) % list.length));
      setSlot(1);
    },
    [list.length],
  );
  const showPrev = useCallback(() => move(-1), [move]);
  const showNext = useCallback(() => move(1), [move]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, close, showPrev, showNext]);

  const product = index !== null ? (list[index] ?? null) : null;
  return { product, list, index, slot, setSlot, open, close, showPrev, showNext };
}
