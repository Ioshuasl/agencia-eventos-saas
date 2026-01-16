import { useEffect, useMemo, useState } from 'react';
import {
  Controller,
  type Control,
  type UseFormRegister,
  type FieldErrors,
  type UseFormWatch,
  type UseFormSetValue,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  useWatch,
} from 'react-hook-form';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  PlusCircleIcon,
  PencilIcon,
  PrinterIcon,
  LockIcon,
  ExternalLink,
  MapPinIcon,
  Loader2,
  UserIcon,
  BriefcaseIcon,
  DollarSignIcon,
  CalendarDaysIcon,
  FileTextIcon // <--- Ícone adicionado
} from 'lucide-react';

import { format, parse } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { type DateRange } from "react-day-picker";

import { type EventoFormData } from '@/schemas/EventoSchema';
import { type ClienteInterface } from '@/types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type ModalState } from '../EventoForm';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface';

import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Calendar } from "@/components/ui/calendar";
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
import { MaskedInput } from '@/components/ui/MaskedInput';
import { toast } from 'sonner';
import { downloadOrcamentoPdf } from '@/api/Evento/eventoService';

// Importação do Componente de Lista Refatorado
import OrcamentoItensList from './OrcamentoItensList';

const ESTADOS_BRASIL = [
  { label: "Acre", value: "AC" }, { label: "Alagoas", value: "AL" }, { label: "Amapá", value: "AP" },
  { label: "Amazonas", value: "AM" }, { label: "Bahia", value: "BA" }, { label: "Ceará", value: "CE" },
  { label: "Distrito Federal", value: "DF" }, { label: "Espírito Santo", value: "ES" }, { label: "Goiás", value: "GO" },
  { label: "Maranhão", value: "MA" }, { label: "Mato Grosso", value: "MT" }, { label: "Mato Grosso do Sul", value: "MS" },
  { label: "Minas Gerais", value: "MG" }, { label: "Pará", value: "PA" }, { label: "Paraíba", value: "PB" },
  { label: "Paraná", value: "PR" }, { label: "Pernambuco", value: "PE" }, { label: "Piauí", value: "PI" },
  { label: "Rio de Janeiro", value: "RJ" }, { label: "Rio Grande do Norte", value: "RN" }, { label: "Rio Grande do Sul", value: "RS" },
  { label: "Rondônia", value: "RO" }, { label: "Roraima", value: "RR" }, { label: "Santa Catarina", value: "SC" },
  { label: "São Paulo", value: "SP" }, { label: "Sergipe", value: "SE" }, { label: "Tocantins", value: "TO" }
];

interface OrcamentoTabProps {
  control: Control<EventoFormData>;
  eventoId: number | undefined;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;
  setValue: UseFormSetValue<EventoFormData>;
  itemFields: FieldArrayWithId<EventoFormData, "itens", "id">[];
  appendItem: UseFieldArrayAppend<EventoFormData, "itens">;
  removeItem: UseFieldArrayRemove;
  allUniformes: UniformeInterface[];
  openUniformePickers: Record<string, boolean>;
  setOpenUniformePickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  
  clientes: ClienteInterface[];
  usuarios: UsuarioInterface[];
  tiposEvento: TipoEventoInterface[];
  clienteComboboxOpen: boolean;
  setClienteComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  usuarioComboboxOpen: boolean;
  setUsuarioComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  tipoEventoComboboxOpen: boolean;
  setTipoEventoComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  showValoresSection: boolean;
  apiError: string | null;
  watchedClienteId: number | undefined;
  setClienteModal: React.Dispatch<React.SetStateAction<ModalState<ClienteInterface>>>;
  isDisabled: boolean;
  isEditing: boolean;
  setIsTipoEventoModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const OrcamentoTab = ({
  control, eventoId, register, errors, watch, setValue, itemFields, appendItem, removeItem,
  clientes, allUniformes, usuarios, tiposEvento, clienteComboboxOpen, setClienteComboboxOpen,
  usuarioComboboxOpen, setUsuarioComboboxOpen, tipoEventoComboboxOpen, setTipoEventoComboboxOpen,
  openUniformePickers, setOpenUniformePickers, watchedClienteId, setClienteModal, isDisabled,
  isEditing, setIsTipoEventoModalOpen
}: OrcamentoTabProps) => {
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const [isDownloading, setIsDownloading] = useState(false);

  const isValorLocked = watch('manter_valor_manual');
  const watchedDataInicio = watch('data_inicio');
  const watchedDataFim = watch('data_fim');
  const watchedItens = useWatch({ control, name: 'itens' });

  const watchedLocal = watch('local_evento');
  const watchedCidade = watch('cidade_evento');
  const watchedUf = watch('uf_evento');

  const handleCheckLocation = () => {
    const query = [watchedLocal, watchedCidade, watchedUf].filter(Boolean).join(', ');
    if (query) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const canSearchLocation = !!(watchedLocal || watchedCidade);

  const handlePrint = async () => {
    if (!eventoId) {
      toast.error("Salve o evento antes de gerar o orçamento.");
      return;
    }
    try {
      setIsDownloading(true);
      const blob = await downloadOrcamentoPdf(eventoId);
      const url = window.URL.createObjectURL(blob);
      const clienteSelecionado = clientes.find(c => c.id === watchedClienteId);
      const nomeCliente = clienteSelecionado?.nome_fantasia || 'Cliente';
      const nomeArquivo = `Orçamento - ${nomeCliente}.pdf`;
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', nomeArquivo);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 100);
      toast.success("Download do orçamento iniciado!");
    } catch (error) {
      console.error("Erro ao baixar PDF", error);
      toast.error("Erro ao gerar PDF do orçamento.");
    } finally {
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    if (watchedDataInicio) setValue('data', watchedDataInicio, { shouldValidate: true });
  }, [watchedDataInicio, setValue]);

  useEffect(() => {
    if (isValorLocked) return;
    const total = watchedItens?.reduce((acc, item) =>
      acc + ((Number(item.quantidade) || 0) * (Number(item.valor_unitario) || 0)), 0) || 0;
    setValue('valor', total, { shouldValidate: true, shouldDirty: true });
  }, [watchedItens, setValue, isValorLocked]);

  const safeDateRange = useMemo((): DateRange | undefined => {
    const from = watchedDataInicio ? parse(watchedDataInicio, 'yyyy-MM-dd', new Date()) : undefined;
    const to = watchedDataFim ? parse(watchedDataFim, 'yyyy-MM-dd', new Date()) : undefined;
    return { from, to };
  }, [watchedDataInicio, watchedDataFim]);

  return (
    <div className="space-y-6 pb-10">
      
      {/* --- HEADER: Ações e Título --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Detalhes do Evento</h2>
          <p className="text-sm text-gray-500">Gerencie informações principais e financeiras.</p>
        </div>
        
        {isEditing && (
          <Button
            type="button"
            variant="outline"
            onClick={handlePrint}
            disabled={isDownloading}
            className={cn("border-[#e30613] text-[#e30613] hover:bg-red-50 hover:text-[#e30613]", focusStyle)}
          >
            {isDownloading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PrinterIcon className="w-4 h-4 mr-2" />}
            {isDownloading ? "Gerando..." : "Imprimir Orçamento"}
          </Button>
        )}
      </div>

      <input type="hidden" {...register('data')} />
      <input type="hidden" {...register('status')} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* --- COLUNA PRINCIPAL: Dados Principais + Localização + Observações --- */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* CARD 1: Dados Principais (Cliente/Resp) */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 pb-2">
              <UserIcon className="w-4 h-4" /> Dados Principais
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Cliente */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Cliente Solicitante *</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 relative">
                    <Controller
                      control={control}
                      name="cliente_id"
                      render={({ field }) => (
                        <Popover open={clienteComboboxOpen} onOpenChange={setClienteComboboxOpen}>
                          <PopoverTrigger asChild>
                            <Button variant="outline" className={cn("w-full justify-between text-left font-normal border-gray-300 h-10 px-3", !field.value && "text-muted-foreground", focusStyle)} disabled={isDisabled}>
                              {field.value ? clientes.find(c => c.id === field.value)?.nome_fantasia : "Selecione o cliente..."}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                            <Command>
                              <CommandInput placeholder="Buscar cliente..." />
                              <CommandList>
                                <CommandEmpty>Cliente não encontrado.</CommandEmpty>
                                <CommandGroup>
                                  {clientes.map(cliente => (
                                    <CommandItem key={cliente.id} value={cliente.nome_fantasia} onSelect={() => { field.onChange(cliente.id); setClienteComboboxOpen(false); }}>
                                      <CheckIcon className={cn("mr-2 h-4 w-4 text-[#e30613]", field.value === cliente.id ? "opacity-100" : "opacity-0")} />
                                      {cliente.nome_fantasia}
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
                  {watchedClienteId ? (
                    <Button type="button" variant="ghost" size="icon" disabled={isDisabled} onClick={() => { const client = clientes.find(c => c.id === watchedClienteId); if (client) setClienteModal({ isOpen: true, data: client }); }} className="bg-gray-50 hover:bg-gray-100 border border-gray-200 h-10 w-10 shrink-0" title="Editar Cliente">
                      <PencilIcon className="h-4 w-4 text-gray-600" />
                    </Button>
                  ) : (
                    <Button type="button" variant="ghost" size="icon" onClick={() => setClienteModal({ isOpen: true, data: null })} disabled={isDisabled} className="bg-red-50 hover:bg-red-100 border border-red-100 h-10 w-10 shrink-0" title="Novo Cliente">
                      <PlusCircleIcon className="h-4 w-4 text-[#e30613]" />
                    </Button>
                  )}
                </div>
                {errors.cliente_id && <p className="mt-1 text-xs text-red-600 font-medium">{errors.cliente_id.message}</p>}
              </div>

              {/* Responsável */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Responsável Interno</label>
                <Controller
                  control={control}
                  name="usuario_id"
                  render={({ field }) => (
                    <Popover open={usuarioComboboxOpen} onOpenChange={setUsuarioComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 h-10", !field.value && "text-muted-foreground", focusStyle)} disabled={isDisabled}>
                          <span className="truncate">{field.value ? usuarios.find(u => u.id === field.value)?.nome : "Selecione..."}</span>
                          <ChevronsUpDownIcon className="ml-2 h-4 w-4 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                        <Command>
                          <CommandInput placeholder="Buscar usuário..." />
                          <CommandList>
                            <CommandItem onSelect={() => { field.onChange(null); setUsuarioComboboxOpen(false); }} className="text-gray-500 italic">Nenhum</CommandItem>
                            <CommandGroup>
                              {usuarios.map(u => (
                                <CommandItem key={u.id} value={u.nome} onSelect={() => { field.onChange(u.id); setUsuarioComboboxOpen(false); }}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4 text-[#e30613]", field.value === u.id ? "opacity-100" : "opacity-0")} />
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

              {/* Tipo de Evento */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Tipo de Evento</label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Controller
                      control={control}
                      name="tipo_evento_id"
                      render={({ field }) => (
                        <Popover open={tipoEventoComboboxOpen} onOpenChange={setTipoEventoComboboxOpen}>
                          <PopoverTrigger asChild>
                            <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 h-10", !field.value && "text-muted-foreground", focusStyle)} disabled={isDisabled}>
                              <span className="truncate">{field.value ? tiposEvento.find(t => t.id === field.value)?.nome : "Selecione..."}</span>
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                            <Command>
                              <CommandInput placeholder="Buscar tipo..." />
                              <CommandList>
                                <CommandItem onSelect={() => { field.onChange(null); setTipoEventoComboboxOpen(false); }} className="text-gray-500 italic">Nenhum</CommandItem>
                                <CommandGroup>
                                  {tiposEvento.map(tipo => (
                                    <CommandItem key={tipo.id} value={tipo.nome} onSelect={() => { field.onChange(tipo.id); setTipoEventoComboboxOpen(false); }}>
                                      <CheckIcon className={cn("mr-2 h-4 w-4 text-[#e30613]", field.value === tipo.id ? "opacity-100" : "opacity-0")} />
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
                  </div>
                  <Button type="button" variant="outline" size="icon" onClick={() => setIsTipoEventoModalOpen(true)} disabled={isDisabled} className="border-gray-300 h-10 w-10 shrink-0" title="Novo Tipo">
                    <PlusCircleIcon className="h-4 w-4 text-[#e30613]" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
          
           {/* --- CARD 2: Localização --- */}
           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center justify-between mb-4 pb-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-500 uppercase tracking-wider">
                <MapPinIcon className="w-4 h-4" /> Localização
              </h3>
              <Button type="button" variant="ghost" size="sm" disabled={!canSearchLocation} onClick={handleCheckLocation} className={cn("h-7 text-[10px] font-bold uppercase tracking-tight", canSearchLocation ? "text-[#e30613] hover:bg-red-50" : "text-gray-300 opacity-50")}>
                <ExternalLink className="w-3 h-3 mr-1.5" />
                Ver no Maps
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6">
                <Input id="local_evento" label="Endereço / Local" {...register('local_evento')} className={focusStyle} disabled={isDisabled} placeholder="Ex: Parque de Exposições" />
              </div>
              <div className="md:col-span-4">
                <Input id="cidade_evento" label="Cidade" {...register('cidade_evento')} className={focusStyle} disabled={isDisabled} placeholder="Ex: São Paulo" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">UF</label>
                <Controller
                  control={control}
                  name="uf_evento"
                  render={({ field }) => (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 h-10", !field.value && "text-muted-foreground", focusStyle)} disabled={isDisabled}>
                          {field.value || "UF"}
                          <ChevronsUpDownIcon className="ml-1 h-3 w-3 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[180px] p-0 bg-white" align="end">
                        <Command>
                          <CommandInput placeholder="UF..." className="h-9" />
                          <CommandList className="max-h-[200px]">
                            <CommandItem onSelect={() => field.onChange(null)} className="italic text-gray-500">Limpar</CommandItem>
                            <CommandGroup>
                              {ESTADOS_BRASIL.map((estado) => (
                                <CommandItem key={estado.value} value={estado.label} onSelect={() => field.onChange(estado.value)}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4 text-[#e30613]", field.value === estado.value ? "opacity-100" : "opacity-0")} />
                                  {estado.value}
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
            </div>
          </div>

           {/* --- CARD 3: Observações Gerais (NOVO) --- */}
           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 pb-2">
              <FileTextIcon className="w-4 h-4" /> Observações Gerais
            </h3>
            
            <div>
              <textarea
                {...register('observacoes')}
                id="observacoes"
                disabled={isDisabled}
                placeholder="Insira aqui observações, restrições ou detalhes adicionais sobre o evento..."
                className={cn(
                  "flex min-h-[100px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e30613] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 resize-y",
                  "focus:border-[#e30613]" // Garante borda vermelha no foco
                )}
              />
            </div>
          </div>

        </div>

        {/* --- COLUNA LATERAL: Planejamento & Financeiro --- */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-full">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 pb-2">
               <BriefcaseIcon className="w-4 h-4" /> Planejamento
            </h3>

            <div className="space-y-5">
              {/* Datas */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                   <CalendarDaysIcon className="w-4 h-4 text-gray-400" /> Período do Evento
                </label>
                <Controller
                  control={control}
                  name="data_inicio"
                  render={() => (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full justify-start text-left font-normal border-gray-300 h-11", !safeDateRange?.from && "text-muted-foreground", focusStyle)} disabled={isDisabled}>
                          {safeDateRange?.from ? (
                            safeDateRange.to ? (
                              <span className="text-gray-900 font-medium">{format(safeDateRange.from, "dd/MM")} até {format(safeDateRange.to, "dd/MM/yyyy")}</span>
                            ) : (<span className="text-gray-900 font-medium">{format(safeDateRange.from, "dd/MM/yyyy")}</span>)
                          ) : (<span>Selecionar datas</span>)}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 bg-white" align="center">
                        <Calendar
                          mode="range"
                          selected={safeDateRange}
                          onSelect={(range) => {
                            setValue('data_inicio', range?.from ? format(range.from, 'yyyy-MM-dd') : null, { shouldValidate: true });
                            setValue('data_fim', range?.to ? format(range.to, 'yyyy-MM-dd') : null, { shouldValidate: true });
                          }}
                          numberOfMonths={1}
                          locale={ptBR}
                          initialFocus
                          classNames={{
                            day_selected: "!bg-[#e30613] !text-white hover:!bg-[#e30613]",
                            day_today: "text-[#e30613] font-bold bg-red-50",
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  )}
                />
              </div>

              {/* Previsão Recebimento */}
              <div>
                 <Controller
                  control={control}
                  name="previsao_recebimento"
                  render={({ field: { value, onChange, ...field } }) => (
                    <Input 
                        {...field} 
                        id="previsao_recebimento" 
                        label="Previsão de Recebimento" 
                        type="date" 
                        value={value ? String(value).split('T')[0] : ''} 
                        onChange={(e) => onChange(e.target.value)} 
                        error={errors.previsao_recebimento?.message} 
                        className={focusStyle} 
                        disabled={isDisabled} 
                    />
                  )}
                />
              </div>

              {/* FINANCEIRO - CARD DESTACADO */}
              <div className="pt-4 mt-2 border-t border-dashed border-gray-200">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                   <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                        <DollarSignIcon className="w-3 h-3" /> Valor Total
                      </label>
                      
                      {/* Toggle Manual */}
                      <label className="flex items-center cursor-pointer select-none group">
                        <input type="checkbox" {...register('manter_valor_manual')} className="sr-only peer" disabled={isDisabled} />
                        <span className={cn("mr-2 text-xs font-medium transition-colors", isValorLocked ? "text-[#e30613]" : "text-gray-400 group-hover:text-gray-600")}>
                           {isValorLocked ? "Manual" : "Automático"}
                        </span>
                        <div className="relative w-8 h-4 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-[#e30613]"></div>
                      </label>
                   </div>

                   <div className="relative">
                     <Controller
                        name="valor"
                        control={control}
                        render={({ field: { onChange, onBlur, value, ref } }) => (
                            <MaskedInput 
                                id="valor" 
                                mask={Number} 
                                thousandsSeparator="." 
                                radix="," 
                                scale={2} 
                                padFractionalZeros={true} 
                                prefix="R$ " 
                                unmask={true} 
                                value={String(value ?? '')} 
                                onAccept={(val) => onChange(val)} 
                                onBlur={onBlur} 
                                ref={ref} 
                                error={errors.valor?.message} 
                                disabled={isDisabled || (!isValorLocked)}
                                className={cn(
                                    "text-xl font-bold h-12 text-center",
                                    isValorLocked 
                                        ? "bg-white border-[#e30613] text-gray-900 shadow-sm" 
                                        : "bg-transparent border-transparent text-gray-500 cursor-default",
                                    focusStyle
                                )} 
                            />
                        )}
                        />
                        {!isValorLocked && (
                            <div className="absolute inset-0 flex items-center justify-end pr-3 pointer-events-none opacity-20">
                                <LockIcon className="w-4 h-4 text-gray-400" />
                            </div>
                        )}
                   </div>
                   {!isValorLocked && (
                       <p className="text-[10px] text-center text-gray-400 mt-1">Calculado pela soma dos itens</p>
                   )}
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* --- LISTA DE ITENS --- */}
      <div className="mt-8">
        <OrcamentoItensList 
            control={control}
            register={register}
            itemFields={itemFields}
            appendItem={appendItem}
            removeItem={removeItem}
            isDisabled={isDisabled}
            allUniformes={allUniformes}
            openUniformePickers={openUniformePickers}
            setOpenUniformePickers={setOpenUniformePickers}
        />
      </div>
    </div>
  );
};

export default OrcamentoTab;