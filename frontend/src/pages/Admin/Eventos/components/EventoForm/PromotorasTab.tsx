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
  ChevronDownIcon,
  CalculatorIcon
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
  type AjusteDiariaInterface,
  type RespostaFormularioInterface
} from '@/types/Evento/EventoInterface';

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

import RespostasFormularioModal from '@/pages/Admin/Formularios/components/RespostasFormularioModal';
import PromotoraDiariasForm from '@/pages/Admin/Promotoras/components/PromotoraDiariasForm';

interface StatusBadge {
  text: string;
  className: string;
}

const getStatusBadge = (status: string): StatusBadge => {
  switch (status) {
    case 'confirmado':
      return {
        text: 'Confirmado',
        className: 'bg-green-100 text-green-800 border-green-200',
      };
    case 'confirmacao pendente':
      return {
        text: 'Confirmação Pendente',
        className: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      };
    case 'não confirmado':
      return {
        text: 'Não Confirmado',
        className: 'bg-red-100 text-red-800 border-red-200',
      };
    default:
      return {
        text: status, // Exibe o status como fallback
        className: 'bg-gray-100 text-gray-800 border-gray-200',
      };
  }
};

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
    const date = new Date(isoString); // Cria o objeto Date
    // Formata a data especificamente em UTC
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'UTC',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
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

const calcularFechamento = (detalhe?: EventoPromotoraDetalheInterface): CalculoModalState | null => {
  if (!detalhe || !detalhe.diarias || detalhe.diarias.length === 0) {
    return null;
  }

  let totalCache = 0;
  let totalGastos = 0;
  let totalDescontos = 0;

  detalhe.diarias.forEach(diaria => {
    totalCache += Number(diaria.cache_dia) || 0;

    diaria.ajustes.forEach(ajuste => {
      const valor = Number(ajuste.valor) || 0;
      if (ajuste.tipo === 'gasto_extra') {
        totalGastos += valor;
      } else if (ajuste.tipo === 'desconto') {
        totalDescontos += valor;
      }
    });
  });

  const totalFinal = totalCache + totalGastos - totalDescontos;

  return {
    nome: detalhe.promotora.nome,
    totalCache,
    totalGastos,
    totalDescontos,
    totalFinal
  };
};

interface CalculoModalState {
  nome: string;
  totalCache: number;
  totalGastos: number;
  totalDescontos: number;
  totalFinal: number;
}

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

  const [calculoModal, setCalculoModal] = useState<CalculoModalState | null>(null);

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

  const handleCalcularFechamento = (detalhe?: EventoPromotoraDetalheInterface) => {
    if (!detalhe || !detalhe.diarias || detalhe.diarias.length === 0) {
      alert("Não há diárias registradas para esta promotora.");
      return;
    }

    let totalCache = 0;
    let totalGastos = 0;
    let totalDescontos = 0;

    // Itera por cada diária da promotora
    detalhe.diarias.forEach(diaria => {
      totalCache += Number(diaria.cache_dia) || 0;

      // Calcula o total de ajustes
      diaria.ajustes.forEach(ajuste => {
        const valor = Number(ajuste.valor) || 0;
        if (ajuste.tipo === 'gasto_extra') {
          totalGastos += valor;
        } else if (ajuste.tipo === 'desconto') {
          totalDescontos += valor;
        }
      });
    });

    const totalFinal = totalCache + totalGastos - totalDescontos;

    // Define o estado para abrir o modal com os dados calculados
    setCalculoModal({
      nome: detalhe.promotora.nome,
      totalCache,
      totalGastos,
      totalDescontos,
      totalFinal
    });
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

            const calculo = calcularFechamento(detalhePromotora);
            const statusBadgeData = detalhePromotora ? getStatusBadge(detalhePromotora.status_alocacao) : null;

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

                      {/* Badge e Telefone */}
                      {detalhePromotora && statusBadgeData && ( // Mostra se tiver detalhe mas não tiver cálculo (ex: 0 diárias)
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          <Badge
                            variant="outline"
                            className={statusBadgeData.className} // Classe da Badge dinâmica
                          >
                            {statusBadgeData.text}
                          </Badge>
                          <span>
                            Tel: {detalhePromotora.promotora.telefone}
                          </span>
                        </div>
                      )}

                      {/* Valor do Fechamento (Clicável) */}
                      {calculo && (
                        <div
                          className="text-sm font-medium text-gray-800 mt-2 cursor-pointer group/valor"
                          // Abre o modal de cálculo ao clicar
                          onClick={(e) => {
                            e.stopPropagation(); // Impede o acordeão de abrir/fechar
                            setCalculoModal(calculo);
                          }}
                        >
                          Fechamento:
                          <span className="font-bold text-[#e30613] ml-1 group-hover/valor:underline">
                            {formatCurrency(calculo.totalFinal)}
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
                      className={cn("text-blue-600 hover:text-blue-800 hover:bg-blue-50", focusStyle)}
                      aria-label="Calcular Fechamento"
                      disabled={!detalhePromotora || detalhePromotora.diarias.length === 0}
                      // --- ATUALIZADO: Chama a nova função ---
                      onClick={() => handleCalcularFechamento(detalhePromotora)}
                    >
                      <CalculatorIcon size={16} />
                    </Button>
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
                    <div className="md:col-span-2">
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

                    <div className="md:col-span-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Previsão de Pagamento</label>
                      <Controller
                        control={control}
                        name={`promotoras.${index}.data_pagamento`}
                        render={({ field: controllerField }) => {
                          const rawValue = controllerField.value;
                          const displayValue = rawValue ? String(rawValue).split('T')[0] : '';

                          return (
                            <input
                              type="date"
                              className={cn(
                                "flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm",
                                "placeholder:text-gray-500",
                                "disabled:cursor-not-allowed disabled:opacity-50",
                                focusStyle
                              )}
                              value={displayValue}
                              onChange={(e) => {
                                const newValue = e.target.value; // Isso vem sempre YYYY-MM-DD do input
                                if (!newValue) {
                                  controllerField.onChange(null);
                                } else {
                                  controllerField.onChange(`${newValue}T00:00:00.000Z`);
                                }
                              }}
                            />
                          );
                        }}
                      />
                      {/* Tratamento de erro assumido: */}
                      {errors.promotoras?.[index]?.data_pagamento && <p className="mt-1 text-sm text-red-600">{errors.promotoras?.[index]?.data_pagamento?.message}</p>}
                    </div>

                    <PromotoraDiariasForm
                      parentIndex={index}
                      control={control}
                      register={register}
                      errors={errors}
                      focusStyle={focusStyle}
                    />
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
                            {detalhePromotora.diarias.map((diaria: DiariaPromotoraInterface) => {

                              // --- ALTERAÇÃO: CÁLCULO DO TOTAL DA DIÁRIA ---
                              const cacheBase = Number(diaria.cache_dia) || 0;
                              const totalAjustes = diaria.ajustes.reduce((acc, ajuste) => {
                                const valor = Number(ajuste.valor) || 0;
                                if (ajuste.tipo === 'desconto') {
                                  return acc - valor;
                                }
                                return acc + valor; // Soma 'gasto_extra' e outros
                              }, 0);
                              const cacheTotal = cacheBase + totalAjustes;
                              // --- FIM DA ALTERAÇÃO ---

                              return (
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

                                    {/* --- ALTERAÇÃO: LINHA DO TOTAL DA DIÁRIA --- */}
                                    <div className="flex justify-between pt-2 border-t border-gray-200 mt-2">
                                      <span className="font-bold text-gray-800">Total Dia:</span>
                                      <span className="font-bold text-gray-900">{formatCurrency(cacheTotal)}</span>
                                    </div>
                                    {/* --- FIM DA ALTERAÇÃO --- */}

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
                              );
                            })}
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

      {/* --- Modal de Cálculo (Idêntico ao anterior) --- */}
      {calculoModal && (
        <Dialog open={!!calculoModal} onOpenChange={() => setCalculoModal(null)}>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="text-xl">
                Cálculo de Fechamento
              </DialogTitle>
              <DialogDescription>
                Promotora: <span className="font-semibold text-[#e30613]">{calculoModal.nome}</span>
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-3">
              <p className="text-sm text-gray-600">
                O valor do fechamento é calculado com base na soma de todas as diárias, mais gastos extras e menos descontos:
              </p>

              <div className="space-y-2 text-sm p-4 bg-gray-50 rounded-lg border">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">(+) Total Cachês (Diárias)</span>
                  <span className="font-medium text-gray-900">{formatCurrency(calculoModal.totalCache)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-blue-600">(+) Total Gastos Extras</span>
                  <span className="font-medium text-blue-600">{formatCurrency(calculoModal.totalGastos)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-red-600">(-) Total Descontos</span>
                  <span className="font-medium text-red-600">-{formatCurrency(calculoModal.totalDescontos)}</span>
                </div>
              </div>

              <div className="flex justify-between items-center text-lg p-3 bg-gray-100 rounded-lg mt-3">
                <span className="font-bold text-gray-800">Valor do Fechamento:</span>
                <span className="font-bold text-xl text-[#e30613]">
                  {formatCurrency(calculoModal.totalFinal)}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setCalculoModal(null)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

    </section>
  );
};

export default PromotorasTab;