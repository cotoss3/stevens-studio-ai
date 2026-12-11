/**
 * PhotosCatalogSection.tsx
 * ------------------------
 * Sección Catálogo de Fotos del panel admin: tamaño de grilla, filtro por
 * fechas, acciones masivas, paginación (arriba y abajo) y la grilla de
 * productos. El estado vive en useAdminCatalog y la vista previa en usePhotoPreview.
 */
import React from 'react';
import { Loader2 } from 'lucide-react';
import CatalogPhotoCard from './CatalogPhotoCard';
import CatalogSelectionBar from './CatalogSelectionBar';
import Pagination from './Pagination';
import { downloadProduct } from '../../services/productExport';
import { CATALOG_PAGE_SIZE, NUMBER_LOCALE } from '../../constants';
import type { AdminCatalogState, GridSize } from '../../hooks/useAdminCatalog';
import type { PhotoPreviewState } from '../../hooks/usePhotoPreview';

interface PhotosCatalogSectionProps {
  catalog: AdminCatalogState;
  preview: PhotoPreviewState;
  isLoading: boolean;
}

const GRID_CLASSES: Record<GridSize, string> = {
  small: 'grid-cols-3 sm:grid-cols-6 lg:grid-cols-8',
  medium: 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-6',
  large: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
};

const GRID_OPTIONS: Array<{ size: GridSize; label: string; title: string }> = [
  { size: 'small', label: 'S', title: 'Chico' },
  { size: 'medium', label: 'M', title: 'Mediano' },
  { size: 'large', label: 'L', title: 'Grande' },
];

const PhotosCatalogSection: React.FC<PhotosCatalogSectionProps> = ({ catalog, preview, isLoading }) => {
  const { photos, totalCount, currentPage, totalPages, rangeStart, rangeEnd, filter, setFilter } = catalog;
  const total = totalCount.toLocaleString(NUMBER_LOCALE);
  const firstShown = totalCount > 0 ? rangeStart + 1 : 0;

  return (
    <div className="p-4 md:p-8">
      <div className="glass-card border border-white/60 rounded-[32px] overflow-hidden">
        <div className="p-6 border-b border-white/60 flex flex-col gap-4 md:flex-row md:items-center justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">Fotos publicadas ({total})</h3>
            {totalPages > 1 && (
              <span className="text-[11px] font-bold text-slate-600 bg-white/70 px-2.5 py-0.5 rounded-full border border-slate-200 shadow-xs">
                Página {currentPage} de {totalPages} · {CATALOG_PAGE_SIZE} por página
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Tamaño de la grilla */}
            <div className="flex glass-panel border border-white/60 rounded-full p-1">
              {GRID_OPTIONS.map(option => (
                <button
                  key={option.size}
                  onClick={() => catalog.setGridSize(option.size)}
                  className={`p-1.5 rounded-full ${catalog.gridSize === option.size ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-600'}`}
                  title={option.title}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="h-6 w-px bg-slate-800/20 hidden md:block"></div>

            {/* Filtro por fechas */}
            <div className="flex items-center gap-2 glass-panel border border-white/60 rounded-full px-2">
              <input
                type="date"
                value={filter.startDate}
                onChange={e => setFilter({ ...filter, startDate: e.target.value })}
                className="px-2 py-2 bg-transparent text-[10px] sm:text-xs text-slate-600 font-mono outline-none"
                title="Fecha Inicio"
              />
              <span className="text-slate-500 font-bold">-</span>
              <input
                type="date"
                value={filter.endDate}
                onChange={e => setFilter({ ...filter, endDate: e.target.value })}
                className="px-2 py-2 bg-transparent text-[10px] sm:text-xs text-slate-600 font-mono outline-none"
                title="Fecha Fin"
              />
            </div>

            {(filter.startDate || filter.endDate) && (
              <button
                onClick={() => setFilter({ startDate: '', endDate: '' })}
                className="text-xs text-slate-500 hover:text-slate-700 font-bold underline"
              >
                Quitar Filtro
              </button>
            )}
          </div>
        </div>

        {totalCount > 0 && <CatalogSelectionBar catalog={catalog} isLoading={isLoading} />}

        {totalPages > 1 && (
          <Pagination
            variant="top"
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={catalog.goToPage}
            summary={
              <>
                Mostrando{' '}
                <span className="font-bold text-slate-800">
                  {firstShown}–{rangeEnd}
                </span>{' '}
                de <span className="font-bold text-slate-800">{total}</span> fotos
              </>
            }
          />
        )}

        <div className="p-6">
          {isLoading && photos.length === 0 ? (
            <div className="flex justify-center p-12">
              <Loader2 className="animate-spin text-slate-900" size={28} />
            </div>
          ) : photos.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8 font-bold">Sin registros aún.</p>
          ) : (
            <>
              <div className={`grid gap-4 ${GRID_CLASSES[catalog.gridSize]}`}>
                {photos.map(photo => (
                  <CatalogPhotoCard
                    key={photo.$id}
                    photo={photo}
                    isSelected={catalog.selected.has(photo.$id)}
                    onToggle={() => catalog.toggle(photo)}
                    onPreview={() => preview.open(photos, photo)}
                    onDownload={() => downloadProduct(photo)}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <Pagination
                  variant="bottom"
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={catalog.goToPage}
                  summary={
                    <>
                      Página <span className="font-bold text-slate-800">{currentPage}</span> de{' '}
                      <span className="font-bold text-slate-800">{totalPages}</span> · Mostrando {firstShown}–{rangeEnd} de{' '}
                      {total} fotos
                    </>
                  }
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhotosCatalogSection;
