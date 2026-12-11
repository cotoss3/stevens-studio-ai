/**
 * useReports.ts
 * -------------
 * Datos de la sección Reportes: fotos por colaborador en un rango de fechas.
 * Recarga sola cuando la sección está activa o cambia el rango (antes se
 * recargaba con un setTimeout que a veces usaba el rango anterior).
 */
import { useCallback, useEffect, useState } from 'react';
import { fetchPhotosByUser } from '../services/reportsService';
import type { AdminStatus } from './useAdminStatus';
import type { ReportRow } from '../types';

export interface DateRange {
  start: string;
  end: string;
}

export interface ReportsState {
  rows: ReportRow[];
  dateRange: DateRange;
  setDateRange: (range: DateRange) => void;
  reload: () => Promise<void>;
}

export function useReports(status: AdminStatus, isActive: boolean): ReportsState {
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>({ start: '', end: '' });
  const { runAction } = status;

  const reload = useCallback(async () => {
    await runAction(async () => {
      setRows(await fetchPhotosByUser(dateRange.start, dateRange.end));
    }, 'Error al cargar datos administrativos.');
  }, [runAction, dateRange.start, dateRange.end]);

  useEffect(() => {
    if (isActive) void reload();
  }, [isActive, reload]);

  return { rows, dateRange, setDateRange, reload };
}
