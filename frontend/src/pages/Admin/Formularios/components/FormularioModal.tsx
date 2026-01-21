import { useEffect, useState } from 'react';
import { useForm, useFieldArray, useWatch, type SubmitHandler, type Control, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { 
  X, 
  Loader2, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  GripVertical,
  ChevronDown,
  LayoutList,
  AlignLeft,
  List,
  CheckSquare
} from 'lucide-react';

import {
  formularioSchema,
  type FormularioFormData,
} from '@/schemas/FormularioSchema';
import {
  createFormulario,
  updateFormulario,
  getFormularioById,
  type FormularioCreateApiPayload,
  type FormularioUpdateApiPayload
} from '@/api/Formulario/formularioService';
import { getTiposEvento } from '@/api/Evento/tipoEventoService';
import { type FormularioInterface, type TipoEventoInterface } from '@/types/Formulario/FormularioInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { MomentoEnum } from '@/enum/MomentoEnum';
import { cn } from "@/lib/utils";

// Modal Auxiliar (se existir no projeto)
import TipoEventoQuickModal from '../../TipoEvento/components/TipoEventoQuickModal';

interface FormularioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  formularioToEdit: FormularioInterface | null;
}

// Opções de Tipo
const TIPOS_DE_CAMPO = [
  { value: TipoCampoEnum.Texto, label: "Texto Curto" },
  { value: TipoCampoEnum.Numero, label: "Número" },
  { value: TipoCampoEnum.Data, label: "Data" },
  { value: TipoCampoEnum.Booleano, label: "Sim/Não" },
  { value: TipoCampoEnum.Selecao, label: "Seleção (Lista)" },
  { value: TipoCampoEnum.Arquivo, label: "Arquivo/Foto" },
  { value: TipoCampoEnum.Email, label: "E-mail" },
];

// Opções de Momento
const MOMENTOS_PREENCHIMENTO = [
  { value: MomentoEnum.ENTRADA, label: "Entrada" },
  { value: MomentoEnum.MEIO, label: "Durante" },
  { value: MomentoEnum.SAIDA, label: "Saída" },
];

// Subcomponente para Opções (Renderização Condicional)
const OpcoesCampo = ({ control, index, inputClass }: { control: Control<any>, index: number, inputClass: string }) => {
  const tipo = useWatch({ control, name: `campos.${index}.tipo_campo` });
  
  if (tipo !== TipoCampoEnum.Selecao) return null;

  return (
    <div className="mt-3 p-3 bg-blue-50/50 rounded-lg border border-blue-100 animate-in fade-in slide-in-from-top-1">
      <label className="block text-[10px] font-bold text-blue-800 mb-1 uppercase tracking-wide">
        <List className="w-3 h-3 inline mr-1" />
        Opções da Lista (Uma por linha)
      </label>
      <textarea
        {...control.register(`campos.${index}.opcoes_str`)}
        className={cn(inputClass, "min-h-[80px] bg-white resize-y")}
        placeholder="Exemplo:&#10;Opção A&#10;Opção B&#10;Opção C"
      />
    </div>
  );
};

const FormularioModal = ({ isOpen, onClose, onSuccess, formularioToEdit }: FormularioModalProps) => {
  const isEditing = !!formularioToEdit;
  const [tiposEvento, setTiposEvento] = useState<TipoEventoInterface[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isTipoEventoModalOpen, setIsTipoEventoModalOpen] = useState(false);

  // Estilos
  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder:text-gray-400 disabled:bg-gray-100";
  const labelClass = "block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1.5";

  // Form Setup
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormularioFormData>({
    resolver: zodResolver(formularioSchema) as any,
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "campos",
  });

  // Carregar Tipos de Evento
  const fetchTiposDeEvento = async () => {
    try {
      const data = await getTiposEvento(false);
      setTiposEvento(data);
    } catch { 
      toast.error("Erro ao carregar tipos de evento."); 
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      fetchTiposDeEvento();
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // Carregar Dados para Edição
  useEffect(() => {
    if (isOpen) {
      if (isEditing && formularioToEdit) {
        const loadDetails = async () => {
          setIsLoadingData(true);
          try {
            const dadosCompletos = await getFormularioById(formularioToEdit.id);
            reset({
              ...dadosCompletos,
              campos: dadosCompletos.campos.map(c => ({
                id: c.id,
                label: c.label,
                tipo_campo: c.tipo_campo as any,
                obrigatorio: c.obrigatorio,
                opcoes_str: c.opcoes ? c.opcoes.join('\n') : null,
                momento_preenchimento: Array.isArray(c.momento_preenchimento) ? c.momento_preenchimento : [MomentoEnum.ENTRADA],
              })),
            });
          } catch { 
            toast.error("Erro ao carregar detalhes."); 
            onClose(); 
          } finally { 
            setIsLoadingData(false); 
          }
        };
        loadDetails();
      } else {
        reset({ tipo_evento_id: 0, campos: [] });
      }
    }
  }, [isOpen, isEditing, formularioToEdit, reset, onClose]);

  // Submit Handler
  const onSubmit: SubmitHandler<FormularioFormData> = async (data) => {
    if (!data.tipo_evento_id) return toast.warning("Selecione um Tipo de Evento.");

    try {
      const camposMapped = data.campos.map((c, index) => ({
        id: c.id,
        label: c.label,
        tipo_campo: c.tipo_campo,
        obrigatorio: c.obrigatorio,
        opcoes: c.opcoes_str ? c.opcoes_str.split('\n').filter(Boolean) : null,
        ordem: index,
        momento_preenchimento: c.momento_preenchimento,
      }));

      if (isEditing && formularioToEdit) {
        await updateFormulario(formularioToEdit.id, { campos: camposMapped } as FormularioUpdateApiPayload);
        toast.success("Modelo atualizado!");
      } else {
        await createFormulario({
          tipo_evento_id: data.tipo_evento_id,
          campos: camposMapped
        } as FormularioCreateApiPayload);
        toast.success("Modelo criado!");
      }
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Erro ao salvar.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
      
      <div className="relative bg-white w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-4xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-50 border border-gray-100 text-[#e30613] rounded-xl flex items-center justify-center shrink-0">
              <LayoutList size={20} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-gray-800 leading-tight">
                {isEditing ? 'Editar Modelo' : 'Novo Modelo'}
              </h2>
              <p className="text-xs text-gray-500">Defina a estrutura de avaliação.</p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Conteúdo */}
        {isLoadingData ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#e30613]" />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30 custom-scrollbar space-y-6">
              
              {/* Card: Configuração Geral */}
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <label className={labelClass}>Tipo de Evento Vinculado</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Controller
                      name="tipo_evento_id"
                      control={control}
                      render={({ field }) => (
                        <select 
                          {...field} 
                          className={cn(inputClass, "appearance-none cursor-pointer")}
                          value={field.value || ""}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        >
                          <option value="">Selecione um tipo...</option>
                          {tiposEvento.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                        </select>
                      )}
                    />
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                  {!isEditing && (
                    <button 
                      type="button" 
                      onClick={() => setIsTipoEventoModalOpen(true)}
                      className="px-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors text-gray-600"
                      title="Criar novo tipo de evento"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  )}
                </div>
                {errors.tipo_evento_id && <p className="text-red-500 text-xs mt-1 font-medium">{errors.tipo_evento_id.message}</p>}
              </div>

              {/* Lista de Campos (Card Row Style) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                    <AlignLeft className="w-4 h-4" />
                    Campos do Formulário
                  </h3>
                  <button
                    type="button"
                    onClick={() => append({ 
                      label: '', tipo_campo: TipoCampoEnum.Texto, obrigatorio: false, 
                      opcoes_str: null, momento_preenchimento: [MomentoEnum.ENTRADA, MomentoEnum.MEIO, MomentoEnum.SAIDA] 
                    })}
                    className="flex items-center gap-1.5 text-xs font-bold text-white bg-[#e30613] hover:bg-[#c90511] px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                  >
                    <Plus size={14} /> NOVO CAMPO
                  </button>
                </div>

                {fields.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-gray-200 rounded-xl bg-white text-center">
                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                      <LayoutList className="w-6 h-6 text-gray-300" />
                    </div>
                    <p className="text-sm text-gray-500 font-medium">Nenhum campo adicionado.</p>
                    <p className="text-xs text-gray-400 mt-1">Clique em "Novo Campo" para começar.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {fields.map((field, index) => (
                      <div 
                        key={field.id} 
                        className="group bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all relative animate-in slide-in-from-bottom-2 duration-300"
                      >
                        {/* Drag Handle (Visual) */}
                        <div className="absolute left-0 top-0 bottom-0 w-6 flex items-center justify-center cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-400">
                          <GripVertical size={16} />
                        </div>

                        <div className="pl-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                          
                          {/* Coluna 1: Label (Larga) */}
                          <div className="md:col-span-5 space-y-1">
                            <label className={labelClass}>Título da Pergunta</label>
                            <input 
                              {...register(`campos.${index}.label`)} 
                              placeholder="Ex: Foto do Balcão..." 
                              className={inputClass}
                            />
                            {errors.campos?.[index]?.label && (
                              <span className="text-red-500 text-[10px] font-medium block">
                                {errors.campos[index]?.label?.message}
                              </span>
                            )}
                          </div>

                          {/* Coluna 2: Tipo */}
                          <div className="md:col-span-3 space-y-1">
                            <label className={labelClass}>Tipo de Resposta</label>
                            <div className="relative">
                              <select 
                                {...register(`campos.${index}.tipo_campo`)} 
                                className={cn(inputClass, "appearance-none cursor-pointer")}
                              >
                                {TIPOS_DE_CAMPO.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                            </div>
                          </div>

                          {/* Coluna 3: Momentos */}
                          <div className="md:col-span-3 space-y-1">
                            <label className={labelClass}>Obrigatório em:</label>
                            <Controller
                              name={`campos.${index}.momento_preenchimento`}
                              control={control}
                              render={({ field: { value, onChange } }) => (
                                <div className="flex gap-1.5 flex-wrap">
                                  {MOMENTOS_PREENCHIMENTO.map(m => {
                                    const isChecked = value.includes(m.value);
                                    return (
                                      <button
                                        key={m.value}
                                        type="button"
                                        onClick={() => {
                                          const newValue = isChecked ? value.filter(v => v !== m.value) : [...value, m.value];
                                          onChange(newValue);
                                        }}
                                        className={cn(
                                          "text-[10px] px-2 py-1.5 rounded-md border transition-all font-medium",
                                          isChecked 
                                            ? "bg-gray-800 text-white border-gray-800 shadow-sm" 
                                            : "bg-white text-gray-500 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                                        )}
                                      >
                                        {m.label}
                                      </button>
                                    )
                                  })}
                                </div>
                              )}
                            />
                          </div>

                          {/* Coluna 4: Ações */}
                          <div className="md:col-span-1 flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start h-full gap-2 pt-1">
                            <button 
                              type="button" 
                              onClick={() => remove(index)}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                              title="Remover campo"
                            >
                              <Trash2 size={16} />
                            </button>
                            
                            <label className="flex items-center gap-1.5 cursor-pointer select-none group/check py-1">
                              <input 
                                type="checkbox" 
                                {...register(`campos.${index}.obrigatorio`)}
                                className="peer sr-only"
                              />
                              <div className="w-4 h-4 border-2 border-gray-300 rounded peer-checked:bg-[#e30613] peer-checked:border-[#e30613] flex items-center justify-center transition-colors">
                                <CheckSquare size={10} className="text-white opacity-0 peer-checked:opacity-100" />
                              </div>
                              <span className="text-[10px] font-bold text-gray-400 peer-checked:text-[#e30613]">OBRIG.</span>
                            </label>
                          </div>
                        </div>

                        {/* Área de Opções (Se Tipo == Seleção) */}
                        <OpcoesCampo control={control} index={index} inputClass={inputClass} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Fixo */}
            <div className="p-4 md:p-6 bg-white border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-6 py-3 md:py-2.5 rounded-lg bg-[#e30613] text-white font-medium hover:bg-[#c90511] shadow-lg shadow-red-100 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                <span className="sm:hidden">Salvar</span>
                <span className="hidden sm:inline">Salvar Modelo</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {isTipoEventoModalOpen && (
        <TipoEventoQuickModal
          isOpen={isTipoEventoModalOpen}
          onClose={() => setIsTipoEventoModalOpen(false)}
          onSuccess={() => {
            setIsTipoEventoModalOpen(false);
            fetchTiposDeEvento();
          }}
        />
      )}
    </div>
  );
};

export default FormularioModal;