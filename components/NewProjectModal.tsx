import React, { useState } from 'react';
import { Button } from './ui/Button';
import { X } from 'lucide-react';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (name: string) => void;
  existingProjects: string[];
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose, onAdd, existingProjects }) => {
  const [projectName, setProjectName] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = projectName.trim();
    
    if (!trimmed) {
      setError('El nombre no puede estar vacío.');
      return;
    }

    if (existingProjects.includes(trimmed)) {
      setError('Este proyecto ya existe.');
      return;
    }

    onAdd(trimmed);
    setProjectName('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-sky-50">
          <h2 className="text-lg font-bold text-slate-800">
            Nuevo Proyecto o Distrito
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Nombre del Proyecto
            </label>
            <input 
              autoFocus
              type="text" 
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              value={projectName}
              onChange={(e) => {
                setProjectName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ej: Distrito Minero Sur"
            />
            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit" className="bg-sky-800 hover:bg-sky-700">Crear Proyecto</Button>
          </div>
        </form>
      </div>
    </div>
  );
};