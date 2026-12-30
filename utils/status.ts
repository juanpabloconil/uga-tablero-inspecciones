import { InspectionStatus } from '../types';

// Colores y textos de cada estado, compartidos por todas las vistas.
export const STATUS_STYLES: Record<InspectionStatus, { label: string; plural: string; solid: string; badge: string }> = {
  [InspectionStatus.PLANIFICADA]: { label: 'Planificada', plural: 'Planificadas', solid: 'bg-blue-500', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  [InspectionStatus.EN_CURSO]: { label: 'En curso', plural: 'En curso', solid: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  [InspectionStatus.REALIZADA]: { label: 'Realizada', plural: 'Realizadas', solid: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  [InspectionStatus.OBSERVADA]: { label: 'Observada', plural: 'Observadas', solid: 'bg-red-500', badge: 'bg-red-100 text-red-800 border-red-200' },
  [InspectionStatus.FINALIZADA]: { label: 'Finalizada', plural: 'Finalizadas', solid: 'bg-purple-500', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
};
