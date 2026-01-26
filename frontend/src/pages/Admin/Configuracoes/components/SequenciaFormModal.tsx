import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Hash, X, Save } from 'lucide-react';

import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import { type SequenciaFormData, sequenciaSchema } from '@/schemas/SequenciaSchema';
import { createSequencia, updateSequencia, type SequenciaUpdatePayload } from '@/api/Sequencia/SequenciaService';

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
    if (isOpen) {
      if (isEditing && sequenciaToEdit) {
        reset({
          nome: sequenciaToEdit.nome,
          proximo_valor: sequenciaToEdit.proximo_valor,
        });
      } else {
        reset({ nome: '', proximo_valor: 1 });
      }
    }
  }, [sequenciaToEdit, isOpen, reset, isEditing]);

  const handleFormSubmit: SubmitHandler<SequenciaFormData> = async (data) => {
    setIsSubmitting(true);
    try {
      if (isEditing && sequenciaToEdit) {
        const payload: SequenciaUpdatePayload = {
          proximo_valor: data.proximo_valor,
        };
        await updateSequencia(sequenciaToEdit.nome, payload);
        toast.success("Sequência atualizada", { description: "Novo valor definido com sucesso." });
      } else {
        await createSequencia(data);
        toast.success("Sequência criada", { description: "Nova numeração iniciada." });
      }
      onSuccess(); 
      onClose();   
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro desconhecido';
      toast.error("Erro ao salvar", { description: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[450px] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <div className="bg-white p-1.5 rounded-lg border border-gray-200 shadow-sm">
                <Hash className="w-5 h-5 text-[#e30613]" />
              </div>
              {isEditing ? 'Editar Sequência' : 'Nova Sequência'}
            </h3>
            <p className="text-sm text-gray-500 mt-1 pl-1">
              {isEditing ? `Ajustando valor para "${sequenciaToEdit?.nome}"` : 'Defina um novo contador automático.'}
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-white hover:shadow-sm rounded-full text-gray-400 hover:text-gray-600 transition-all border border-transparent hover:border-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <form id="sequencia-form" onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
            
            {/* Input Nome */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 ml-1">
                Nome da Sequência
              </label>
              <input
                {...register('nome')}
                disabled={isEditing} 
                placeholder="ex: numero_pedido"
                className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all 
                  ${errors.nome ? 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10' : 'border-gray-200 focus:border-[#e30613] focus:ring-4 focus:ring-[#e30613]/10'}
                  ${isEditing ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white'}
                `}
              />
              {errors.nome && <span className="text-xs text-red-500 ml-1 font-medium">{errors.nome.message}</span>}
              {!isEditing && <p className="text-xs text-gray-400 ml-1">Use nomes simples sem espaços (snake_case).</p>}
            </div>
            
            {/* Input Próximo Valor */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 ml-1">
                Próximo Valor
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  {...register('proximo_valor')}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all font-mono
                    ${errors.proximo_valor ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-[#e30613] focus:ring-4 focus:ring-[#e30613]/10'}
                  `}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs font-medium bg-gray-100 px-2 py-0.5 rounded">
                  Inteiro
                </div>
              </div>
              {errors.proximo_valor && <span className="text-xs text-red-500 ml-1 font-medium">{errors.proximo_valor.message}</span>}
              <p className="text-xs text-gray-400 ml-1">O sistema usará este número para o próximo registro criado.</p>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="sequencia-form" 
            disabled={isSubmitting}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#e30613] hover:bg-[#c40511] rounded-xl shadow-md shadow-red-200 hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] flex items-center gap-2"
          >
            {isSubmitting ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default SequenciaFormModal;