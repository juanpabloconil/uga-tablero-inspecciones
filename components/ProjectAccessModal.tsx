import React, { useState, useEffect } from 'react';
import { User, ProjectConfig } from '../types';
import { StorageService } from '../services/storage';
import { Button } from './ui/Button';
import { X, Users, Loader2, Check, Shield } from 'lucide-react';

interface ProjectAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectConfig;
  onSave: (updatedProject: ProjectConfig) => void;
}

export const ProjectAccessModal: React.FC<ProjectAccessModalProps> = ({ 
    isOpen, 
    onClose, 
    project, 
    onSave 
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [memberIds, setMemberIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen) {
        setMemberIds(new Set(project.members || []));
        loadUsers();
    }
  }, [isOpen, project]);

  const loadUsers = async () => {
      setLoading(true);
      try {
          // @ts-ignore
          const allUsers = await StorageService.getAllUsers();
          // Filtramos solo usuarios aprobados
          setUsers(allUsers.filter(u => u.status === 'APPROVED'));
      } catch (e) {
          console.error("Error cargando usuarios", e);
      } finally {
          setLoading(false);
      }
  };

  const toggleMember = (userId: string) => {
      const newSet = new Set(memberIds);
      if (newSet.has(userId)) {
          newSet.delete(userId);
      } else {
          newSet.add(userId);
      }
      setMemberIds(newSet);
  };

  const handleSave = () => {
      const updatedProject: ProjectConfig = {
          ...project,
          members: Array.from(memberIds)
      };
      onSave(updatedProject);
      onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[85vh]">
        
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
             <div className="flex items-center gap-3">
                <div className="bg-emerald-100 p-2 rounded-full">
                    <Users className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                    <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Acceso al Proyecto</h2>
                    <p className="text-lg font-bold text-emerald-800 leading-none">{project.name}</p>
                </div>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5"/>
            </button>
        </div>

        <div className="p-4 bg-blue-50/50 border-b border-blue-100">
            <p className="text-xs text-blue-700 flex items-start gap-2">
                <Shield className="w-4 h-4 shrink-0 mt-0.5" />
                Los administradores (OWNER) tienen acceso total a todos los proyectos automáticamente. Seleccione qué otros usuarios pueden ver y participar en este proyecto. Si no selecciona ninguno, solo lo verán los administradores.
            </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
            {loading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-slate-400"/></div>
            ) : (
                <div className="space-y-2">
                    {users.map(u => {
                        const isOwner = u.role === 'OWNER';
                        const isSelected = memberIds.has(u.id);

                        if (isOwner) {
                             return (
                                <div key={u.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 opacity-70">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-slate-200 text-slate-500 rounded-full flex items-center justify-center text-xs font-bold">
                                            {u.avatarInitials}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-slate-700">{u.name}</p>
                                            <p className="text-xs text-slate-400">Administrador (Acceso Total)</p>
                                        </div>
                                    </div>
                                    <Check className="w-4 h-4 text-slate-400" />
                                </div>
                             )
                        }

                        return (
                            <div 
                                key={u.id} 
                                onClick={() => toggleMember(u.id)}
                                className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${isSelected ? 'bg-emerald-50 border-emerald-200 shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                        {u.avatarInitials}
                                    </div>
                                    <div>
                                        <p className={`text-sm font-medium ${isSelected ? 'text-emerald-900' : 'text-slate-700'}`}>{u.name}</p>
                                        <p className="text-xs text-slate-400">{u.email}</p>
                                    </div>
                                </div>
                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300'}`}>
                                    {isSelected && <Check className="w-3 h-3 text-white" />}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>

        <div className="p-4 border-t border-slate-200 bg-white flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Guardar Permisos
            </Button>
        </div>
      </div>
    </div>
  );
};
