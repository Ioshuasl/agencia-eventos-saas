import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';

import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import { type SequenciaFormData, sequenciaSchema } from '@/schemas/SequenciaSchema';
import { createSequencia, updateSequencia, type SequenciaUpdatePayload } from '@/api/Sequencia/SequenciaService';

// --- (INÍCIO DA REFATORAÇÃO) ---
// Importa os componentes de Diálogo do shadcn/ui
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
// --- (FIM DA REFATORAÇÃO) ---

import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface SequenciaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void; // Para recarregar a lista na página principal
  sequenciaToEdit: SequenciaInterface | null;
}

const SequenciaFormModal = ({ 
  isOpen, 
  onClose, 
  onSuccess, 
  sequenciaToEdit 
}: SequenciaFormModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = sequenciaToEdit !== null;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<SequenciaFormData>({
    resolver: zodResolver(sequenciaSchema) as Resolver<SequenciaFormData>,
    defaultValues: {
      nome: '',
      proximo_valor: 1,
    }
  });

  // Carrega os dados no formulário quando 'sequenciaToEdit' muda
  useEffect(() => {
    if (isEditing) {
      reset({
        nome: sequenciaToEdit.nome,
        proximo_valor: sequenciaToEdit.proximo_valor,
      });
    } else {
      reset({
        nome: '',
        proximo_valor: 1,
      });
    }
  }, [sequenciaToEdit, isOpen, reset, isEditing]);

  const handleFormSubmit: SubmitHandler<SequenciaFormData> = async (data) => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        // No modo de edição, só enviamos o 'proximo_valor'
        const payload: SequenciaUpdatePayload = {
          proximo_valor: data.proximo_valor,
        };
        await updateSequencia(sequenciaToEdit.nome, payload);
        toast.success(`Sequência '${sequenciaToEdit.nome}' atualizada com sucesso!`);
      } else {
        // Modo de criação
        await createSequencia(data);
        toast.success(`Sequência '${data.nome}' criada com sucesso!`);
      }
      onSuccess(); // Chama a função de sucesso (para recarregar a lista)
      onClose();   // Fecha o modal
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro desconhecido';
      toast.error(`Erro: ${errorMessage}`);
      console.error("Erro ao salvar sequência:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- (INÍCIO DA REFATORAÇÃO) ---
  // Substitui o <Modal> pelo <Dialog> e seus sub-componentes
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-white">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? `Editar Sequência: ${sequenciaToEdit.nome}` : 'Nova Sequência'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Atualize o próximo valor para a sequência." 
              : "Crie uma nova sequência de código para o sistema."}
          </DialogDescription>
        </DialogHeader>

        {/* O <form> agora tem um 'id' para que o botão no <DialogFooter>
          possa submetê-lo externamente.
        */}
        <form id="sequencia-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <Input
            id="nome"
            label="Nome da Sequência (ex: evento, cliente)"
            {...register('nome')}
            error={errors.nome?.message}
            disabled={isEditing} // Não permite editar o nome (PK)
            className="focus-visible:ring-[#e30613]"
          />
          
          <Input
            id="proximo_valor"
            label="Próximo Valor"
            type="number"
            step="1"
            {...register('proximo_valor')}
            error={errors.proximo_valor?.message}
            className="focus-visible:ring-[#e30613]"
          />
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="sequencia-form" // <-- Submete o formulário pelo ID
            variant="default"
            disabled={isSubmitting}
            className="bg-[#e30613] hover:bg-[#e30613]/90 focus-visible:ring-[#e30613]"
          >
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  // --- (FIM DA REFATORAÇÃO) ---
};

export default SequenciaFormModal;