import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ViewProps, InspectionStatus } from '../../types';
import { parseLocalDate, formatDateRange } from '../../utils/dates';
import { STATUS_STYLES } from '../../utils/status';

export const GanttView: React.FC<ViewProps> = ({ inspections, onEdit, currentUser, typeColors }) => {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  // Posición en el año (0 a 1). Las columnas de los meses tienen el mismo ancho,
  // así que se calcula por mes y no por día del año.
  const getYearFraction = (date: Date, endOfDay = false) => {
    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const day = endOfDay ? date.getDate() : date.getDate() - 1;
    return (date.getMonth() + day / daysInMonth) / 12;
  };

  // Posición de la línea de "Hoy"
  const today = new Date();
  const todayPosition = getYearFraction(today);
  const isCurrentYear = today.getFullYear() === year;

  // Cuando el cronograma no entra en pantalla, arranca mostrando la fecha de hoy
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = isCurrentYear ? (el.scrollWidth - el.clientWidth) * todayPosition : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const getPosition = (start: string, end: string) => {
    const sDate = parseLocalDate(start);
    const eDate = parseLocalDate(end);
    
    // Recortar fechas para que no se salgan del gráfico si cruzan años
    const left = sDate.getFullYear() < year ? 0 : getYearFraction(sDate);
    const right = eDate.getFullYear() > year ? 1 : getYearFraction(eDate, true);

    return {
      // En la segunda mitad del año el detalle se abre hacia la izquierda, para no salirse
      tooltipSide: left > 0.5 ? 'right-0' : 'left-0',
      left: `${left * 100}%`,
      width: `${Math.max(0, right - left) * 100}%`
    };
  };

  // Inspecciones que tocan el año elegido, en orden cronológico
  const yearInspections = useMemo(() => {
      return inspections
          .filter(i => parseLocalDate(i.startDate).getFullYear() <= year && parseLocalDate(i.endDate).getFullYear() >= year)
          .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [inspections, year]);

  return (
    <div className="flex flex-col h-full overflow-hidden px-4 sm:px-6 pb-4 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 mb-3">
        <div className="flex items-center justify-between sm:justify-start gap-4 w-full sm:w-auto">
            <h2 className="text-xl font-bold text-slate-800">Cronograma {year}</h2>
            <div className="flex items-center bg-white border border-slate-200 rounded-md shadow-sm">
                <button onClick={() => setYear(y => y - 1)} title="Año anterior" aria-label="Año anterior" className="p-1.5 hover:bg-slate-50 text-slate-500 hover:text-slate-700">
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-200"></div>
                <button onClick={() => setYear(new Date().getFullYear())} className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50">
                    Hoy
                </button>
                <div className="w-px h-4 bg-slate-200"></div>
                <button onClick={() => setYear(y => y + 1)} title="Año siguiente" aria-label="Año siguiente" className="p-1.5 hover:bg-slate-50 text-slate-500 hover:text-slate-700">
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>

        {/* Leyenda */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            {Object.values(InspectionStatus).map(status => (
                <div key={status} className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-sm ${STATUS_STYLES[status].solid}`} />
                    {STATUS_STYLES[status].label}
                </div>
            ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 bg-white border border-slate-200 rounded-lg shadow-sm overflow-auto">
        {/* En pantallas chicas el cronograma se desplaza y los nombres quedan fijos */}
        <div className="min-w-[760px] min-h-full flex flex-col">
          {/* Encabezado (meses) */}
          <div className="flex h-10 border-b border-slate-200 bg-slate-50 sticky top-0 z-30">
            <div className="w-40 sm:w-64 flex-shrink-0 px-3 sm:px-4 flex items-center text-xs font-semibold text-slate-600 bg-slate-50 border-r border-slate-200 sticky left-0 z-10">
              Inspección
            </div>
            <div className="flex-1 flex">
              {months.map((m, i) => (
                <div key={m} className={`flex-1 flex items-center justify-center text-xs font-semibold ${isCurrentYear && i === today.getMonth() ? 'text-sky-800 bg-sky-100' : 'text-slate-500'}`}>
                  {m}
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 relative">
            {/* Grilla de meses y línea de hoy */}
            <div className="absolute inset-y-0 right-0 left-40 sm:left-64 flex pointer-events-none">
              {months.map((m, i) => (
                <div key={m} className={`flex-1 border-r border-slate-100 ${isCurrentYear && i === today.getMonth() ? 'bg-sky-50' : ''}`} />
              ))}
              {isCurrentYear && (
                <div className="absolute inset-y-0 border-l-2 border-dashed border-red-400" style={{ left: `${todayPosition * 100}%` }} title="Hoy" />
              )}
            </div>

            {yearInspections.map(card => {
              const pos = getPosition(card.startDate, card.endDate);

              return (
                <div key={card.id} className="group relative z-10 hover:z-20 flex h-12 border-b border-slate-100 hover:bg-sky-100/40 transition-colors">
                  <div
                    onClick={() => onEdit(card)}
                    className="w-40 sm:w-64 flex-shrink-0 px-3 sm:px-4 flex flex-col justify-center bg-white group-hover:bg-sky-50 border-r border-slate-200 sticky left-0 z-10 cursor-pointer transition-colors"
                  >
                    <span className="text-xs font-medium text-slate-800 truncate" title={card.title}>{card.title}</span>
                    <span className="text-[11px] text-slate-500 truncate flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: typeColors[card.type] || '#64748b' }} title={card.type} />
                      {formatDateRange(card.startDate, card.endDate)}
                    </span>
                  </div>

                  <div className="flex-1 relative flex items-center">
                    <div
                      onClick={() => onEdit(card)}
                      className={`absolute h-6 rounded ${STATUS_STYLES[card.status]?.solid || 'bg-slate-400'} shadow-sm cursor-pointer hover:ring-2 hover:ring-offset-1 hover:ring-sky-400 transition-shadow min-w-[6px]`}
                      style={{ left: pos.left, width: pos.width }}
                    >
                      <div className={`hidden group-hover:block absolute top-full mt-1 ${pos.tooltipSide} bg-slate-800 text-white text-[11px] px-2.5 py-1.5 rounded shadow-lg whitespace-nowrap pointer-events-none`}>
                        <span className="font-semibold">{STATUS_STYLES[card.status]?.label || card.status}</span>
                        <span className="opacity-80"> · {card.type}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {yearInspections.length === 0 && (
              <p className="relative p-10 text-center text-sm text-slate-500">
                No hay inspecciones registradas para el año {year}.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
