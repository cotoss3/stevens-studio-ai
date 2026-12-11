/**
 * useAdminStatus.ts
 * -----------------
 * Estado compartido por todas las secciones del panel admin: indicador de
 * "cargando" y los avisos de éxito/error que se muestran arriba.
 *
 * runAction envuelve cualquier acción async: limpia avisos, marca cargando,
 * muestra el mensaje de error si falla y devuelve si terminó bien.
 */
import { useCallback, useState } from 'react';
import { getErrorMessage } from '../utils/errors';

export interface AdminStatus {
  isLoading: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  setErrorMsg: (message: string | null) => void;
  setSuccessMsg: (message: string | null) => void;
  /** Ejecuta la acción con indicador de carga; devuelve true si no lanzó error. */
  runAction: (action: () => Promise<void>, fallbackError: string) => Promise<boolean>;
}

export function useAdminStatus(): AdminStatus {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const runAction = useCallback(async (action: () => Promise<void>, fallbackError: string) => {
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await action();
      return true;
    } catch (error) {
      setErrorMsg(getErrorMessage(error, fallbackError));
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { isLoading, errorMsg, successMsg, setErrorMsg, setSuccessMsg, runAction };
}
