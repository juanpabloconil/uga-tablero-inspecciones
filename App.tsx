import React, { useState, useMemo, useEffect } from 'react';
import { 
  ViewMode, 
  InspectionCard, 
  InspectionStatus, 
  User,
  UserRole,
  AccessRequest,
  InspectionTypeConfig,
  LogEntry,
  ProjectConfig
} from './types';
import { KanbanView } from './components/views/KanbanView';
import { TableView } from './components/views/TableView';
import { CalendarView } from './components/views/CalendarView';
import { GanttView } from './components/views/GanttView';
import { EditModal } from './components/EditModal';
import { NewProjectModal } from './components/NewProjectModal';
import { DeleteProjectModal } from './components/DeleteProjectModal';
import { UserBadge } from './components/ui/UserBadge';
import { RequestAccessModal, AdminAccessModal } from './components/AccessModals';
import { SettingsModal } from './components/SettingsModal';
import { ProjectAccessModal } from './components/ProjectAccessModal';
import { Button } from './components/ui/Button';
import { StorageService, TypeRenames } from './services/storage'; 
import { auth, provider, isFirebaseConfigured } from './services/firebase';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';

import { 
  LayoutGrid, 
  Calendar as CalendarIcon, 
  List, 
  Clock, 
  Plus, 
  ClipboardCheck, 
  FolderOpen,
  Settings,
  Loader2,
  Lock,
  Share2, 
  UserPlus,
  Users,
  Trash2
} from 'lucide-react';

export default function App() {
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // --- SYSTEM SETTINGS STATE ---
  const [systemSettings, setSystemSettings] = useState({
    adminName: 'Director UGA',
    adminEmail: 'uga.minera@gmail.com',
    orgName: 'UGA',
    validationEmail: 'uga.minera@gmail.com'
  });

  // Dynamic Type Definitions State
  const [inspectionTypes, setInspectionTypes] = useState<InspectionTypeConfig[]>([]);

  // Computed map for easy O(1) color lookup in views
  const typeColors = useMemo(() => {
    const colors: Record<string, string> = {};
    inspectionTypes.forEach(t => {
        colors[t.name] = t.color;
    });
    return colors;
  }, [inspectionTypes]);

  // State for dynamic projects - Ahora es Array de Objetos
  const [projects, setProjects] = useState<ProjectConfig[]>([
      { name: 'Proyecto PSJ', members: [] },
      { name: 'Distrito MDMO', members: [] }
  ]);
  const [activeTab, setActiveTab] = useState<string>('Proyecto PSJ');
  
  // Modals State
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isRequestAccessModalOpen, setIsRequestAccessModalOpen] = useState(false);
  const [isAdminAccessModalOpen, setIsAdminAccessModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  // Nuevo modal para permisos de proyecto
  const [isProjectAccessModalOpen, setIsProjectAccessModalOpen] = useState(false);
  // Modal de borrado de proyecto
  const [isDeleteProjectModalOpen, setIsDeleteProjectModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  
  const [viewMode, setViewMode] = useState<ViewMode>('KANBAN');
  
  // DATA STATE
  const [inspections, setInspections] = useState<InspectionCard[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [editingCard, setEditingCard] = useState<InspectionCard | null>(null);

  // Computed Permissions
  const canEditGlobal = currentUser?.role === 'OWNER' || currentUser?.role === 'EDITOR';
  const canManage = currentUser?.role === 'OWNER';
  const isApproved = currentUser?.status === 'APPROVED';

  // Define readOnly status for the modal based on role
  const isModalReadOnly = useMemo(() => {
    if (!currentUser) return true;
    if (currentUser.role === 'OWNER' || currentUser.role === 'EDITOR') return false;
    return true; // VIEWER
  }, [currentUser]);

  // --- AUTH LISTENER ---
  useEffect(() => {
      if (auth) {
        // @ts-ignore
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    // @ts-ignore
                    const userProfile = await StorageService.syncUserProfile(firebaseUser);
                    setCurrentUser(userProfile);
                } catch (e) {
                    console.error("Error syncing user profile", e);
                    alert("Error al sincronizar perfil de usuario.");
                }
            } else {
                setCurrentUser(null);
            }
            setIsAuthLoading(false);
        });

        return () => unsubscribe();
      } else {
         setIsAuthLoading(false);
      }
  }, []);

  // --- DATA LOADING ---
  useEffect(() => {
    if (!currentUser || !isApproved) return;

    const loadData = async () => {
        setIsLoadingData(true);
        try {
            // @ts-ignore
            const [data, types, settings, loadedProjects] = await Promise.all([
                StorageService.getInspections(),
                StorageService.getTypes(),
                // @ts-ignore
                StorageService.getSettings(),
                // @ts-ignore
                StorageService.getProjects()
            ]);
            
            setInspections(data);
            setInspectionTypes(types);
            
            if (settings) {
                // @ts-ignore
                setSystemSettings(settings);
            }

            if (loadedProjects && Array.isArray(loadedProjects) && loadedProjects.length > 0) {
                setProjects(loadedProjects);
                
                // Si la pestaña actual no existe en la lista cargada (por nombre), cambiar a la primera
                const activeExists = loadedProjects.some((p: ProjectConfig) => p.name === activeTab);
                if (!activeExists) {
                    // Cuidado: hay que ver si el usuario tiene permiso para ver el primero
                    // Pero la logica de filtrado se hace en el render, aqui solo seteamos estado crudo
                    setActiveTab(loadedProjects[0].name);
                }
            }
        } catch (error) {
            console.error("Error loading data:", error);
        } finally {
            setIsLoadingData(false);
        }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, isApproved]);

  // --- COMPUTED: VISIBLE PROJECTS ---
  // Filtramos qué proyectos puede ver el usuario actual
  const visibleProjects = useMemo(() => {
      if (!currentUser) return [];
      
      // ADMIN/OWNER ve todo
      if (currentUser.role === 'OWNER') return projects;

      // El resto ve solo los proyectos donde es miembro.
      // Un proyecto sin miembros queda visible únicamente para administradores.
      return projects.filter(p => p.members?.includes(currentUser.id));
  }, [projects, currentUser]);

  const canSeeActiveProject = visibleProjects.some(p => p.name === activeTab);

  // Efecto de seguridad: Si el usuario pierde acceso al tab activo, moverlo
  useEffect(() => {
      if (visibleProjects.length > 0) {
          if (!canSeeActiveProject) {
              setActiveTab(visibleProjects[0].name);
          }
      }
  }, [visibleProjects, canSeeActiveProject]);


  // --- ACTIONS ---
  const handleLogin = async () => {
      try {
          setIsAuthLoading(true);
          // @ts-ignore
          await signInWithPopup(auth, provider);
      } catch (e) {
          console.error("Login error", e);
          alert("Error al iniciar sesión con Google.");
          setIsAuthLoading(false);
      }
  };

  const handleLogout = async () => {
      // @ts-ignore
      if (isFirebaseConfigured) await signOut(auth);
      window.location.reload();
  };

  const filteredInspections = useMemo(() => {
    if (!canSeeActiveProject) return [];
    return inspections.filter(i => i.context === activeTab);
  }, [inspections, activeTab, canSeeActiveProject]);

  const handleUpdateStatus = async (id: string, newStatus: InspectionStatus) => {
    if (!canEditGlobal || !currentUser) return;
    
    const originalInspections = [...inspections];
    const cardToUpdate = inspections.find(c => c.id === id);
    if (!cardToUpdate) return;

    const newHistoryEntry: LogEntry = {
        date: new Date().toISOString(),
        user: currentUser.name,
        action: `Cambio de estado: ${cardToUpdate.status} -> ${newStatus}`
    };

    const updatedCard = { 
        ...cardToUpdate, 
        status: newStatus, 
        history: [newHistoryEntry, ...cardToUpdate.history] 
    };

    setInspections(prev => prev.map(c => c.id === id ? updatedCard : c));

    try {
        await StorageService.saveInspection(updatedCard);
    } catch (e) {
        setInspections(originalInspections);
        alert("Error al guardar cambios. Verifique su conexión.");
    }
  };

  const handleSaveCard = async (card: InspectionCard) => {
    if (!canEditGlobal || !currentUser) return;
    
    // No alcanza con mirar card.id: al adjuntar archivos, una inspección nueva ya trae ID.
    const oldCard = inspections.find(c => c.id === card.id);
    const isNew = !oldCard;
    let finalCard = { ...card };

    if (oldCard) {
        const historyEntry: LogEntry = {
            date: new Date().toISOString(),
            user: currentUser.name,
            action: 'Editó la inspección'
        };
        finalCard.history = [historyEntry, ...oldCard.history];
    } else {
        finalCard.id = card.id || Math.random().toString(36).substr(2, 9);
        finalCard.createdBy = currentUser.email;
        finalCard.history = [
            { 
                date: new Date().toISOString(), 
                user: currentUser.name, 
                action: 'Creó la planificación' 
            }
        ];
    }

    if (isNew) {
        setInspections(prev => [...prev, finalCard]);
    } else {
        setInspections(prev => prev.map(c => c.id === finalCard.id ? finalCard : c));
    }
    setEditingCard(null);

    try {
        await StorageService.saveInspection(finalCard);
    } catch (e) {
        const data = await StorageService.getInspections();
        setInspections(data);
        alert("Error al guardar. Verifique permisos.");
    }
  };

  const handleDeleteCard = async (id: string) => {
      if (!canManage) return; 
      if (!confirm("¿Está seguro de que desea eliminar permanentemente esta planificación? Esta acción no se puede deshacer.")) return;

      const originalInspections = [...inspections];
      setInspections(prev => prev.filter(c => c.id !== id));
      setEditingCard(null);
      setIsEditModalOpen(false);

      try {
          // @ts-ignore
          await StorageService.deleteInspection(id);
      } catch (e) {
          console.error(e);
          setInspections(originalInspections);
          alert("Error al eliminar la inspección.");
      }
  };

  const handleAddProject = async (name: string) => {
    if (!canManage || !currentUser) return;
    
    // Crear nuevo objeto de proyecto
    // Por defecto, agregamos al creador como miembro
    const newProject: ProjectConfig = {
        name: name,
        members: [currentUser.id]
    };

    const newProjectList = [...projects, newProject];
    setProjects(newProjectList);
    setActiveTab(name);
    setIsProjectModalOpen(false);

    try {
        // @ts-ignore
        await StorageService.saveProjects(newProjectList);
    } catch (e) {
        console.error("Error saving projects:", e);
        alert("Error al guardar el nuevo proyecto.");
    }
  };

  const handleDeleteProject = (projectName: string) => {
      if (!canManage) return;
      setProjectToDelete(projectName);
      setIsDeleteProjectModalOpen(true);
  };

  const confirmDeleteProject = async () => {
      if (!canManage || !projectToDelete) return;

      const projectName = projectToDelete;
      setIsLoadingData(true);

      try {
          // 1. Find inspections to delete
          const inspectionsToDelete = inspections.filter(i => i.context === projectName);
          
          // 2. Delete inspections
          await Promise.all(inspectionsToDelete.map(i => StorageService.deleteInspection(i.id)));

          // 3. Update local inspections state
          setInspections(prev => prev.filter(i => i.context !== projectName));

          // 4. Update projects list
          const newProjectList = projects.filter(p => p.name !== projectName);
          setProjects(newProjectList);
          
          // 5. Save projects list
          // @ts-ignore
          await StorageService.saveProjects(newProjectList);

          // 6. Redirect active tab if needed
          if (activeTab === projectName) {
              if (newProjectList.length > 0) {
                  setActiveTab(newProjectList[0].name);
              } else {
                  setActiveTab(''); // Or handle empty state
              }
          }
          
          setIsDeleteProjectModalOpen(false);
          setProjectToDelete(null);

      } catch (e) {
          console.error("Error deleting project:", e);
          alert("Error al eliminar el proyecto y sus datos.");
      } finally {
          setIsLoadingData(false);
      }
  };

  const handleUpdateProjectMembers = async (updatedProject: ProjectConfig) => {
      const newProjectList = projects.map(p => p.name === updatedProject.name ? updatedProject : p);
      setProjects(newProjectList);
      try {
          // @ts-ignore
          await StorageService.saveProjects(newProjectList);
      } catch (e) {
          console.error("Error updating project members:", e);
          alert("Error al guardar los permisos del proyecto.");
      }
  };

  const openNewModal = () => {
    if (!canEditGlobal) return;
    setEditingCard(null);
    setIsEditModalOpen(true);
  };

  const openEditModal = (card: InspectionCard) => {
    setEditingCard(card);
    setIsEditModalOpen(true);
  };

  const handleSaveTypes = async (newTypes: InspectionTypeConfig[]) => {
      const renames: TypeRenames = {};
      inspectionTypes.forEach(oldType => {
          const newType = newTypes.find(t => t.id === oldType.id);
          if (newType && newType.name !== oldType.name) renames[oldType.name] = newType.name;
      });

      try {
          await StorageService.saveTypes(newTypes, renames);
          setInspectionTypes(newTypes);
          setInspections(prev => prev.map(c => renames[c.type] ? { ...c, type: renames[c.type] } : c));
      } catch (e) {
          console.error("Error saving types:", e);
          alert("Error al guardar los tipos de inspección.");
      }
  };

  const handleSaveSettings = async (newSettings: any) => {
      setSystemSettings(newSettings);
      try {
          // @ts-ignore
          await StorageService.saveSettings(newSettings);
      } catch (e) {
          console.error("Error saving settings:", e);
          alert("Error al guardar la configuración.");
      }
  };

  // --- RENDERING ---

  if (isAuthLoading) {
      return (
          <div className="h-screen w-full flex flex-col items-center justify-center bg-sky-50 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mb-2 text-sky-600" />
              <p className="text-sm font-medium">Conectando con UGA Digital...</p>
          </div>
      )
  }

  // LOGIN SCREEN
  if (!currentUser) {
      return (
        <div className="h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-sky-900 text-white p-6">
            <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl shadow-2xl border border-white/20 max-w-md w-full text-center">
                <div className="w-16 h-16 bg-white text-sky-900 rounded-lg flex items-center justify-center text-2xl font-bold mx-auto mb-6 shadow-lg">
                    {systemSettings.orgName || 'UGA'}
                </div>
                <h1 className="text-2xl font-bold mb-2">Sistema de Gestión Ambiental</h1>
                <p className="text-sky-200 text-sm mb-8">
                    Plataforma institucional para planificación y control de inspecciones. Acceso exclusivo personal autorizado.
                </p>
                <button 
                    onClick={handleLogin}
                    className="w-full bg-white text-slate-900 font-bold py-3 px-4 rounded-lg hover:bg-sky-50 transition-colors flex items-center justify-center gap-3 shadow-md"
                >
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5"/>
                    Ingresar con Google Institucional
                </button>
                <div className="mt-8 text-xs text-sky-300/60 flex items-center justify-center gap-2">
                    <Lock className="w-3 h-3" />
                    <span>Conexión Segura • v2.0 Cloud</span>
                </div>
            </div>
        </div>
      );
  }

  // PENDING APPROVAL SCREEN
  if (!isApproved) {
      return (
          <div className="h-screen w-full flex flex-col items-center justify-center bg-sky-50 text-slate-700 p-6">
               <div className="bg-white p-8 rounded-xl shadow-lg max-w-md text-center border border-slate-200">
                   <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                       <Clock className="w-6 h-6" />
                   </div>
                   <h2 className="text-xl font-bold text-slate-800 mb-2">Cuenta Pendiente de Aprobación</h2>
                   <p className="text-sm text-slate-500 mb-6">
                       Hola <strong>{currentUser.name}</strong>, tu solicitud de acceso ha sido registrada. 
                       El administrador del sistema debe autorizar tu ingreso.
                   </p>
                   <Button variant="secondary" onClick={handleLogout}>Cerrar Sesión</Button>
               </div>
          </div>
      )
  }

  return (
    <div className="h-screen w-full flex flex-col bg-sky-50 text-slate-800 font-sans">
      {!isFirebaseConfigured && (
          <div className="bg-amber-100 border-b border-amber-200 text-amber-800 text-xs text-center py-1 font-medium">
            ⚠ Modo Local / Demo: Base de datos no conectada. Eres Administrador temporal.
          </div>
      )}
      {/* HEADER */}
      <header className="bg-white border-b border-sky-100 h-16 flex items-center justify-between px-6 shadow-sm z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-sky-900 rounded flex items-center justify-center text-white font-bold">
            {systemSettings.orgName.substring(0,3)}
          </div>
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-none">Gestión de Inspecciones</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-wide">Unidad de Gestión Ambiental</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
            {canManage && (
              <button 
                onClick={() => setIsAdminAccessModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 shadow-sm transition-all hover:shadow-md"
              >
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Compartir</span>
              </button>
            )}

            {canManage && (
                <button 
                    onClick={() => setIsSettingsModalOpen(true)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                    title="Configuración del Sistema"
                >
                    <Settings className="w-5 h-5" />
                </button>
            )}
            
            <UserBadge 
                user={currentUser}
                pendingRequestsCount={0} 
                onRequestAccess={() => setIsRequestAccessModalOpen(true)}
                onManageAccess={() => setIsAdminAccessModalOpen(true)}
            />
        </div>
      </header>

      {/* SUB-HEADER / TABS & CONTROLS */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-sky-100 px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm z-10 sticky top-0">
        <div className="flex items-center gap-2 overflow-hidden flex-1">
            <div className="flex items-center gap-1 p-1 bg-sky-100/50 rounded-lg overflow-x-auto max-w-full">
            {visibleProjects.map(project => (
                <button 
                    key={project.name}
                    onClick={() => setActiveTab(project.name)}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all whitespace-nowrap ${activeTab === project.name ? 'bg-white text-sky-900 shadow-sm' : 'text-sky-600 hover:text-sky-800'}`}
                >
                    {project.name}
                </button>
            ))}
            
            {canManage && (
                <button 
                    onClick={() => setIsProjectModalOpen(true)}
                    title="Añadir Proyecto"
                    className="w-8 h-8 flex items-center justify-center text-sky-600 hover:text-sky-800 hover:bg-sky-200/50 rounded-md transition-colors flex-shrink-0"
                >
                    <Plus className="w-4 h-4" />
                </button>
            )}
            </div>

            {/* BOTÓN DE GESTIÓN DE MIEMBROS DEL PROYECTO ACTUAL (Solo Admin) */}
            {canManage && activeTab && (
                <div className="border-l border-sky-200 pl-2 ml-2 flex items-center gap-1">
                    <button
                        onClick={() => setIsProjectAccessModalOpen(true)}
                        className="text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 text-xs px-2 py-1.5 rounded-md flex items-center gap-1 font-medium transition-colors"
                        title={`Gestionar acceso a ${activeTab}`}
                    >
                        <Users className="w-3.5 h-3.5" />
                        <span className="hidden lg:inline">Participantes</span>
                    </button>
                    
                    <button
                        onClick={() => handleDeleteProject(activeTab)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 text-xs px-2 py-1.5 rounded-md flex items-center gap-1 font-medium transition-colors"
                        title={`Eliminar proyecto ${activeTab}`}
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto flex-shrink-0">
          <div className="flex items-center border border-sky-200 rounded-md overflow-hidden bg-white">
            <button onClick={() => setViewMode('KANBAN')} className={`p-2 hover:bg-sky-50 ${viewMode === 'KANBAN' ? 'bg-sky-100 text-sky-700' : 'text-slate-500'}`}><LayoutGrid className="w-4 h-4" /></button>
            <div className="w-px h-4 bg-sky-200"></div>
            <button onClick={() => setViewMode('CALENDAR')} className={`p-2 hover:bg-sky-50 ${viewMode === 'CALENDAR' ? 'bg-sky-100 text-sky-700' : 'text-slate-500'}`}><CalendarIcon className="w-4 h-4" /></button>
            <div className="w-px h-4 bg-sky-200"></div>
            <button onClick={() => setViewMode('GANTT')} className={`p-2 hover:bg-sky-50 ${viewMode === 'GANTT' ? 'bg-sky-100 text-sky-700' : 'text-slate-500'}`}><Clock className="w-4 h-4" /></button>
            <div className="w-px h-4 bg-sky-200"></div>
            <button onClick={() => setViewMode('TABLE')} className={`p-2 hover:bg-sky-50 ${viewMode === 'TABLE' ? 'bg-sky-100 text-sky-700' : 'text-slate-500'}`}><List className="w-4 h-4" /></button>
          </div>

          {canEditGlobal && canSeeActiveProject && (
            <Button onClick={openNewModal} size="sm" className="gap-2 bg-sky-800 hover:bg-sky-700">
                <Plus className="w-4 h-4" />
                Nueva Planificación
            </Button>
          )}
        </div>
      </div>

      {/* STATS BAR */}
      <div className="px-6 py-2 bg-sky-50/50 border-b border-sky-100 flex gap-6 text-xs text-slate-500 overflow-x-auto">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
            <ClipboardCheck className="w-3.5 h-3.5" />
            Total Inspecciones: <span className="font-bold text-slate-700">{filteredInspections.length}</span>
        </div>
        <div className="w-px h-4 bg-sky-300/30"></div>
        <div className="whitespace-nowrap">
            Planificadas: <span className="font-bold text-blue-600">{filteredInspections.filter(i => i.status === InspectionStatus.PLANIFICADA).length}</span>
        </div>
        <div className="whitespace-nowrap">
            Realizadas: <span className="font-bold text-emerald-600">{filteredInspections.filter(i => i.status === InspectionStatus.REALIZADA).length}</span>
        </div>
        <div className="whitespace-nowrap">
            Observadas: <span className="font-bold text-red-600">{filteredInspections.filter(i => i.status === InspectionStatus.OBSERVADA).length}</span>
        </div>
        <div className="whitespace-nowrap">
            Finalizadas: <span className="font-bold text-purple-600">{filteredInspections.filter(i => i.status === InspectionStatus.FINALIZADA).length}</span>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-hidden relative">
        {isLoadingData ? (
             <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin mb-2 text-sky-600" />
                <p>Cargando datos...</p>
             </div>
        ) : filteredInspections.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <FolderOpen className="w-12 h-12 mb-3 opacity-20" />
            <p className="text-sm font-medium">
                {canSeeActiveProject
                    ? `No hay planificaciones en ${activeTab}`
                    : canManage
                        ? 'Todavía no hay proyectos. Cree uno con el botón +.'
                        : 'No tiene proyectos asignados. Solicite acceso al administrador.'}
            </p>
            {canEditGlobal && canSeeActiveProject && (
                <Button variant="ghost" onClick={openNewModal} className="mt-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50">
                    Crear primera inspección
                </Button>
            )}
          </div>
        ) : (
          <>
            {viewMode === 'KANBAN' && (
              <KanbanView 
                inspections={filteredInspections} 
                onUpdateStatus={handleUpdateStatus} 
                onEdit={openEditModal}
                readOnly={!canEditGlobal}
                currentUser={currentUser}
                typeColors={typeColors}
              />
            )}
            {viewMode === 'CALENDAR' && (
              <CalendarView 
                inspections={filteredInspections}
                onUpdateStatus={handleUpdateStatus}
                onEdit={openEditModal}
                readOnly={!canEditGlobal}
                currentUser={currentUser}
                typeColors={typeColors}
              />
            )}
            {viewMode === 'GANTT' && (
              <GanttView 
                inspections={filteredInspections}
                onUpdateStatus={handleUpdateStatus}
                onEdit={openEditModal}
                readOnly={!canEditGlobal}
                currentUser={currentUser}
                typeColors={typeColors}
              />
            )}
            {viewMode === 'TABLE' && (
              <TableView 
                inspections={filteredInspections}
                onUpdateStatus={handleUpdateStatus}
                onEdit={openEditModal}
                readOnly={!canEditGlobal}
                currentUser={currentUser}
                typeColors={typeColors}
              />
            )}
          </>
        )}
      </main>

      <EditModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        onSave={handleSaveCard}
        onDelete={handleDeleteCard}
        canDelete={canManage}
        card={editingCard}
        defaultContext={activeTab}
        projects={visibleProjects.map(p => p.name)}
        readOnly={isModalReadOnly}
        inspectionTypes={inspectionTypes} 
      />

      {canManage && (
        <NewProjectModal 
            isOpen={isProjectModalOpen}
            onClose={() => setIsProjectModalOpen(false)}
            onAdd={handleAddProject}
            existingProjects={projects.map(p => p.name)}
        />
      )}

      <DeleteProjectModal
        isOpen={isDeleteProjectModalOpen}
        onClose={() => setIsDeleteProjectModalOpen(false)}
        onConfirm={confirmDeleteProject}
        projectName={projectToDelete || ''}
        isLoading={isLoadingData}
      />

      <RequestAccessModal 
        isOpen={isRequestAccessModalOpen}
        onClose={() => setIsRequestAccessModalOpen(false)}
        currentUser={currentUser}
        onRequest={() => {}} 
        targetEmail={systemSettings.validationEmail || systemSettings.adminEmail}
      />

      <AdminAccessModal 
        isOpen={isAdminAccessModalOpen}
        onClose={() => setIsAdminAccessModalOpen(false)}
      />

      {/* Modal de Acceso por Proyecto */}
      {activeTab && (
          <ProjectAccessModal
            isOpen={isProjectAccessModalOpen}
            onClose={() => setIsProjectAccessModalOpen(false)}
            project={projects.find(p => p.name === activeTab) || { name: activeTab, members: [] }}
            onSave={handleUpdateProjectMembers}
          />
      )}

      <SettingsModal 
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        currentSettings={systemSettings}
        onSave={handleSaveSettings}
        currentTypeConfigs={inspectionTypes}
        onSaveTypes={handleSaveTypes}
      />

    </div>
  );
}