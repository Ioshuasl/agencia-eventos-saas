import { useEffect, useState } from 'react';
import { useForm, Controller, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Smartphone, X, Check, Zap, Hash, Power } from 'lucide-react';

import type { InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';
import { type InstanciaWhatsappFormData, instanciaWhatsappSchema } from '@/schemas/InstanciaWhatsappSchema';
import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { createInstancia, updateInstancia } from '@/api/Whatsapp/instanciaWhatsappService';
import { MaskedInput } from '@/components/ui/MaskedInput';

interface InstanciaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  instanciaToEdit: InstanciaWhatsappInterface | null;
}

// Componente Toggle Switch Compacto (Ajustado para o Topo)
const CompactToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) => (
  <div 
    onClick={() => onChange(!checked)}
    className={`
      h-[46px] flex items-center justify-between px-3 rounded-xl border cursor-pointer transition-all duration-200 select-none group
      ${checked 
        ? 'bg-green-50/50 border-green-200 hover:border-green-300' 
        : 'bg-gray-50 border-gray-200 hover:border-gray-300'
      }
    `}
  >
    <div className="flex items-center gap-2.5 overflow-hidden">
      <div className={`
        p-1.5 rounded-lg transition-colors
        ${checked ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-500'}
      `}>
        <Power className="w-4 h-4" />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`text-xs font-bold uppercase tracking-wider ${checked ? 'text-green-700' : 'text-gray-500'}`}>
          {checked ? 'Ativa' : 'Inativa'}
        </span>
      </div>
    </div>
    
    {/* Switch Visual */}
    <div className={`relative w-9 h-5 rounded-full transition-colors duration-200 ml-2 ${checked ? 'bg-green-500' : 'bg-gray-300'}`}>
      <div className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full shadow-sm transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
    </div>
  </div>
);

const InstanciaFormModal = ({ isOpen, onClose, onSuccess, instanciaToEdit }: InstanciaFormModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!instanciaToEdit;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    watch
  } = useForm<InstanciaWhatsappFormData>({
    resolver: zodResolver(instanciaWhatsappSchema) as Resolver<InstanciaWhatsappFormData>,
    defaultValues: {
      nome_api: '',
      numero_telefone: '',
      funcoes_vinculadas: [],
      ativa: true
    }
  });

  const selectedFunctions = watch('funcoes_vinculadas') || [];

  useEffect(() => {
    if (isOpen) {
      if (instanciaToEdit) {
        reset({
          nome_api: instanciaToEdit.nome_api,
          numero_telefone: instanciaToEdit.numero_telefone || '',
          funcoes_vinculadas: instanciaToEdit.funcoes_vinculadas || [],
          ativa: instanciaToEdit.ativa
        });
      } else {
        reset({ nome_api: '', numero_telefone: '', funcoes_vinculadas: [], ativa: true });
      }
    }
  }, [isOpen, instanciaToEdit, reset]);

  const onSubmit = async (data: InstanciaWhatsappFormData) => {
    setIsSubmitting(true);
    try {
      if (isEditing && instanciaToEdit) {
        await updateInstancia(instanciaToEdit.id, data);
        toast.success("Instância atualizada com sucesso!");
      } else {
        await createInstancia(data);
        toast.success("Nova conexão criada!");
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      const msg = error.response?.data?.message || "Erro ao salvar.";
      toast.error("Erro na operação", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      
      {/* Container Principal */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[650px] flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header Moderno */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <div className="bg-white p-1.5 rounded-lg border border-gray-200 shadow-sm">
                <Smartphone className="w-5 h-5 text-[#e30613]" />
              </div>
              {isEditing ? 'Configurar Conexão' : 'Nova Conexão WhatsApp'}
            </h3>
            <p className="text-sm text-gray-500 mt-1 pl-1">
              Defina a identificação e as responsabilidades desta instância.
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-white hover:shadow-sm rounded-full text-gray-400 hover:text-gray-600 transition-all border border-transparent hover:border-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          <form id="instancia-form" onSubmit={handleSubmit(onSubmit)}>
            
            {/* Seção 1: Identificação & Status (AGRUPADOS) */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Hash className="w-3 h-3" /> Dados Principais
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                
                {/* Coluna do Nome (Maior) */}
                <div className="md:col-span-8 space-y-1.5 group">
                  <label className="text-sm font-medium text-gray-700 ml-1">
                    Nome da Instância
                  </label>
                  <div className="relative">
                    <input
                      {...register('nome_api')}
                      disabled={isEditing}
                      placeholder="Ex: Vendas Matriz"
                      className={`w-full pl-4 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all 
                        ${errors.nome_api ? 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10' : 'border-gray-200 focus:border-[#e30613] focus:ring-4 focus:ring-[#e30613]/10'}
                        ${isEditing ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : 'bg-white'}
                      `}
                    />
                  </div>
                  {errors.nome_api && <span className="text-xs text-red-500 ml-1 font-medium">{errors.nome_api.message}</span>}
                </div>

                {/* Coluna do Status (Menor - Widget Visual) */}
                <div className="md:col-span-4 space-y-1.5">
                  <label className="text-sm font-medium text-gray-700 ml-1">Status</label>
                  <Controller
                    name="ativa"
                    control={control}
                    render={({ field }) => (
                      <CompactToggleSwitch 
                        checked={field.value} 
                        onChange={field.onChange} 
                      />
                    )}
                  />
                </div>

                {/* Linha Inteira: Telefone */}
                <div className="md:col-span-12 space-y-1.5 mt-1">
                  <label className="text-sm font-medium text-gray-700 ml-1">Número WhatsApp</label>
                  <Controller
                    name="numero_telefone"
                    control={control}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        mask="(00) 00000-0000"
                        unmask={true}
                        value={value || ''}
                        onAccept={(val) => onChange(val)}
                        onBlur={onBlur}
                        ref={ref}
                        placeholder="(11) 99999-9999"
                        className={`w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none transition-all focus:border-[#e30613] focus:ring-4 focus:ring-[#e30613]/10`}
                      />
                    )}
                  />
                   {errors.numero_telefone && <span className="text-xs text-red-500 ml-1 font-medium block">{errors.numero_telefone.message}</span>}
                </div>

              </div>
            </div>

            <hr className="border-gray-100 my-6" />

            {/* Seção 2: Funções (Selectable Cards) */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-3 h-3" /> Responsabilidades
                </h4>
                {selectedFunctions.length > 0 && (
                  <span className="text-[10px] font-bold text-[#e30613] bg-red-50 px-2 py-0.5 rounded-md uppercase">
                    {selectedFunctions.length} selecionada(s)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Controller
                  name="funcoes_vinculadas"
                  control={control}
                  render={({ field }) => (
                    <>
                      {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
                        const isSelected = field.value?.includes(key);
                        return (
                          <div
                            key={key}
                            onClick={() => {
                              const current = field.value || [];
                              if (isSelected) field.onChange(current.filter(v => v !== key));
                              else field.onChange([...current, key]);
                            }}
                            className={`
                              relative flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200 select-none group
                              ${isSelected 
                                ? 'bg-white border-[#e30613] shadow-sm ring-1 ring-[#e30613]/50' 
                                : 'bg-gray-50 border-gray-200 hover:bg-white hover:border-gray-300 hover:shadow-sm'
                              }
                            `}
                          >
                            <div className={`
                              w-5 h-5 rounded-md flex items-center justify-center border transition-colors
                              ${isSelected ? 'bg-[#e30613] border-[#e30613]' : 'bg-white border-gray-300 group-hover:border-gray-400'}
                            `}>
                              {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                            </div>
                            
                            <span className={`text-sm ${isSelected ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </>
                  )}
                />
              </div>
              <p className="text-xs text-gray-400 ml-1">
                Selecione quais tipos de notificação serão roteados por este número.
              </p>
            </div>

            {/* O Toggle de Status no final foi removido conforme solicitado */}

          </form>
        </div>

        {/* Footer Actions */}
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
            form="instancia-form"
            disabled={isSubmitting}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#e30613] hover:bg-[#c40511] rounded-xl shadow-md shadow-red-200 hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] flex items-center gap-2"
          >
            {isSubmitting && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {isSubmitting ? 'Salvando...' : 'Salvar Conexão'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstanciaFormModal;