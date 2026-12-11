/**
 * usePublishedCount.ts
 * --------------------
 * Total de productos publicados (inventario de UPCs + fotos nuevas) para el
 * encabezado del panel y la sección Inventario. Se carga con reload() (el panel
 * lo llama al abrir cada sección).
 */
import { useCallback, useState } from 'react';
import { fetchPublishedCount, type PublishedCount } from '../services/upcInventoryService';
import { getErrorMessage } from '../utils/errors';

export interface PublishedCountState {
  count: number | null;
  breakdown: PublishedCount['breakdown'];
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

export function usePublishedCount(): PublishedCountState {
  const [count, setCount] = useState<number | null>(null);
  const [breakdown, setBreakdown] = useState<PublishedCount['breakdown']>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchPublishedCount();
      setCount(result.count);
      if (result.breakdown) setBreakdown(result.breakdown);
    } catch (err) {
      setCount(null);
      setError(getErrorMessage(err, 'No se pudo obtener el total.'));
      console.error('[upcs-count]', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { count, breakdown, isLoading, error, reload };
}
