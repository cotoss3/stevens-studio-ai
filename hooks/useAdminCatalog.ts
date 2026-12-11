/**
 * useAdminCatalog.ts
 * ------------------
 * Estado y acciones de la sección Catálogo de Fotos:
 *  - paginación en el servidor (CATALOG_PAGE_SIZE por página) y filtro por fechas;
 *  - selección persistente entre páginas (Map por id) y "seleccionar todo";
 *  - descargas ZIP (selección o catálogo completo) y borrado masivo.
 *
 * onCatalogChanged avisa al panel cuando se borran productos, para refrescar
 * el total de publicados.
 */
import { useCallback, useEffect, useState } from 'react';
import { deleteProducts, fetchAllProducts, fetchProductsPage, type DateFilter } from '../services/productService';
import { downloadProductsZip } from '../services/productExport';
import { CATALOG_PAGE_SIZE, NUMBER_LOCALE } from '../constants';
import { getErrorMessage } from '../utils/errors';
import type { AdminStatus } from './useAdminStatus';
import type { Product } from '../types';

export type GridSize = 'small' | 'medium' | 'large';

export interface AdminCatalogState {
  photos: Product[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  /** Índices (base 0) del primer y último producto mostrados, para "Mostrando X–Y de Z". */
  rangeStart: number;
  rangeEnd: number;
  goToPage: (page: number) => void;
  filter: DateFilter;
  setFilter: (filter: DateFilter) => void;
  gridSize: GridSize;
  setGridSize: (size: GridSize) => void;
  selected: Map<string, Product>;
  selectedOnPage: number;
  isPageFullySelected: boolean;
  isPagePartiallySelected: boolean;
  isAllSelected: boolean;
  toggle: (product: Product) => void;
  togglePage: () => void;
  toggleAll: () => Promise<void>;
  clearSelection: () => void;
  zipProgress: string | null;
  downloadSelected: () => Promise<void>;
  downloadAll: () => Promise<void>;
  deleteSelected: () => Promise<void>;
  reload: () => Promise<void>;
}

export function useAdminCatalog(status: AdminStatus, isActive: boolean, onCatalogChanged: () => void): AdminCatalogState {
  const [photos, setPhotos] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilterState] = useState<DateFilter>({ startDate: '', endDate: '' });
  const [gridSize, setGridSize] = useState<GridSize>('medium');
  const [selected, setSelected] = useState<Map<string, Product>>(new Map());
  const [zipProgress, setZipProgress] = useState<string | null>(null);
  const { runAction, setSuccessMsg } = status;

  const totalPages = Math.max(1, Math.ceil(totalCount / CATALOG_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const rangeStart = (currentPage - 1) * CATALOG_PAGE_SIZE;
  const rangeEnd = Math.min(rangeStart + photos.length, totalCount);

  const fetchPage = useCallback(async () => {
    const result = await fetchProductsPage(page, CATALOG_PAGE_SIZE, filter);
    setPhotos(result.items || []);
    setTotalCount(result.total ?? 0);
    if (page > result.totalPages) setPage(Math.max(1, result.totalPages));
  }, [page, filter]);

  const reload = useCallback(async () => {
    await runAction(fetchPage, 'Error al cargar datos administrativos.');
  }, [runAction, fetchPage]);

  useEffect(() => {
    if (isActive) void reload();
  }, [isActive, reload]);

  // ── Filtro y selección ──────────────────────────────────────────────────────

  const setFilter = (next: DateFilter) => {
    setFilterState(next);
    setPage(1);
    setSelected(new Map());
  };

  const selectedOnPage = photos.filter(p => selected.has(p.$id)).length;
  const isPageFullySelected = photos.length > 0 && selectedOnPage === photos.length;
  const isPagePartiallySelected = selectedOnPage > 0 && !isPageFullySelected;
  const isAllSelected = totalCount > 0 && selected.size >= totalCount;

  const toggle = (product: Product) => {
    const next = new Map(selected);
    if (next.has(product.$id)) next.delete(product.$id);
    else next.set(product.$id, product);
    setSelected(next);
  };

  const togglePage = () => {
    const next = new Map(selected);
    photos.forEach(p => (isPageFullySelected ? next.delete(p.$id) : next.set(p.$id, p)));
    setSelected(next);
  };

  const toggleAll = async () => {
    if (isAllSelected) {
      setSelected(new Map());
      return;
    }
    await runAction(async () => {
      const all = await fetchAllProducts(filter);
      setSelected(new Map(all.map(p => [p.$id, p])));
    }, 'Error al seleccionar todo el catálogo.');
  };

  const clearSelection = () => setSelected(new Map());

  // ── Descargas ───────────────────────────────────────────────────────────────

  const downloadZip = async (loadProducts: () => Promise<Product[]>, label: string) => {
    await runAction(async () => {
      try {
        const products = await loadProducts();
        if (products.length === 0) return;
        const { productCount, failed } = await downloadProductsZip(products, label, setZipProgress);
        const failedList = `${failed.slice(0, 5).join(', ')}${failed.length > 5 ? '...' : ''}`;
        setSuccessMsg(
          failed.length === 0
            ? `ZIP generado con ${productCount} productos e información completa (productos.csv y productos.txt).`
            : `ZIP generado con ${productCount} productos. No se pudieron descargar ${failed.length}: ${failedList}`,
        );
      } catch (error) {
        throw new Error('Error al generar el ZIP: ' + getErrorMessage(error, 'error desconocido'));
      } finally {
        setZipProgress(null);
      }
    }, 'Error al generar el ZIP.');
  };

  const downloadSelected = () => downloadZip(async () => Array.from(selected.values()), 'seleccion');

  const downloadAll = async () => {
    if (totalCount === 0) return;
    if (totalCount > 200 && !confirm(`Vas a descargar ${totalCount} fotos en un ZIP. Puede tardar varios minutos. ¿Continuar?`)) {
      return;
    }
    await downloadZip(
      () => fetchAllProducts(filter, (loaded, total) => setZipProgress(`Cargando catálogo (${loaded}/${total})...`)),
      'todas',
    );
  };

  // ── Borrado ─────────────────────────────────────────────────────────────────

  const deleteSelected = async () => {
    if (selected.size === 0) return;
    const count = selected.size;
    if (
      !confirm(
        `¿Estás seguro de eliminar ${count} fotos? Esta acción no se puede deshacer.\n\n` +
          'Los UPCs quedarán registrados en el inventario, así que no se podrán volver a fotografiar.',
      )
    ) {
      return;
    }
    const ok = await runAction(async () => {
      await deleteProducts(Array.from(selected.values()));
      setSelected(new Map());
      await fetchPage();
    }, 'Error al eliminar las fotos.');
    if (ok) {
      setSuccessMsg(`Se eliminaron ${count.toLocaleString(NUMBER_LOCALE)} fotos correctamente.`);
      onCatalogChanged();
    }
  };

  return {
    photos,
    totalCount,
    currentPage,
    totalPages,
    rangeStart,
    rangeEnd,
    goToPage: (target: number) => setPage(Math.min(Math.max(1, target), totalPages)),
    filter,
    setFilter,
    gridSize,
    setGridSize,
    selected,
    selectedOnPage,
    isPageFullySelected,
    isPagePartiallySelected,
    isAllSelected,
    toggle,
    togglePage,
    toggleAll,
    clearSelection,
    zipProgress,
    downloadSelected,
    downloadAll,
    deleteSelected,
    reload,
  };
}
