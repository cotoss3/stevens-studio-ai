/**
 * Pagination.tsx
 * --------------
 * Paginador del catálogo: primera, anterior, números (con "..."), siguiente y
 * última. La variante "bottom" sube al inicio de la página al cambiar.
 */
import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { getPageNumbers } from '../../utils/pagination';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Texto de resumen a la izquierda (p. ej. "Mostrando 1–20 de 300 fotos"). */
  summary: React.ReactNode;
  variant: 'top' | 'bottom';
}

const ARROW_CLASS =
  'p-1.5 rounded-lg border border-slate-200 bg-white/80 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all';

const Pagination: React.FC<PaginationProps> = ({ currentPage, totalPages, onPageChange, summary, variant }) => {
  const goTo = (page: number) => {
    onPageChange(page);
    if (variant === 'bottom') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const isFirst = currentPage === 1;
  const isLast = currentPage === totalPages;

  return (
    <div
      className={
        variant === 'top'
          ? 'flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-2.5 bg-white/40 backdrop-blur-sm border-b border-white/60'
          : 'flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 mt-6 border-t border-slate-200/60'
      }
    >
      <div className="text-xs text-slate-500 font-medium">{summary}</div>

      <div className="flex items-center gap-1">
        <button type="button" onClick={() => goTo(1)} disabled={isFirst} className={ARROW_CLASS} title="Primera página">
          <ChevronsLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => goTo(currentPage - 1)}
          disabled={isFirst}
          className={ARROW_CLASS}
          title="Página anterior"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="flex items-center gap-1 mx-1">
          {getPageNumbers(currentPage, totalPages).map((num, i) =>
            num === '...' ? (
              <span key={`dots-${i}`} className="px-1.5 text-xs font-bold text-slate-400 select-none">
                …
              </span>
            ) : (
              <button
                key={`page-${num}`}
                type="button"
                onClick={() => goTo(num)}
                className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold transition-all ${
                  currentPage === num
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'border border-slate-200 bg-white/80 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {num}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => goTo(currentPage + 1)}
          disabled={isLast}
          className={ARROW_CLASS}
          title="Página siguiente"
        >
          <ChevronRight size={16} />
        </button>
        <button type="button" onClick={() => goTo(totalPages)} disabled={isLast} className={ARROW_CLASS} title="Última página">
          <ChevronsRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
