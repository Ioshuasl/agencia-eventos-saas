import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { 
  Shirt, 
  ImagePlus, 
  X, 
  Sparkles, 
  LayoutGrid, 
  Camera, 
  Footprints, 
  Wand2, 
  Layers,
  Loader2,
  CheckCircle2
} from 'lucide-react';

import { type UniformeCreationPayload, type UniformeInterface } from '../../../../types/Evento/UniformeInterface';
import { uniformeSchema, type UniformeFormData } from '../../../../schemas/UniformeSchema';
import { createUniforme, updateUniforme, uploadFotoUniforme } from '../../../../api/Evento/UniformeService';
import { cn } from "@/lib/utils";

interface UniformeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  uniformeToEdit: UniformeInterface | null;
}

const UniformeFormModal = ({ isOpen, onClose, onSuccess, uniformeToEdit }: UniformeFormModalProps) => {
  const isEditing = !!uniformeToEdit;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Estilos Padronizados
  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder:text-gray-400 disabled:bg-gray-100 disabled:text-gray-500";
  const labelClass = "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 ml-1";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<UniformeFormData>({
    resolver: zodResolver(uniformeSchema),
    defaultValues: { nome: '', parte_superior: '', parte_inferior: '', calcados: '', beleza_acessorios: '' }
  });

  // Controlar Scroll do Body
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // Carregar dados ao abrir
  useEffect(() => {
    if (isOpen) {
      if (isEditing && uniformeToEdit) {
        reset(uniformeToEdit);
        setPreviewUrl(uniformeToEdit.foto_url);
      } else {
        reset({ nome: '', parte_superior: '', parte_inferior: '', calcados: '', beleza_acessorios: '' });
        setPreviewUrl(null);
      }
      setSelectedFile(null);
      setApiError(null);
    }
  }, [isOpen, isEditing, uniformeToEdit, reset]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        return toast.error("Formato inválido. Use JPG ou PNG.");
      }
      if (file.size > 5 * 1024 * 1024) {
        return toast.error("Arquivo muito grande. Máximo 5MB.");
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (data: UniformeFormData) => {
    setApiError(null);
    try {
      let savedUniforme: UniformeInterface;
      
      if (isEditing && uniformeToEdit) {
        savedUniforme = await updateUniforme(uniformeToEdit.id, data);
        toast.success('Alterações salvas!');
      } else {
        savedUniforme = await createUniforme(data as UniformeCreationPayload);
        toast.success('Padrão registrado!');
      }

      if (selectedFile) {
        await uploadFotoUniforme(savedUniforme.id, selectedFile);
      }
      onSuccess();
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Erro ao processar uniforme.';
      setApiError(msg);
      toast.error(msg);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
      
      <div className="relative bg-white w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-4xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
        
        {/* Loading Overlay */}
        {isSubmitting && (
          <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
             <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
             <p className="text-gray-600 font-medium">Salvando...</p>
          </div>
        )}

        {/* HEADER */}
        <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 text-[#e30613] rounded-xl flex items-center justify-center shrink-0">
              <Shirt size={20} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-gray-800 leading-tight">
                {isEditing ? 'Editar Uniforme' : 'Novo Padrão'}
              </h2>
              <p className="text-xs text-gray-500 hidden sm:block">Defina os detalhes visuais e a composição.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* FORMULÁRIO COM SCROLL */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 bg-gray-50/30 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            
            {/* COLUNA ESQUERDA: IDENTIDADE E FOTO */}
            <div className="md:col-span-5 space-y-6">
              
              {/* Nome */}
              <div>
                <label className={labelClass}>
                  <LayoutGrid className="w-3 h-3 inline mr-1 mb-0.5" /> 
                  Identificação *
                </label>
                <input 
                  {...register('nome')} 
                  placeholder="Ex: Staff Feminino Noturno"
                  className={inputClass}
                />
                {errors.nome && <p className="text-red-500 text-xs mt-1 font-medium">{errors.nome.message}</p>}
              </div>

              {/* Upload de Foto */}
              <div>
                <label className={labelClass}>
                  <Camera className="w-3 h-3 inline mr-1 mb-0.5" /> 
                  Foto de Referência
                </label>
                
                {/* Mantido: aspect-[9/16] (Vertical Portrait)
                    Mantido: md:max-w-[220px] (Trava largura no desktop para controlar altura)
                */}
                <div className="relative group w-full max-w-[280px] mx-auto md:max-w-[220px] aspect-[9/16]">
                  <label className={cn(
                    "relative flex flex-col items-center justify-center w-full h-full rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden bg-white",
                    previewUrl 
                      ? "border-red-100 shadow-sm" 
                      : "border-gray-300 hover:border-[#e30613]/50 hover:bg-red-50/10"
                  )}>
                    {previewUrl ? (
                      <>
                        <img src={previewUrl} className="w-full h-full object-cover" alt="Preview" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="px-4 py-2 bg-white/20 backdrop-blur-md rounded-full border border-white/30 text-white text-xs font-medium">
                            Alterar Imagem
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center text-center p-4">
                        <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3 text-gray-400 group-hover:text-[#e30613] group-hover:bg-red-50 transition-colors">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                        <p className="text-xs font-bold text-gray-600">Clique para carregar</p>
                        <p className="text-[10px] text-gray-400 mt-1">JPG ou PNG (Máx 5MB)</p>
                      </div>
                    )}
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                  </label>

                  {previewUrl && (
                    <button 
                      type="button"
                      onClick={(e) => { e.preventDefault(); setPreviewUrl(null); setSelectedFile(null); }}
                      className="absolute -top-2 -right-2 bg-white text-gray-400 hover:text-red-500 shadow-md border border-gray-200 rounded-full p-1.5 transition-all z-10 hover:scale-110"
                      title="Remover foto"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* COLUNA DIREITA: DETALHES (Restaurado com Container e Título) */}
            <div className="md:col-span-7 flex flex-col">
              
              {/* Título restaurado */}
              <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 pb-1 border-b border-gray-200">
                <Sparkles className="w-3 h-3" />
                Composição do Look
              </div>
              
              {/* Container restaurado */}
              <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-5 flex-1 shadow-sm">
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-600 ml-1">Parte Superior</label>
                  <div className="relative">
                    <Shirt className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      {...register('parte_superior')}
                      placeholder="Ex: Blazer ou Camisa Social"
                      className={cn(inputClass, "pl-9")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-600 ml-1">Parte Inferior</label>
                  <div className="relative">
                    <Layers className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      {...register('parte_inferior')}
                      placeholder="Ex: Calça Social ou Saia"
                      className={cn(inputClass, "pl-9")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-600 ml-1">Calçados</label>
                  <div className="relative">
                    <Footprints className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      {...register('calcados')}
                      placeholder="Ex: Sapato ou Tênis Clean"
                      className={cn(inputClass, "pl-9")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-600 ml-1">Beleza e Acessórios</label>
                  <div className="relative">
                    <Wand2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                      {...register('beleza_acessorios')}
                      placeholder="Ex: Maquiagem leve, Brincos discretos..."
                      className={cn(inputClass, "pl-9")}
                    />
                  </div>
                </div>

              </div>
            </div>
          </div>
          
          {apiError && (
            <div className="mt-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center font-medium animate-in fade-in slide-in-from-bottom-2">
              {apiError}
            </div>
          )}
        </form>

        {/* FOOTER FIXO */}
        <div className="p-4 md:p-6 bg-white border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-6 py-3 md:py-2.5 rounded-lg bg-[#e30613] text-white font-medium hover:bg-[#c90511] shadow-lg shadow-red-100 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
              <span className="sm:hidden">Salvar</span>
              <span className="hidden sm:inline">Salvar Uniforme</span>
            </button>
        </div>

      </div>
    </div>
  );
};

export default UniformeFormModal;