import { useEffect, useState } from 'react';
import { useForm, useFieldArray, Controller, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckIcon, ChevronsUpDownIcon, PlusCircleIcon, TrashIcon } from 'lucide-react';
import { format } from 'date-fns';
import { eventoSchema, type EventoFormData } from '../../../../schemas/EventoSchema'; // Verifique se foi atualizado
import { EventoStatusEnum } from '../../../../enum/EventoStatusEnum';

// Interfaces de Dados
import { type EventoInterface } from '../../../../types/Evento/EventoInterface';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface'; // Assumindo que existe
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface'; // Assumindo que existe

// API Services
import { getClientes } from '../../../../api/Cliente/ClienteService';
import { getUsuarios } from '../../../../api/Usuario/usuarioService';
import { getPromotoras } from '../../../../api/Promotora/promotoraService'; // Assumindo que existe
import { getFornecedores } from '@/api/Fornecedor/FornecedorService';
import { type EventoApiPayload } from '../../../../api/Evento/eventoService'; // Já deve estar atualizado

// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { toast } from 'react-toastify';

/**
 * Converte string ISO ou Date para 'YYYY-MM-DDTHH:mm'.
 */
const dateToDateTimeLocalString = (date: Date | string | null | undefined): string => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  // ATENÇÃO: Isso pode ter problemas de fuso horário.
  // Converte para UTC e pega a string.
  return d.toISOString().substring(0, 16);
  
  /* // Alternativa para tentar manter o fuso local (mais complexa):
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  // Subtrai o offset do fuso para "forçar" a data local no formato ISO
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().substring(0, 16);
  */
};

const safeStringToDate = (dateString: string | null | undefined): Date | undefined => {
  if (!dateString) return undefined;
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      const dateWithTime = new Date(`${dateString}T00:00:00`);
      if (isNaN(dateWithTime.getTime())) return undefined;
      return dateWithTime;
    }
    return date;
  } catch (e) {
    return undefined;
  }
};

const dateToYyyyMmDd = (date: Date | null | undefined): string | null => {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

interface EventoFormProps {
  isEditing: boolean;
  initialData?: EventoInterface;
  onSave: (data: EventoApiPayload) => Promise<EventoInterface>;
}

const EventoForm = ({ isEditing, initialData, onSave }: EventoFormProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [clientes, setClientes] = useState<ClienteInterface[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [allPromotoras, setAllPromotoras] = useState<PromotoraInterface[]>([]);
  const [allFornecedores, setAllFornecedores] = useState<FornecedorInterface[]>([]);

  // Estados dos Comboboxes
  const [clienteComboboxOpen, setClienteComboboxOpen] = useState(false);
  const [usuarioComboboxOpen, setUsuarioComboboxOpen] = useState(false);
  const [openPromotoraPickers, setOpenPromotoraPickers] = useState<Record<string, boolean>>({});
  const [openFornecedorPickers, setOpenFornecedorPickers] = useState<Record<string, boolean>>({});

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<EventoFormData>({
    resolver: zodResolver(eventoSchema) as Resolver<EventoFormData>,
    defaultValues: {
      cliente_id: undefined,
      usuario_id: undefined,
      status: EventoStatusEnum.Orcamento,
      data: format(new Date(), 'yyyy-MM-dd'),
      data_inicio: dateToDateTimeLocalString(new Date()),
      tipo_evento: '',
      valor: 0,
      itens: [],
      promotoras: [], // Adicionado
      fornecedores: [], // Adicionado
      codigo: null,
      data_fim: null,
      valor_recebido: null,
      previsao_recebimento: null,
      valor_promotoras: null,
      previsao_pagamento: null,
      lucro: null,
    }
  });

  // Gerenciadores de Field Array
  const { fields, append, remove } = useFieldArray({
    control,
    name: "itens"
  });

  const { fields: promotoraFields, append: appendPromotora, remove: removePromotora } = useFieldArray({
    control,
    name: "promotoras"
  });

  const { fields: fornecedorFields, append: appendFornecedor, remove: removeFornecedor } = useFieldArray({
    control,
    name: "fornecedores"
  });

  // Lógica de UI Condicional
  const currentStatus = watch("status");
  const showManagementTabs = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const showValoresSection = isEditing && currentStatus !== EventoStatusEnum.Orcamento;

  // Carregamento de dados para os Comboboxes
  useEffect(() => {
    getClientes().then(setClientes);
    getUsuarios().then(setUsuarios);
    getPromotoras().then(setAllPromotoras);
    getFornecedores().then(setAllFornecedores);
  }, []);

  // Preenchimento do formulário (reset)
  useEffect(() => {
    if (isEditing && initialData) {
      reset({
        ...initialData,
        // Garante que 'data' seja YYYY-MM-DD
        data: dateToYyyyMmDd(safeStringToDate(initialData.data)) || format(new Date(), 'yyyy-MM-dd'),
        data_inicio: dateToDateTimeLocalString(initialData.data_inicio),
        data_fim: dateToDateTimeLocalString(initialData.data_fim) || null,
        valor_recebido: initialData.valor_recebido ?? undefined,
        previsao_recebimento: dateToDateTimeLocalString(initialData.previsao_recebimento) || null,
        valor_promotoras: initialData.valor_promotoras ?? undefined,
        previsao_pagamento: dateToDateTimeLocalString(initialData.previsao_pagamento) || null,
        lucro: initialData.lucro ?? undefined,
        
        // Mapeia arrays aninhados
        itens: initialData.itens?.map(item => ({
          descricao: item.descricao,
          tipo_unidade: item.tipo_unidade,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
        })) || [],
        
        // Assumindo que initialData.promotoras tem o formato { promotora_id, valor }
        // Se for a interface completa, ajuste o .map()
        promotoras: initialData.promotoras?.map(p => ({
          promotora_id: (p as any).promotora_id ?? p.id, // Ajuste conforme sua interface
          valor: (p as any).valor ?? null
        })) || [],
        
        fornecedores: initialData.fornecedores?.map(f => ({
          fornecedor_id: (f as any).fornecedor_id ?? f.id, // Ajuste conforme sua interface
          valor: (f as any).valor ?? null,
          item_descricao: (f as any).item_descricao ?? null
        })) || [],
      });
    } else if (!isEditing) {
      // Define os padrões de criação
      reset({
        cliente_id: undefined,
        usuario_id: undefined,
        status: EventoStatusEnum.Orcamento,
        data: format(new Date(), 'yyyy-MM-dd'),
        data_inicio: dateToDateTimeLocalString(new Date()),
        data_fim: null,
        tipo_evento: '',
        codigo: null,
        valor: 0,
        itens: [],
        promotoras: [],
        fornecedores: [],
        valor_recebido: null,
        previsao_recebimento: null,
        valor_promotoras: null,
        previsao_pagamento: null,
        lucro: null,
      });
    }
  }, [isEditing, initialData, reset]);

  // 'watch' para 'data_inicio' para sincronizar 'data'
  const watchedDataInicio = watch('data_inicio');

  useEffect(() => {
    if (watchedDataInicio) {
      try {
        const datePart = watchedDataInicio.split('T')[0];
        setValue('data', datePart, { shouldValidate: true });
      } catch (e) {
        // Ignora erros
      }
    }
  }, [watchedDataInicio, setValue]);


  // Handler principal de submit
  const handleFormSubmit: SubmitHandler<EventoFormData> = async (data) => {
    setApiError(null);
    console.log("Dados validados (EventoFormData):", data)
    try {
      // 1. Cria o payload para a API, convertendo 'undefined' para 'null'
      const apiPayload: EventoApiPayload = {
        ...data,
        data: data.data,
        codigo: data.codigo ?? null,
        data_fim: data.data_fim ?? null,
        previsao_recebimento: data.previsao_recebimento ?? null,
        previsao_pagamento: data.previsao_pagamento ?? null,
        valor_recebido: data.valor_recebido ?? null,
        valor_promotoras: data.valor_promotoras ?? null,
        lucro: data.lucro ?? null,

        // Adiciona os arrays, garantindo que valores internos sejam nulos se vazios
        itens: data.itens,
        promotoras: data.promotoras?.map(p => ({
          ...p,
          valor: p.valor ?? null
        })),
        fornecedores: data.fornecedores?.map(f => ({
          ...f,
          valor: f.valor ?? null,
          item_descricao: f.item_descricao ?? null
        })),
      };


      await onSave(apiPayload);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar o orçamento.';
      toast.error(errorMessage);
      setApiError(errorMessage);
    }
  };

  const onValidationErrors = (errors: any) => {
    console.error("======= ERROS DE VALIDAÇÃO DO FORMULÁRIO =======");
    console.log("Erros detalhados:", errors);
    setApiError("Por favor, corrija os erros no formulário.");
    toast.error("Existem erros no formulário.");
  };

  return (
    <form id="evento-form" onSubmit={handleSubmit(handleFormSubmit, onValidationErrors)} className="space-y-6">

      <Tabs defaultValue="orcamento" className="w-full">
        <TabsList className="grid w-full grid-cols-1 md:grid-cols-3">
          <TabsTrigger value="orcamento">Orçamento</TabsTrigger>
          <TabsTrigger value="fornecedores" disabled={!showManagementTabs}>Fornecedores</TabsTrigger>
          <TabsTrigger value="promotoras" disabled={!showManagementTabs}>Promotoras</TabsTrigger>
        </TabsList>

        {/* ========================================================================
                                ABA 1: ORÇAMENTO
        ======================================================================== */}
        <TabsContent value="orcamento" className="space-y-6">

          {/* --- Seção: Dados Gerais --- */}
          <section className="p-6 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Dados Gerais</h3>
            
            <input type="hidden" {...register('data')} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

              {/* Combobox Cliente */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cliente *</label>
                <Controller
                  control={control}
                  name="cliente_id"
                  render={({ field }) => (
                    <Popover open={clienteComboboxOpen} onOpenChange={setClienteComboboxOpen}>
                      <PopoverTrigger asChild className='border-gray-300'>
                        <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                          {field.value ? clientes.find(c => c.id === field.value)?.nome_fantasia : "Selecione um cliente..."}
                          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                        <Command>
                          <CommandInput placeholder="Buscar cliente..." />
                          <CommandList>
                            <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                            <CommandGroup>
                              {clientes.map(cliente => (
                                <CommandItem key={cliente.id} value={cliente.nome_fantasia} onSelect={() => {
                                  field.onChange(cliente.id);
                                  setClienteComboboxOpen(false);
                                }}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4", field.value === cliente.id ? "opacity-100" : "opacity-0")} />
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
                {errors.cliente_id && <p className="mt-1 text-sm text-red-600">{errors.cliente_id.message}</p>}
              </div>

              {/* Combobox Usuário Responsável */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Responsável *</label>
                <Controller
                  control={control}
                  name="usuario_id"
                  render={({ field }) => (
                    <Popover open={usuarioComboboxOpen} onOpenChange={setUsuarioComboboxOpen}>
                      <PopoverTrigger asChild className='border-gray-300'>
                        <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                          {field.value ? usuarios.find(u => u.id === field.value)?.nome : "Selecione um usuário..."}
                          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                        <Command>
                          <CommandInput placeholder="Buscar usuário..." />
                          <CommandList>
                            <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                            <CommandGroup>
                              {usuarios.map(usuario => (
                                <CommandItem key={usuario.id} value={usuario.nome} onSelect={() => {
                                  field.onChange(usuario.id);
                                  setUsuarioComboboxOpen(false);
                                }}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4", field.value === usuario.id ? "opacity-100" : "opacity-0")} />
                                  {usuario.nome}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  )}
                />
                {errors.usuario_id && <p className="mt-1 text-sm text-red-600">{errors.usuario_id.message}</p>}
              </div>

              {/* Select Status */}
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700">Status *</label>
                <select
                  id="status"
                  {...register('status')}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  {Object.values(EventoStatusEnum).map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                {errors.status && <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>}
              </div>

              <Input id="tipo_evento" label="Tipo de Evento *" {...register('tipo_evento')} error={errors.tipo_evento?.message} />

              <Input
                id="data_inicio"
                label="Data/Hora Início *"
                type="datetime-local"
                {...register('data_inicio')}
                error={errors.data_inicio?.message}
              />

              <Input
                id="data_fim"
                label="Data/Hora Fim"
                type="datetime-local"
                {...register('data_fim')}
                error={errors.data_fim?.message}
              />

              <Input
                id="valor"
                label="Valor Total *"
                type="number"
                step="0.01"
                {...register('valor', { valueAsNumber: true })}
                error={errors.valor?.message}
              />
            </div>
          </section>

          {/* --- Seção: Itens do Evento --- */}
          <section className="p-6 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Itens do Orçamento</h3>
            <div className="space-y-4">
              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 border border-gray-300 rounded-md relative">

                  <div className="md:col-span-2">
                    <Input
                      id={`itens.${index}.descricao`}
                      label="Descrição do Item *"
                      {...register(`itens.${index}.descricao`)}
                      error={errors.itens?.[index]?.descricao?.message}
                    />
                  </div>

                  <Input
                    id={`itens.${index}.tipo_unidade`}
                    label="Unidade (ex: hora, un, dia) *"
                    {...register(`itens.${index}.tipo_unidade`)}
                    error={errors.itens?.[index]?.tipo_unidade?.message}
                  />

                  <Input
                    id={`itens.${index}.quantidade`}
                    label="Quantidade *"
                    type="number"
                    step="1"
                    {...register(`itens.${index}.quantidade`, { valueAsNumber: true })}
                    error={errors.itens?.[index]?.quantidade?.message}
                  />

                  <Input
                    id={`itens.${index}.valor_unitario`}
                    label="Valor Unitário *"
                    type="number"
                    step="0.01"
                    {...register(`itens.${index}.valor_unitario`, { valueAsNumber: true })}
                    error={errors.itens?.[index]?.valor_unitario?.message}
                  />

                  <div className="md:absolute md:top-2 md:right-4 mt-2 md:mt-0 flex justify-end">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="w-full md:w-auto"
                      onClick={() => remove(index)}
                      aria-label="Remover Item"
                    >
                      <TrashIcon size={16} color='red' />
                    </Button>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={() => append({ descricao: '', tipo_unidade: '', quantidade: 1, valor_unitario: 0 })}
                className="mt-4 border-green-500 text-green-500"
              >
                <PlusCircleIcon className="w-4 h-4" />
                Adicionar Item
              </Button>
            </div>
          </section>


          {/* --- SEÇÃO DE VALORES (CONDICIONAL) --- */}
          {showValoresSection && (
            <section className="p-6 bg-white rounded-lg shadow-md border">
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Valores e Pagamentos</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  id="valor_recebido"
                  label="Valor Recebido"
                  type="number"
                  step="0.01"
                  {...register('valor_recebido', { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                  error={errors.valor_recebido?.message}
                />
                <Input
                  id="previsao_recebimento"
                  label="Previsão Recebimento"
                  type="datetime-local"
                  {...register('previsao_recebimento')}
                  error={errors.previsao_recebimento?.message}
                />
                <Input
                  id="valor_promotoras"
                  label="Custo Promotoras"
                  type="number"
                  step="0.01"
                  {...register('valor_promotoras', { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                  error={errors.valor_promotoras?.message}
                />
                <Input
                  id="previsao_pagamento"
                  label="Previsão Pagamento"
                  type="datetime-local"
                  {...register('previsao_pagamento')}
                  error={errors.previsao_pagamento?.message}
                />
                <Input
                  id="lucro"
                  label="Lucro"
                  type="number"
                  step="0.01"
                  {...register('lucro', { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                  error={errors.lucro?.message}
                />
              </div>
            </section>
          )}

          {apiError && (
            <p className="text-sm text-red-600 text-center">{apiError}</p>
          )}

        </TabsContent>

        {/* ========================================================================
                                ABA 2: FORNECEDORES
        ======================================================================== */}
        <TabsContent value="fornecedores" className="space-y-6">
          <section className="p-6 bg-white rounded-lg shadow-md border">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Fornecedores</h3>
            
            <div className="space-y-4">
              {fornecedorFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 border border-gray-300 rounded-md relative">
                  
                  {/* Combobox Fornecedor */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fornecedor *</label>
                    <Controller
                      control={control}
                      name={`fornecedores.${index}.fornecedor_id`}
                      render={({ field: controllerField }) => (
                        <Popover 
                          open={!!openFornecedorPickers[field.id]} 
                          onOpenChange={(isOpen) => setOpenFornecedorPickers(prev => ({ ...prev, [field.id]: isOpen }))}
                        >
                          <PopoverTrigger asChild className='border-gray-300'>
                            <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                              {controllerField.value 
                                ? allFornecedores.find(f => f.id === controllerField.value)?.nome // Ajuste 'nome_fantasia' se necessário
                                : "Selecione um fornecedor..."}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                            <Command>
                              <CommandInput placeholder="Buscar fornecedor..." />
                              <CommandList>
                                <CommandEmpty>Nenhum fornecedor encontrado.</CommandEmpty>
                                <CommandGroup>
                                  {allFornecedores.map(fornecedor => (
                                    <CommandItem key={fornecedor.id} value={fornecedor.nome} onSelect={() => { // Ajuste 'nome_fantasia'
                                      controllerField.onChange(fornecedor.id);
                                      setOpenFornecedorPickers(prev => ({ ...prev, [field.id]: false }));
                                    }}>
                                      <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === fornecedor.id ? "opacity-100" : "opacity-0")} />
                                      {fornecedor.nome} {/* Ajuste 'nome_fantasia' */}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      )}
                    />
                    {errors.fornecedores?.[index]?.fornecedor_id && <p className="mt-1 text-sm text-red-600">{errors.fornecedores?.[index]?.fornecedor_id?.message}</p>}
                  </div>

                  {/* Valor Pago */}
                  <Input
                    id={`fornecedores.${index}.valor`}
                    label="Valor (Custo)"
                    type="number"
                    step="0.01"
                    {...register(`fornecedores.${index}.valor`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                    error={errors.fornecedores?.[index]?.valor?.message}
                  />

                  {/* Botão Remover */}
                  <div className="flex items-end justify-end">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="w-full md:w-auto"
                      onClick={() => removeFornecedor(index)}
                      aria-label="Remover Fornecedor"
                    >
                      <TrashIcon size={16} color='red' />
                    </Button>
                  </div>
                  
                  {/* Descrição do Item */}
                  <div className="md:col-span-4">
                    <Input
                      id={`fornecedores.${index}.item_descricao`}
                      label="Item/Serviço Fornecido"
                      {...register(`fornecedores.${index}.item_descricao`)}
                      error={errors.fornecedores?.[index]?.item_descricao?.message}
                    />
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={() => appendFornecedor({ fornecedor_id: 0, valor: null, item_descricao: null })}
                className="mt-4 border-blue-500 text-blue-500"
              >
                <PlusCircleIcon className="w-4 h-4" />
                Adicionar Fornecedor
              </Button>
            </div>
          </section>
        </TabsContent>

        {/* ========================================================================
                                ABA 3: PROMOTORAS
        ======================================================================== */}
        <TabsContent value="promotoras" className="space-y-6">
          <section className="p-6 bg-white rounded-lg shadow-md border">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Promotoras</h3>

            <div className="space-y-4">
              {promotoraFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 border border-gray-300 rounded-md relative">
                  
                  {/* Combobox Promotora */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Promotora *</label>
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
                              {controllerField.value 
                                ? allPromotoras.find(p => p.id === controllerField.value)?.nome // Ajuste 'nome' se necessário
                                : "Selecione uma promotora..."}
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
                                    <CommandItem key={promotora.id} value={promotora.nome} onSelect={() => { // Ajuste 'nome'
                                      controllerField.onChange(promotora.id);
                                      setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: false }));
                                    }}>
                                      <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === promotora.id ? "opacity-100" : "opacity-0")} />
                                      {promotora.nome} {/* Ajuste 'nome' */}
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

                  {/* Valor (Cachê) */}
                  <Input
                    id={`promotoras.${index}.valor`}
                    label="Valor (Cachê)"
                    type="number"
                    step="0.01"
                    {...register(`promotoras.${index}.valor`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                    error={errors.promotoras?.[index]?.valor?.message}
                  />

                  {/* Botão Remover */}
                  <div className="md:absolute md:top-2 md:right-4 mt-2 md:mt-0 flex justify-end">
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
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={() => appendPromotora({ promotora_id: 0, valor: null })}
                className="mt-4 border-blue-500 text-blue-500"
              >
                <PlusCircleIcon className="w-4 h-4" />
                Adicionar Promotora
              </Button>
            </div>
          </section>
        </TabsContent>

      </Tabs>
    </form>
  );
};

export default EventoForm;