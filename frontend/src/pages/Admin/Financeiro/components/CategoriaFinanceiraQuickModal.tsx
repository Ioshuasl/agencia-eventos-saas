import { useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { Tag } from 'lucide-react';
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
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  categoriaFinanceiraSchema, 
  type CategoriaFinanceiraFormData 
} from '@/schemas/CategoriaFinanceiraSchema';
import { createCategoriaFinanceira } from '@/api/Financeiro/categoriaFinanceiraService';

interface CategoriaFinanceiraQuickModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (novaCategoria: { id: number, nome: string }) => void;
}

const CategoriaFinanceiraQuickModal = ({ isOpen, onClose, onSuccess }: CategoriaFinanceiraQuickModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CategoriaFinanceiraFormData>({
    resolver: zodResolver(categoriaFinanceiraSchema),
    defaultValues: {
      nome: '',
      descricao: null,
      ativa: true
    }
  });

  const onSubmit: SubmitHandler<CategoriaFinanceiraFormData> = async (data) => {
    setIsSubmitting(true);

    try {
      // Garante higienização dos dados (string vazia vira null)
      const payload = {
        nome: data.nome,
        descricao: data.descricao || null, 
        ativa: true 
      };

      const novaCat = await createCategoriaFinanceira(payload); 
      
      toast.success('Categoria criada com sucesso!');
      reset();
      onSuccess(novaCat); 
    } catch (error: any) {
      // Mensagem de erro amigável para o usuário
      const errorMessage = error.response?.data?.message || 'Ocorreu um erro ao criar a categoria.';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[400px] bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#2d2d2d]">
            <Tag className="w-5 h-5 text-[#e30613]" />
            Nova Categoria Financeira
          </DialogTitle>
          <DialogDescription>
            Crie uma nova categoria para classificar seus lançamentos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <Input
            id="nome"
            label="Nome da Categoria *"
            placeholder="Ex: Material de Escritório"
            {...register('nome')}
            error={errors.nome?.message}
            autoFocus
          />
          
          <Input
            id="descricao"
            label="Descrição (Opcional)"
            placeholder="Detalhes sobre esta categoria..."
            {...register('descricao')}
            error={errors.descricao?.message}
          />

          {/* Campo oculto para manter a estrutura do schema */}
          <input type="hidden" {...register('ativa')} />

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <LoadingButton 
              type="submit" 
              isLoading={isSubmitting}
              className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
            >
              Salvar Categoria
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CategoriaFinanceiraQuickModal;