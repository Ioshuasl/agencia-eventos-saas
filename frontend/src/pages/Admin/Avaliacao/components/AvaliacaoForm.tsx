// src/components/avaliacao/AvaliacaoForm.tsx

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useState } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Importado do sonner

// Serviços e Tipos da API (ajuste os caminhos)
import { createAvaliacao } from '@/api/Avaliacao/avaliacaoService';
import { AvaliacaoEntidadeEnum } from '@/enum/AvaliacaoEntidadeEnum';

// Componentes Shadcn
import { Button } from '@/components/ui/Button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Rating } from 'react-simple-star-rating';

/**
 * Este schema valida APENAS os campos do formulário (o que o usuário digita).
 * O payload final da API será montado no onSubmit.
 */
const avaliacaoFormSchema = z.object({
  nota: z.number().min(1, 'A nota mínima é 1.').max(5, 'A nota máxima é 5.'),
  comentario: z.string()
    .max(500, 'O comentário deve ter no máximo 500 caracteres.')
    .nullable(),
});

type AvaliacaoFormData = z.infer<typeof avaliacaoFormSchema>;

/**
 * Props para o formulário de avaliação reutilizável.
 */
interface AvaliacaoFormProps {
  entidadeId: number;
  entidadeTipo: AvaliacaoEntidadeEnum;
  /** Callback opcional para quando a avaliação for um sucesso (ex: fechar um modal) */
  onAvaliacaoSucesso?: () => void;
}

export function AvaliacaoForm({
  entidadeId,
  entidadeTipo,
  onAvaliacaoSucesso,
}: AvaliacaoFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  // ❌ [MUDANÇA] const { toast } = useToast(); foi removido

  // 1. Definição do formulário
  const form = useForm<AvaliacaoFormData>({
    resolver: zodResolver(avaliacaoFormSchema),
    defaultValues: {
      nota: 3,
      comentario: '',
    },
  });

  // 2. Função de Envio (A TRANSFORMAÇÃO ACONTECE AQUI)
  async function onSubmit(formData: AvaliacaoFormData) {
    setIsSubmitting(true);
    
    const apiPayload = {
      entidade_id: entidadeId,
      entidade_tipo: entidadeTipo,
      nota: formData.nota,
      comentario: formData.comentario,
    };

    try {
      await createAvaliacao(apiPayload);
      
      toast.success('Avaliação enviada!', {
        description: 'Obrigado pelo seu feedback.',
      });
      
      form.reset();
      if (onAvaliacaoSucesso) {
        onAvaliacaoSucesso();
      }
    } catch (error: any) {
      console.error('Erro ao enviar avaliação:', error);
      
      // 👇 [MUDANÇA] Sintaxe do Sonner
      toast.error('Erro ao avaliar', {
        description: error.message || 'Não foi possível enviar sua avaliação.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        
        {/* --- CAMPO NOTA (com Slider) --- */}
        <FormField
          control={form.control}
          name="nota"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nota *</FormLabel>
              <FormControl>
                {/* Este componente não é nativo do Shadcn, 
                  então o controlamos manualmente.
                */}
                <Rating
                  initialValue={field.value}
                  // Quando o usuário clica, atualiza o form
                  onClick={(rate) => field.onChange(rate)} 
                  allowFraction={false} // Garante apenas notas inteiras (1, 2, 3...)
                  size={32} // Tamanho do ícone
                  transition
                  fillColor="#e30613" // Cor da estrela (usei a sua cor)
                  emptyColor="#d1d5db" // Cor da estrela vazia (cinza)
                  SVGclassName="inline-block" // Necessário para alinhamento vertical
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* --- CAMPO COMENTÁRIO --- */}
        <FormField
          control={form.control}
          name="comentario"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Comentário (Opcional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Escreva sua opinião sobre..."
                  {...field}
                  value={field.value ?? ''}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isSubmitting} className='border border-gray-300 shadow-ml'>
          {isSubmitting ? 'Enviando...' : 'Enviar Avaliação'}
        </Button>
      </form>
    </Form>
  );
}