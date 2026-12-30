import React, { useMemo, useState } from 'react';
import { InspectionCard, ViewProps } from '../../types';
import { formatDateRange } from '../../utils/dates';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const CalendarView: React.FC<ViewProps> = ({ inspections, onEdit, currentUser, typeColors }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth + 1, 0).getDate();
  }, [currentMonth, currentYear]);

  const firstDayOfWeek = useMemo(() => {
    return new Date(currentYear, currentMonth, 1).getDay();
  }, [currentMonth, currentYear]);

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfWeek }, (_, i) => i);
  const trailingBlanks = Array.from({ length: (7 - (firstDayOfWeek + daysInMonth) % 7) % 7 }, (_, i) => i);

  // Mismo orden todos los días, para que una inspección larga se lea como una secuencia
  const sortedInspections = useMemo(() => {
    return [...inspections].sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [inspections]);

  const getDateStr = (day: number) =>
    `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  // Una inspección ocupa todos los días entre inicio y fin. Si el fin falta o es
  // anterior al inicio (datos viejos), se muestra solo el día de inicio.
  const occursOn = (ins: InspectionCard, dateStr: string) =>
    ins.startDate === dateStr || (ins.startDate < dateStr && dateStr <= ins.endDate);

  const nextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  return (
    <div className="flex flex-col h-full px-4 sm:px-6 pb-4 pt-1 overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center justify-between sm:justify-start gap-4 w-full">
            <h2 className="text-xl font-bold text-slate-800">
            {monthNames[currentMonth]} {currentYear}
            </h2>
            <div className="flex items-center bg-white border border-slate-200 rounded-md shadow-sm">
                <button onClick={prevMonth} className="p-1.5 hover:bg-slate-50 text-slate-500 hover:text-slate-700">
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-slate-200"></div>
                <button onClick={goToToday} className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50">
                    Hoy
                </button>
                <div className="w-px h-4 bg-slate-200"></div>
                 <button onClick={nextMonth} className="p-1.5 hover:bg-slate-50 text-slate-500 hover:text-slate-700">
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(day => (
            <div key={day} className="py-2 text-center text-xs font-semibold text-slate-500">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 flex-1 auto-rows-[minmax(84px,1fr)] overflow-y-auto">
          {blanks.map(i => (
            <div key={`blank-${i}`} className="bg-slate-50/50 border-b border-r border-slate-200" />
          ))}
          
          {days.map(day => {
            const dateStr = getDateStr(day);
            const dayInspections = sortedInspections.filter(i => occursOn(i, dateStr));
            const today = new Date();
            const isToday = day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
            
            return (
              <div key={day} className={`min-w-0 border-b border-r border-slate-200 p-1 sm:p-2 relative group hover:bg-slate-50 transition-colors ${isToday ? 'bg-sky-50' : ''}`}>
                <span className={`text-xs font-medium w-6 h-6 rounded-full flex items-center justify-center mb-1 ${isToday ? 'bg-sky-700 text-white' : 'text-slate-500'}`}>
                  {day}
                </span>
                
                <div className="space-y-1 overflow-y-auto max-h-[80px]">
                  {dayInspections.map(ins => {
                    const typeColor = typeColors[ins.type] || '#64748b';
                    return (
                    <div 
                      key={ins.id}
                      onClick={() => onEdit(ins)}
                      className="cursor-pointer text-[11px] px-1.5 py-1 rounded hover:ring-1 hover:ring-sky-400 truncate"
                      title={`${ins.title} (${formatDateRange(ins.startDate, ins.endDate)})`}
                      style={{ backgroundColor: `${typeColor}1f`, borderLeft: `3px solid ${ins.startDate === dateStr ? typeColor : 'transparent'}` }}
                    >
                      <div className="flex items-center gap-1">
                        <span className="truncate font-medium text-slate-700">{ins.title}</span>
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            );
          })}

          {trailingBlanks.map(i => (
            <div key={`trailing-${i}`} className="bg-slate-50/50 border-b border-r border-slate-200" />
          ))}
        </div>
      </div>
    </div>
  );
};