/**
 * CatalogPhotoCard.tsx
 * --------------------
 * Tarjeta de un producto en la grilla del catálogo: casilla de selección,
 * miniatura (abre la vista previa), UPC, título, descripción, autor y fecha,
 * y botones para ver o descargar sus fotos.
 */
import React from 'react';
import { Download, ExternalLink, Maximize2 } from 'lucide-react';
import { getProductPhotoUrls } from '../../services/photoSlots';
import type { Product } from '../../types';

interface CatalogPhotoCardProps {
  photo: Product;
  isSelected: boolean;
  onToggle: () => void;
  onPreview: () => void;
  onDownload: () => void;
}

const CatalogPhotoCard: React.FC<CatalogPhotoCardProps> = ({ photo, isSelected, onToggle, onPreview, onDownload }) => {
  const photoCount = getProductPhotoUrls(photo).length;
  const hasSeveral = photoCount > 1;

  return (
    <div
      className={`glass-panel border rounded-[20px] overflow-hidden relative cursor-pointer transition-all ${
        isSelected
          ? 'border-brand-gold ring-2 ring-slate-900 bg-white/95 shadow-md'
          : 'border-white/60 bg-white/70 hover:bg-white/90'
      }`}
      onClick={onToggle}
    >
      <div className="absolute top-2 left-2 z-10 glass-card/90 p-1 rounded-full backdrop-blur-sm shadow-xs">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onToggle}
          onClick={e => e.stopPropagation()}
          className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
        />
      </div>

      <div
        className="bg-white aspect-square flex items-center justify-center p-2 relative group"
        onClick={e => {
          e.stopPropagation();
          onPreview();
        }}
      >
        <img src={photo.imageUrl} alt={photo.upc} className="w-full h-full object-contain" />
        {hasSeveral && (
          <div className="absolute bottom-2 right-2 z-10 bg-slate-900/90 text-amber-400 border border-amber-400/30 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-md">
            <span>{photoCount} fotos</span>
          </div>
        )}
        <div className="absolute inset-0 bg-slate-950/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
          <span className="p-1.5 bg-slate-900/90 text-white rounded-lg shadow-md flex items-center gap-1 text-[10px] font-bold">
            <Maximize2 size={12} /> {hasSeveral ? `Ver ${photoCount} fotos` : 'Ampliar'}
          </span>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between gap-1">
          <p className="text-sm font-mono font-black text-slate-800">{photo.upc}</p>
          {hasSeveral && (
            <span className="text-[8px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
              {Array.from({ length: photoCount }, (_, i) => `_${i + 1}`).join(' ')}
            </span>
          )}
        </div>
        {photo.title && (
          <p className="text-xs font-semibold text-slate-700 truncate mt-1" title={photo.title}>
            {photo.title}
          </p>
        )}
        {photo.description && (
          <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5" title={photo.description}>
            {photo.description}
          </p>
        )}
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight mt-1.5">
          {photo.userName || 'Anónimo'} · {new Date(photo.createdAt || '').toLocaleDateString()}
        </p>
        <div className="flex gap-2 mt-3">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onPreview();
            }}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 glass-card border border-slate-200 text-slate-700 hover:text-slate-950 hover:bg-slate-100 rounded-full text-[10px] font-bold transition-all"
          >
            <ExternalLink size={12} /> {hasSeveral ? `Ver Fotos (${photoCount})` : 'Ver Foto'}
          </button>
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onDownload();
            }}
            className="p-1.5 glass-card border border-slate-200 text-slate-600 hover:text-slate-950 hover:bg-slate-100 rounded-full text-[10px] font-bold transition-all"
            title={hasSeveral ? 'Descargar todas las fotos (ZIP)' : 'Descargar foto (_1.jpg)'}
          >
            <Download size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CatalogPhotoCard;
