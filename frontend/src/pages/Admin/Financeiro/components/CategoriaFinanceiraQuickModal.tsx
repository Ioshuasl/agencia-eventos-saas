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
    formState: { errors }, // <--- Erros do FRONTEND
    reset,
    watch // <--- Para monitorar os dados em tempo real
  } = useForm<CategoriaFinanceiraFormData>({
    resolver: zodResolver(categoriaFinanceiraSchema),
    defaultValues: {
      nome: '',
      descricao: null,
      ativa: true
    }
  });

  // LOG DE DEBUG 1: Ver se há erros impedindo o envio no Frontend
  console.log("⚠️ ERROS DE VALIDAÇÃO (FRONT):", errors);

  const onSubmit: SubmitHandler<CategoriaFinanceiraFormData> = async (data) => {
    setIsSubmitting(true);
    
    // LOG DE DEBUG 2: O que o React Hook Form entregou?
    console.log("📦 DADOS BRUTOS DO FORM:", data);

    try {
      // Montagem manual do payload para garantir que nada falte
      const payload = {
        nome: data.nome,
        // Converte string vazia para null (backend prefere null ou undefined)
        descricao: data.descricao ? data.descricao : null, 
        // Força o envio de ativa: true caso o form tenha ignorado
        ativa: true 
      };

      // LOG DE DEBUG 3: O que estamos enviando para a API?
      console.log("🚀 PAYLOAD ENVIADO PARA API:", payload);

      const novaCat = await createCategoriaFinanceira(payload); 
      
      console.log("✅ SUCESSO:", novaCat);
      toast.success(`Categoria "${novaCat.nome}" criada!`);
      reset();
      onSuccess(novaCat); 
    } catch (error: any) {
      // LOG DE DEBUG 4: O que o servidor respondeu?
      console.error("❌ ERRO DA API (COMPLETO):", error);
      
      if (error.response) {
        console.error("❌ STATUS:", error.response.status);
        console.error("❌ DADOS DO ERRO (BODY):", error.response.data);
        
        // Exibe o erro exato na tela
        toast.error(`Erro ${error.response.status}: ${JSON.stringify(error.response.data)}`);
      } else {
        toast.error("Erro de conexão ou erro desconhecido.");
      }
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
            Nova Categoria (Modo Debug)
          </DialogTitle>
          <DialogDescription>
            Verifique o console (F12) ao clicar em salvar.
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

          {/* Campo oculto apenas para garantir que o register pegue, se necessário */}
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
              Salvar
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CategoriaFinanceiraQuickModal;