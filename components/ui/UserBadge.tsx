import React, { useState } from 'react';
import { User, UserRole } from '../../types';
import { ChevronDown, Shield } from 'lucide-react';

interface UserBadgeProps {
  user: User;
  pendingRequestsCount: number;
  onRequestAccess: () => void;
  onManageAccess: () => void;
}

export const UserBadge: React.FC<UserBadgeProps> = ({ 
    user, 
    pendingRequestsCount, 
    onRequestAccess,
    onManageAccess
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'OWNER': return <span className="bg-indigo-100 text-indigo-700 text-[10px] px-1.5 py-0.5 rounded font-bold border border-indigo-200">ADMIN</span>;
      case 'EDITOR': return <span className="bg-emerald-100 text-emerald-700 text-[10px] px-1.5 py-0.5 rounded font-bold border border-emerald-200">EDITOR</span>;
      default: return <span className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded font-bold border border-slate-200">VISUALIZADOR</span>;
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        title={user.name}
        className="flex items-center gap-2 hover:bg-slate-50 rounded-full p-1 sm:pr-3 transition-colors border border-transparent hover:border-slate-200"
      >
        <div className="relative">
            <div className="w-8 h-8 bg-sky-900 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm">
            {user.avatarInitials}
            </div>
            {user.role === 'OWNER' && pendingRequestsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-white">
                    {pendingRequestsCount}
                </span>
            )}
        </div>
        
        <div className="hidden sm:flex flex-col items-start whitespace-nowrap">
            <span className="text-xs font-semibold text-slate-700 leading-none mb-0.5">{user.name}</span>
            {getRoleBadge(user.role)}
        </div>
        <ChevronDown className="w-3 h-3 text-slate-400" />
      </button>

      {isOpen && (
        <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-slate-200 z-50 animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200">
                    <p className="text-xs font-bold text-slate-500 uppercase mb-1">Cuenta Institucional</p>
                    <p className="text-sm font-medium text-slate-800 truncate">{user.email}</p>
                </div>

                <div className="p-2">
                    {/* Acciones dependientes del rol */}
                    {user.role === 'VIEWER' && (
                         <button 
                            onClick={() => { onRequestAccess(); setIsOpen(false); }}
                            className="w-full text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded flex items-center gap-2 mb-2"
                        >
                            <Shield className="w-4 h-4" />
                            Solicitar Permiso de Edición
                        </button>
                    )}

                    {user.role === 'OWNER' && (
                        <button 
                            onClick={() => { onManageAccess(); setIsOpen(false); }}
                            className="w-full text-left px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50 rounded flex items-center justify-between mb-2 group"
                        >
                            <div className="flex items-center gap-2">
                                <Shield className="w-4 h-4" />
                                Gestionar Accesos
                            </div>
                            {pendingRequestsCount > 0 && (
                                <span className="bg-red-100 text-red-600 text-xs px-1.5 py-0.5 rounded-full font-bold group-hover:bg-red-200">
                                    {pendingRequestsCount}
                                </span>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </>
      )}
    </div>
  );
};