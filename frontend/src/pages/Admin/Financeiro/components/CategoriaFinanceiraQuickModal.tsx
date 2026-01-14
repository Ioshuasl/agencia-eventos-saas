import { useState, useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Tag, X } from 'lucide-react';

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

  // Fecha com ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
        document.addEventListener('keydown', handleEsc);
    }

    return () => {
        document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const onSubmit: SubmitHandler<CategoriaFinanceiraFormData> = async (data) => {
    setIsSubmitting(true);

    try {
      const payload = {
        nome: data.nome,
        descricao: data.descricao || null, 
        ativa: true 
      };

      const novaCat = await createCategoriaFinanceira(payload); 
      
      toast.success('Categoria criada', {
        description: `A categoria "${novaCat.nome}" foi adicionada.`
      });
      
      reset();
      onSuccess(novaCat); 
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Ocorreu um erro ao criar a categoria.';
      toast.error('Erro ao salvar', {
        description: errorMessage
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    // Z-INDEX 80: Para garantir que fique acima do LancamentosFormModal (que é z-60)
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      
      {/* BACKDROP */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
        onClick={onClose}
      />

      {/* MODAL CONTENT */}
      <div className="relative w-full max-w-[400px] bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-red-50 rounded-lg">
                <Tag className="w-5 h-5 text-[#e30613]" />
            </div>
            <div>
                <h3 className="text-lg font-bold text-[#2d2d2d]">Nova Categoria</h3>
                <p className="text-xs text-gray-500">Classifique seus lançamentos.</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <Input
            id="nome"
            label="Nome da Categoria *"
            placeholder="Ex: Material de Escritório"
            {...register('nome')}
            error={errors.nome?.message}
            autoFocus
            className="focus-visible:ring-[#e30613]"
          />
          
          <Input
            id="descricao"
            label="Descrição (Opcional)"
            placeholder="Detalhes sobre esta categoria..."
            {...register('descricao')}
            error={errors.descricao?.message}
            className="focus-visible:ring-[#e30613]"
          />

          <input type="hidden" {...register('ativa')} />

          {/* FOOTER */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button 
                type="button" 
                variant="outline" 
                onClick={onClose} 
                disabled={isSubmitting}
                className="hover:bg-gray-50 border-gray-200 text-gray-600"
            >
              Cancelar
            </Button>
            <LoadingButton 
              type="submit" 
              isLoading={isSubmitting}
              className="bg-[#e30613] text-white hover:bg-[#c40510] font-semibold shadow-sm shadow-red-200"
            >
              Salvar Categoria
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CategoriaFinanceiraQuickModal;