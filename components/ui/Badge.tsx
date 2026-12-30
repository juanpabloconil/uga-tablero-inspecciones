import React from 'react';
import { InspectionStatus } from '../../types';
import { STATUS_STYLES } from '../../utils/status';

export const StatusBadge: React.FC<{ status: InspectionStatus }> = ({ status }) => {
  return (
    <span className={`px-2 py-0.5 rounded whitespace-nowrap text-[10px] uppercase font-bold tracking-wide border ${STATUS_STYLES[status]?.badge || "bg-slate-100 text-slate-800 border-slate-200"}`}>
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