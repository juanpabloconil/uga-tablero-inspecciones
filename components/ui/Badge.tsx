import React from 'react';
import { InspectionStatus } from '../../types';

export const StatusBadge: React.FC<{ status: InspectionStatus }> = ({ status }) => {
  const styles = {
    [InspectionStatus.PLANIFICADA]: "bg-blue-100 text-blue-800 border-blue-200",
    [InspectionStatus.EN_CURSO]: "bg-amber-100 text-amber-800 border-amber-200",
    [InspectionStatus.REALIZADA]: "bg-emerald-100 text-emerald-800 border-emerald-200",
    [InspectionStatus.OBSERVADA]: "bg-red-100 text-red-800 border-red-200",
    [InspectionStatus.FINALIZADA]: "bg-purple-100 text-purple-800 border-purple-200",
  };

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wide border ${styles[status] || "bg-slate-100 text-slate-800 border-slate-200"}`}>
      {status}
    </span>
  );
};

export const TypeBadge: React.FC<{ type: string; colorCode?: string }> = ({ type, colorCode }) => {
    // Default fallback color (Slate-500) if no code provided
    const baseColor = colorCode || '#64748b'; 

    return (
        <span 
            className="px-1.5 py-0.5 rounded text-[10px] font-medium truncate border transition-colors max-w-[120px] inline-block align-middle"
            style={{
                backgroundColor: `${baseColor}15`, // Hex transparency ~8%
                color: baseColor,
                borderColor: `${baseColor}40` // Hex transparency ~25%
            }}
            title={type}
        >
            {type}
        </span>
    )
}