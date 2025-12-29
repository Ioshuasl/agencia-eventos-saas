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
  Layers 
} from 'lucide-react';

import { type UniformeCreationPayload, type UniformeInterface } from '../../../../types/Evento/UniformeInterface';
import { uniformeSchema, type UniformeFormData } from '../../../../schemas/UniformeSchema';
import { createUniforme, updateUniforme, uploadFotoUniforme } from '../../../../api/Evento/UniformeService';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const UniformeFormModal = ({ isOpen, onClose, onSuccess, uniformeToEdit }: any) => {
  const isEditing = !!uniformeToEdit;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<UniformeFormData>({
    resolver: zodResolver(uniformeSchema),
    defaultValues: { nome: '', parte_superior: '', parte_inferior: '', calcados: '', beleza_acessorios: '' }
  });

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
    }
  }, [isOpen, isEditing, uniformeToEdit, reset]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (data: UniformeFormData) => {
    try {
      let savedUniforme: UniformeInterface;
      if (isEditing) {
        savedUniforme = await updateUniforme(uniformeToEdit!.id, data);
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
      toast.error('Erro ao processar uniforme.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      {/* Container: Largura dinâmica (90vw) e Max-height para notebooks */}
      <DialogContent className="max-w-[90vw] lg:max-w-4xl bg-white p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] flex flex-col">
        
        {/* Header Compacto */}
        <div className="px-8 py-4 bg-slate-50 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-50 rounded-lg">
              <Shirt className="w-5 h-5 text-[#e30613]" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-800">
                {isEditing ? 'Configuração do Uniforme' : 'Novo Padrão Visual'}
              </DialogTitle>
              <DialogDescription className="text-[11px] text-slate-500">
                Defina os detalhes e a referência visual para a equipe.
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {/* Formulário com Scroll Interno */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            
            {/* COLUNA ESQUERDA: IDENTIDADE */}
            <div className="md:col-span-5 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <LayoutGrid className="w-3 h-3" />
                  Identidade
                </div>
                <Input 
                  label="Nome de Identificação"
                  {...register('nome')} 
                  error={errors.nome?.message}
                  placeholder="Ex: Staff Feminino Noturno"
                  className="h-10 bg-slate-50/50 focus:bg-white border-slate-200 transition-all"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <Camera className="w-3 h-3" />
                  Foto
                </div>
                
                {/* Dropzone de Imagem Refinada */}
                <div className="relative group w-full h-[200px]">
                  <label className={cn(
                    "relative flex flex-col items-center justify-center w-full h-full rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden",
                    previewUrl 
                      ? "border-red-100 bg-white shadow-sm" 
                      : "border-slate-200 hover:border-red-400 hover:bg-red-50/10 bg-slate-50/50"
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
                        <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-3 text-slate-300 group-hover:text-red-300 transition-colors">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                        <p className="text-[11px] font-bold text-slate-600">Clique para carregar</p>
                        <p className="text-[10px] text-slate-400 mt-1">JPG ou PNG (Máx 5MB)</p>
                      </div>
                    )}
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                  </label>

                  {previewUrl && (
                    <button 
                      type="button"
                      onClick={() => { setPreviewUrl(null); setSelectedFile(null); }}
                      className="absolute -top-2 -right-2 bg-white text-slate-400 hover:text-red-500 shadow-md border border-slate-100 rounded-full p-1.5 transition-all hover:scale-110"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* COLUNA DIREITA: COMPOSIÇÃO COM ÍCONES REFINADOS */}
            <div className="md:col-span-7 flex flex-col">
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                <Sparkles className="w-3 h-3" />
                Detalhamento do Look
              </div>
              
              <div className="bg-slate-50/30 rounded-2xl border border-slate-100 p-5 space-y-4 flex-1">
                
                {/* Campo: Parte Superior */}
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold text-slate-700 ml-1">Parte Superior</label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 text-slate-400">
                      <Shirt className="w-4 h-4" />
                    </div>
                    <Input 
                    label={null} {...register('parte_superior')}
                    placeholder="Ex: Blazer ou Camisa"
                    className="bg-white h-10 pl-9 border-slate-200 focus:ring-1 focus:ring-red-100"                    />
                  </div>
                </div>

                {/* Campo: Parte Inferior */}
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold text-slate-700 ml-1">Parte Inferior</label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 text-slate-400">
                      <Layers className="w-4 h-4" />
                    </div>
                    <Input 
                    label={null} {...register('parte_inferior')}
                    placeholder="Ex: Calça Social ou Saia"
                    className="bg-white h-10 pl-9 border-slate-200 focus:ring-1 focus:ring-red-100"                    />
                  </div>
                </div>

                {/* Campo: Calçados */}
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold text-slate-700 ml-1">Calçados</label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 text-slate-400">
                      <Footprints className="w-4 h-4" />
                    </div>
                    <Input 
                    label={null} {...register('calcados')}
                    placeholder="Ex: Sapato ou Tênis Clean"
                    className="bg-white h-10 pl-9 border-slate-200 focus:ring-1 focus:ring-red-100"                    />
                  </div>
                </div>

                {/* Campo: Beleza e Acessórios */}
                <div className="space-y-1.5">
                  <label className="text-[13px] font-semibold text-slate-700 ml-1">Beleza e Acessórios</label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3 text-slate-400">
                      <Wand2 className="w-4 h-4" />
                    </div>
                    <Input 
                    label={null} {...register('beleza_acessorios')}
                    placeholder="Ex: Maquiagem, Brincos, Cabelo"
                    className="bg-white h-10 pl-9 border-slate-200 focus:ring-1 focus:ring-red-100"                    />
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Footer Fixo */}
          <DialogFooter className="mt-8 pt-5 border-t border-slate-100 gap-3 flex-shrink-0">
            <Button 
              type="button" 
              variant="outline"
              onClick={onClose} 
              className={cn(focusStyle)}
            >
              Cancelar
            </Button>
            <LoadingButton 
              type="submit" 
              isLoading={isSubmitting} 
              className="bg-[#e30613] hover:bg-[#c40510] text-white px-10 h-10 rounded-xl shadow-lg shadow-red-100 transition-all active:scale-95 font-semibold"
            >
              {isEditing ? 'Atualizar' : 'Registrar'}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UniformeFormModal;