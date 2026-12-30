import React, { useState, useEffect } from 'react';
import { Button } from './ui/Button';
import { User, AccessRequest, UserRole, UserStatus } from '../types';
import { X, ShieldAlert, Check, UserCheck, Lock, Mail, ExternalLink, Shield, UserX, Loader2, Send, UserPlus, Users, Copy, ChevronDown } from 'lucide-react';
import { StorageService } from '../services/storage';

// --- MODAL: SOLICITAR ACCESO (Vista del Visualizador) ---
interface RequestAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onRequest: (email: string, reason: string) => void;
  targetEmail: string;
}

export const RequestAccessModal: React.FC<RequestAccessModalProps> = ({ isOpen, onClose, currentUser, onRequest, targetEmail }) => {
  const [reason, setReason] = useState('');
  
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRequest(currentUser.email, reason);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="bg-amber-100 p-2 rounded-full">
                        <Lock className="w-6 h-6 text-amber-600" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-800">Solicitar Acceso de Edición</h2>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5"/></button>
            </div>
            
            <p className="text-sm text-slate-600 mb-4">
                Actualmente tienes permisos de <strong>Solo Lectura</strong>. 
            </p>

            <div className="bg-blue-50 border border-blue-100 rounded p-3 mb-6">
                <div className="flex items-start gap-3 mb-2">
                    <Mail className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                    <div className="text-xs text-blue-800">
                        <span className="font-semibold block mb-0.5">Canal de Validación:</span>
                        Comuníquese con el administrador del sistema.
                    </div>
                </div>
                <div className="ml-7 flex items-center gap-2">
                    <span className="font-mono text-sm bg-white px-2 py-1 rounded border border-blue-200 text-blue-700 select-all">
                        {targetEmail}
                    </span>
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose}>Cerrar</Button>
            </div>
        </div>
      </div>
    </div>
  );
};

// --- MODAL: COMPARTIR (Vista del Owner/Admin) ---
// Estilo Google Drive
interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({ isOpen, onClose }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Invitation State
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('EDITOR');

  useEffect(() => {
    if (isOpen) {
        loadUsers();
        setInviteEmail('');
    }
  }, [isOpen]);

  const loadUsers = async () => {
      setLoading(true);
      try {
          // @ts-ignore
          const allUsers = await StorageService.getAllUsers();
          setUsers(allUsers);
      } catch (e) {
          console.error("Error cargando usuarios", e);
      } finally {
          setLoading(false);
      }
  };

  const handleChangeRole = async (userId: string, newRole: UserRole) => {
      // @ts-ignore
      await StorageService.updateUserStatus(userId, newRole, 'APPROVED');
      loadUsers();
  };

  const handleRemoveAccess = async (user: User) => {
      if (confirm(`¿Quitar acceso a ${user.email}?`)) {
          // @ts-ignore
          await StorageService.updateUserStatus(user.id, user.role, 'REJECTED');
          loadUsers();
      }
  };

  const handleSendInvite = (e: React.FormEvent) => {
      e.preventDefault();
      if (!inviteEmail) return;

      const subject = encodeURIComponent("Invitación: UGA - Sistema de Gestión");
      const url = window.location.origin;
      const roleText = inviteRole === 'EDITOR' ? 'Editor' : 'Lector';
      const body = encodeURIComponent(
        `Hola,\n\n` +
        `Te he invitado a colaborar como ${roleText} en el Sistema de Gestión de Inspecciones de la UGA.\n\n` +
        `Ingresa aquí: ${url}\n\n` +
        `* Nota: Debes iniciar sesión con tu cuenta Google: ${inviteEmail}`
      );

      // Open default mail client
      window.location.href = `mailto:${inviteEmail}?subject=${subject}&body=${body}`;
      
      // Clear input
      setInviteEmail('');
      alert("Se abrirá tu correo para enviar la invitación. Cuando el usuario ingrese, aparecerá en esta lista para confirmar su rol.");
  };

  const copyLink = () => {
      navigator.clipboard.writeText(window.location.origin);
      alert("Enlace copiado al portapapeles");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[85vh]">
        
        {/* HEADER */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center">
             <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-full">
                    <UserPlus className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-xl font-medium text-slate-800">Compartir con personas</h2>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5"/>
            </button>
        </div>

        {/* INPUT AREA (INVITE) */}
        <div className="p-5 bg-white">
            <form onSubmit={handleSendInvite} className="relative">
                <div className="flex items-center border border-blue-300 rounded-md shadow-sm focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-500 transition-all p-1">
                    <input 
                        type="email" 
                        required
                        autoFocus
                        placeholder="Agregar personas por email..."
                        className="flex-1 text-sm border-none outline-none px-3 py-2 text-slate-700 placeholder-slate-400"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                    />
                    
                    <div className="h-6 w-px bg-slate-200 mx-1"></div>
                    
                    <select 
                        value={inviteRole}
                        onChange={(e) => setInviteRole(e.target.value as UserRole)}
                        className="text-xs font-medium text-slate-600 bg-transparent border-none outline-none cursor-pointer hover:bg-slate-50 rounded px-2 py-2"
                    >
                        <option value="EDITOR">Editor</option>
                        <option value="VIEWER">Lector</option>
                    </select>
                </div>
                
                {inviteEmail && (
                    <div className="mt-3 flex justify-end">
                        <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6">
                            Enviar
                        </Button>
                    </div>
                )}
            </form>
        </div>

        {/* USERS LIST (PERSONAS CON ACCESO) */}
        <div className="flex-1 overflow-y-auto px-5 pb-5">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 mt-2">Personas con acceso</h3>
            
            {loading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-blue-600"/></div>
            ) : (
                <div className="space-y-4">
                    {/* Owner is implicitly listed if in DB, but we ensure at least formatting is consistent */}
                    {users.filter(u => u.status !== 'REJECTED').map(u => (
                        <div key={u.id} className="flex items-center justify-between group">
                            <div className="flex items-center gap-3 overflow-hidden">
                                {u.photoURL ? (
                                    <img src={u.photoURL} alt="" className="w-9 h-9 rounded-full border border-slate-200" />
                                ) : (
                                    <div className="w-9 h-9 bg-slate-800 text-white rounded-full flex items-center justify-center text-xs font-bold">
                                        {u.avatarInitials}
                                    </div>
                                )}
                                <div className="flex flex-col truncate">
                                    <span className="text-sm font-medium text-slate-800 truncate">
                                        {u.name} {u.role === 'OWNER' && <span className="text-slate-400 font-normal">(tú)</span>}
                                    </span>
                                    <span className="text-xs text-slate-500 truncate">{u.email}</span>
                                </div>
                            </div>

                            <div className="flex-shrink-0">
                                {u.role === 'OWNER' ? (
                                    <span className="text-xs text-slate-400 px-3 py-1">Propietario</span>
                                ) : (
                                    <div className="relative group/select flex items-center gap-2">
                                        {u.status === 'PENDING' && (
                                            <button
                                                onClick={() => handleChangeRole(u.id, u.role)}
                                                title={`Aprobar a ${u.name}`}
                                                className="text-xs font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1.5 rounded"
                                            >
                                                Pendiente · Aprobar
                                            </button>
                                        )}
                                        <select 
                                            value={u.role}
                                            onChange={(e) => {
                                                if (e.target.value === 'REMOVE') {
                                                    handleRemoveAccess(u);
                                                } else {
                                                    handleChangeRole(u.id, e.target.value as UserRole);
                                                }
                                            }}
                                            className="appearance-none bg-transparent hover:bg-slate-100 text-slate-600 text-xs font-medium py-1.5 pl-3 pr-8 rounded cursor-pointer outline-none transition-colors border border-transparent hover:border-slate-200"
                                        >
                                            <option value="EDITOR">Editor</option>
                                            <option value="VIEWER">Lector</option>
                                            <option disabled>──────────</option>
                                            <option value="REMOVE" className="text-red-600">Quitar acceso</option>
                                        </select>
                                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>

        {/* FOOTER */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <button onClick={copyLink} className="flex items-center gap-2 text-blue-600 text-sm font-medium hover:bg-blue-50 px-3 py-1.5 rounded-full transition-colors">
                <Copy className="w-4 h-4" />
                Copiar enlace
            </button>
            <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6">
                Listo
            </Button>
        </div>
      </div>
    </div>
  );
};