/**
 * types.ts
 * --------
 * Tipos compartidos por toda la app (frontend).
 *
 *  - Sesión: User y AppView (qué pantalla principal se muestra).
 *  - Flujo de captura del operador: AppStep, AppState y PhotoSlot.
 *  - Panel de administración: Product (foto del catálogo), ProductsPage,
 *    AdminUser, ReportRow y UpcUploadProgress.
 *
 * Los nombres de campos de Product y AdminUser siguen lo que devuelven los
 * endpoints /api/admin/* (server.ts y api/index.ts).
 */

// ── Sesión ────────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

/** Pantalla principal: inicio de sesión, escáner del operador o panel de administración. */
export type AppView = 'login' | 'scanner' | 'dashboard';

// ── Flujo de captura (operador) ───────────────────────────────────────────────

/** Pasos del flujo de catalogación de un producto, en orden. */
export enum AppStep {
  SCAN_UPC = 'SCAN_UPC',
  PRODUCT_PHOTO = 'PRODUCT_PHOTO',
  RECORD_AUDIO = 'RECORD_AUDIO',
  REVIEW = 'REVIEW',
}

/** Estado del producto que el operador está catalogando. */
export interface AppState {
  step: AppStep;
  upcCode: string | null;
  upcImage: string | null;
  productImage: string | null;
  productImage2: string | null;
  measurementImage: string | null;
  audioBase64: string | null;
  transcription: string | null;
  productTitle: string | null;
  productDescription: string | null;
  isProcessing: boolean;
  error: string | null;
}

/** Hueco de foto que el operador captura con la cámara (la foto con medidas no usa cámara). */
export type PhotoSlot = 1 | 2;

// ── Panel de administración ───────────────────────────────────────────────────

export type AdminSection = 'reports' | 'users' | 'photos' | 'upcs' | 'config';

/** Producto publicado tal como lo devuelve /api/admin/products. */
export interface Product {
  $id: string;
  upc: string;
  imageUrl: string;
  fileId: string;
  imageUrl2?: string | null;
  fileId2?: string | null;
  imageUrl3?: string | null;
  fileId3?: string | null;
  userName?: string;
  createdAt?: string;
  title?: string | null;
  description?: string | null;
  transcription?: string | null;
}

/** Página del catálogo devuelta por /api/admin/products. */
export interface ProductsPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Colaborador tal como lo devuelve /api/admin/users. */
export interface AdminUser {
  $id: string;
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}

/** Fila del reporte de fotos por colaborador (/api/admin/reports). */
export interface ReportRow {
  name: string;
  count: number;
  userId?: string;
}

/** Progreso de la carga masiva de UPCs al inventario. */
export interface UpcUploadProgress {
  isActive: boolean;
  current: number;
  total: number;
  percentage: number;
  currentBatch: number;
  totalBatches: number;
  statusText: string;
  isComplete: boolean;
  error: string | null;
}
