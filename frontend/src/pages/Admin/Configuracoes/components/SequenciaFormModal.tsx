import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner

import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import { type SequenciaFormData, sequenciaSchema } from '@/schemas/SequenciaSchema';
import { createSequencia, updateSequencia, type SequenciaUpdatePayload } from '@/api/Sequencia/SequenciaService';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface SequenciaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void; 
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
        const payload: SequenciaUpdatePayload = {
          proximo_valor: data.proximo_valor,
        };
        await updateSequencia(sequenciaToEdit.nome, payload);
        // 👇 [MUDANÇA] Sonner
        toast.success("Sequência atualizada", {
          description: `Os dados da sequência '${sequenciaToEdit.nome}' foram salvos.`
        });
      } else {
        await createSequencia(data);
        // 👇 [MUDANÇA] Sonner
        toast.success("Sequência criada", {
          description: `A nova sequência '${data.nome}' foi adicionada.`
        });
      }
      onSuccess(); 
      onClose();   
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro desconhecido';
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro ao salvar", {
        description: errorMessage
      });
      console.error("Erro ao salvar sequência:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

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

        <form id="sequencia-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <Input
            id="nome"
            label="Nome da Sequência (ex: evento, cliente)"
            {...register('nome')}
            error={errors.nome?.message}
            disabled={isEditing} 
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
            form="sequencia-form" 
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
};

export default SequenciaFormModal;