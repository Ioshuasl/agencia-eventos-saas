// PromotorasTab.tsx (Refatorado)

import { useState } from 'react';
import {
  Controller, 
  type Control, 
  type UseFormRegister, 
  type FieldErrors, 
  type UseFormWatch,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  useFieldArray // <-- Hook é usado no componente-pai (PromotorasTab) e no filho
} from 'react-hook-form';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  PlusCircleIcon,
  TrashIcon,
  PencilIcon,
  PhoneIcon,
  DollarSignIcon,
  CarIcon,
  FileTextIcon,
  ChevronDownIcon
} from 'lucide-react';
import { format } from 'date-fns';

// Tipos
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import { type ModalState } from '../EventoForm';
import { 
  type EventoPromotoraDetalheInterface, 
  type DiariaPromotoraInterface,
  type AjusteDiariaInterface,
  type RespostaFormularioInterface
} from '@/types/Evento/EventoInterface'; 

// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/badge';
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

import RespostasFormularioModal from '@/pages/Admin/Formularios/components/RespostasFormularioModal'; // (Ajuste o caminho se necessário)

// --- Funções Helper (Mantidas) ---
const formatCurrency = (value: string | number | null | undefined) => {
  const numericValue = typeof value === 'string' ? parseFloat(value) : value;
  if (numericValue === null || numericValue === undefined || isNaN(numericValue)) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(0);
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(numericValue);
};
const formatDate = (isoString: string | null | undefined): string | null => {
  if (!isoString) return null;
  try {
    return format(new Date(isoString), 'dd/MM/yyyy');
  } catch {
    return null;
  }
};
const formatTime = (isoString: string | null | undefined): string | null => {
  if (!isoString) return null;
  try {
    return format(new Date(isoString), 'HH:mm');
  } catch {
    return null;
  }
};
const formatHours = (hours: string | null | undefined): string | null => {
  if (!hours) return null;
  return `${hours.replace('.', ',')}h`;
};
const renderNull = (value: string | null | undefined) => {
  return value || <span className="text-gray-400 italic">N/A</span>;
};
// --- FIM Funções Helper ---


// --- (INÍCIO DA REFATORAÇÃO) ---

/**
 * Componente Helper para o Array Aninhado de Diárias
 * Este componente pode chamar 'useFieldArray' com segurança em seu nível superior.
 */
interface PromotoraDiariasFormProps {
  parentIndex: number; // O 'index' da promotora
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  focusStyle: string;
}

const PromotoraDiariasForm = ({ 
  parentIndex, 
  control, 
  register, 
  errors, 
  focusStyle 
}: PromotoraDiariasFormProps) => {
  
  // ✅ CORREÇÃO: Hook 'useFieldArray' chamado no nível superior do *novo* componente
  const { fields: diariaFields, append: appendDiaria, remove: removeDiaria } = useFieldArray({
    control,
    name: `promotoras.${parentIndex}.diarias`
  });

  return (
    <div className="md:col-span-3 bg-slate-50 border-b border-[#2d2d2d]">
      <label className="block text-sm font-medium text-gray-700 mb-2">Diárias (Form)</label>
      <div className="space-y-3 pb-3">
        {diariaFields.map((diariaField, diariaIndex) => (
          <div key={diariaField.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-2 border border-gray-300 bg-white rounded shadow-sm">
            <Input
              id={`promotoras.${parentIndex}.diarias.${diariaIndex}.data_trabalho`}
              label="Data"
              type="date"
              {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.data_trabalho`)}
              error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.data_trabalho?.message}
              className={cn("flex-1", focusStyle)} 
            />
            <Input
              id={`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`}
              label="Cachê"
              type="number"
              step="0.01"
              {...register(`promotoras.${parentIndex}.diarias.${diariaIndex}.cache_dia`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
              error={errors.promotoras?.[parentIndex]?.diarias?.[diariaIndex]?.cache_dia?.message}
              className={cn("flex-1", focusStyle)} 
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("text-red-500 hover:text-red-700 hover:bg-red-50 self-end sm:self-center", focusStyle)} 
              onClick={() => removeDiaria(diariaIndex)}
              aria-label="Remover Diária"
            >
              <TrashIcon size={16} />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => appendDiaria({ data_trabalho: '', cache_dia: null })}
          className={cn("border-dashed border-gray-400 text-gray-600 hover:text-[#e30613] hover:border-[#e30613]", focusStyle)} 
        >
          <PlusCircleIcon className="w-4 h-4 mr-2" />
          Adicionar Diária
        </Button>
      </div>
      {/* Exibe erros do array de diárias */ }
      {errors.promotoras?.[parentIndex]?.diarias?.message && (
        <p className="mt-1 text-sm text-red-600">{errors.promotoras?.[parentIndex]?.diarias?.message}</p>
      )}
    </div>
  );
}
// --- (FIM DA REFATORAÇÃO) ---


// --- INTERFACE DE PROPS (Mantida) ---
interface PromotorasTabProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;
  promotoraFields: FieldArrayWithId<EventoFormData, "promotoras", "id">[];
  appendPromotora: UseFieldArrayAppend<EventoFormData, "promotoras">;
  removePromotora: UseFieldArrayRemove;
  allPromotoras: PromotoraInterface[];
  openPromotoraPickers: Record<string, boolean>;
  setOpenPromotoraPickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setPromotoraModal: React.Dispatch<React.SetStateAction<ModalState<PromotoraInterface>>>;
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
}

const PromotorasTab = ({
  control,
  register,
  errors,
  watch,
  promotoraFields,
  appendPromotora,
  removePromotora,
  allPromotoras,
  openPromotoraPickers,
  setOpenPromotoraPickers,
  setPromotoraModal,
  detalhesPromotoras
}: PromotorasTabProps) => {

  // ✅ Hook 'useState' chamado no nível superior (Correto)
  const [respostasModal, setRespostasModal] = useState<{ 
    isOpen: boolean; 
    data: RespostaFormularioInterface[] 
  }>({ isOpen: false, data: [] }); //

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // ✅ Helper de renderização para JSX (mais seguro)
  const renderFormatted = (value: string | null) => {
    return value ? value : <span className="text-gray-400 italic">N/A</span>;
  };

  return (
    <section className="p-6 bg-white rounded-lg shadow-md">

      <div className="space-y-4">
        <Accordion type="single" collapsible className="w-full">
          {promotoraFields.map((field, index) => { //
            const watchedPromotoraId = watch(`promotoras.${index}.promotora_id`);
            const promotoraSelecionada = allPromotoras.find(p => p.id === watchedPromotoraId);
            const detalhePromotora = detalhesPromotoras?.find(
              d => d.promotora_id === watchedPromotoraId
            );

            // --- (INÍCIO DA REFATORAÇÃO) ---
            // ❌ Chamada 'useFieldArray' REMOVIDA daqui
            // --- (FIM DA REFATORAÇÃO) ---

            return (
              <AccordionItem value={`item-${index}`} key={field.id}>

                {/* Cabeçalho do Accordion (Trigger e Botões) */}
                <div className="flex items-center justify-between w-full p-4">
                  <AccordionTrigger className={cn(
                    "group flex-1 text-left p-0 hover:no-underline mr-4 rounded-sm",
                    focusStyle
                  )}>
                    <div className="flex-1 text-left">
                      <div className="flex items-center justify-between w-full">
                        <h4 className="text-lg font-semibold text-[#2d2d2d] group-hover:text-[#e30613] transition-colors">
                          {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione uma promotora"}
                        </h4>
                        <ChevronDownIcon className="h-4 w-4 shrink-0 text-gray-500 transition-transform duration-300 group-data-[state=open]:rotate-180" />
                      </div>
                      
                      {detalhePromotora && (
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          <Badge 
                            variant="outline" 
                            className="bg-green-100 text-green-800 border-green-200"
                          >
                            {detalhePromotora.status_alocacao}
                          </Badge>
                          <span>
                            Tel: {detalhePromotora.promotora.telefone}
                          </span>
                        </div>
                      )}
                    </div>
                  </AccordionTrigger>
                  
                  {/* Botões de Ação (Editar/Remover Promotora) */}
                  <div className="flex items-center space-x-2 pl-4" onClick={(e) => e.stopPropagation()}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn("text-gray-600 hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                      aria-label="Editar Promotora"
                      disabled={!watchedPromotoraId}
                      onClick={() => {
                        if (promotoraSelecionada) {
                          setPromotoraModal({ isOpen: true, data: promotoraSelecionada });
                        }
                      }}
                    >
                      <PencilIcon size={16} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn("text-red-500 hover:text-red-700 hover:bg-red-50", focusStyle)}
                      onClick={() => removePromotora(index)}
                      aria-label="Remover Promotora"
                    >
                      <TrashIcon size={16} />
                    </Button>
                  </div>
                </div>

                {/* Conteúdo do Accordion */}
                <AccordionContent className={cn(
                  "p-4 pt-0 space-y-6 overflow-hidden",
                  "data-[state=closed]:animate-accordion-up",
                  "data-[state=open]:animate-accordion-down"
                )}>
                  
                  {/* --- 1. SEÇÃO DO FORMULÁRIO (EDITÁVEL) --- */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                    
                    {/* Combobox de seleção de Promotora */}
                    <div className="md:col-span-3"> 
                      <label className="block text-sm font-medium text-gray-700 mb-1">Promotora (Campo do Form) *</label>
                      <Controller
                        control={control}
                        name={`promotoras.${index}.promotora_id`}
                        render={({ field: controllerField }) => (
                          <Popover
                            open={!!openPromotoraPickers[field.id]}
                            onOpenChange={(isOpen) => setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: isOpen }))}
                          >
                            <PopoverTrigger asChild>
                              <Button variant="outline" role="combobox" className={cn("w-full justify-between font-normal border-gray-300", focusStyle)}>
                                {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione..."}
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                              <Command>
                                <CommandInput placeholder="Buscar promotora..." />
                                <CommandList>
                                  <CommandEmpty>Nenhuma promotora encontrada.</CommandEmpty>
                                  <CommandGroup>
                                    {allPromotoras.map(promotora => (
                                      <CommandItem 
                                        key={promotora.id} 
                                        value={promotora.nome} 
                                        onSelect={() => {
                                          controllerField.onChange(promotora.id);
                                          setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: false }));
                                        }}
                                        className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                                      >
                                        <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === promotora.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                                        {promotora.nome}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        )}
                      />
                      {errors.promotoras?.[index]?.promotora_id && <p className="mt-1 text-sm text-red-600">{errors.promotoras?.[index]?.promotora_id?.message}</p>}
                    </div>

                    {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                    {/* ✅ Renderiza o novo componente, passando o índice pai */}
                    <PromotoraDiariasForm
                      parentIndex={index}
                      control={control}
                      register={register}
                      errors={errors}
                      focusStyle={focusStyle}
                    />
                    {/* --- (FIM DA REFATORAÇÃO) --- */}
                  </div>

                  {/* --- 2. SEÇÃO DE DETALHES (SOMENTE LEITURA) --- */}
                  {!detalhePromotora && (
                    <p className="text-sm text-gray-500 italic text-center py-2">
                      Salve o evento para ver mais detalhes ou adicione diárias para esta promotora.
                    </p>
                  )}
                  
                  {detalhePromotora && (
                    <div className="space-y-6">
                      
                      <div className="pt-4">
                        <h5 className="text-base font-semibold text-[#2d2d2d] mb-3">Dados da Promotora</h5>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-2 text-sm">
                          <div className="flex items-center">
                            <PhoneIcon className="w-4 h-4 mr-2 text-gray-500" />
                            Telefone: <span className="ml-1 font-medium text-gray-700">{detalhePromotora.promotora.telefone}</span>
                          </div>
                          <div className="flex items-center md:col-span-2">
                            <DollarSignIcon className="w-4 h-4 mr-2 text-gray-500" />
                            PIX ({detalhePromotora.promotora.tipo_chave_pix || 'N/A'}):
                            <span className="ml-1 font-medium text-gray-700">{detalhePromotora.promotora.chave_pix}</span>
                          </div>
                          <div className="flex items-center">
                            <CarIcon className="w-4 h-4 mr-2 text-gray-500" />
                            Transporte:
                            <span className="ml-1 font-medium text-gray-700">
                              {detalhePromotora.promotora.possui_carro ? "Carro" : (detalhePromotora.promotora.possui_moto ? "Moto" : "Nenhum")}
                            </span>
                          </div>
                          <div className="flex items-center md:col-span-2">
                            Pagamento: 
                            <span className="ml-1 font-medium text-gray-700">
                              {renderFormatted(formatDate(detalhePromotora.data_pagamento))}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4">
                        <h5 className="text-base font-semibold text-[#2d2d2d] mb-3">Diárias Registradas</h5>
                        {detalhePromotora.diarias.length > 0 ? (
                          <ul className="space-y-3 max-h-80 overflow-y-auto pr-2 bg-slate-50">
                            {detalhePromotora.diarias.map((diaria: DiariaPromotoraInterface) => (
                              <li key={diaria.id} className="text-sm p-3 bg-white rounded-md border border-gray-300 shadow-sm divide-y divide-gray-100">
                                
                                <div className="flex justify-between items-center font-semibold pb-2">
                                  <span className="text-[#2d2d2d]-700">
                                    Data: {renderFormatted(formatDate(diaria.data_trabalho))}
                                  </span>
                                </div>

                                <div className="grid grid-cols-3 gap-2 text-center py-2">
                                  <div>
                                    <span className="text-xs text-gray-500 block">Entrada</span>
                                    <span className="font-medium text-gray-800">{renderFormatted(formatTime(diaria.horario_entrada))}</span>
                                  </div>
                                  <div>
                                    <span className="text-xs text-gray-500 block">Saída</span>
                                    <span className="font-medium text-gray-800">{renderFormatted(formatTime(diaria.horario_saida))}</span>
                                  </div>
                                  <div>
                                    <span className="text-xs text-gray-500 block">Horas</span>
                                    <span className="font-medium text-gray-800">{renderFormatted(formatHours(diaria.horas_trabalhadas))}</span>
                                  </div>
                                </div>
                                
                                <div className="pt-2 text-xs space-y-1">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Cachê Base:</span>
                                    <span className="font-medium">{formatCurrency(diaria.cache_dia)}</span>
                                  </div>

                                  {diaria.ajustes.map((ajuste: AjusteDiariaInterface) => (
                                    <div 
                                      key={ajuste.id} 
                                      className={cn(
                                        "flex justify-between",
                                        ajuste.tipo === 'gasto_extra' && "text-blue-600",
                                        ajuste.tipo === 'desconto' && "text-red-600"
                                      )}
                                    >
                                      <span title={ajuste.descricao}>{ajuste.descricao}</span>
                                      <span className="font-medium">
                                        {ajuste.tipo === 'desconto' ? '-' : ''}{formatCurrency(ajuste.valor)}
                                      </span>
                                    </div>
                                  ))}
                                </div>

                                <div className="pt-3 text-right">
                                  {diaria.respostas_formulario.length > 0 ? (
                                    <Button
                                      type="button"
                                      variant="link"
                                      className={cn("p-0 h-auto text-xs text-[#e30613] hover:text-[#e30613]/90", focusStyle)}
                                      onClick={() => setRespostasModal({ 
                                        isOpen: true, 
                                        data: diaria.respostas_formulario 
                                      })}
                                    >
                                      <FileTextIcon className="w-3 h-3 mr-1" />
                                      Ver {diaria.respostas_formulario.length} Respostas
                                    </Button>
                                  ) : (
                                    <span className="text-xs text-gray-400 italic">
                                      Nenhuma resposta de formulário
                                    </span>
                                  )}
                                </div>

                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-gray-500 italic text-center">
                            Nenhuma diária registrada para esta promotora.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>

        {/* Botões "Adicionar Promotora" e "Cadastrar Nova" */}
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 mt-6">
          <Button
            type="button"
            variant="default"
            onClick={() => appendPromotora({ promotora_id: 0, diarias: [] })}
            className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Promotora
          </Button>

          <Button
            type="button"
            variant="link"
            onClick={() => setPromotoraModal({ isOpen: true, data: null })}
            className={cn("p-0 h-auto text-[#e30613] hover:text-[#e30613]/90 justify-start sm:justify-center", focusStyle)}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Cadastrar Nova Promotora
          </Button>
        </div>
      </div>

      {/* Modal de Respostas */}
      {respostasModal.isOpen && (
        <RespostasFormularioModal
          isOpen={respostasModal.isOpen}
          onClose={() => setRespostasModal({ isOpen: false, data: [] })}
          respostas={respostasModal.data}
        />
      )}

    </section>
  );
};

export default PromotorasTab;