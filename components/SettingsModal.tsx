import React, { useState, useEffect } from 'react';
import { Button } from './ui/Button';
import { X, Settings, Building2, UserCog, Mail, ShieldCheck, Palette, Plus, Trash2 } from 'lucide-react';
import { InspectionTypeConfig } from '../types';

interface SystemSettings {
  adminName: string;
  adminEmail: string;
  orgName: string;
  validationEmail: string;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: SystemSettings;
  onSave: (settings: SystemSettings) => void;
  currentTypeConfigs: InspectionTypeConfig[];
  onSaveTypes: (types: InspectionTypeConfig[]) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
    isOpen, 
    onClose, 
    currentSettings, 
    onSave,
    currentTypeConfigs,
    onSaveTypes
}) => {
  const [formData, setFormData] = useState<SystemSettings>(currentSettings);
  const [typesConfig, setTypesConfig] = useState<InspectionTypeConfig[]>(currentTypeConfigs);
  const [errors, setErrors] = useState<{ adminEmail?: string; validationEmail?: string }>({});

  useEffect(() => {
    setFormData(currentSettings);
    setTypesConfig(currentTypeConfigs);
    setErrors({});
  }, [currentSettings, currentTypeConfigs, isOpen]);

  if (!isOpen) return null;

  const validateEmail = (email: string) => {
    // Stricter email validation: ensure characters @ characters . 2+ chars
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  };

  const handleBlur = (field: 'adminEmail' | 'validationEmail') => {
    const value = formData[field]?.trim();
    
    if (value && !validateEmail(value)) {
        setErrors(prev => ({ ...prev, [field]: 'Ingrese un email válido (ej: usuario@dominio.com).' }));
    } else {
        // Clear error if valid on blur
        setErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[field];
            return newErrors;
        });
    }
  };

  // --- Type Config Handlers ---
  const handleTypeChange = (id: string, field: keyof InspectionTypeConfig, value: string) => {
      setTypesConfig(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const handleAddType = () => {
      const newType: InspectionTypeConfig = {
          id: Math.random().toString(36).substr(2, 9),
          name: 'NUEVO TIPO',
          color: '#64748b'
      };
      setTypesConfig(prev => [...prev, newType]);
  };

  const handleRemoveType = (id: string) => {
      if (typesConfig.length <= 1) {
          alert("Debe existir al menos un tipo de inspección.");
          return;
      }
      if (confirm("¿Estás seguro? Las tarjetas asociadas podrían perder su referencia.")) {
        setTypesConfig(prev => prev.filter(t => t.id !== id));
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { adminEmail?: string; validationEmail?: string } = {};
    let isValid = true;

    // Sanitize inputs
    const adminEmail = formData.adminEmail.trim();
    const validationEmail = formData.validationEmail.trim();

    if (!validateEmail(adminEmail)) {
        newErrors.adminEmail = 'Ingrese un email válido.';
        isValid = false;
    }

    if (!validateEmail(validationEmail)) {
        newErrors.validationEmail = 'Ingrese un email válido.';
        isValid = false;
    }

    // Validate Types
    if (typesConfig.some(t => !t.name.trim())) {
        alert("Todos los tipos de inspección deben tener un nombre.");
        return;
    }

    const cleanTypes = typesConfig.map(t => ({ ...t, name: t.name.trim() }));
    if (new Set(cleanTypes.map(t => t.name)).size !== cleanTypes.length) {
        alert("No puede haber dos tipos de inspección con el mismo nombre.");
        return;
    }

    setErrors(newErrors);

    if (isValid) {
        onSave({
            ...formData,
            adminEmail,
            validationEmail
        });
        onSaveTypes(cleanTypes);
        onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-slate-800">
              Configuración del Sistema
            </h2>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* COLUMNA 1: IDENTIDAD Y ACCESOS */}
              <div className="space-y-6">
                 {/* Identidad Institucional */}
                <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1">
                        <Building2 className="w-3 h-3" /> Identidad Institucional
                    </h3>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre de la Organización (Sigla)
                    </label>
                    <input 
                    type="text" 
                    required
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-slate-500 outline-none bg-white"
                    value={formData.orgName}
                    onChange={(e) => setFormData({...formData, orgName: e.target.value})}
                    placeholder="Ej: UGA"
                    />
                </div>

                {/* Administrador (Identidad) */}
                <div className="border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1">
                        <UserCog className="w-3 h-3" /> Administrador
                    </h3>
                    
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Nombre del Responsable
                            </label>
                            <input 
                                type="text" 
                                required
                                className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-slate-500 outline-none bg-white"
                                value={formData.adminName}
                                onChange={(e) => setFormData({...formData, adminName: e.target.value})}
                                placeholder="Ej: Director General"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Email Personal (Login)
                            </label>
                            <div className="relative">
                                <Mail className={`absolute left-3 top-2.5 w-4 h-4 ${errors.adminEmail ? 'text-red-400' : 'text-slate-400'}`} />
                                <input 
                                    type="email" 
                                    required
                                    className={`w-full border rounded pl-9 pr-3 py-2 text-sm focus:ring-2 outline-none bg-white ${errors.adminEmail ? 'border-red-300 focus:ring-red-200' : 'border-slate-300 focus:ring-slate-500'}`}
                                    value={formData.adminEmail}
                                    onChange={(e) => {
                                        setFormData({...formData, adminEmail: e.target.value});
                                        if(errors.adminEmail) setErrors({...errors, adminEmail: undefined});
                                    }}
                                    onBlur={() => handleBlur('adminEmail')}
                                    placeholder="director@institucion.gov.ar"
                                />
                            </div>
                            {errors.adminEmail && <p className="text-xs text-red-500 mt-1">{errors.adminEmail}</p>}
                        </div>
                    </div>
                </div>

                {/* Flujo de Validación */}
                <div className="border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider mb-3 flex items-center gap-1 mt-2">
                        <ShieldCheck className="w-3 h-3" /> Aprobaciones
                    </h3>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Email para Solicitudes
                        </label>
                        <div className="relative">
                            <Mail className={`absolute left-3 top-2.5 w-4 h-4 ${errors.validationEmail ? 'text-red-400' : 'text-blue-400'}`} />
                            <input 
                                type="email" 
                                required
                                className={`w-full border rounded pl-9 pr-3 py-2 text-sm focus:ring-2 outline-none bg-white ${errors.validationEmail ? 'border-red-300 focus:ring-red-200' : 'border-blue-200 focus:ring-blue-500'}`}
                                value={formData.validationEmail}
                                onChange={(e) => {
                                    setFormData({...formData, validationEmail: e.target.value});
                                    if(errors.validationEmail) setErrors({...errors, validationEmail: undefined});
                                }}
                                onBlur={() => handleBlur('validationEmail')}
                                placeholder="mesadeentrada@institucion.gov.ar"
                            />
                        </div>
                        {errors.validationEmail && <p className="text-xs text-red-500 mt-1">{errors.validationEmail}</p>}
                    </div>
                </div>
              </div>

              {/* COLUMNA 2: CONFIGURACIÓN VISUAL (Editable) */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <Palette className="w-3 h-3" /> Tipos de Inspección
                    </h3>
                    <button 
                        type="button"
                        onClick={handleAddType}
                        className="text-[10px] flex items-center gap-1 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-600 px-2 py-1 rounded shadow-sm transition-colors font-semibold"
                    >
                        <Plus className="w-3 h-3" /> Agregar
                    </button>
                  </div>

                  <div className="space-y-2 overflow-y-auto max-h-[400px] pr-2">
                    {typesConfig.map((type) => (
                        <div key={type.id} className="flex items-center gap-2 p-2 bg-white rounded border border-slate-200 shadow-sm group hover:border-blue-200 transition-colors">
                            {/* Color Picker */}
                            <div className="relative w-8 h-8 flex-shrink-0">
                                <input 
                                    type="color" 
                                    value={type.color}
                                    onChange={(e) => handleTypeChange(type.id, 'color', e.target.value)}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                <div 
                                    className="w-8 h-8 rounded border border-slate-200 shadow-sm"
                                    style={{ backgroundColor: type.color }}
                                />
                            </div>

                            {/* Name Input */}
                            <input 
                                type="text"
                                value={type.name}
                                onChange={(e) => handleTypeChange(type.id, 'name', e.target.value.toUpperCase())}
                                className="flex-1 text-xs font-bold text-slate-700 bg-transparent border-none focus:ring-0 p-0 placeholder-slate-300 uppercase"
                                placeholder="NOMBRE DEL TIPO"
                            />

                            {/* Delete Action */}
                            <button
                                type="button"
                                onClick={() => handleRemoveType(type.id)}
                                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                                title="Eliminar tipo"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                  </div>

                  <p className="text-[10px] text-slate-400 mt-4 leading-relaxed border-t border-slate-200 pt-3">
                    Edite los nombres o colores de las etiquetas. Los cambios de nombre actualizarán automáticamente las tarjetas existentes.
                  </p>
              </div>
          </div>
        </form>
        
        <div className="p-4 border-t border-slate-200 bg-white flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit" onClick={handleSubmit} className="bg-slate-800 hover:bg-slate-700">Guardar Cambios</Button>
        </div>
      </div>
    </div>
  );
};