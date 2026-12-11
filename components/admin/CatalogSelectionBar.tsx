/**
 * CatalogSelectionBar.tsx
 * -----------------------
 * Barra de acciones masivas del catálogo: seleccionar la página o todo el
 * catálogo, contador de seleccionadas y botones de ZIP (todo / selección) y
 * eliminar selección.
 */
import React from 'react';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { NUMBER_LOCALE } from '../../constants';
import type { AdminCatalogState } from '../../hooks/useAdminCatalog';

interface CatalogSelectionBarProps {
  catalog: AdminCatalogState;
  isLoading: boolean;
}

const CatalogSelectionBar: React.FC<CatalogSelectionBarProps> = ({ catalog, isLoading }) => {
  const selectedCount = catalog.selected.size;
  const total = catalog.totalCount.toLocaleString(NUMBER_LOCALE);

  return (
    <div className="px-4 md:px-6 py-3 bg-white/60 backdrop-blur-md border-b border-white/60 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Selección de la página actual */}
        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 hover:text-slate-900 select-none bg-white/80 border border-slate-200 px-3 py-1.5 rounded-full shadow-xs">
          <input
            type="checkbox"
            checked={catalog.isPageFullySelected}
            ref={el => {
              if (el) el.indeterminate = catalog.isPagePartiallySelected;
            }}
            onChange={catalog.togglePage}
            className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
          />
          <span>
            Página actual ({catalog.selectedOnPage}/{catalog.photos.length})
          </span>
        </label>

        {/* Selección del catálogo completo */}
        <button
          type="button"
          onClick={catalog.toggleAll}
          disabled={isLoading}
          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border shadow-xs disabled:opacity-50 ${
            catalog.isAllSelected
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white/80 hover:bg-white text-slate-700 border-slate-200'
          }`}
        >
          {catalog.isAllSelected ? 'Deseleccionar todo' : `Seleccionar catálogo completo (${total})`}
        </button>

        {selectedCount > 0 && (
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-900 px-3 py-1 rounded-full text-xs font-bold">
            <span>
              {selectedCount} seleccionada{selectedCount > 1 ? 's' : ''} en total
            </span>
            <button
              type="button"
              onClick={catalog.clearSelection}
              className="text-amber-700 hover:text-rose-600 ml-1 underline text-[11px]"
              title="Limpiar selección"
            >
              Limpiar
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        {catalog.zipProgress && (
          <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1 bg-white/80 border border-slate-200 px-2.5 py-1 rounded-full">
            <Loader2 className="animate-spin text-slate-700" size={12} /> {catalog.zipProgress}
          </span>
        )}
        <button
          onClick={catalog.downloadAll}
          disabled={catalog.totalCount === 0 || isLoading}
          className="px-3.5 py-1.5 bg-slate-900 border border-slate-900 text-white hover:bg-slate-800 rounded-full text-[10px] font-bold uppercase tracking-wider disabled:opacity-50 transition-all flex items-center gap-1 shadow-sm cursor-pointer"
          title="Descargar todas las fotos del catálogo en un ZIP con fotos (_1, _2, _3) y el archivo productos.csv"
        >
          <Download size={12} /> ZIP Todo ({total})
        </button>
        <button
          onClick={catalog.downloadSelected}
          disabled={selectedCount === 0 || isLoading}
          className="px-3.5 py-1.5 bg-emerald-600 border border-emerald-600 text-white hover:bg-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-wider disabled:opacity-50 transition-all flex items-center gap-1 shadow-sm cursor-pointer"
          title="Descargar las fotos seleccionadas en un ZIP con fotos (_1, _2, _3) y el archivo productos.csv"
        >
          <Download size={12} /> ZIP Selección ({selectedCount})
        </button>
        <button
          onClick={catalog.deleteSelected}
          disabled={selectedCount === 0 || isLoading}
          className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 rounded-full text-[10px] font-bold uppercase tracking-wider disabled:opacity-50 transition-all flex items-center gap-1"
          title="Eliminar las fotos seleccionadas"
        >
          <Trash2 size={12} /> Eliminar ({selectedCount})
        </button>
      </div>
    </div>
  );
};

export default CatalogSelectionBar;
