import React, { useMemo } from 'react';
import { ViewProps, InspectionStatus } from '../../types';

export const GanttView: React.FC<ViewProps> = ({ inspections, onEdit, currentUser, typeColors }) => {
  const currentYear = new Date().getFullYear();
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  // Helper: Obtener el día del año (0 - 365)
  const getDayOfYear = (date: Date) => {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  };

  // Posición de la línea de "Hoy"
  const today = new Date();
  const todayPosition = (getDayOfYear(today) / 365) * 100;

  const getPosition = (start: string, end: string) => {
    const sDate = new Date(start);
    const eDate = new Date(end);
    
    // Si la tarea no toca este año, la ignoramos o la recortamos visualmente
    if (eDate.getFullYear() < currentYear || sDate.getFullYear() > currentYear) return null;

    // Recortar fechas para que no se salgan del gráfico si cruzan años
    const effectiveStart = sDate.getFullYear() < currentYear ? new Date(currentYear, 0, 1) : sDate;
    const effectiveEnd = eDate.getFullYear() > currentYear ? new Date(currentYear, 11, 31) : eDate;

    const startDay = getDayOfYear(effectiveStart);
    const endDay = getDayOfYear(effectiveEnd);
    const durationDays = Math.max(1, endDay - startDay);

    return {
      left: `${(startDay / 365) * 100}%`,
      width: `${(durationDays / 365) * 100}%`
    };
  };

  const getBarColor = (status: InspectionStatus) => {
    switch(status) {
        case InspectionStatus.REALIZADA: return 'bg-emerald-500';
        case InspectionStatus.EN_CURSO: return 'bg-amber-500';
        case InspectionStatus.OBSERVADA: return 'bg-red-500';
        case InspectionStatus.PLANIFICADA: return 'bg-blue-500';
        case InspectionStatus.FINALIZADA: return 'bg-purple-500';
        default: return 'bg-slate-400';
    }
  };

  // Ordenar cronológicamente
  const sortedInspections = useMemo(() => {
      return [...inspections].sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [inspections]);

  return (
    <div className="flex flex-col h-full overflow-hidden p-6">
       <div className="flex items-center justify-between mb-4">
        <div>
            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tight">Cronograma Anual {currentYear}</h2>
            <p className="text-sm text-slate-500 italic">Panorama completo de gestión</p>
        </div>
        
        {/* Leyenda Simple */}
        <div className="flex gap-3 text-[10px] uppercase font-bold text-slate-500">
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Planificada</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Realizada</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div> En Curso</div>
        </div>
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-lg shadow-sm flex flex-col overflow-hidden">
        {/* Timeline Header (Meses) */}
        <div className="flex border-b border-slate-200 bg-slate-50 h-10 divide-x divide-slate-200">
          <div className="w-64 flex-shrink-0 px-4 py-2 text-xs font-bold text-slate-500 uppercase flex items-center bg-slate-100 z-10">
            Inspección / Proyecto
          </div>
          <div className="flex-1 flex relative">
            {months.map((m, i) => (
               <div key={m} className="flex-1 text-center py-2 text-[10px] font-bold text-slate-500 uppercase">
                 {m}
               </div>
            ))}
          </div>
        </div>

        {/* Rows Area */}
        <div className="flex-1 overflow-y-auto relative">
            
            {/* Grilla de fondo (Líneas verticales de meses) */}
            <div className="absolute top-0 right-0 bottom-0 left-64 flex pointer-events-none">
                 {months.map((_, i) => (
                    <div key={i} className={`flex-1 border-r border-slate-100 ${i % 2 === 0 ? 'bg-slate-50/30' : ''}`} />
                 ))}
            </div>

            {/* Línea de "HOY" */}
            {today.getFullYear() === currentYear && (
                <div 
                    className="absolute top-0 bottom-0 border-l-2 border-red-400 border-dashed z-20 opacity-50 pointer-events-none"
                    style={{ left: `calc(16rem + ${todayPosition}%)` }} // 16rem es el ancho del sidebar (w-64)
                    title="Hoy"
                >
                    <div className="text-[9px] bg-red-100 text-red-600 px-1 rounded absolute -top-0 -left-6 font-bold">HOY</div>
                </div>
            )}

            {sortedInspections.map(card => {
                const pos = getPosition(card.startDate, card.endDate);
                if (!pos) return null; // Fuera del rango anual

                // Ajustamos el left para que sea relativo al contenedor derecho (que es flex-1)
                // El sidebar tiene w-64 (16rem). El contenido empieza después.
                
                return (
                    <div key={card.id} className="flex border-b border-slate-100 hover:bg-slate-50 transition-colors h-10 group relative z-10">
                        {/* Sidebar de la fila */}
                        <div className="w-64 flex-shrink-0 border-r border-slate-200 px-4 py-0 flex flex-col justify-center overflow-hidden bg-white/50 backdrop-blur-[2px]">
                            <span className="text-xs font-medium text-slate-700 truncate" title={card.title}>{card.title}</span>
                            <div className="flex items-center gap-2">
                                <span 
                                    className="text-[9px] truncate font-medium uppercase tracking-wide opacity-80" 
                                    style={{ color: typeColors[card.type] }}
                                >
                                    {card.type}
                                </span>
                                <span className="text-[9px] text-slate-400">• {card.startDate}</span>
                            </div>
                        </div>
                        
                        {/* Área de la barra */}
                        <div className="flex-1 relative h-full flex items-center">
                            <div 
                                onClick={() => onEdit(card)}
                                className={`absolute h-5 rounded-md ${getBarColor(card.status)} shadow-sm cursor-pointer hover:ring-2 hover:ring-offset-1 hover:ring-blue-300 transition-all min-w-[4px]`}
                                style={{ 
                                    left: pos.left, 
                                    width: pos.width 
                                }}
                            >
                                {/* Tooltip al hover */}
                                <div className="hidden group-hover:flex absolute bottom-full left-1/2 -translate-x-1/2 mb-1 bg-slate-800 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap z-50 flex-col items-center">
                                    <span className="font-bold">{card.status}</span>
                                    <span className="opacity-80">{card.startDate} al {card.endDate}</span>
                                    <div className="w-2 h-2 bg-slate-800 rotate-45 absolute -bottom-1"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}

            {sortedInspections.length === 0 && (
                <div className="p-8 text-center text-slate-400 italic">
                    No hay inspecciones registradas para el año {currentYear}.
                </div>
            )}
        </div>
      </div>
    </div>
  );
};