// FormularioModal.tsx (Refatorado)

import { useEffect, useState } from 'react';
import { useForm, useFieldArray, useWatch, type SubmitHandler, type Resolver, type Control, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { PlusCircleIcon, TrashIcon, CheckIcon, ChevronsUpDownIcon, PlusCircle } from 'lucide-react';

// Schemas e Tipos
import {
  formularioSchema,
  type FormularioFormData,
} from '@/schemas/FormularioSchema'; // (Já deve estar atualizado da etapa anterior)
import { type FormularioInterface } from '@/types/Evento/EventoInterface';
import {
  createFormulario,
  updateFormulario,
  getFormularioById,
  type FormularioCreateApiPayload,
  type FormularioUpdateApiPayload
} from '@/api/Formulario/formularioService'; // (Já deve estar atualizado)
import { getTiposEvento } from '@/api/Evento/tipoEventoService';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';

// --- (1) IMPORTAÇÃO ATUALIZADA ---
import { MomentoEnum } from '@/enum/MomentoEnum'; // Importa o novo Enum

// Componentes de UI
// ... (imports de UI mantidos)
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import TipoEventoQuickModal from '../../TipoEvento/components/TipoEventoQuickModal';

// --- (2) CONSTANTES DE TIPO DE CAMPO (Mantidas) ---
const tipoCampoLabels: Record<TipoCampoEnum, string> = {
  [TipoCampoEnum.Texto]: "Texto",
  [TipoCampoEnum.Numero]: "Número",
  [TipoCampoEnum.Data]: "Data",
  [TipoCampoEnum.Booleano]: "Sim/Não",
  [TipoCampoEnum.Selecao]: "Seleção (Opções)",
  [TipoCampoEnum.Arquivo]: "Envio de Arquivo",
  [TipoCampoEnum.Email]: "Email",
};
const TIPOS_DE_CAMPO = Object.values(TipoCampoEnum).map(value => ({
  value: value,
  label: tipoCampoLabels[value] || value,
}));

// --- (3) CONSTANTES DE MOMENTO ATUALIZADAS ---
// Helper para mapear valores do Enum para labels amigáveis
const momentoLabels: Record<MomentoEnum, string> = {
  [MomentoEnum.ENTRADA]: "Entrada",
  [MomentoEnum.MEIO]: "Meio",
  [MomentoEnum.SAIDA]: "Saída",
};

// Gera a lista para o Select dinamicamente a partir do Enum
const MOMENTOS_PREENCHIMENTO = Object.values(MomentoEnum).map(value => ({
  value: value,
  label: momentoLabels[value] || value,
}));


// ... (Componente OpcoesCampo mantido)
const OpcoesCampo = ({ control, index, focusStyle }: {
  control: Control<FormularioFormData>,
  index: number,
  focusStyle: string
}) => {
  const tipo = useWatch({
    control,
    name: `campos.${index}.tipo_campo`
  });

  const showOpcoes = tipo === TipoCampoEnum.Selecao;
  if (!showOpcoes) return null;

  return (
    <div className="col-span-12">
      <label htmlFor={`campos.${index}.opcoes_str`} className="block text-sm font-medium text-gray-700 mb-1">
        Opções (uma por linha)
      </label>
      <Textarea
        id={`campos.${index}.opcoes_str`}
        {...control.register(`campos.${index}.opcoes_str`)}
        className={cn("border-gray-300", focusStyle)}
        rows={3}
      />
    </div>
  );
};


// ... (Props do Modal mantidas)
interface FormularioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  formularioToEdit: FormularioInterface | null;
}

const FormularioModal = ({
  isOpen,
  onClose,
  onSuccess,
  formularioToEdit
}: FormularioModalProps) => {

  const [isTipoEventoModalOpen, setIsTipoEventoModalOpen] = useState(false);

  const isEditing = !!formularioToEdit;
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const [tiposEvento, setTiposEvento] = useState<TipoEventoInterface[]>([]);
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormularioFormData>({
    resolver: zodResolver(formularioSchema) as Resolver<FormularioFormData>,
    // Os defaultValues vêm do schema do Zod
  });

  const { fields: camposFields, append: appendCampo, remove: removeCampo } = useFieldArray({
    control,
    name: "campos",
  });

  const fetchTiposDeEvento = async () => {
    try {
      const data = await getTiposEvento(false); // false = buscar apenas ativos
      setTiposEvento(data);
    } catch (err) {
      console.error("Erro ao buscar tipos de evento:", err);
      toast.error("Falha ao carregar tipos de evento.");
    }
  };

  // useEffect (Carregamento inicial)
  useEffect(() => {
    if (isOpen) {
      // Busca os tipos de evento quando o modal principal abre
      fetchTiposDeEvento();
    }
  }, [isOpen]);

  // ... (useEffect de busca de Tipos de Evento mantido)
  useEffect(() => {
    if (isOpen) {
      getTiposEvento().then(setTiposEvento).catch(err => {
        console.error("Erro ao buscar tipos de evento:", err);
        toast.error("Falha ao carregar tipos de evento.");
      });
    }
  }, [isOpen]);

  // --- (4) useEffect DE RESET/LOAD ATUALIZADO ---
  useEffect(() => {
    if (isOpen) {
      if (isEditing && formularioToEdit) {
        // MODO EDIÇÃO
        const fetchFormularioData = async () => {
          setIsLoadingData(true);
          try {
            const dadosCompletos = await getFormularioById(formularioToEdit.id);
            const dadosFormatados = {
              ...dadosCompletos,
              campos: dadosCompletos.campos.map(c => ({
                id: c.id,
                label: c.label,
                tipo_campo: c.tipo_campo as any, 
                obrigatorio: c.obrigatorio,
                opcoes_str: c.opcoes ? c.opcoes.join('\n') : null,
                momento_preenchimento: converterMomentoParaArray(c.momento_preenchimento), 
              })),
            };
            reset(dadosFormatados);
          } catch (error) {
            console.error("Erro ao buscar dados do formulário:", error);
            toast.error("Falha ao carregar dados para edição.");
            onClose();
          } finally {
            setIsLoadingData(false);
          }
        };
        fetchFormularioData();
      } else {
        // MODO CRIAÇÃO
        reset({
          tipo_evento_id: 0,
          campos: [],
        });
        setIsLoadingData(false);
      }
    }
  }, [isOpen, isEditing, formularioToEdit, reset, onClose]);


  // --- (5) onSubmit (JÁ ESTAVA CORRETO) ---
  // Nenhuma mudança necessária aqui. O 'data' do react-hook-form já terá
  // o 'momento_preenchimento' como array, e o 'formularioService'
  // já espera esse array.
  const onSubmit: SubmitHandler<FormularioFormData> = async (data) => {
    try {
      if (!data.tipo_evento_id) {
        toast.error("É necessário selecionar um Tipo de Evento.");
        return;
      }

      if (isEditing && formularioToEdit) {
        // Payload de atualização
        const payload: FormularioUpdateApiPayload = {
          campos: data.campos.map((c, index) => ({
            id: c.id,
            label: c.label,
            tipo_campo: c.tipo_campo,
            obrigatorio: c.obrigatorio,
            opcoes: c.opcoes_str ? c.opcoes_str.split('\n').filter(Boolean) : null,
            ordem: index,
            momento_preenchimento: c.momento_preenchimento, // Já é um array
          }))
        };
        await updateFormulario(formularioToEdit.id, payload);
        toast.success("Formulário atualizado com sucesso!");

      } else {
        // Payload de criação
        const payload: FormularioCreateApiPayload = {
          tipo_evento_id: data.tipo_evento_id,
          campos: data.campos.map((c, index) => ({
            label: c.label,
            tipo_campo: c.tipo_campo,
            obrigatorio: c.obrigatorio,
            opcoes: c.opcoes_str ? c.opcoes_str.split('\n').filter(Boolean) : null,
            ordem: index,
            momento_preenchimento: c.momento_preenchimento, // Já é um array
          }))
        };
        await createFormulario(payload);
        toast.success("Formulário criado com sucesso!");
      }
      onSuccess();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar formulário.';
      toast.error(errorMessage);
    }
  };

  // --- (6) HELPER PARA O COMBOBOX MULTI-SELECT ---
  const getMomentoDisplayValue = (selectedValues: MomentoEnum[]): string => {
    if (!selectedValues || selectedValues.length === 0) {
      return "Nenhum selecionado";
    }
    if (selectedValues.length === MOMENTOS_PREENCHIMENTO.length) {
      return "Todos os momentos";
    }
    return selectedValues
      .map(val => momentoLabels[val] || val) // Mapeia para os labels
      .join(', ');
  };

  const converterMomentoParaArray = (momento: any): MomentoEnum[] => {
    // 1. Se já for um array (novo formato), apenas retorna
    if (Array.isArray(momento)) {
      return momento as MomentoEnum[];
    }

    // 2. Se for uma string (formato antigo), converte
    if (typeof momento === 'string') {
      const str = momento.toLowerCase();

      if (str === 'entrada') {
        return [MomentoEnum.ENTRADA];
      }
      if (str === 'saida') {
        return [MomentoEnum.SAIDA];
      }
      if (str === 'ambos') {
        // A "mágica" acontece aqui:
        return [MomentoEnum.ENTRADA, MomentoEnum.SAIDA];
      }
    }

    // 3. Fallback: se for nulo, undefined, ou string desconhecida,
    // retorna o novo padrão (todos os 3 momentos)
    return [MomentoEnum.ENTRADA, MomentoEnum.MEIO, MomentoEnum.SAIDA];
  };


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white">
        {/* ... (Header do Dialog mantido) ... */}
        <DialogHeader>
          <DialogTitle className="text-[#2d2d2d]">
            {isEditing ? "Editar Formulário" : "Novo Formulário"}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? "Altere os dados do formulário." : "Crie um novo formulário (template)."}
          </DialogDescription>
        </DialogHeader>

        {isLoadingData ? (
          // ... (Loading mantido)
          <div className="flex justify-center items-center h-64">
            <p>Carregando dados do formulário...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Evento *</label>
              
              <div className="flex items-start gap-2">
                
                {/* Div wrapper para o combobox + erro */}
                <div className="flex-1">
                  <Controller
                    control={control}
                    name="tipo_evento_id"
                    render={({ field }) => (
                      <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn("w-full justify-between font-normal border-gray-300", focusStyle)}
                            disabled={isEditing} // Não pode mudar tipo de evento na edição
                          >
                            {field.value ? tiposEvento.find(t => t.id === field.value)?.nome : "Selecione..."}
                            <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                          <Command>
                            <CommandInput placeholder="Buscar tipo..." />
                            <CommandList>
                              <CommandEmpty>Nenhum tipo encontrado.</CommandEmpty>
                              <CommandGroup>
                                {tiposEvento.map(tipo => (
                                  <CommandItem
                                    key={tipo.id}
                                    value={tipo.nome}
                                    onSelect={() => {
                                      field.onChange(tipo.id);
                                      setComboboxOpen(false);
                                    }}
                                    className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                                  >
                                    <CheckIcon className={cn("mr-2 h-4 w-4", field.value === tipo.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                                    {tipo.nome}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    )}
                  />
                  {errors.tipo_evento_id && <p className="mt-1 text-sm text-red-600">{errors.tipo_evento_id.message}</p>}
                </div>

                {/* --- BOTÃO PARA ABRIR O QUICK MODAL --- */}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setIsTipoEventoModalOpen(true)}
                  disabled={isEditing} // Desabilitado se estiver editando
                  className={cn("border-gray-300", focusStyle)}
                >
                  <PlusCircle className="h-4 w-4 text-[#e30613]" />
                </Button>

              </div>
            </div>

            {/* Gerenciador de Campos */}
            <div>
              <h4 className="text-lg font-medium text-[#2d2d2d] mb-3">Campos do Formulário</h4>
              <div className="space-y-4">
                {camposFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 gap-4 p-4 border border-gray-300 rounded-md relative items-end bg-gray-50/70">

                    {/* Input 'label' (col-span-12 md:col-span-4) */}
                    <div className="col-span-12 md:col-span-4">
                      <Input
                        id={`campos.${index}.label`}
                        label="Título do Campo *"
                        {...register(`campos.${index}.label`)}
                        error={errors.campos?.[index]?.label?.message}
                        className={cn(focusStyle)}
                      />
                    </div>

                    {/* Controller 'tipo_campo' (col-span-12 md:col-span-3) */}
                    <div className="col-span-12 md:col-span-3">
                      <label htmlFor={`campos.${index}.tipo_campo`} className="block text-sm font-medium text-gray-700">Tipo *</label>
                      <Controller
                        name={`campos.${index}.tipo_campo`}
                        control={control}
                        render={({ field }) => (
                          <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                            <SelectTrigger className={cn("w-full mt-1 bg-white", focusStyle)}>
                              <SelectValue placeholder="Selecione..." />
                            </SelectTrigger>
                            <SelectContent>
                              {TIPOS_DE_CAMPO.map(tipo => (
                                <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      {errors.campos?.[index]?.tipo_campo && <p className="mt-1 text-sm text-red-600">{errors.campos?.[index]?.tipo_campo?.message}</p>}
                    </div>

                    {/* --- (7) CONTROLLER DO MOMENTO (COMBOBOX MULTI-SELECT) --- */}
                    <div className="col-span-12 md:col-span-3">
                      <label className="block text-sm font-medium text-gray-700">Momentos *</label>
                      <Controller
                        name={`campos.${index}.momento_preenchimento`}
                        control={control}
                        render={({ field }) => (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full mt-1 justify-between font-normal bg-white border-gray-300", focusStyle)}
                              >
                                <span className="truncate">
                                  {getMomentoDisplayValue(field.value)}
                                </span>
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                              <Command>
                                <CommandInput placeholder="Buscar momento..." />
                                <CommandList>
                                  <CommandEmpty>Nenhum momento encontrado.</CommandEmpty>
                                  <CommandGroup>
                                    {MOMENTOS_PREENCHIMENTO.map(momento => {
                                      const isSelected = field.value.includes(momento.value);
                                      return (
                                        <CommandItem
                                          key={momento.value}
                                          value={momento.label}
                                          onSelect={() => {
                                            if (isSelected) {
                                              // Remove
                                              field.onChange(field.value.filter(v => v !== momento.value));
                                            } else {
                                              // Adiciona
                                              field.onChange([...field.value, momento.value]);
                                            }
                                          }}
                                          className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                                        >
                                          <CheckIcon className={cn("mr-2 h-4 w-4", isSelected ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                                          {momento.label}
                                        </CommandItem>
                                      );
                                    })}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        )}
                      />
                    </div>
                    {/* --- FIM DO CONTROLLER --- */}


                    {/* Checkbox 'obrigatorio' (col-span-8 md:col-span-1) */}
                    <div className="col-span-8 md:col-span-1">
                      <Controller
                        name={`campos.${index}.obrigatorio`}
                        control={control}
                        render={({ field }) => (
                          <div className="flex items-center space-x-2 pb-2">
                            <Checkbox
                              id={`campos.${index}.obrigatorio`}
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className={cn("data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]", focusStyle)}
                            />
                            <label htmlFor={`campos.${index}.obrigatorio`} className="text-sm font-medium">Obrig.</label>
                          </div>
                        )}
                      />
                    </div>


                    {/* Botão 'remover' (col-span-4 md:col-span-1) */}
                    <div className="col-span-4 md:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCampo(index)}
                        className={cn("mb-1 text-red-500 hover:text-red-700 hover:bg-red-50", focusStyle)}
                      >
                        <TrashIcon size={16} />
                      </Button>
                    </div>

                    {/* Componente 'OpcoesCampo' (col-span-12) */}
                    <OpcoesCampo control={control} index={index} focusStyle={focusStyle} />

                  </div>
                ))}

                {/* --- (8) BOTÃO 'ADICIONAR CAMPO' ATUALIZADO --- */}
                <Button
                  type="button"
                  variant="outline"
                  className={cn("border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                  onClick={() => appendCampo({
                    label: '',
                    tipo_campo: TipoCampoEnum.Texto,
                    obrigatorio: false,
                    opcoes_str: null,
                    // Novo valor padrão (array com tudo)
                    momento_preenchimento: [MomentoEnum.ENTRADA, MomentoEnum.MEIO, MomentoEnum.SAIDA]
                  })}
                >
                  <PlusCircleIcon className="w-4 h-4 mr-2" />
                  Adicionar Campo
                </Button>
              </div>
              {errors.campos?.message && (
                <p className="mt-2 text-sm text-red-600">{errors.campos.message}</p>
              )}
            </div>

            <DialogFooter>
              {/* ... (Botões de footer mantidos) ... */}
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || isLoadingData}
                className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
              >
                {isSubmitting ? "Salvando..." : (isEditing ? "Salvar Alterações" : "Criar Formulário")}
              </Button>
            </DialogFooter>
          </form>
        )}

        {isTipoEventoModalOpen && (
          <TipoEventoQuickModal
            isOpen={isTipoEventoModalOpen}
            onClose={() => setIsTipoEventoModalOpen(false)}
            onSuccess={() => {
              setIsTipoEventoModalOpen(false);
              fetchTiposDeEvento(); // Recarrega a lista!
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FormularioModal;