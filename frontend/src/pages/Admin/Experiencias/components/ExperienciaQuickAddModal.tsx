import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';

// TODO: Ajuste os caminhos de importação
import { createExperiencia } from '@/api/Experiencia/experienciaService';
import type { ExperienciaInterface } from '@/types/Experiencia/ExperienciaInterface';
import { Input } from '../../../../components/ui/Input';
import { Button } from '../../../../components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';

// Schema de validação local para este formulário
const quickAddSchema = z.object({
  descricao: z.string().min(1, { message: 'A descrição é obrigatória.' })
});
type QuickAddFormData = z.infer<typeof quickAddSchema>;

interface ExperienciaQuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Callback que retorna a nova experiência criada
  onSuccess: (novaExperiencia: ExperienciaInterface) => void; 
}

const ExperienciaQuickAddModal = ({ isOpen, onClose, onSuccess }: ExperienciaQuickAddModalProps) => {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<QuickAddFormData>({
    resolver: zodResolver(quickAddSchema)
  });

  const onSubmit = async (data: QuickAddFormData) => {
    try {
      const novaExperiencia = await createExperiencia(data); //
      toast.success(`Experiência "${novaExperiencia.descricao}" criada!`);
      onSuccess(novaExperiencia); // Retorna a nova experiência para o modal pai
      reset();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao criar experiência.');
    }
  };

  // Limpa o formulário ao fechar
  const handleClose = () => {
    reset();
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    // z-index alto (z-60) para ficar SOBRE o modal da promotora (z-50)
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-60 animate-fade-in">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md flex flex-col">
        <header className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            Cadastrar Nova Experiência
          </h2>
        </header>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="p-6">
            <Input
              id="descricao"
              label="Descrição da Experiência *"
              {...register('descricao')}
              error={errors.descricao?.message}
              autoFocus
            />
          </div>

          <footer className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end space-x-4">
            <Button type="button" onClick={handleClose} className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50">
              Cancelar
            </Button>
            <LoadingButton type="submit" isLoading={isSubmitting} className="bg-blue-600 text-white hover:bg-blue-700">
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </LoadingButton>
          </footer>
        </form>
      </div>
    </div>
  );
};

export default ExperienciaQuickAddModal;