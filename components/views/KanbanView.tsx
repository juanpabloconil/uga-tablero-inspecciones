import React, { useState } from 'react';
import { InspectionCard, InspectionStatus, ViewProps } from '../../types';
import { StatusBadge, TypeBadge } from '../ui/Badge';
import { Calendar, Users, FileText, Lock, MapPin } from 'lucide-react';

export const KanbanView: React.FC<ViewProps> = ({ inspections, onUpdateStatus, onEdit, readOnly, currentUser, typeColors }) => {
  const columns = Object.values(InspectionStatus);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const canEditAny = currentUser.role === 'OWNER' || currentUser.role === 'EDITOR';

  const handleDragStart = (e: React.DragEvent, card: InspectionCard) => {
    // Permission check: Global ReadOnly prop OR Role check
    if (readOnly || !canEditAny) {
        e.preventDefault();
        return;
    }
    setDraggedId(card.id);
    e.dataTransfer.setData("text/plain", card.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!readOnly) {
        e.dataTransfer.dropEffect = "move";
    }
  };

  const handleDrop = (e: React.DragEvent, status: InspectionStatus) => {
    e.preventDefault();
    if (readOnly) return;

    const id = e.dataTransfer.getData("text/plain");
    if (id && id === draggedId) {
      onUpdateStatus(id, status);
    }
    setDraggedId(null);
  };

  return (
    <div className="flex flex-1 overflow-x-auto gap-4 p-4 h-full">
      {columns.map((status) => (
        <div 
          key={status}
          className="flex-shrink-0 w-80 flex flex-col bg-slate-100/50 rounded-lg border border-slate-200 h-full max-h-full"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, status)}
        >
          {/* Column Header */}
          <div className="p-3 border-b border-slate-200 bg-slate-50 rounded-t-lg flex justify-between items-center sticky top-0 z-10">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{status}</h3>
            <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">
              {inspections.filter(i => i.status === status).length}
            </span>
          </div>

          {/* Cards Container */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {inspections
              .filter((i) => i.status === status)
              .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()) // ORDENAMIENTO POR FECHA ASCENDENTE
              .map((card) => {
                const isDraggable = !readOnly && canEditAny;

                return (
                    <div
                    key={card.id}
                    draggable={isDraggable}
                    onDragStart={(e) => handleDragStart(e, card)}
                    onClick={() => onEdit(card)}
                    className={`
                        group bg-white p-3 rounded border shadow-sm transition-all
                        ${readOnly 
                            ? 'cursor-pointer hover:bg-slate-50 border-slate-200' 
                            : (canEditAny 
                                ? 'cursor-grab active:cursor-grabbing hover:shadow-md hover:border-blue-300 border-slate-200' 
                                : 'cursor-pointer bg-slate-50/80 border-slate-100 opacity-90'
                              )
                        }
                        ${draggedId === card.id ? 'opacity-50' : 'opacity-100'}
                    `}
                    >
                    <div className="flex justify-between items-start mb-2">
                        <TypeBadge type={card.type} colorCode={typeColors[card.type]} />
                        <div className="flex items-center gap-2">
                            {card.subContext && (
                                card.locationLink ? (
                                    <a 
                                        href={card.locationLink}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={e => e.stopPropagation()}
                                        className="text-[10px] text-blue-500 font-mono truncate max-w-[100px] hover:underline flex items-center gap-1"
                                        title={`Ver ${card.subContext} en mapa`}
                                    >
                                        <MapPin className="w-3 h-3" />
                                        {card.subContext}
                                    </a>
                                ) : (
                                    <span className="text-[10px] text-slate-400 font-mono truncate max-w-[80px]" title={card.subContext}>
                                        {card.subContext}
                                    </span>
                                )
                            )}
                            {!canEditAny && !readOnly && (
                                <Lock className="w-3 h-3 text-slate-400" />
                            )}
                        </div>
                    </div>
                    
                    <h4 className="text-sm font-semibold text-slate-800 leading-tight mb-2 group-hover:text-blue-700">
                        {card.title}
                    </h4>

                    <div className="space-y-1.5">
                        <div className="flex items-center text-xs text-slate-500">
                        <Calendar className="w-3 h-3 mr-1.5 opacity-70" />
                        <span>{card.startDate}</span>
                        </div>
                        {card.participants && (
                            <div className="flex items-center text-xs text-slate-500">
                            <Users className="w-3 h-3 mr-1.5 opacity-70" />
                            <span className="truncate max-w-[180px]">{card.participants}</span>
                            </div>
                        )}
                        {card.observations && (
                            <div className="flex items-center text-xs text-slate-400 mt-2 pt-2 border-t border-slate-100">
                            <FileText className="w-3 h-3 mr-1.5 opacity-70" />
                            <span className="truncate italic">Hay observaciones</span>
                            </div>
                        )}
                    </div>
                    </div>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
};