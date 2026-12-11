/**
 * productExport.ts
 * ----------------
 * Descargas de fotos y fichas de producto:
 *  - downloadCapturedPhotos: fotos que el operador acaba de crear (paso de revisión).
 *  - downloadProduct: un producto del catálogo (ZIP si tiene varias fotos).
 *  - downloadProductsZip: varios productos en un ZIP con productos.csv y productos.txt.
 *
 * Con más de una foto siempre se arma un ZIP, porque los navegadores (sobre todo
 * en móvil) bloquean varias descargas seguidas. Nombres: UPC_1.jpg, UPC_2.jpg, UPC_3.jpg.
 */
import { createZip, uniqueName } from './zipUtils';
import type { ZipEntry } from './zipUtils';
import { getProductPhotoUrls } from './photoSlots';
import { downloadBlob, downloadUrl, fetchBytes, imageExtension } from '../utils/download';
import type { Product } from '../types';

/** Fila de las fichas productos.csv / productos.txt. */
interface ExportRow {
  upc: string;
  title: string;
  description: string;
  fileNames: string[];
  userName: string;
  createdAt: string;
}

const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;

/** Arma productos.csv (con BOM para Excel) y productos.txt con la ficha de cada producto. */
function buildExportFiles(rows: ExportRow[]): ZipEntry[] {
  const header = '﻿"UPC","Título","Descripción","Archivo Foto 1","Archivo Foto 2","Archivo Foto 3","Usuario","Fecha"\r\n';
  const csvRows = rows
    .map(row =>
      [
        row.upc,
        row.title,
        row.description,
        row.fileNames[0] || '',
        row.fileNames[1] || '',
        row.fileNames[2] || '',
        row.userName,
        row.createdAt,
      ]
        .map(escapeCsv)
        .join(','),
    )
    .join('\r\n');

  const txt = rows
    .map(row =>
      [
        `UPC: ${row.upc}`,
        `Título: ${row.title || '(Sin título)'}`,
        `Descripción: ${row.description || '(Sin descripción)'}`,
        `Fotos: ${row.fileNames.filter(Boolean).join(', ')}`,
        `Usuario: ${row.userName}`,
        `Fecha: ${row.createdAt}`,
      ].join('\r\n'),
    )
    .join('\r\n----------------------------------------\r\n');

  const encoder = new TextEncoder();
  const now = new Date();
  return [
    { name: 'productos.csv', data: encoder.encode(header + csvRows), date: now },
    { name: 'productos.txt', data: encoder.encode('﻿' + txt), date: now },
  ];
}

function toExportRow(product: Product, fileNames: string[]): ExportRow {
  return {
    upc: product.upc || '',
    title: product.title || '',
    description: product.description || '',
    fileNames,
    userName: product.userName || 'Anónimo',
    createdAt: product.createdAt ? new Date(product.createdAt).toLocaleString() : '',
  };
}

/**
 * Agrega al ZIP las fotos de un producto con el número de su columna (_1, _2, _3).
 * La foto 1 es obligatoria (si falla, lanza); las demás se omiten si fallan.
 */
async function addProductPhotos(product: Product, entries: ZipEntry[], used: Set<string>): Promise<string[]> {
  const upc = product.upc || 'sin-upc';
  const date = product.createdAt ? new Date(product.createdAt) : new Date();
  const slots = [product.imageUrl, product.imageUrl2, product.imageUrl3];
  const fileNames: string[] = [];

  for (let i = 0; i < slots.length; i++) {
    const url = slots[i];
    if (!url) continue;
    try {
      const data = await fetchBytes(url);
      const name = uniqueName(`${upc}_${i + 1}.${imageExtension(url)}`, used);
      entries.push({ name, data, date });
      fileNames[i] = name;
    } catch (error) {
      if (i === 0) throw error;
      console.warn(`[zip] Error al descargar foto ${i + 1} de ${upc}:`, error);
    }
  }
  return fileNames;
}

/** Descarga las fotos recién creadas por el operador (data URLs). */
export async function downloadCapturedPhotos(photos: string[], upc: string): Promise<void> {
  if (photos.length === 0) return;
  try {
    if (photos.length === 1) {
      const blob = await (await fetch(photos[0])).blob();
      downloadBlob(blob, `${upc}_1.jpg`);
      return;
    }
    const entries: ZipEntry[] = [];
    for (let i = 0; i < photos.length; i++) {
      entries.push({ name: `${upc}_${i + 1}.jpg`, data: await fetchBytes(photos[i]), date: new Date() });
    }
    downloadBlob(createZip(entries), `${upc}_fotos.zip`);
  } catch (error) {
    // Respaldo: descargas directas espaciadas para que el navegador no las bloquee
    console.warn('Fallback de descarga directa:', error);
    photos.forEach((photo, index) => {
      setTimeout(() => downloadUrl(photo, `${upc}_${index + 1}.jpg`), index * 600);
    });
  }
}

/** Descarga un producto del catálogo: JPG directo si tiene una foto, ZIP con ficha si tiene varias. */
export async function downloadProduct(product: Product): Promise<void> {
  const upc = product.upc || 'foto';
  try {
    if (getProductPhotoUrls(product).length > 1) {
      const entries: ZipEntry[] = [];
      const used = new Set<string>();
      const fileNames = await addProductPhotos(product, entries, used);
      entries.unshift(...buildExportFiles([toExportRow(product, fileNames)]));
      downloadBlob(createZip(entries), `${upc}_fotos.zip`);
      return;
    }
    const blob = await (await fetch(product.imageUrl)).blob();
    downloadBlob(blob, `${upc}_1.jpg`, 2000);
  } catch (error) {
    console.warn('Error descargando foto individual:', error);
    window.open(product.imageUrl, '_blank');
  }
}

export interface ZipResult {
  productCount: number;
  /** UPCs (o ids) cuya foto principal no se pudo descargar. */
  failed: string[];
}

/** Descarga varios productos en un solo ZIP con productos.csv y productos.txt al inicio. */
export async function downloadProductsZip(
  products: Product[],
  zipLabel: string,
  onProgress: (message: string) => void = () => {},
): Promise<ZipResult> {
  const entries: ZipEntry[] = [];
  const used = new Set<string>();
  const rows: ExportRow[] = [];
  const failed: string[] = [];

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    onProgress(`Descargando ${i + 1} de ${products.length}...`);
    try {
      const fileNames = await addProductPhotos(product, entries, used);
      rows.push(toExportRow(product, fileNames));
    } catch {
      failed.push(product.upc || product.$id);
    }
  }

  if (entries.length === 0) throw new Error('No se pudo descargar ninguna foto.');

  const sheets = buildExportFiles(rows).map(entry => ({ ...entry, name: uniqueName(entry.name, used) }));
  entries.unshift(...sheets);

  onProgress('Comprimiendo ZIP...');
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(createZip(entries), `fotos-${zipLabel}-${stamp}.zip`, 2000);
  return { productCount: rows.length, failed };
}
