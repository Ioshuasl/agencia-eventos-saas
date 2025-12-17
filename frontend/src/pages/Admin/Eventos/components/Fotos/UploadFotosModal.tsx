import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { UploadCloudIcon } from 'lucide-react';

import { 
  uploadFotoSchema, 
  type UploadFotoFormData 
} from '@/schemas/EventoFotoSchema'; 
import { uploadFotosEvento } from '@/api/Evento/eventoFotoService'; 

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';

interface UploadFotosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  eventoId: number;
}

const UploadFotosModal = ({ isOpen, onClose, onSuccess, eventoId }: UploadFotosModalProps) => {
  const [previews, setPreviews] = useState<string[]>([]);

  const {
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UploadFotoFormData>({
    resolver: zodResolver(uploadFotoSchema), 
    defaultValues: {
      fotos: [],
    }
  });

  const watchedFotos = watch('fotos');

  useEffect(() => {
    if (!watchedFotos || watchedFotos.length === 0) {
      setPreviews([]);
      return;
    }

    const newPreviews = watchedFotos.map(file => URL.createObjectURL(file));
    setPreviews(newPreviews);

    return () => {
      newPreviews.forEach(url => URL.revokeObjectURL(url));
    };
  }, [watchedFotos]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setValue("fotos", files, { shouldValidate: true });
  };

  const onSubmit: SubmitHandler<UploadFotoFormData> = async (data) => {
    try {
      await uploadFotosEvento(eventoId, data.fotos); 
      
      // 👇 [MUDANÇA] Sonner
      toast.success('Upload concluído', {
        description: 'As fotos foram enviadas com sucesso!'
      });
      
      reset();
      onSuccess();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao enviar fotos.';
      console.log(error)
      
      // 👇 [MUDANÇA] Sonner
      toast.error('Falha no envio', {
        description: errorMessage
      });
    }
  };

  const handleCloseModal = () => {
    reset(); 
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleCloseModal}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>Adicionar Fotos ao Evento</DialogTitle>
          <DialogDescription>
            Selecione até 10 fotos (.jpg, .png, .webp, .gif) de até 5MB cada.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          
          <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
            <UploadCloudIcon className="mx-auto h-12 w-12 text-gray-400" />
            <label
              htmlFor="file-upload"
              className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500"
            >
              <span>Selecione os arquivos</span>
              <input 
                id="file-upload" 
                type="file" 
                multiple 
                accept="image/jpeg,image/png,image/webp,image/gif" 
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
            <p className="text-xs text-gray-500">ou arraste e solte</p>
          </div>

          {previews.length > 0 && (
            <div className="border p-4 rounded-md">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Pré-visualização ({previews.length} de 10):</h4>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                {previews.map((src, index) => (
                  <div key={index} className="relative h-24 w-full border rounded-md overflow-hidden">
                    <img src={src} alt={`Preview ${index}`} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {errors.fotos && (
            <p className="text-sm text-red-600">{errors.fotos.message}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCloseModal} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || watchedFotos.length === 0}>
              {isSubmitting ? "Enviando..." : "Enviar Fotos"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UploadFotosModal;