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
  type UseFormSetValue,
} from 'react-hook-form';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  TrashIcon,
  PencilIcon,
  FileTextIcon,
  ChevronDownIcon,
  CalculatorIcon,
  ShirtIcon,
  UsersIcon,
  CalendarDaysIcon,
  ClipboardList
} from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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

// Tipos
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import { type ModalState } from '../EventoForm';
import {
  type EventoPromotoraDetalheInterface,
  type RespostaFormularioInterface
} from '@/types/Evento/EventoInterface';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface';

// UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';

// Modais
import RespostasFormularioModal from '@/pages/Admin/Formularios/components/RespostasFormularioModal';
import CastingPromotoraModal from './CastingPromotoraModal'; 
import PromotoraAgendaModal from './PromotoraAgendaModal';
import PromotoraHistoricoModal from './PromotoraHistoricoModal';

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

interface PromotorasTabProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;
  setValue: UseFormSetValue<EventoFormData>;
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

  // --- ESTADOS ---
  const [respostasModal, setRespostasModal] = useState<{ isOpen: boolean; data: RespostaFormularioInterface[] }>({ isOpen: false, data: [] });
  const [isCastingOpen, setIsCastingOpen] = useState(false);
  
  // Agenda Modal
  const [agendaModalState, setAgendaModalState] = useState<{
     isOpen: boolean;
     parentIndex: number;
     promotoraName: string;
     promotoraPhoto?: string;
  }>({ isOpen: false, parentIndex: -1, promotoraName: '' });

  // Histórico/Fechamento Modal
  const [historicoModalState, setHistoricoModalState] = useState<{
    isOpen: boolean;
    detalhe: EventoPromotoraDetalheInterface | null;
  }>({ isOpen: false, detalhe: null });

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // --- LÓGICA DE CASTING ---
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

  return (
    <section className="p-6 bg-white rounded-lg shadow-md">

      <div className="flex items-center justify-between mb-6">
              <div>
                  <h3 className="text-lg font-bold text-gray-800">Promotoras do Evento</h3>
                  <p className="text-sm text-gray-500">Gerencie parceiros, entregas e pagamentos.</p>
              </div>
              <div className="flex gap-2">
                  <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCastingOpen(true)}
                      className="border-[#e30613] text-[#e30613] hover:bg-red-50"
                  >
                      <UsersIcon className="w-4 h-4 mr-2" />
                      Selecionar Promtora(s)
                  </Button>
              </div>
            </div>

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

                  <div className="flex items-center space-x-2 pl-4" onClick={(e) => e.stopPropagation()}>
                    
                    {/* Botão de Calculadora agora abre o Histórico Unificado */}
                    <Button type="button" variant="ghost" size="icon" className={cn("text-blue-600 hover:text-blue-800 hover:bg-blue-50", focusStyle)}
                      disabled={!detalhePromotora || detalhePromotora.diarias.length === 0}
                      onClick={() => setHistoricoModalState({ isOpen: true, detalhe: detalhePromotora || null })}
                      title="Ver Fechamento e Relatório">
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

                <AccordionContent className="p-4 pt-0 space-y-6 overflow-hidden">
                  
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

                  {/* SEÇÃO DE LEITURA (Resumo + Histórico) */}
                  {detalhePromotora && (
                    <div className="space-y-4 animate-in fade-in duration-500 pt-2">
                      <div className="flex items-center justify-between">
                         <h5 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                            <FileTextIcon size={16}/> Dados da Alocação
                         </h5>
                      </div>

                      <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                         <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-2 text-xs text-gray-600">
                             <div>
                                <span className="block text-[10px] uppercase text-gray-400 font-bold">PIX</span>
                                <span className="font-medium text-gray-900">{detalhePromotora.promotora.chave_pix || '-'} ({detalhePromotora.promotora.tipo_chave_pix || '-'})</span>
                             </div>
                             <div>
                                <span className="block text-[10px] uppercase text-gray-400 font-bold">Transporte</span>
                                <span className="font-medium text-gray-900">{detalhePromotora.promotora.possui_carro ? "Carro Próprio" : "Moto / Outro"}</span>
                             </div>
                             <div>
                                <span className="block text-[10px] uppercase text-gray-400 font-bold">Uniforme</span>
                                <span className="font-medium text-[#e30613]">{detalhePromotora.uniforme?.nome || "Padrão"}</span>
                             </div>
                         </div>

                         <Button 
                            type="button"
                            variant="outline"
                            className="shrink-0 border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800 hover:border-blue-300"
                            onClick={() => setHistoricoModalState({ isOpen: true, detalhe: detalhePromotora })}
                         >
                            <ClipboardList size={16} className="mr-2"/>
                            Relatório & Fechamento
                         </Button>
                      </div>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>

      {respostasModal.isOpen && <RespostasFormularioModal isOpen={respostasModal.isOpen} onClose={() => setRespostasModal({ isOpen: false, data: [] })} respostas={respostasModal.data} />}
      
      <CastingPromotoraModal 
          isOpen={isCastingOpen}
          onClose={() => setIsCastingOpen(false)}
          allPromotoras={allPromotoras}
          existingPromotoraIds={existingPromotoraIds}
          onConfirm={handleCastingConfirm}
       />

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

      {/* HISTÓRICO UNIFICADO COM FECHAMENTO */}
      <PromotoraHistoricoModal 
        isOpen={historicoModalState.isOpen}
        onClose={() => setHistoricoModalState({ isOpen: false, detalhe: null })}
        detalhe={historicoModalState.detalhe}
        onViewRespostas={(respostas) => {
           setRespostasModal({ isOpen: true, data: respostas });
        }}
      />
    </section>
  );
};

export default PromotorasTab;