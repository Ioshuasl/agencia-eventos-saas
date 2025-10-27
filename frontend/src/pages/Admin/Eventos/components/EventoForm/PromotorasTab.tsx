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
  useFieldArray // <-- (NOVA IMPORTAÇÃO)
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
  ClockIcon,
  FileTextIcon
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
} from '@/types/Evento/EventoInterface'; // (Ajuste o caminho se necessário)

// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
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

import RespostasFormularioModal from '@/pages/Admin/Formularios/components/RespostasFormularioModal';

// --- Funções Helper (Sem alterações) ---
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
const formatDate = (isoString: string | null | undefined) => {
  if (!isoString) return <span className="text-gray-400 italic">N/A</span>;
  try {
    return format(new Date(isoString), 'dd/MM/yyyy');
  } catch {
    return <span className="text-red-500">Data Inválida</span>;
  }
};
const formatTime = (isoString: string | null | undefined) => {
  if (!isoString) return '--:--';
  try {
    return format(new Date(isoString), 'HH:mm');
  } catch {
    return 'Inválido';
  }
};
const formatHours = (hours: string | null | undefined) => {
  if (!hours) return <span className="text-gray-400 italic">N/A</span>;
  return `${hours.replace('.', ',')}h`;
};
const renderNull = (value: string | null | undefined) => {
  return value || <span className="text-gray-400 italic">N/A</span>;
};
// --- FIM Funções Helper ---

// --- INTERFACE DE PROPS (Sem alteração) ---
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

  const [respostasModal, setRespostasModal] = useState<{ 
    isOpen: boolean; 
    data: RespostaFormularioInterface[] 
  }>({ isOpen: false, data: [] });

  return (
    <section className="p-6 bg-white rounded-lg shadow-md border">
      <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Promotoras</h3>

      <div className="space-y-4">

        {promotoraFields.map((field, index) => {
          const watchedPromotoraId = watch(`promotoras.${index}.promotora_id`);
          const promotoraSelecionada = allPromotoras.find(p => p.id === watchedPromotoraId);

          const detalhePromotora = detalhesPromotoras?.find(
            d => d.promotora_id === watchedPromotoraId
          );

          // --- (INÍCIO DAS ALTERAÇÕES) ---
          // Configura o field array ANINHADO para as diárias
          const { fields: diariaFields, append: appendDiaria, remove: removeDiaria } = useFieldArray({
            control,
            name: `promotoras.${index}.diarias`
          });
          // --- (FIM DAS ALTERAÇÕES) ---

          return (
            <Accordion type="single" collapsible key={field.id} className="w-full bg-white rounded-lg shadow-sm border">
              <AccordionItem value={`item-${index}`} className="border-b-0">

                {/* --- TRIGGER HEADER (Sem alterações) --- */}
                <div className="flex items-center justify-between w-full p-4">
                  <AccordionTrigger className="p-0 hover:no-underline flex-1 mr-4">
                    <div className="text-left">
                      <h4 className="text-lg font-semibold text-gray-900">
                        {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione uma promotora"}
                      </h4>
                      {detalhePromotora && (
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          <span className="font-medium text-blue-600">
                            Status: {detalhePromotora.status_alocacao}
                          </span>
                          <span>
                            Tel: {detalhePromotora.promotora.telefone}
                          </span>
                        </div>
                      )}
                    </div>
                  </AccordionTrigger>
                  
                  {/* Botões de Ação (Sem alterações) */}
                  <div className="flex items-center space-x-2 pl-4" onClick={(e) => e.stopPropagation()}>
                    <Button
                      type="button"
                      variant="default"
                      size="icon"
                      className="w-full md:w-auto"
                      aria-label="Editar Promotora"
                      disabled={!watchedPromotoraId}
                      onClick={() => {
                        if (promotoraSelecionada) {
                          setPromotoraModal({ isOpen: true, data: promotoraSelecionada });
                        }
                      }}
                    >
                      <PencilIcon size={16} className="text-amber-600" />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="w-full md:w-auto"
                      onClick={() => removePromotora(index)}
                      aria-label="Remover Promotora"
                    >
                      <TrashIcon size={16} color='red' />
                    </Button>
                  </div>
                </div>

                {/* --- ACCORDION CONTENT --- */}
                <AccordionContent className="p-4 pt-0 space-y-6">
                  
                  {/* --- 1. SEÇÃO DO FORMULÁRIO (EDITÁVEL) --- */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                    
                    {/* Combobox da Promotora (sem alteração) */}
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
                            <PopoverTrigger asChild className='border-gray-300'>
                              <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                                {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione..."}
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                              {/* Conteúdo do Command... */}
                              <Command>
                                <CommandInput placeholder="Buscar promotora..." />
                                <CommandList>
                                  <CommandEmpty>Nenhuma promotora encontrada.</CommandEmpty>
                                  <CommandGroup>
                                    {allPromotoras.map(promotora => (
                                      <CommandItem key={promotora.id} value={promotora.nome} onSelect={() => {
                                        controllerField.onChange(promotora.id);
                                        setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: false }));
                                      }}>
                                        <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === promotora.id ? "opacity-100" : "opacity-0")} />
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

                    {/* --- (INÍCIO DAS ALTERAÇÕES) --- */}
                    {/* Substituição do Input 'valor' pelo FieldArray 'diarias' */}
                    <div className="md:col-span-3 border rounded-lg p-3 bg-gray-50/50">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Diárias (Form)</label>
                      <div className="space-y-3">
                        {diariaFields.map((diariaField, diariaIndex) => (
                          <div key={diariaField.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-2 border bg-white rounded shadow-sm">
                            <Input
                              id={`promotoras.${index}.diarias.${diariaIndex}.data_trabalho`}
                              label="Data"
                              type="date"
                              {...register(`promotoras.${index}.diarias.${diariaIndex}.data_trabalho`)}
                              error={errors.promotoras?.[index]?.diarias?.[diariaIndex]?.data_trabalho?.message}
                              className="flex-1"
                            />
                            <Input
                              id={`promotoras.${index}.diarias.${diariaIndex}.cache_dia`}
                              label="Cachê"
                              type="number"
                              step="0.01"
                              {...register(`promotoras.${index}.diarias.${diariaIndex}.cache_dia`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                              error={errors.promotoras?.[index]?.diarias?.[diariaIndex]?.cache_dia?.message}
                              className="flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="mt-0 sm:mt-6" // Ajusta a margem para alinhamento
                              onClick={() => removeDiaria(diariaIndex)}
                              aria-label="Remover Diária"
                            >
                              <TrashIcon size={16} className="text-red-500" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => appendDiaria({ data_trabalho: '', cache_dia: null })}
                          className="border-dashed border-gray-400 text-gray-600"
                        >
                          <PlusCircleIcon className="w-4 h-4 mr-2" />
                          Adicionar Diária
                        </Button>
                      </div>
                      {/* Exibe erro geral do array de diárias, se houver */}
                      {errors.promotoras?.[index]?.diarias?.message && (
                        <p className="mt-1 text-sm text-red-600">{errors.promotoras?.[index]?.diarias?.message}</p>
                      )}
                    </div>
                    {/* --- (FIM DAS ALTERAÇÕES) --- */}
                  </div>

                  {/* --- 2. SEÇÃO DE DETALHES (SOMENTE LEITURA) --- */}
                  {!detalhePromotora && (
                    <p className="text-sm text-gray-500 italic text-center py-2">
                      Salve o evento para ver mais detalhes ou adicione diárias para esta promotora.
                    </p>
                  )}
                  
                  {detalhePromotora && (
                    <div className="space-y-6">
                      
                      {/* --- Detalhes da Promotora (Sem alterações) --- */}
                      <div className="border-t pt-4">
                        <h5 className="text-base font-semibold text-gray-800 mb-3">Dados da Promotora</h5>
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
                              {detalhePromotora.data_pagamento ? formatDate(detalhePromotora.data_pagamento) : renderNull(null)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* --- Lista de Diárias (Sem alterações) --- */}
                      <div className="border-t pt-4">
                        <h5 className="text-base font-semibold text-gray-800 mb-3">Diárias Registradas</h5>
                        {detalhePromotora.diarias.length > 0 ? (
                          <ul className="space-y-3 max-h-80 overflow-y-auto pr-2 border rounded-md p-3 bg-slate-50">
                            {detalhePromotora.diarias.map((diaria: DiariaPromotoraInterface) => (
                              <li key={diaria.id} className="text-sm p-3 bg-white rounded-md border shadow-sm divide-y divide-gray-100">
                                
                                {/* Linha 1: Data */}
                                <div className="flex justify-between items-center font-semibold pb-2">
                                  <span className="text-blue-700">
                                    Data: {formatDate(diaria.data_trabalho)}
                                  </span>
                                </div>

                                {/* Linha 2: Horários */}
                                <div className="grid grid-cols-3 gap-2 text-center py-2">
                                  <div>
                                    <span className="text-xs text-gray-500 block">Entrada</span>
                                    <span className="font-medium text-gray-800">{formatTime(diaria.horario_entrada)}</span>
                                  </div>
                                  <div>
                                    <span className="text-xs text-gray-500 block">Saída</span>
                                    <span className="font-medium text-gray-800">{formatTime(diaria.horario_saida)}</span>
                                  </div>
                                  <div>
                                    <span className="text-xs text-gray-500 block">Horas</span>
                                    <span className="font-medium text-gray-800">{formatHours(diaria.horas_trabalhadas)}</span>
                                  </div>
                                </div>
                                
                                {/* Linha 3: Custos Detalhados */}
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

                                {/* Linha 4: Botão de Respostas */}
                                <div className="pt-3 text-right">
                                  {diaria.respostas_formulario.length > 0 ? (
                                    <Button
                                      type="button"
                                      variant="link"
                                      className="p-0 h-auto text-xs text-blue-600 hover:text-blue-800"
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
            </Accordion>
          )
        })}

        {/* Botões de Ação Principais */}
        <div className="flex space-x-4 mt-6">
          <Button
            type="button"
            variant="outline"
            // --- (ALTERAÇÃO) ---
            onClick={() => appendPromotora({ promotora_id: 0, diarias: [] })} // <-- Alterado de 'valor: null'
            className="border-blue-500 text-blue-500"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Promotora
          </Button>

          {/* Botão Cadastrar Nova Promotora (Sem alteração) */}
          <Button
            type="button"
            variant="outline"
            onClick={() => setPromotoraModal({ isOpen: true, data: null })}
            className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Cadastrar Nova Promotora
          </Button>
        </div>
      </div>

      {/* --- RENDERIZAÇÃO DO NOVO MODAL (Sem alteração) --- */}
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