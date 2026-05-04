import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface DeleteProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  projectName: string;
  isLoading?: boolean;
}

export function DeleteProjectModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  projectName,
  isLoading = false
}: DeleteProjectModalProps) {
  const [confirmText, setConfirmText] = useState('');
  
  if (!isOpen) return null;

  const isMatch = confirmText === projectName;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden border border-red-100">
        
        {/* Header */}
        <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-red-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-red-900">Eliminar Proyecto</h2>
          </div>
          <button onClick={onClose} className="text-red-400 hover:text-red-700 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="bg-red-50/50 border border-red-100 rounded-lg p-4 text-sm text-red-800">
            <p className="font-bold mb-1">¡Acción Irreversible!</p>
            <p>
              Estás a punto de eliminar el proyecto <span className="font-bold">"{projectName}"</span>.
            </p>
            <p className="mt-2 text-red-700/80">
              Esto eliminará permanentemente todas las inspecciones, documentos y registros asociados. No se puede deshacer.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Para confirmar, escribe el nombre del proyecto:
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={projectName}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all font-mono text-sm"
              autoFocus
            />
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3 border-t border-slate-100">
          <button 
            onClick={onClose} 
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={onConfirm} 
            disabled={!isMatch || isLoading}
            className={`px-4 py-2 text-sm font-medium rounded-lg flex items-center gap-2 transition-colors ${
              isMatch 
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm' 
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <>Eliminando...</>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Eliminar Proyecto
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
