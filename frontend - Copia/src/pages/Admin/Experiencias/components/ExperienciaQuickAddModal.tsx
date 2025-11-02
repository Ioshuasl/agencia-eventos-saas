import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';

import { createExperiencia } from '@/api/Experiencia/experienciaService';
import type { ExperienciaInterface } from '@/types/Experiencia/ExperienciaInterface';

import { cn } from "@/lib/utils";
import { Input } from '../../../../components/ui/Input'; 
import { Button } from '../../../../components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";

// Schema (sem alteração)
const quickAddSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição é obrigatória.' })
});
type QuickAddFormData = z.infer<typeof quickAddSchema>;

interface ExperienciaQuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (novaExperiencia: ExperienciaInterface) => void; 
}

const ExperienciaQuickAddModal = ({ isOpen, onClose, onSuccess }: ExperienciaQuickAddModalProps) => {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<QuickAddFormData>({
    resolver: zodResolver(quickAddSchema)
  });

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const onSubmit = async (data: QuickAddFormData) => {
    try {
      const novaExperiencia = await createExperiencia(data); 
      toast.success(`Experiência "${novaExperiencia.descricao}" criada!`);
      onSuccess(novaExperiencia); 
      reset();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao criar experiência.');
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          {/* ✅ Título com cor #2d2d2d */}
          <DialogTitle className="text-xl text-[#2d2d2d] pb-3">
            Cadastrar Nova Experiência
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="p-0"> {/* O DialogContent já tem padding, mas o form precisa dele */}
            <Input
              id="descricao"
              label="Descrição da Experiência *"
              {...register('descricao')}
              error={errors.descricao?.message}
              autoFocus
              className={cn(focusStyle)}
            />
          </div>

          <DialogFooter className="pt-6">
            <Button type="button" variant="outline" onClick={handleClose} className={cn(focusStyle)}>
              Cancelar
            </Button>
            <LoadingButton 
              type="submit" 
              isLoading={isSubmitting} 
              className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ExperienciaQuickAddModal;