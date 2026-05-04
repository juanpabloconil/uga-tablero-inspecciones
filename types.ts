
export enum InspectionType {
  AMBIENTAL = 'AMBIENTAL',
  HIDRICA = 'HÍDRICA',
  SEGURIDAD = 'SEGURIDAD',
  OPERATIVA = 'OPERATIVA',
  INTERINSTITUCIONAL = 'INTERINST.',
  HITO = 'HITO CRÍTICO',
}

export enum InspectionStatus {
  PLANIFICADA = 'PLANIFICADA',
  EN_CURSO = 'EN CURSO',
  REALIZADA = 'REALIZADA',
  OBSERVADA = 'OBSERVADA',
  FINALIZADA = 'FINALIZADA',
}

export interface LogEntry {
  date: string;
  user: string;
  action: string;
}

export interface Attachment {
  id: string; // Se mantiene para keys de React
  name: string;
  url: string;
  uploadedAt: string;
  size?: number;
  type?: string;
}

export interface InspectionCard {
  id: string;
  title: string;
  type: string; 
  context: string; 
  subContext?: string; 
  startDate: string; // ISO Date YYYY-MM-DD
  endDate: string; // ISO Date YYYY-MM-DD
  status: InspectionStatus;
  participants: string; 
  observations: string;
  additionalNotes?: string; // Campo actualizado
  attachments?: Attachment[]; // Campo actualizado
  locationLink?: string; 
  history: LogEntry[];
  createdBy: string;
}

export interface InspectionTypeConfig {
    id: string;
    name: string;
    color: string;
}

// Nueva interfaz para configuración de proyectos
export interface ProjectConfig {
    name: string;       // ID y Nombre visual (se usa como contexto en las tarjetas)
    members: string[];  // Array de UserIDs que tienen acceso a este proyecto
    description?: string;
}

export type ViewMode = 'KANBAN' | 'CALENDAR' | 'GANTT' | 'TABLE';

// --- AUTH TYPES ---

export type UserRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface User {
  id: string; // Firebase UID
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  avatarInitials: string;
  photoURL?: string;
  lastLogin?: string;
}

export interface AccessRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestDate: string;
}

export interface ViewProps {
  inspections: InspectionCard[];
  onUpdateStatus: (id: string, newStatus: InspectionStatus) => void;
  onEdit: (card: InspectionCard) => void;
  readOnly: boolean;
  currentUser: User;
  typeColors: Record<string, string>; 
}
