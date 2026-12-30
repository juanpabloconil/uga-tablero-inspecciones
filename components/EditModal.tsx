import React, { useState, useEffect, useRef } from 'react';
import { InspectionCard, InspectionStatus, InspectionTypeConfig, Attachment } from '../types';
import { Button } from './ui/Button';
import { X, Lock, MapPin, Paperclip, File, Trash2, Download, History, User, Search, Loader2 } from 'lucide-react';
import { getLocationLink } from '../services/geminiService';
import { storage } from '../services/firebase';
import { todayISO } from '../utils/dates';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (card: InspectionCard) => void;
  onDelete?: (id: string) => void;
  canDelete?: boolean;
  card: InspectionCard | null;
  defaultContext: string;
  projects: string[];
  readOnly?: boolean;
  inspectionTypes: InspectionTypeConfig[];
}

export const EditModal: React.FC<EditModalProps> = ({ 
    isOpen, 
    onClose, 
    onSave, 
    onDelete,
    canDelete = false,
    card, 
    defaultContext, 
    projects,
    readOnly = false,
    inspectionTypes
}) => {
  const [formData, setFormData] = useState<Partial<InspectionCard>>({});
  const [isLocating, setIsLocating] = useState(false);
  const [isUploading, setIsUploading] = useState(false); // Estado para el spinner de carga
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormError('');
    if (card) {
      setFormData(card);
    } else {
      // Default to first available type or empty string if none
      const defaultType = inspectionTypes.length > 0 ? inspectionTypes[0].name : '';
      setFormData({
        title: '',
        type: defaultType,
        context: defaultContext,
        status: InspectionStatus.PLANIFICADA,
        startDate: todayISO(),
        endDate: todayISO(),
        participants: '',
        observations: '',
        additionalNotes: '',
        attachments: [],
        locationLink: '',
        subContext: '',
        history: [],
        createdBy: '' 
      });
    }
  }, [card, isOpen, defaultContext, inspectionTypes]);

  if (!isOpen) return null;

  const handleChange = (field: keyof InspectionCard, value: any) => {
    if (readOnly) return;
    setFormError('');
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    if (!storage) {
        alert("El servicio de almacenamiento no está disponible.");
        return;
    }

    setIsUploading(true);

    try {
        // Aseguramos que exista un ID para la carpeta. Si es nueva inspección, generamos ID ahora.
        const inspectionId = formData.id || card?.id || Math.random().toString(36).substr(2, 9);
        
        // Si generamos un ID nuevo, lo guardamos en el estado para consistencia al guardar
        if (!formData.id && !card?.id) {
             setFormData(prev => ({ ...prev, id: inspectionId }));
        }

        const newAttachments: Attachment[] = [];

        // Iterar sobre los archivos seleccionados
        for (let i = 0; i < e.target.files.length; i++) {
            const file = e.target.files[i];
            
            const attachmentId = Math.random().toString(36).substr(2, 9);
            
            // El ID en la ruta evita que un archivo pise a otro con el mismo nombre
            const storageRef = ref(storage, `inspections/${inspectionId}/${attachmentId}-${file.name}`);
            
            // Subir archivo
            await uploadBytes(storageRef, file);
            
            // Obtener URL pública
            const url = await getDownloadURL(storageRef);

            newAttachments.push({
                id: attachmentId,
                name: file.name,
                size: file.size,
                type: file.type || 'application/octet-stream',
                url: url, // URL Real de Firebase
                uploadedAt: new Date().toISOString()
            });
        }
        
        // Actualizar estado con los nuevos adjuntos
        setFormData(prev => ({
            ...prev,
            id: inspectionId, // Aseguramos el ID
            attachments: [...(prev.attachments || []), ...newAttachments]
        }));

    } catch (error) {
        console.error("Error subiendo archivos:", error);
        alert("Ocurrió un error al subir los archivos. Por favor intente nuevamente.");
    } finally {
        setIsUploading(false);
        // Limpiar input
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeFile = (fileId: string) => {
      // Nota: En una implementación completa, aquí también deberíamos borrar el archivo de Storage
      setFormData(prev => ({
          ...prev,
          attachments: prev.attachments?.filter(f => f.id !== fileId)
      }));
  };

  const handleAutoLocate = async () => {
      const query = `${formData.subContext || ''} ${formData.context || ''} Mendoza`;
      if (!query.trim()) return;

      setIsLocating(true);
      const link = await getLocationLink(query);
      setIsLocating(false);

      if (link) {
          handleChange('locationLink', link);
      } else {
          alert("No se pudo encontrar una ubicación exacta automáticamente.");
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;

    const title = formData.title?.trim();
    if (!title) {
      setFormError('Ingrese un título para la inspección.');
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      setFormError('Ingrese las fechas de inicio y de fin.');
      return;
    }
    if (formData.endDate < formData.startDate) {
      setFormError('La fecha de fin no puede ser anterior a la de inicio.');
      return;
    }

    onSave({ ...formData, title } as InspectionCard);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className={`flex justify-between items-center p-4 border-b border-slate-200 ${readOnly ? 'bg-slate-100' : 'bg-sky-50'}`}>
          <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800">
                {card ? (readOnly ? 'Ver Detalle de Inspección' : 'Editar Inspección') : 'Nueva Planificación'}
              </h2>
              {readOnly && (
                  <span className="flex items-center gap-1 text-[10px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full border border-slate-300">
                      <Lock className="w-3 h-3" /> Solo Lectura
                  </span>
              )}
          </div>
          {/* Bloqueado durante la subida: si se abre otra inspección, los archivos terminarían en ella */}
          <button onClick={onClose} disabled={isUploading} aria-label="Cerrar" className="text-slate-500 hover:text-slate-800 disabled:opacity-40">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
          <fieldset disabled={readOnly} className="grid grid-cols-1 md:grid-cols-2 gap-4 disabled:opacity-80">
            <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Título / Actividad</label>
                <input 
                    type="text" 
                    required
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.title || ''}
                    onChange={(e) => handleChange('title', e.target.value)}
                    placeholder="Ej: Inspección Mensual de Efluentes"
                />
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Proyecto / Contexto</label>
                <select 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.context}
                    onChange={(e) => handleChange('context', e.target.value)}
                >
                    {projects.map(ctx => (
                        <option key={ctx} value={ctx}>{ctx}</option>
                    ))}
                </select>
            </div>

            <div>
                 <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Ubicación / Área</label>
                 <input 
                    type="text" 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.subContext || ''}
                    onChange={(e) => handleChange('subContext', e.target.value)}
                    placeholder="Ej: Planta Piloto"
                />
            </div>

            <div className="col-span-2">
                 <label className="block text-xs font-semibold text-slate-700 uppercase mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Link Ubicación (Google Maps)
                 </label>
                 <div className="flex gap-2">
                     <input 
                        type="url" 
                        className="flex-1 border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                        value={formData.locationLink || ''}
                        onChange={(e) => handleChange('locationLink', e.target.value)}
                        placeholder="https://maps.app.goo.gl/..."
                    />
                    {!readOnly && (
                        <button
                            type="button"
                            onClick={handleAutoLocate}
                            disabled={isLocating || !formData.subContext}
                            className="bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100 px-3 py-2 rounded flex items-center gap-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Buscar ubicación con IA"
                        >
                            {isLocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            Buscar
                        </button>
                    )}
                 </div>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Tipo</label>
                <select 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.type}
                    onChange={(e) => handleChange('type', e.target.value)}
                >
                    {inspectionTypes.map(t => (
                        <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                </select>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Estado</label>
                <select 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                >
                    {Object.values(InspectionStatus).map(s => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Fecha Inicio</label>
                <input 
                    type="date" 
                    required
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.startDate || ''}
                    onChange={(e) => handleChange('startDate', e.target.value)}
                />
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Fecha Fin</label>
                <input 
                    type="date" 
                    required
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.endDate || ''}
                    onChange={(e) => handleChange('endDate', e.target.value)}
                />
            </div>

             <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Participantes (Organismos / Personas)</label>
                <input 
                    type="text" 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.participants || ''}
                    onChange={(e) => handleChange('participants', e.target.value)}
                    placeholder="Ej: DPA, Policía Minera, Juan Perez (UGA)"
                />
            </div>

            <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Observaciones Técnicas</label>
                <textarea 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm h-20 focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.observations || ''}
                    onChange={(e) => handleChange('observations', e.target.value)}
                    placeholder="Detalles técnicos relevantes..."
                />
            </div>

            {/* SECCION NUEVA: NOTAS ADICIONALES Y ARCHIVOS */}
            <div className="col-span-2 border-t border-slate-100 pt-4 mt-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Notas Adicionales</label>
                <textarea 
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm h-16 focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-white disabled:bg-slate-50 disabled:text-slate-600"
                    value={formData.additionalNotes || ''}
                    onChange={(e) => handleChange('additionalNotes', e.target.value)}
                    placeholder="Información complementaria, recordatorios internos, etc..."
                />
                <p className="text-[10px] text-slate-400 mt-1 italic">
                    * Cualquier edición en este campo será registrada en el historial.
                </p>
            </div>

            <div className="col-span-2">
                <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-700 uppercase flex items-center gap-1">
                        <Paperclip className="w-3 h-3" /> Archivos Adjuntos
                    </label>
                    {!readOnly && (
                        <div>
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                multiple 
                                onChange={handleFileSelect} 
                                disabled={isUploading}
                            />
                            <button 
                                type="button" 
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploading}
                                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded border border-slate-300 font-medium transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-wait"
                            >
                                {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : '+ Adjuntar'}
                            </button>
                        </div>
                    )}
                </div>
                
                <div className="bg-slate-50 rounded border border-slate-200 p-2 min-h-[60px]">
                    {(!formData.attachments || formData.attachments.length === 0) ? (
                         isUploading ? (
                             <div className="flex items-center justify-center py-4 gap-2 text-xs text-slate-500">
                                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                                Subiendo archivos...
                             </div>
                         ) : (
                            <p className="text-xs text-slate-400 text-center py-2 italic">No hay archivos adjuntos.</p>
                         )
                    ) : (
                        <div className="space-y-1">
                            {formData.attachments.map((file) => (
                                <div key={file.id} className="flex items-center justify-between bg-white p-2 rounded border border-slate-200 shadow-sm text-xs">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                        <div className="bg-blue-100 p-1 rounded text-blue-600">
                                            <File className="w-3 h-3" />
                                        </div>
                                        <div className="flex flex-col truncate">
                                            <a href={file.url} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-700 truncate max-w-[200px] hover:text-blue-600 hover:underline" title={file.name}>
                                                {file.name}
                                            </a>
                                            <span className="text-[10px] text-slate-400">
                                                {file.size ? (file.size / 1024).toFixed(0) + ' KB' : '0 KB'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <a href={file.url} download={file.name} target="_blank" rel="noopener noreferrer" className="p-1 text-slate-400 hover:text-blue-600" title="Descargar">
                                            <Download className="w-3 h-3" />
                                        </a>
                                        {!readOnly && (
                                            <button 
                                                type="button" 
                                                onClick={() => removeFile(file.id)}
                                                className="p-1 text-slate-400 hover:text-red-500" 
                                                title="Eliminar"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                             {isUploading && (
                                <div className="flex items-center justify-center py-2 gap-2 text-xs text-slate-500 border-t border-slate-100 mt-2">
                                    <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
                                    Subiendo más archivos...
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* SECCION HISTORIAL DE ACTIVIDAD */}
            {card && (
                <div className="col-span-2 border-t border-slate-200 pt-4 mt-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1 mb-3">
                        <History className="w-3 h-3" /> Historial de Actividad
                    </label>
                    
                    <div className="bg-slate-50 rounded border border-slate-100 p-3 max-h-40 overflow-y-auto space-y-3">
                        {formData.history && formData.history.length > 0 ? (
                            formData.history.map((log, index) => (
                                <div key={index} className="flex gap-3 text-xs">
                                    <div className="flex flex-col items-center">
                                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full mt-1.5"></div>
                                        {index < (formData.history?.length || 0) - 1 && <div className="w-px h-full bg-slate-200 my-0.5"></div>}
                                    </div>
                                    <div className="flex-1 pb-1">
                                        <p className="text-slate-800 font-medium">
                                            {log.action}
                                        </p>
                                        <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                            <span className="flex items-center gap-1">
                                                <User className="w-2.5 h-2.5" /> {log.user}
                                            </span>
                                            <span>•</span>
                                            <span>{new Date(log.date).toLocaleDateString()} {new Date(log.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-xs text-slate-400 italic text-center">Sin actividad registrada.</p>
                        )}
                    </div>
                </div>
            )}
          </fieldset>
        </form>

        {formError && (
            <p role="alert" className="px-4 py-2 text-sm text-red-700 bg-red-50 border-t border-red-200">{formError}</p>
        )}

        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center">
          <div>
            {canDelete && card?.id && onDelete && (
                <Button 
                    variant="danger" 
                    onClick={() => onDelete(card.id)} 
                    disabled={isUploading}
                    className="flex items-center gap-2 px-3 bg-red-100 text-red-700 border border-red-200 hover:bg-red-200"
                    title="Eliminar Planificación"
                >
                    <Trash2 className="w-4 h-4" />
                </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose} disabled={isUploading}>
                {readOnly ? 'Cerrar' : 'Cancelar'}
            </Button>
            {!readOnly && (
                <Button onClick={handleSubmit} className="bg-sky-800 hover:bg-sky-700" disabled={isUploading}>
                    {isUploading ? 'Subiendo...' : 'Guardar Planificación'}
                </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};