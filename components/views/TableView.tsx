import React, { useState, useMemo } from 'react';
import { ViewProps, InspectionStatus } from '../../types';
import { StatusBadge, TypeBadge } from '../ui/Badge';
import { Edit2, Eye, Filter, X, MapPin } from 'lucide-react';

export const TableView: React.FC<ViewProps> = ({ inspections, onEdit, currentUser, readOnly, typeColors }) => {
  const canEditAny = currentUser.role === 'OWNER' || currentUser.role === 'EDITOR';

  // Filter States
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [dateStart, setDateStart] = useState<string>('');
  const [dateEnd, setDateEnd] = useState<string>('');

  // Get unique types from typeColors keys
  const availableTypes = useMemo(() => Object.keys(typeColors), [typeColors]);

  const filteredInspections = useMemo(() => {
    return inspections.filter(card => {
        // Status Filter
        if (statusFilter !== 'ALL' && card.status !== statusFilter) return false;
        
        // Type Filter
        if (typeFilter !== 'ALL' && card.type !== typeFilter) return false;
        
        // Date Range Filter
        if (dateStart && card.startDate < dateStart) return false;
        if (dateEnd && card.endDate > dateEnd) return false;

        return true;
    }).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()); // ORDENAMIENTO POR FECHA
  }, [inspections, statusFilter, typeFilter, dateStart, dateEnd]);

  const clearFilters = () => {
      setStatusFilter('ALL');
      setTypeFilter('ALL');
      setDateStart('');
      setDateEnd('');
  }

  const hasActiveFilters = statusFilter !== 'ALL' || typeFilter !== 'ALL' || dateStart !== '' || dateEnd !== '';

  return (
    <div className="flex-1 overflow-hidden flex flex-col h-full bg-slate-50/50">
      {/* Filter Bar */}
      <div className="px-6 py-4 bg-white border-b border-slate-200 flex flex-wrap gap-4 items-end shadow-sm z-10">
        <div className="flex items-center gap-2 text-slate-500 mb-1.5 mr-2">
            <Filter className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Filtros</span>
        </div>
        
        <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Estado</label>
            <select 
                className="border border-slate-300 rounded-md text-sm px-2 py-1.5 bg-white focus:ring-2 focus:ring-blue-100 outline-none text-slate-700 min-w-[140px]"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
            >
                <option value="ALL">Todos los Estados</option>
                {Object.values(InspectionStatus).map(s => (
                    <option key={s} value={s}>{s}</option>
                ))}
            </select>
        </div>

        <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Tipo</label>
            <select 
                className="border border-slate-300 rounded-md text-sm px-2 py-1.5 bg-white focus:ring-2 focus:ring-blue-100 outline-none text-slate-700 min-w-[140px]"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
            >
                <option value="ALL">Todos los Tipos</option>
                {availableTypes.map(t => (
                    <option key={t} value={t}>{t}</option>
                ))}
            </select>
        </div>

            <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Desde</label>
            <input 
                type="date"
                className="border border-slate-300 rounded-md text-sm px-2 py-1.5 bg-white focus:ring-2 focus:ring-blue-100 outline-none text-slate-700"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
            />
        </div>

        <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Hasta</label>
            <input 
                type="date"
                className="border border-slate-300 rounded-md text-sm px-2 py-1.5 bg-white focus:ring-2 focus:ring-blue-100 outline-none text-slate-700"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
            />
        </div>

        {hasActiveFilters && (
            <button 
                onClick={clearFilters}
                className="mb-0.5 ml-auto text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-md transition-colors flex items-center gap-1 font-medium"
            >
                <X className="w-3 h-3" /> Limpiar Filtros
            </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="inline-block min-w-full align-middle border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Título / Proyecto</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Tipo</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Estado</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Fechas</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Participantes</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
                {filteredInspections.length === 0 ? (
                    <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm">
                            No se encontraron inspecciones con los filtros seleccionados.
                        </td>
                    </tr>
                ) : (
                    filteredInspections.map((card) => {
                    const showEditButton = !readOnly && canEditAny;

                    return (
                    <tr key={card.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-slate-900">{card.title}</span>
                                {card.locationLink && (
                                    <a 
                                        href={card.locationLink} 
                                        target="_blank" 
                                        rel="noreferrer" 
                                        onClick={e => e.stopPropagation()} 
                                        className="text-slate-400 hover:text-red-500" 
                                        title="Ver ubicación"
                                    >
                                        <MapPin className="w-3.5 h-3.5" />
                                    </a>
                                )}
                            </div>
                            <span className="text-xs text-slate-500">{card.subContext || card.context}</span>
                        </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                        <TypeBadge type={card.type} colorCode={typeColors[card.type]} />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={card.status} />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-xs text-slate-700">
                            <p>In: {card.startDate}</p>
                            <p className="text-slate-400">Fin: {card.endDate}</p>
                        </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-xs text-slate-500 max-w-xs truncate" title={card.participants}>
                            {card.participants || '-'}
                        </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button 
                            onClick={() => onEdit(card)}
                            className={`transition-colors ${showEditButton ? 'text-slate-400 hover:text-blue-600' : 'text-slate-300 hover:text-slate-500'}`}
                            title={showEditButton ? "Editar" : "Ver Detalle"}
                        >
                            {showEditButton ? <Edit2 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        </td>
                    </tr>
                    )})
                )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};