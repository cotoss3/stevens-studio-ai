/**
 * reportsService.ts
 * -----------------
 * Reporte de actividad del panel admin: cuántas fotos tomó cada colaborador
 * en un rango de fechas opcional (formato AAAA-MM-DD).
 */
import { apiGet } from './apiClient';
import type { ReportRow } from '../types';

export function fetchPhotosByUser(startDate: string, endDate: string): Promise<ReportRow[]> {
  return apiGet<ReportRow[]>('/api/admin/reports', { startDate, endDate });
}
