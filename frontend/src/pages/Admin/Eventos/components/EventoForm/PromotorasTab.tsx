import { useState, useMemo } from 'react';
import {
  Controller,
  type Control,
  type UseFormRegister,
  type FieldErrors,
  type UseFormWatch,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  type UseFormSetValue, // Importante para o novo modal
} from 'react-hook-form';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  PlusCircleIcon,
  TrashIcon,
  PencilIcon,
  FileTextIcon,
  ChevronDownIcon,
  CalculatorIcon,
  ClockIcon,
  ShirtIcon,
  UsersIcon,
  CalendarDaysIcon // Ícone novo para o botão de agenda
} from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

// Tipos
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import { type ModalState } from '../EventoForm';
import {
  type EventoPromotoraDetalheInterface,
  type DiariaPromotoraInterface,
  type RespostaFormularioInterface
} from '@/types/Evento/EventoInterface';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface';

// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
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

// Modais
import RespostasFormularioModal from '@/pages/Admin/Formularios/components/RespostasFormularioModal';
import CastingPromotoraModal from './CastingPromotoraModal'; 
import PromotoraAgendaModal from './PromotoraAgendaModal';

// --- HELPERS E UTILITÁRIOS ---

interface StatusBadge {
  text: string;
  className: string;
}

const getStatusBadge = (status: string): StatusBadge => {
  switch (status) {
    case 'confirmado':
      return { text: 'Confirmado', className: 'bg-green-100 text-green-800 border-green-200' };
    case 'confirmacao pendente':
      return { text: 'Confirmação Pendente', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
    case 'não confirmado':
      return { text: 'Não Confirmado', className: 'bg-red-100 text-red-800 border-red-200' };
    default:
      return { text: status, className: 'bg-gray-100 text-gray-800 border-gray-200' };
  }
};

const formatCurrency = (value: string | number | null | undefined) => {
  const numericValue = typeof value === 'string' ? parseFloat(value) : value;
  if (numericValue === null || numericValue === undefined || isNaN(numericValue)) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(0);
  }
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(numericValue);
};

const formatDate = (isoString: string | null | undefined): string | null => {
  if (!isoString) return null;
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
  } catch { return null; }
};

const formatTime = (isoString: string | null | undefined): string | null => {
  if (!isoString) return null;
  try { return format(new Date(isoString), 'HH:mm'); } catch { return null; }
};

const formatSimpleTime = (timeStr: string | null | undefined): string => {
  if (!timeStr) return '--:--';
  return timeStr.substring(0, 5);
};

interface CalculoModalState {
  nome: string;
  totalCache: number;
  totalGastos: number;
  totalDescontos: number;
  totalFinal: number;
}

// --- COMPONENTE PRINCIPAL ---

interface PromotorasTabProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;
  setValue: UseFormSetValue<EventoFormData>; // Adicionado setValue
  promotoraFields: FieldArrayWithId<EventoFormData, "promotoras", "id">[];
  appendPromotora: UseFieldArrayAppend<EventoFormData, "promotoras">;
  removePromotora: UseFieldArrayRemove;
  allPromotoras: PromotoraInterface[];
  allUniformes: UniformeInterface[];
  openPromotoraPickers: Record<string, boolean>;
  setOpenPromotoraPickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  openUniformePickers: Record<string, boolean>;
  setOpenUniformePickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setPromotoraModal: React.Dispatch<React.SetStateAction<ModalState<PromotoraInterface>>>;
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
}

const PromotorasTab = ({
  control,
  register,
  errors,
  watch,
  setValue,
  promotoraFields,
  appendPromotora,
  removePromotora,
  allPromotoras,
  allUniformes,
  openPromotoraPickers,
  setOpenPromotoraPickers,
  openUniformePickers,
  setOpenUniformePickers,
  setPromotoraModal,
  detalhesPromotoras
}: PromotorasTabProps) => {

  const [calculoModal, setCalculoModal] = useState<CalculoModalState | null>(null);
  const [respostasModal, setRespostasModal] = useState<{ isOpen: boolean; data: RespostaFormularioInterface[] }>({ isOpen: false, data: [] });
  const [isCastingOpen, setIsCastingOpen] = useState(false);
  
  // Estado para controlar o novo modal de agenda
  const [agendaModalState, setAgendaModalState] = useState<{
     isOpen: boolean;
     parentIndex: number;
     promotoraName: string;
     promotoraPhoto?: string;
  }>({ isOpen: false, parentIndex: -1, promotoraName: '' });
  
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // Lógica para obter IDs já adicionados (evita duplicação no casting)
  const promotorasFieldsValue = watch('promotoras'); 
  
  const existingPromotoraIds = useMemo(() => {
    if (!promotorasFieldsValue) return [];
    return promotorasFieldsValue
      .map(p => Number(p.promotora_id))
      .filter(id => id > 0);
  }, [promotorasFieldsValue]);

  const handleCastingConfirm = (selectedIds: number[]) => {
    selectedIds.forEach(id => {
      appendPromotora({ 
        promotora_id: id,
        data_pagamento: null,
        uniforme_id: null,
        diarias: [] 
      });
    });
  };

  const renderFormatted = (value: string | null) => value ? value : <span className="text-gray-400 italic">N/A</span>;

  const handleCalcularFechamento = (detalhe?: EventoPromotoraDetalheInterface) => {
    if (!detalhe || !detalhe.diarias || detalhe.diarias.length === 0) {
      alert("Não há diárias registradas para esta promotora.");
      return;
    }
    let totalCache = 0;
    let totalGastos = 0;
    let totalDescontos = 0;
    
    detalhe.diarias.forEach(diaria => {
      totalCache += Number(diaria.cache_dia) || 0;
      diaria.ajustes.forEach(ajuste => {
        const valor = Number(ajuste.valor) || 0;
        if (ajuste.tipo === 'gasto_extra') totalGastos += valor;
        else if (ajuste.tipo === 'desconto') totalDescontos += valor;
      });
    });
    
    setCalculoModal({
      nome: detalhe.promotora.nome,
      totalCache,
      totalGastos,
      totalDescontos,
      totalFinal: totalCache + totalGastos - totalDescontos
    });
  };

  return (
    <section className="p-6 bg-white rounded-lg shadow-md">
      <div className="space-y-4">
        
        <Accordion type="single" collapsible className="w-full">
          {promotoraFields.map((field, index) => {
            const watchedPromotoraId = watch(`promotoras.${index}.promotora_id`);
            const watchedUniformeId = watch(`promotoras.${index}.uniforme_id`);
            const numDiarias = watch(`promotoras.${index}.diarias`)?.length || 0;

            const promotoraSelecionada = allPromotoras.find(p => p.id === watchedPromotoraId);
            const detalhePromotora = detalhesPromotoras?.find(d => d.promotora_id === watchedPromotoraId);
            const statusBadgeData = detalhePromotora ? getStatusBadge(detalhePromotora.status_alocacao) : null;
            const uniformeSelecionado = allUniformes.find(u => u.id === watchedUniformeId);

            return (
              <AccordionItem value={`item-${index}`} key={field.id}>
                
                {/* Header do Accordion */}
                <div className="flex items-center justify-between w-full p-4">
                  <AccordionTrigger className={cn("group flex-1 text-left p-0 hover:no-underline mr-4 rounded-sm", focusStyle)}>
                    <div className="flex-1 text-left">
                      <div className="flex items-center justify-between w-full">
                        <h4 className="text-lg font-semibold text-[#2d2d2d] group-hover:text-[#e30613] transition-colors">
                          {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione uma promotora"}
                        </h4>
                        <ChevronDownIcon className="h-4 w-4 shrink-0 text-gray-500 transition-transform duration-300 group-data-[state=open]:rotate-180" />
                      </div>
                      
                      {detalhePromotora && statusBadgeData && (
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          <Badge variant="outline" className={statusBadgeData.className}>{statusBadgeData.text}</Badge>
                          <span>Tel: {detalhePromotora.promotora.telefone}</span>
                        </div>
                      )}
                      
                      {/* Visualização rápida de Uniforme e Dias */}
                      <div className="flex items-center gap-4 mt-1">
                        {uniformeSelecionado && (
                            <div className="flex items-center gap-1.5 text-xs text-[#e30613] font-medium">
                            <ShirtIcon size={12} />
                            Uniforme: {uniformeSelecionado.nome}
                            </div>
                        )}
                        {numDiarias > 0 && (
                             <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                                <CalendarDaysIcon size={12} />
                                {numDiarias} dia(s)
                             </div>
                        )}
                      </div>
                    </div>
                  </AccordionTrigger>

                  {/* Botões de Ação na Linha */}
                  <div className="flex items-center space-x-2 pl-4" onClick={(e) => e.stopPropagation()}>
                    <Button type="button" variant="ghost" size="icon" className={cn("text-blue-600 hover:text-blue-800 hover:bg-blue-50", focusStyle)}
                      disabled={!detalhePromotora || detalhePromotora.diarias.length === 0}
                      onClick={() => handleCalcularFechamento(detalhePromotora)}
                      title="Calcular Fechamento">
                      <CalculatorIcon size={16} />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className={cn("text-gray-600 hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                      disabled={!watchedPromotoraId}
                      onClick={() => { if (promotoraSelecionada) setPromotoraModal({ isOpen: true, data: promotoraSelecionada }); }}
                      title="Editar Dados Cadastrais">
                      <PencilIcon size={16} />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className={cn("text-red-500 hover:text-red-700 hover:bg-red-50", focusStyle)}
                      onClick={() => removePromotora(index)}
                      title="Remover Promotora do Evento">
                      <TrashIcon size={16} />
                    </Button>
                  </div>
                </div>

                {/* Conteúdo do Accordion */}
                <AccordionContent className="p-4 pt-0 space-y-6 overflow-hidden">
                  
                  {/* SEÇÃO DE EDIÇÃO (Formulário) */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-b border-gray-100 pb-6">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Promotora *</label>
                      <Controller control={control} name={`promotoras.${index}.promotora_id`}
                        render={({ field: controllerField }) => (
                          <Popover open={!!openPromotoraPickers[field.id]} onOpenChange={(isOpen) => setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: isOpen }))}>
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
                                      <CommandItem key={promotora.id} value={promotora.nome}
                                        onSelect={() => { controllerField.onChange(promotora.id); setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: false })); }}
                                        className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]">
                                        <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === promotora.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                                        {promotora.nome}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        )} />
                      {errors.promotoras?.[index]?.promotora_id && <p className="mt-1 text-sm text-red-600">{errors.promotoras?.[index]?.promotora_id?.message}</p>}
                    </div>

                    {/* COMBOBOX DE UNIFORME */}
                    <div className="md:col-span-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Uniforme Individual</label>
                      <Controller
                        control={control}
                        name={`promotoras.${index}.uniforme_id`}
                        render={({ field: controllerField }) => (
                          <Popover 
                            open={!!openUniformePickers[`promotora-${index}`]} 
                            onOpenChange={(isOpen) => setOpenUniformePickers(prev => ({ ...prev, [`promotora-${index}`]: isOpen }))}
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn("w-full justify-between font-normal border-gray-300 text-xs", focusStyle)}
                              >
                                {uniformeSelecionado ? uniformeSelecionado.nome : "Ainda não selecionado"}
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                              <Command>
                                <CommandInput placeholder="Buscar uniforme..." className="text-xs" />
                                <CommandList>
                                  <CommandEmpty>Não encontrado.</CommandEmpty>
                                  <CommandGroup>
                                    <CommandItem
                                      onSelect={() => {
                                        controllerField.onChange(null);
                                        setOpenUniformePickers(prev => ({ ...prev, [`promotora-${index}`]: false }));
                                      }}
                                      className="cursor-pointer text-xs italic text-gray-500"
                                    >
                                      Padrão do Evento
                                    </CommandItem>
                                    {allUniformes.map(u => (
                                      <CommandItem
                                        key={u.id}
                                        value={u.nome}
                                        onSelect={() => {
                                          controllerField.onChange(u.id);
                                          setOpenUniformePickers(prev => ({ ...prev, [`promotora-${index}`]: false }));
                                        }}
                                        className="text-xs cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                                      >
                                        <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === u.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                                        {u.nome}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        )}
                      />
                    </div>

                    <div className="md:col-span-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Previsão Pagto.</label>
                      <Controller control={control} name={`promotoras.${index}.data_pagamento`}
                        render={({ field: controllerField }) => (
                          <input type="date" className={cn("flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm", focusStyle)}
                            value={controllerField.value ? String(controllerField.value).split('T')[0] : ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              controllerField.onChange(val ? `${val}T00:00:00.000Z` : null);
                            }} />
                        )} />
                    </div>

                    {/* --- ÁREA DE GESTÃO DE AGENDA (SUBSTITUI O ANTIGO FORM) --- */}
                    <div className="md:col-span-4 mt-2">
                         <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 flex items-center justify-between transition-all hover:border-[#e30613]/30 hover:shadow-sm">
                            <div className="flex items-center gap-3">
                               <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#e30613]">
                                  <CalendarDaysIcon size={24} />
                               </div>
                               <div>
                                  <h5 className="text-sm font-bold text-slate-800">Agenda de Trabalho</h5>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {numDiarias > 0 
                                      ? <span className="text-green-600 font-medium">{numDiarias} dias definidos na escala</span> 
                                      : "Nenhuma diária cadastrada ainda"}
                                  </p>
                               </div>
                            </div>
                            
                            <Button
                               type="button"
                               variant="outline"
                               disabled={!watchedPromotoraId}
                               onClick={() => setAgendaModalState({
                                  isOpen: true,
                                  parentIndex: index,
                                  promotoraName: promotoraSelecionada?.nome || 'Promotora',
                               })}
                               className={cn("border-[#e30613] text-[#e30613] hover:bg-red-50 hover:text-[#c40510]", focusStyle)}
                            >
                               Gerenciar Escala / Diárias
                            </Button>
                         </div>
                    </div>

                  </div>

                  {/* SEÇÃO DE LEITURA (Dados do Banco) */}
                  {detalhePromotora && (
                    <div className="space-y-6 animate-in fade-in duration-500">
                      
                      {/* Dados Cadastrais Estáticos */}
                      <div className="bg-gray-50 p-3 rounded-md border border-gray-100">
                         <h5 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <FileTextIcon size={14}/> Detalhes da Alocação
                         </h5>
                         <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs text-gray-600">
                             <div>PIX: <span className="font-medium text-gray-900">{detalhePromotora.promotora.chave_pix} ({detalhePromotora.promotora.tipo_chave_pix})</span></div>
                             <div>Transporte: <span className="font-medium text-gray-900">{detalhePromotora.promotora.possui_carro ? "Carro" : "Moto/Outro"}</span></div>
                             <div>Pagamento Previsto: <span className="font-medium text-gray-900">{renderFormatted(formatDate(detalhePromotora.data_pagamento))}</span></div>
                             <div className="flex items-center gap-1">
                                Uniforme: <span className="font-medium text-[#e30613]">{detalhePromotora.uniforme?.nome || "Padrão"}</span>
                             </div>
                         </div>
                      </div>

                      <div className="pt-2">
                        <h5 className="text-base font-semibold text-[#2d2d2d] mb-3">Histórico de Diárias e Execução</h5>
                        
                        {detalhePromotora.diarias.length > 0 ? (
                          <ul className="space-y-3 max-h-80 overflow-y-auto pr-2">
                            {detalhePromotora.diarias.map((diaria: DiariaPromotoraInterface) => {
                              const cacheBase = Number(diaria.cache_dia) || 0;
                              const totalAjustes = diaria.ajustes.reduce((acc, ajuste) => {
                                const valor = Number(ajuste.valor) || 0;
                                return ajuste.tipo === 'desconto' ? acc - valor : acc + valor;
                              }, 0);
                              
                              return (
                                <li key={diaria.id} className="text-sm p-3 bg-white rounded-md border border-gray-300 shadow-sm relative overflow-hidden">
                                  
                                  <div className="flex justify-between items-center font-semibold pb-2 border-b border-gray-100 mb-2">
                                    <span className="text-gray-800 flex items-center gap-2">
                                        Data: {renderFormatted(formatDate(diaria.data_trabalho))}
                                    </span>
                                    <Badge variant={diaria.permite_intervalo ? "outline" : "secondary"} className={cn("text-[10px] font-normal", !diaria.permite_intervalo && "bg-gray-100 text-gray-400")}>
                                        {diaria.permite_intervalo ? `Intervalo: ${diaria.tempo_intervalo_minutos}m` : "Sem Intervalo"}
                                    </Badge>
                                  </div>

                                  <div className="flex items-center gap-2 text-blue-700 bg-blue-50/80 border border-blue-100 px-2 py-1.5 rounded text-xs mb-3">
                                     <ClockIcon size={12} className="text-blue-600"/>
                                     <span className="font-semibold">Planejado:</span>
                                     <span>{formatSimpleTime(diaria.horario_inicio_previsto)} às {formatSimpleTime(diaria.horario_fim_previsto)}</span>
                                  </div>

                                  <div className="grid grid-cols-3 gap-2 text-center py-2 bg-gray-50/50 rounded mb-2">
                                    <div><span className="text-[10px] uppercase text-gray-400 block font-bold">Entrada Real</span><span className="font-medium text-gray-800">{renderFormatted(formatTime(diaria.horario_entrada))}</span></div>
                                    <div><span className="text-[10px] uppercase text-gray-400 block font-bold">Saída Real</span><span className="font-medium text-gray-800">{renderFormatted(formatTime(diaria.horario_saida))}</span></div>
                                    <div><span className="text-[10px] uppercase text-gray-400 block font-bold">Horas Liq.</span><span className="font-medium text-gray-800">{diaria.horas_trabalhadas ? `${diaria.horas_trabalhadas}h` : '--'}</span></div>
                                  </div>

                                  <div className="pt-1 text-xs space-y-1 border-t border-gray-100 mt-1">
                                    <div className="flex justify-between"><span className="text-gray-600">Cachê Base:</span><span className="font-medium">{formatCurrency(diaria.cache_dia)}</span></div>
                                    {diaria.ajustes.map((ajuste) => (
                                      <div key={ajuste.id} className={cn("flex justify-between", ajuste.tipo === 'gasto_extra' ? "text-blue-600" : "text-red-600")}>
                                        <span className="italic">{ajuste.descricao}</span><span>{ajuste.tipo === 'desconto' ? '-' : '+'}{formatCurrency(ajuste.valor)}</span>
                                      </div>
                                    ))}
                                    <div className="flex justify-between pt-2 mt-1 border-t border-gray-100"><span className="font-bold text-gray-800">Total a Pagar:</span><span className="font-bold text-green-700">{formatCurrency(cacheBase + totalAjustes)}</span></div>
                                  </div>

                                  {diaria.respostas_formulario.length > 0 && (
                                     <div className="pt-3 text-right">
                                         <Button variant="link" className="p-0 h-auto text-xs text-[#e30613] hover:no-underline" onClick={() => setRespostasModal({isOpen: true, data: diaria.respostas_formulario})}>
                                            <FileTextIcon className="w-3 h-3 mr-1" /> Ver Respostas ({diaria.respostas_formulario.length})
                                         </Button>
                                     </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        ) : <p className="text-sm text-gray-500 italic text-center py-4 bg-gray-50 rounded">Nenhuma diária registrada no histórico.</p>}
                      </div>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>

        {/* Botões de Rodapé */}
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 mt-6 pt-4 border-t border-gray-100 items-center">
          
          <Button 
            type="button" 
            variant="default" 
            onClick={() => appendPromotora({ promotora_id: 0, diarias: [] })} 
            className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90 w-full sm:w-auto", focusStyle)}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" /> 
            Adicionar Vazia
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setIsCastingOpen(true)}
            className={cn("border-[#e30613] text-[#e30613] hover:bg-red-50 w-full sm:w-auto", focusStyle)}
          >
            <UsersIcon className="w-4 h-4 mr-2" />
            Seleção em Massa (Casting)
          </Button>

          <div className="flex-1"></div>

          <Button 
            type="button" 
            variant="link" 
            onClick={() => setPromotoraModal({ isOpen: true, data: null })} 
            className={cn("p-0 h-auto text-gray-500 hover:text-[#e30613]", focusStyle)}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" /> 
            Cadastrar Nova Profissional no Sistema
          </Button>
        </div>
      </div>

      {/* Modais */}
      {respostasModal.isOpen && <RespostasFormularioModal isOpen={respostasModal.isOpen} onClose={() => setRespostasModal({ isOpen: false, data: [] })} respostas={respostasModal.data} />}
      
      {calculoModal && (
        <Dialog open={!!calculoModal} onOpenChange={() => setCalculoModal(null)}>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader><DialogTitle>Cálculo de Fechamento</DialogTitle><DialogDescription>Promotora: <span className="font-semibold text-[#e30613]">{calculoModal.nome}</span></DialogDescription></DialogHeader>
            <div className="py-4 space-y-2 text-sm">
                <div className="flex justify-between items-center p-2 rounded hover:bg-gray-50"><span>(+) Total Cachês</span><span className="font-medium">{formatCurrency(calculoModal.totalCache)}</span></div>
                <div className="flex justify-between items-center p-2 rounded hover:bg-blue-50 text-blue-700"><span>(+) Total Extras</span><span className="font-medium">{formatCurrency(calculoModal.totalGastos)}</span></div>
                <div className="flex justify-between items-center p-2 rounded hover:bg-red-50 text-red-700"><span>(-) Total Descontos</span><span className="font-medium">-{formatCurrency(calculoModal.totalDescontos)}</span></div>
                <div className="flex justify-between items-center text-lg font-bold mt-4 pt-4 border-t border-gray-200"><span>Total Final:</span><span className="text-[#e30613]">{formatCurrency(calculoModal.totalFinal)}</span></div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setCalculoModal(null)}>Fechar</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <CastingPromotoraModal 
          isOpen={isCastingOpen}
          onClose={() => setIsCastingOpen(false)}
          allPromotoras={allPromotoras}
          existingPromotoraIds={existingPromotoraIds}
          onConfirm={handleCastingConfirm}
       />

       {/* Novo Modal de Agenda / Diárias */}
       {agendaModalState.isOpen && (
        <PromotoraAgendaModal 
           isOpen={agendaModalState.isOpen}
           onClose={() => setAgendaModalState(prev => ({ ...prev, isOpen: false }))}
           control={control}
           setValue={setValue}
           parentIndex={agendaModalState.parentIndex}
           promotoraName={agendaModalState.promotoraName}
           promotoraPhoto={agendaModalState.promotoraPhoto}
        />
      )}

    </section>
  );
};

export default PromotorasTab;