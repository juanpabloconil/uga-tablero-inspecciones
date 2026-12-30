import { InspectionCard, InspectionType, InspectionStatus, InspectionTypeConfig, User, UserRole, UserStatus, ProjectConfig } from '../types';
import { db, isFirebaseConfigured } from './firebase';
import { todayISO } from '../utils/dates';
import { getVisibleProjects } from '../utils/projects';
import { collection, getDocs, doc, setDoc, writeBatch, getDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';

// CLAVES Y CONSTANTES
const STORAGE_KEY = 'uga_inspections_data';
const TYPES_KEY = 'uga_inspection_types';
const SETTINGS_KEY = 'uga_system_settings';
const PROJECTS_KEY = 'uga_projects_list'; // Clave para LocalStorage

const COLLECTION_INSPECTIONS = 'inspections';
const COLLECTION_CONFIG = 'config';
const COLLECTION_USERS = 'users';

const DOC_TYPES = 'inspection_types';
const DOC_SETTINGS = 'system_settings';
const DOC_PROJECTS = 'projects_list'; // Documento en Firestore

// DATOS INICIALES (SEMILLA)
const SEED_DATA: InspectionCard[] = [
  {
    id: '1',
    title: 'Monitoreo de Calidad de Agua - Río Grande',
    type: InspectionType.HIDRICA,
    context: 'Proyecto PSJ',
    subContext: 'Valle de Lixiviación',
    startDate: todayISO(),
    endDate: todayISO(),
    status: InspectionStatus.REALIZADA,
    participants: 'UGA, Irrigación',
    observations: 'Caudal normal, turbidez baja.',
    additionalNotes: '', 
    attachments: [], 
    history: [
        { date: new Date().toISOString(), user: 'Sistema', action: 'Creación inicial' }
    ],
    createdBy: 'system'
  }
];

const SEED_TYPES: InspectionTypeConfig[] = [
    { id: '1', name: InspectionType.AMBIENTAL, color: '#10b981' },
    { id: '2', name: InspectionType.HIDRICA, color: '#0ea5e9' },
    { id: '3', name: InspectionType.SEGURIDAD, color: '#f59e0b' },
    { id: '4', name: InspectionType.OPERATIVA, color: '#64748b' },
    { id: '5', name: InspectionType.INTERINSTITUCIONAL, color: '#8b5cf6' },
    { id: '6', name: InspectionType.HITO, color: '#ef4444' },
];

// Semilla actualizada a Objetos
const SEED_PROJECTS: ProjectConfig[] = [
    { name: 'Proyecto PSJ', members: [] }, // members vacío = visible solo para administradores
    { name: 'Distrito MDMO', members: [] }
];

// Renombres de tipos: nombre anterior -> nombre nuevo
export type TypeRenames = Record<string, string>;

// Firestore admite hasta 500 escrituras por batch
const MAX_BATCH_WRITES = 500;

const DEFAULT_SETTINGS = {
    adminName: 'Director UGA',
    adminEmail: 'uga.minera@gmail.com',
    orgName: 'UGA',
    validationEmail: 'uga.minera@gmail.com'
};

// Helper para migrar datos antiguos (strings) a nuevos (ProjectConfig)
const migrateProjects = (data: any[]): ProjectConfig[] => {
    if (!data || data.length === 0) return SEED_PROJECTS;
    // Si el primer elemento es string, asumimos formato antiguo
    if (typeof data[0] === 'string') {
        return data.map(name => ({ name: name as string, members: [] }));
    }
    return data as ProjectConfig[];
};

// --- IMPLEMENTACIÓN LOCAL STORAGE (FALLBACK) ---
const LocalStorageService = {
    getInspections: async (_user: User, _projects: ProjectConfig[]): Promise<InspectionCard[]> => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) { localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATA)); return SEED_DATA; }
        const data = JSON.parse(stored);
        return data.map((item: any) => ({
            ...item,
            status: item.status === 'REPROGRAMADA' ? InspectionStatus.FINALIZADA : item.status,
            additionalNotes: item.additionalNotes || '',
            attachments: item.attachments || []
        }));
    },
    saveInspection: async (card: InspectionCard): Promise<InspectionCard> => {
        const currentData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const index = currentData.findIndex((c: InspectionCard) => c.id === card.id);
        
        const savedCard = { 
            ...card,
            additionalNotes: card.additionalNotes || '',
            attachments: card.attachments || []
        };
        
        if (!savedCard.id) savedCard.id = Math.random().toString(36).substr(2, 9);
        if (index >= 0) { currentData[index] = savedCard; } else { currentData.push(savedCard); }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData));
        return savedCard;
    },
    deleteInspection: async (id: string): Promise<void> => {
        const currentData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const newData = currentData.filter((c: InspectionCard) => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    },
    // --- TYPES ---
    getTypes: async (): Promise<InspectionTypeConfig[]> => {
        const stored = localStorage.getItem(TYPES_KEY);
        if (!stored) return SEED_TYPES;
        return JSON.parse(stored);
    },
    saveTypes: async (types: InspectionTypeConfig[], renames: TypeRenames = {}) => {
        const cards: InspectionCard[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(
            cards.map(c => ({ ...c, type: renames[c.type] ?? c.type }))
        ));
        localStorage.setItem(TYPES_KEY, JSON.stringify(types));
    },
    // --- PROJECTS (Gestión de Pestañas) ---
    getProjects: async (_user: User): Promise<ProjectConfig[]> => {
        const stored = localStorage.getItem(PROJECTS_KEY);
        if (!stored) return SEED_PROJECTS;
        const parsed = JSON.parse(stored);
        return migrateProjects(parsed);
    },
    saveProjects: async (projects: ProjectConfig[]) => {
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
    },
    // --- SETTINGS ---
    getSettings: async () => {
        const stored = localStorage.getItem(SETTINGS_KEY);
        if (!stored) return DEFAULT_SETTINGS;
        return JSON.parse(stored);
    },
    saveSettings: async (settings: any) => {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    },
    // --- USER MOCK ---
    syncUserProfile: async (authUser: any): Promise<User> => {
        return {
            id: 'local-user',
            name: 'Usuario Local',
            email: 'local@uga.gov.ar',
            role: 'OWNER',
            status: 'APPROVED',
            avatarInitials: 'LOC'
        };
    },
    getAllUsers: async (): Promise<User[]> => { return []; },
    updateUserStatus: async (userId: string, role: UserRole, status: UserStatus) => { console.log('Local update'); }
};

// --- IMPLEMENTACIÓN FIREBASE (CLOUD) ---
const FirebaseService = {
    getInspections: async (user: User, projects: ProjectConfig[]): Promise<InspectionCard[]> => {
        if (!db) return [];
        try {
            // Las reglas de Firestore rechazan una consulta que pueda traer datos ajenos,
            // así que quien no es administrador pide proyecto por proyecto.
            const inspectionsRef = collection(db, COLLECTION_INSPECTIONS);
            const snapshots = user.role === 'OWNER'
                ? [await getDocs(inspectionsRef)]
                : await Promise.all(getVisibleProjects(user, projects).map(p =>
                    getDocs(query(inspectionsRef, where('context', '==', p.name)))
                ));

            return snapshots.flatMap(s => s.docs).map(doc => {
                const data = doc.data() as InspectionCard;
                return {
                    ...data,
                    status: data.status === 'REPROGRAMADA' as any ? InspectionStatus.FINALIZADA : data.status,
                    additionalNotes: data.additionalNotes ?? '',
                    attachments: data.attachments ?? []
                };
            });
        } catch (e) {
            console.error("Error obteniendo inspecciones:", e);
            throw e;
        }
    },

    saveInspection: async (card: InspectionCard): Promise<InspectionCard> => {
        if (!db) throw new Error("Firebase no inicializado");
        
        const cardToSave = { 
            ...card,
            additionalNotes: card.additionalNotes ?? '',
            attachments: card.attachments ?? []
        };
        
        if (!cardToSave.id) cardToSave.id = Math.random().toString(36).substr(2, 9);
        try {
            await setDoc(doc(db, COLLECTION_INSPECTIONS, cardToSave.id), cardToSave);
            return cardToSave;
        } catch (e) {
            console.error("Error guardando inspección:", e);
            throw e;
        }
    },

    deleteInspection: async (id: string): Promise<void> => {
        if (!db) throw new Error("Firebase no inicializado");
        try {
            await deleteDoc(doc(db, COLLECTION_INSPECTIONS, id));
        } catch (e) {
            console.error("Error eliminando inspección:", e);
            throw e;
        }
    },

    // --- TYPES (Firestore Config) ---
    getTypes: async (): Promise<InspectionTypeConfig[]> => {
        if (!db) return SEED_TYPES;
        try {
            const docRef = doc(db, COLLECTION_CONFIG, DOC_TYPES);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                return docSnap.data().types as InspectionTypeConfig[];
            }
            return SEED_TYPES;
        } catch (e) {
            // No devolver los valores de ejemplo: al guardar pisarían los reales
            console.error("Error obteniendo tipos:", e);
            throw e;
        }
    },

    saveTypes: async (types: InspectionTypeConfig[], renames: TypeRenames = {}) => {
        if (!db) return;
        try {
            // Buscamos todas las tarjetas afectadas antes de escribir, para que
            // un intercambio de nombres (A -> B y B -> A) no las mezcle.
            const inspectionsRef = collection(db, COLLECTION_INSPECTIONS);
            const affected = (await Promise.all(
                Object.entries(renames).map(async ([oldName, newName]) => {
                    const snap = await getDocs(query(inspectionsRef, where('type', '==', oldName)));
                    return snap.docs.map(d => ({ ref: d.ref, newName }));
                })
            )).flat();

            // Solo se toca el campo `type`, para no pisar ediciones de otros usuarios.
            // La configuración va en el primer batch, junto con las tarjetas.
            let batch = writeBatch(db);
            batch.set(doc(db, COLLECTION_CONFIG, DOC_TYPES), { types }, { merge: true });
            let writes = 1;
            for (const { ref, newName } of affected) {
                if (writes === MAX_BATCH_WRITES) {
                    await batch.commit();
                    batch = writeBatch(db);
                    writes = 0;
                }
                batch.update(ref, { type: newName });
                writes++;
            }
            await batch.commit();
        } catch (e) {
            console.error("Error guardando tipos:", e);
            throw e;
        }
    },

    // --- PROJECTS (Firestore Config) ---
    getProjects: async (user: User): Promise<ProjectConfig[]> => {
        if (!db) return SEED_PROJECTS;
        try {
            const docRef = doc(db, COLLECTION_CONFIG, DOC_PROJECTS);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                const projects = migrateProjects(data.projects);
                // Bases anteriores a las reglas de acceso: el administrador completa `access`
                if (!data.access && user.role === 'OWNER') await FirebaseService.saveProjects(projects);
                return projects;
            } else if (user.role !== 'OWNER') {
                return [];
            } else {
                // Inicializar si no existe con la lista por defecto
                await FirebaseService.saveProjects(SEED_PROJECTS);
                return SEED_PROJECTS;
            }
        } catch (e) {
            console.error("Error obteniendo proyectos:", e);
            throw e;
        }
    },

    saveProjects: async (projects: ProjectConfig[]) => {
        if (!db) return;
        try {
            const docRef = doc(db, COLLECTION_CONFIG, DOC_PROJECTS);
            // `access` repite los miembros como mapa porque las reglas no pueden recorrer listas.
            // Sin merge: así no quedan permisos de proyectos eliminados.
            const access = Object.fromEntries(projects.map(p => [p.name, p.members ?? []]));
            await setDoc(docRef, { projects, access });
        } catch (e) {
            console.error("Error guardando proyectos:", e);
            throw e;
        }
    },

    // --- SYSTEM SETTINGS (Firestore Config) ---
    getSettings: async () => {
        if (!db) return DEFAULT_SETTINGS;
        try {
            const docRef = doc(db, COLLECTION_CONFIG, DOC_SETTINGS);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                return docSnap.data();
            }
            return DEFAULT_SETTINGS;
        } catch (e) {
            console.error("Error obteniendo configuración:", e);
            throw e;
        }
    },

    saveSettings: async (settings: any) => {
        if (!db) return;
        try {
            const docRef = doc(db, COLLECTION_CONFIG, DOC_SETTINGS);
            await setDoc(docRef, settings, { merge: true });
        } catch (e) {
            console.error("Error guardando configuración:", e);
            throw e;
        }
    },

    // --- USUARIOS ---
    syncUserProfile: async (authUser: any): Promise<User> => {
        if (!db) throw new Error("No DB");
        
        const userRef = doc(db, COLLECTION_USERS, authUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            const userData = userSnap.data() as User;
            await updateDoc(userRef, { lastLogin: new Date().toISOString() });
            return userData;
        } else {
            // Siempre entra pendiente y como lector: lo aprueba un administrador.
            // El primer administrador se define a mano en la consola (ver README).
            const newUser: User = {
                id: authUser.uid,
                name: authUser.displayName || 'Usuario',
                email: authUser.email || '',
                role: 'VIEWER',
                status: 'PENDING',
                avatarInitials: (authUser.displayName || 'U').substring(0, 2).toUpperCase(),
                photoURL: authUser.photoURL ?? '',
                lastLogin: new Date().toISOString()
            };

            await setDoc(userRef, newUser);
            return newUser;
        }
    },

    getAllUsers: async (): Promise<User[]> => {
        if (!db) return [];
        const snap = await getDocs(collection(db, COLLECTION_USERS));
        return snap.docs.map(d => d.data() as User);
    },

    updateUserStatus: async (userId: string, role: UserRole, status: UserStatus) => {
        if (!db) return;
        const userRef = doc(db, COLLECTION_USERS, userId);
        await updateDoc(userRef, { role, status });
    }
};

export const StorageService = isFirebaseConfigured ? FirebaseService : LocalStorageService;