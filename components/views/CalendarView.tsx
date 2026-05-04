import React, { useMemo, useState } from 'react';
import { ViewProps } from '../../types';
import { StatusBadge } from '../ui/Badge';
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

  const getInspectionsForDay = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return inspections.filter(i => i.startDate === dateStr);
  };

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
    <div className="flex flex-col h-full p-6 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tight">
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
        <div className="text-sm text-slate-500 italic">Planificación Mensual</div>
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(day => (
            <div key={day} className="py-2 text-center text-xs font-semibold text-slate-500 uppercase">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 flex-1 auto-rows-fr overflow-y-auto">
          {blanks.map(i => (
            <div key={`blank-${i}`} className="bg-slate-50/50 border-b border-r border-slate-100 min-h-[100px]" />
          ))}
          
          {days.map(day => {
            const dayInspections = getInspectionsForDay(day);
            const today = new Date();
            const isToday = day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
            
            return (
              <div key={day} className={`min-h-[100px] border-b border-r border-slate-200 p-2 relative group hover:bg-slate-50 transition-colors ${isToday ? 'bg-blue-50/30' : ''}`}>
                <span className={`text-sm font-medium ${isToday ? 'text-blue-600' : 'text-slate-400'} mb-1 block`}>
                  {day}
                </span>
                
                <div className="space-y-1 overflow-y-auto max-h-[80px]">
                  {dayInspections.map(ins => {
                    const typeColor = typeColors[ins.type] || '#64748b';
                    return (
                    <div 
                      key={ins.id}
                      onClick={() => onEdit(ins)}
                      className="cursor-pointer text-[10px] p-1 rounded bg-white border border-slate-200 shadow-sm hover:ring-1 hover:ring-blue-300 truncate"
                      style={{ borderLeftColor: typeColor, borderLeftWidth: '3px' }}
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
        </div>
      </div>
    </div>
  );
};