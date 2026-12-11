/**
 * ReportsSection.tsx
 * ------------------
 * Sección Reportes del panel admin: gráfico de barras con las fotos tomadas
 * por cada colaborador, filtrable por rango de fechas.
 */
import React from 'react';
import { Calendar, Loader2, X } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ReportsState } from '../../hooks/useReports';

interface ReportsSectionProps {
  reports: ReportsState;
  isLoading: boolean;
}

const DATE_INPUT_CLASS =
  'glass-input pl-9 pr-3 py-2 rounded-full text-xs font-bold text-slate-700 outline-none w-32 cursor-pointer';

const openPicker = (e: React.MouseEvent<HTMLInputElement>) => e.currentTarget.showPicker?.();

const ReportsSection: React.FC<ReportsSectionProps> = ({ reports, isLoading }) => {
  const { rows, dateRange, setDateRange } = reports;

  return (
    <div className="p-4 md:p-8">
      <div className="glass-card border border-white/60 rounded-[32px] overflow-hidden mb-6">
        <div className="p-6 border-b border-white/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Fotos tomadas por colaborador</h3>

          {/* Filtro por rango de fechas */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={dateRange.start}
                onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
                className={DATE_INPUT_CLASS}
                title="Fecha Inicio"
                onClick={openPicker}
              />
            </div>
            <span className="text-slate-400 font-bold">-</span>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={dateRange.end}
                onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
                className={DATE_INPUT_CLASS}
                title="Fecha Fin"
                onClick={openPicker}
              />
            </div>
            {(dateRange.start || dateRange.end) && (
              <button
                onClick={() => setDateRange({ start: '', end: '' })}
                className="p-2 glass-panel rounded-full text-slate-500 hover:text-rose-500 ml-1"
                title="Limpiar fechas"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="p-6">
          {isLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="animate-spin text-slate-900" size={28} />
            </div>
          ) : rows.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8 font-bold">Sin registros aún en este rango de fechas.</p>
          ) : (
            <div className="w-full h-80 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(241, 245, 249, 0.5)' }}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid rgba(255,255,255,0.6)',
                      background: 'rgba(255,255,255,0.9)',
                      backdropFilter: 'blur(10px)',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
                      fontWeight: 'bold',
                    }}
                  />
                  <Bar dataKey="count" fill="#0f172a" radius={[6, 6, 0, 0]} name="Fotos" barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportsSection;
