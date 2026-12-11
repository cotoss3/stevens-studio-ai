/**
 * useProcessingTimer.ts
 * ---------------------
 * Segundos transcurridos desde que empezó un proceso (isActive = true).
 * Vuelve a 0 cuando termina. Lo usa la pantalla de espera para avanzar las
 * etapas y mostrar opciones de contingencia pasado cierto tiempo.
 */
import { useEffect, useState } from 'react';

export function useProcessingTimer(isActive: boolean): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isActive) {
      setElapsed(0);
      return;
    }
    const startedAt = Date.now();
    const interval = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(interval);
  }, [isActive]);

  return elapsed;
}
