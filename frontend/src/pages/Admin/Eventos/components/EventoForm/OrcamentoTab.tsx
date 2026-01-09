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
  TrashIcon,
  PencilIcon,
  PrinterIcon,
  LockIcon,
  UnlockIcon,
  ShirtIcon,
  CalendarIcon,
  ExternalLink,
  MapPinIcon,
  Loader2 // Importado Loader2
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
import { Textarea } from '@/components/ui/textarea';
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
import { toast } from 'sonner'; // Assumindo uso do sonner ou similar para feedback
import { downloadOrcamentoPdf } from '@/api/Evento/eventoService';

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
  clientes: ClienteInterface[];
  usuarios: UsuarioInterface[];
  tiposEvento: TipoEventoInterface[];
  allUniformes: UniformeInterface[];
  clienteComboboxOpen: boolean;
  setClienteComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  usuarioComboboxOpen: boolean;
  setUsuarioComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  tipoEventoComboboxOpen: boolean;
  setTipoEventoComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openUniformePickers: Record<string, boolean>;
  setOpenUniformePickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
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

  // Estado para controlar o loading do botão de impressão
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
      
      // 1. Baixa o BLOB do backend
      const blob = await downloadOrcamentoPdf(eventoId);
      
      // 2. Cria URL temporária
      const url = window.URL.createObjectURL(blob);
      
      // 3. Define o nome do arquivo usando os dados do frontend (mais rápido/garantido)
      const clienteSelecionado = clientes.find(c => c.id === watchedClienteId);
      const nomeCliente = clienteSelecionado?.nome_fantasia || 'Cliente';
      const nomeArquivo = `Orçamento - ${nomeCliente}.pdf`;

      // 4. Criação do Link "Fake" para forçar o download
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', nomeArquivo); // Atributo mágico que força o download com nome
      document.body.appendChild(link);
      
      // 5. Clica e Limpa
      link.click();
      
      // Remove o elemento e revoga a URL para liberar memória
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
    // Se a data inicio for preenchida, atualiza a data principal, senão mantém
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
    <div className="space-y-6">
      <section className="p-6 bg-white rounded-lg shadow-md">

        {/* Botão de Imprimir Refatorado */}
        {isEditing && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrint}
            disabled={isDownloading}
            className={cn("float-right -mt-2 mb-2 border-[#e30613] text-[#e30613] hover:text-white hover:bg-[#e30613]", focusStyle)}
          >
            {isDownloading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <PrinterIcon className="w-4 h-4 mr-2" />
            )}
            {isDownloading ? "Gerando..." : "Imprimir Orçamento"}
          </Button>
        )}

        <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Dados Gerais</h3>

        <input type="hidden" {...register('data')} />
        <input type="hidden" {...register('status')} />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* Cliente (Obrigatório) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cliente *</label>
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <Controller
                  control={control}
                  name="cliente_id"
                  render={({ field }) => (
                    <Popover open={clienteComboboxOpen} onOpenChange={setClienteComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300", focusStyle)} disabled={isDisabled}>
                          {field.value ? clientes.find(c => c.id === field.value)?.nome_fantasia : "Selecione um cliente..."}
                          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white shadow-md border-gray-200">
                        <Command>
                          <CommandInput placeholder="Buscar cliente..." />
                          <CommandList>
                            <CommandEmpty>Não encontrado.</CommandEmpty>
                            <CommandGroup>
                              {clientes.map(cliente => (
                                <CommandItem key={cliente.id} value={cliente.nome_fantasia} onSelect={() => { field.onChange(cliente.id); setClienteComboboxOpen(false); }}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4", field.value === cliente.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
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
                <Button type="button" variant="outline" size="icon" disabled={isDisabled} onClick={() => { const client = clientes.find(c => c.id === watchedClienteId); if (client) setClienteModal({ isOpen: true, data: client }); }} className="border-gray-300 h-10 w-10 shrink-0" title="Editar Cliente Selecionado">
                  <PencilIcon className="h-4 w-4 text-gray-600" />
                </Button>
              ) : (
                <Button type="button" variant="outline" size="icon" onClick={() => setClienteModal({ isOpen: true, data: null })} disabled={isDisabled} className="border-gray-300 h-10 w-10 shrink-0" title="Cadastrar Novo Cliente">
                  <PlusCircleIcon className="h-4 w-4 text-[#e30613]" />
                </Button>
              )}
            </div>
            {errors.cliente_id && <p className="mt-1 text-xs text-red-600">{errors.cliente_id.message}</p>}
          </div>

          {/* Responsável (Opcional) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Responsável</label>
            <Controller
              control={control}
              name="usuario_id"
              render={({ field }) => (
                <Popover open={usuarioComboboxOpen} onOpenChange={setUsuarioComboboxOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 h-10", focusStyle)} disabled={isDisabled}>
                      {field.value ? usuarios.find(u => u.id === field.value)?.nome : "Selecione um usuário..."}
                      <ChevronsUpDownIcon className="ml-2 h-4 w-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                    <Command>
                      <CommandInput placeholder="Buscar..." />
                      <CommandList>
                        <CommandItem onSelect={() => { field.onChange(null); setUsuarioComboboxOpen(false); }} className="cursor-pointer italic text-gray-500">Nenhum</CommandItem>
                        <CommandGroup>
                          {usuarios.map(u => (
                            <CommandItem key={u.id} value={u.nome} onSelect={() => { field.onChange(u.id); setUsuarioComboboxOpen(false); }}>
                              <CheckIcon className={cn("mr-2 h-4 w-4", field.value === u.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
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

          {/* Tipo de Evento (Opcional) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Evento</label>
            <div className="flex gap-2">
              <div className="flex-1">
                <Controller
                  control={control}
                  name="tipo_evento_id"
                  render={({ field }) => (
                    <Popover open={tipoEventoComboboxOpen} onOpenChange={setTipoEventoComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 h-10", focusStyle)} disabled={isDisabled}>
                          {field.value ? tiposEvento.find(t => t.id === field.value)?.nome : "Selecione um tipo..."}
                          <ChevronsUpDownIcon className="ml-2 h-4 w-4 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                        <Command>
                          <CommandInput placeholder="Buscar tipo..." />
                          <CommandList>
                            <CommandItem onSelect={() => { field.onChange(null); setTipoEventoComboboxOpen(false); }} className="cursor-pointer italic text-gray-500">Nenhum</CommandItem>
                            <CommandGroup>
                              {tiposEvento.map(tipo => (
                                <CommandItem key={tipo.id} value={tipo.nome} onSelect={() => { field.onChange(tipo.id); setTipoEventoComboboxOpen(false); }}>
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
              </div>
              <Button type="button" variant="outline" size="icon" onClick={() => setIsTipoEventoModalOpen(true)} disabled={isDisabled} className="border-gray-300 h-10 w-10">
                <PlusCircleIcon className="h-4 w-4 text-[#e30613]" />
              </Button>
            </div>
          </div>

          {/* Datas (Inicio Opcional) */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Período</label>
            <Controller
              control={control}
              name="data_inicio"
              render={() => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal border-gray-200 bg-gray-50/50 h-10", focusStyle)} disabled={isDisabled}>
                      <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
                      {safeDateRange?.from ? (
                        safeDateRange.to ? (
                          <span className="text-gray-900">{format(safeDateRange.from, "dd/MM/yyyy")} - {format(safeDateRange.to, "dd/MM/yyyy")}</span>
                        ) : (<span className="text-gray-900">{format(safeDateRange.from, "dd/MM/yyyy")}</span>)
                      ) : (<span className="text-gray-400">Selecionar datas (Opcional)</span>)}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-white shadow-2xl border-gray-100 rounded-lg" align="start">
                    <Calendar
                      mode="range"
                      selected={safeDateRange}
                      onSelect={(range) => {
                        setValue('data_inicio', range?.from ? format(range.from, 'yyyy-MM-dd') : null, { shouldValidate: true });
                        setValue('data_fim', range?.to ? format(range.to, 'yyyy-MM-dd') : null, { shouldValidate: true });
                      }}
                      numberOfMonths={2}
                      locale={ptBR}
                      classNames={{
                        head_cell: "text-gray-400 font-medium text-[0.8rem] w-9",
                        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-transparent",
                        day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-gray-50 rounded-full transition-colors",
                        day_selected: "!bg-[#e30613] !text-white hover:!bg-[#e30613] focus:!bg-[#e30613]",
                        selected: "!bg-[#e30613] !text-white",
                        today: "text-[#e30613] bg-red-100 font-bold",
                        caption_dropdowns: "flex justify-center gap-1",
                      }}
                    />
                  </PopoverContent>
                </Popover>
              )}
            />
          </div>

          <div>
            <Controller
              control={control}
              name="previsao_recebimento"
              render={({ field: { value, onChange, ...field } }) => (
                <Input {...field} id="previsao_recebimento" label="Previsão Recebimento" type="date" value={value ? String(value).split('T')[0] : ''} onChange={(e) => onChange(e.target.value)} error={errors.previsao_recebimento?.message} className={focusStyle} disabled={isDisabled} />
              )}
            />
          </div>

          <div>
            <Controller
              name="valor"
              control={control}
              render={({ field: { onChange, onBlur, value, ref } }) => (
                <MaskedInput id="valor" label="Valor Total *" mask={Number} thousandsSeparator="." radix="," scale={2} padFractionalZeros={true} prefix="R$ " unmask={true} value={String(value ?? '')} onAccept={(val) => onChange(val)} onBlur={onBlur} ref={ref} error={errors.valor?.message} className={focusStyle} disabled={isDisabled} />
              )}
            />
            <div className="flex items-center space-x-2 mt-2">
              <input type="checkbox" id="manter-manual" {...register('manter_valor_manual')} className="h-4 w-4 rounded border-gray-300 text-[#e30613]" disabled={isDisabled} />
              <label htmlFor="manter-manual" className="text-sm text-gray-600 cursor-pointer flex items-center gap-1">
                {isValorLocked ? <LockIcon className="w-3 h-3 text-[#e30613]" /> : <UnlockIcon className="w-3 h-3 text-gray-400" />}
                Manual?
              </label>
            </div>
          </div>
        </div>

        {/* Localização do Evento */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-gray-50/50 rounded-lg border border-gray-100 group mt-4">
          <div className="md:col-span-12 flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <MapPinIcon className="w-4 h-4 text-[#e30613]" />
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Localização da Ação</span>
            </div>
            <Button type="button" variant="ghost" size="sm" disabled={!canSearchLocation} onClick={handleCheckLocation} className={cn("h-7 text-[10px] font-bold uppercase tracking-tight transition-all", canSearchLocation ? "text-[#e30613] hover:bg-red-50" : "text-gray-300 opacity-50 cursor-not-allowed")}>
              <ExternalLink className="w-3 h-3 mr-1.5" />
              Conferir no Google Maps
            </Button>
          </div>
          <div className="md:col-span-6">
            <Input id="local_evento" label="Endereço" {...register('local_evento')} className={focusStyle} disabled={isDisabled} />
          </div>
          <div className="md:col-span-4">
            <Input id="cidade_evento" label="Cidade" {...register('cidade_evento')} className={focusStyle} disabled={isDisabled} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">UF</label>
            <Controller
              control={control}
              name="uf_evento"
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 h-10 bg-white", !field.value && "text-muted-foreground", focusStyle)} disabled={isDisabled}>
                      {field.value || "UF"}
                      <ChevronsUpDownIcon className="ml-1 h-3 w-3 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0 bg-white shadow-lg border-gray-200" align="end">
                    <Command>
                      <CommandInput placeholder="Buscar UF..." className="h-9" />
                      <CommandList className="max-h-60">
                        <CommandItem onSelect={() => field.onChange(null)} className="cursor-pointer italic text-gray-500">Nenhum</CommandItem>
                        <CommandGroup>
                          {ESTADOS_BRASIL.map((estado) => (
                            <CommandItem key={estado.value} value={estado.label} onSelect={() => field.onChange(estado.value)}>
                              <CheckIcon className={cn("mr-2 h-4 w-4", field.value === estado.value ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                              {estado.value} - {estado.label}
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
      </section>

      {/* Itens do Orçamento */}
      <section className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Itens do Orçamento</h3>
        <div className="space-y-4">
          {itemFields.map((field, index) => {
            const itemKey = `item-${index}`;
            return (
              <div key={field.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 border border-gray-300 rounded-md relative items-start hover:border-[#e30613]/40 transition-colors">
                <div className="md:col-span-2 self-end">
                  {/* Data agora é opcional */}
                  <Input id={`itens.${index}.data`} label="Data" type="date" {...register(`itens.${index}.data`)} className={focusStyle} disabled={isDisabled} />
                </div>
                <div className="md:col-span-3">
                  {/* Descrição agora é opcional */}
                  <label className="block text-sm font-medium text-gray-700">Descrição do Item</label>
                  <Textarea id={`itens.${index}.descricao`} {...register(`itens.${index}.descricao`)} disabled={isDisabled} className={cn("min-h-[42px] resize-y", focusStyle)} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1"><ShirtIcon size={14} className="text-gray-500" /> Uniforme</label>
                  <Controller
                    control={control}
                    name={`itens.${index}.uniforme_id`}
                    render={({ field: controllerField }) => (
                      <Popover open={!!openUniformePickers[itemKey]} onOpenChange={(isOpen) => setOpenUniformePickers(prev => ({ ...prev, [itemKey]: isOpen }))}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className={cn("w-full justify-between font-normal border-gray-300 text-xs bg-white h-[42px]", focusStyle)} disabled={isDisabled}>
                            <span className="truncate">{allUniformes.find(u => u.id === controllerField.value)?.nome || "Selecionar..."}</span>
                            <ChevronsUpDownIcon className="ml-1 h-3 w-3 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                          <Command>
                            <CommandInput placeholder="Buscar..." />
                            <CommandList>
                              <CommandItem onSelect={() => { controllerField.onChange(null); setOpenUniformePickers(prev => ({ ...prev, [itemKey]: false })); }} className="cursor-pointer italic text-gray-500">Nenhum</CommandItem>
                              {allUniformes.map(u => (
                                <CommandItem key={u.id} value={u.nome} onSelect={() => { controllerField.onChange(u.id); setOpenUniformePickers(prev => ({ ...prev, [itemKey]: false })); }}>
                                  <CheckIcon className={cn("mr-2 h-3 w-3", controllerField.value === u.id ? "opacity-100 text-[#e30613]" : "opacity-0")} /> {u.nome}
                                </CommandItem>
                              ))}
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    )}
                  />
                </div>
                <div className="md:col-span-2">
                  {/* Detalhes/Unidade agora opcional */}
                  <Input id={`itens.${index}.tipo_unidade`} label="Detalhes" {...register(`itens.${index}.tipo_unidade`)} disabled={isDisabled} className={focusStyle} />
                </div>
                <div className="md:col-span-1 self-end">
                  {/* Qtd agora opcional */}
                  <Input id={`itens.${index}.quantidade`} label="Qtd" type="number" {...register(`itens.${index}.quantidade`, { valueAsNumber: true })} className={cn("h-[42px]", focusStyle)} disabled={isDisabled} />
                </div>
                <div className="md:col-span-2 relative self-end">
                  {/* Valor Unitário ainda OBRIGATÓRIO */}
                  <Controller
                    name={`itens.${index}.valor_unitario`}
                    control={control}
                    render={({ field: { onChange, value } }) => (
                      <MaskedInput id={`itens.${index}.valor_unitario`} label="Unit. *" mask={Number} thousandsSeparator="." radix="," scale={2} padFractionalZeros={true} prefix="R$ " unmask={true} value={String(value ?? '')} onAccept={onChange} className={cn("h-[42px]", focusStyle)} disabled={isDisabled} />
                    )}
                  />
                  <div className="absolute top-0 right-0 -mr-10 h-full flex items-center">
                    <Button type="button" variant="ghost" size="icon" className="text-red-400 hover:text-red-700" onClick={() => removeItem(index)} disabled={isDisabled}><TrashIcon size={18} /></Button>
                  </div>
                </div>
              </div>
            );
          })}
          <Button type="button" variant="outline" onClick={() => appendItem({ data: '', descricao: '', tipo_unidade: '', quantidade: 1, valor_unitario: null, uniforme_id: null })} className="mt-4 border-dashed border-2 w-full md:w-auto" disabled={isDisabled}>
            <PlusCircleIcon className="w-4 h-4 mr-2" /> Adicionar Novo Item
          </Button>
        </div>
      </section>

      {/* Componente OrcamentoImpressao removido daqui */}
    </div>
  );
};

export default OrcamentoTab;