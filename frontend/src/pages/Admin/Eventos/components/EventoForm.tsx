import { useEffect, useState } from 'react';
// Controller ainda é usado para os Comboboxes
import { useForm, useFieldArray, Controller, type SubmitHandler, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckIcon, ChevronsUpDownIcon, PlusCircleIcon, TrashIcon, CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { eventoSchema, type EventoFormData } from '../../../../schemas/EventoSchema';
import { EventoStatusEnum } from '../../../../enum/EventoStatusEnum';
import { type EventoInterface } from '../../../../types/Evento/EventoInterface';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { getClientes } from '../../../../api/Cliente/ClienteService';
import { getUsuarios } from '../../../../api/Usuario/usuarioService';
import { type EventoApiPayload } from '../../../../api/Evento/eventoService';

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
import { Calendar } from "@/components/ui/calendar";
import { toast } from 'react-toastify';

/**
 * Converte string ISO ou Date para 'YYYY-MM-DDTHH:mm'.
 */
const dateToDateTimeLocalString = (date: Date | string | null | undefined): string => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  // NÃO ajustar timezone aqui
  return d.toISOString().substring(0, 16);
};

const safeStringToDate = (dateString: string | null | undefined): Date | undefined => {
  if (!dateString) return undefined;
  try {
    const date = new Date(dateString);
    // Adiciona verificação se a data é válida
    if (isNaN(date.getTime())) {
      // Tenta adicionar T00:00:00 se for só YYYY-MM-DD para ajudar no parse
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
  const [clienteComboboxOpen, setClienteComboboxOpen] = useState(false);
  const [usuarioComboboxOpen, setUsuarioComboboxOpen] = useState(false);
  const [openDatePicker, setOpenDatePicker] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors }, reset, control, watch } = useForm<EventoFormData>({
    resolver: zodResolver(eventoSchema) as Resolver<EventoFormData>,
    defaultValues: {
      // Campos obrigatórios para criação (baseado no Postman)
      cliente_id: undefined, // Começa indefinido para forçar seleção
      usuario_id: undefined, // Começa indefinido para forçar seleção
      status: EventoStatusEnum.Orcamento, // Definido pelo schema
      data_inicio: new Date().toISOString(), // Começa nulo, DatePicker seleciona string
      tipo_evento: '',
      valor: 0,
      itens: [],
      data: new Date().toISOString(),
      codigo: null,
      data_fim: null,
      valor_recebido: null,
      previsao_recebimento: null,
      valor_promotoras: null,
      previsao_pagamento: null,
      lucro: null,
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "itens"
  });

  const currentStatus = watch("status");
  const showManagementTabs = isEditing && currentStatus !== EventoStatusEnum.Orcamento;
  const showValoresSection = isEditing && currentStatus !== EventoStatusEnum.Orcamento;

  // Carregamento de dados para os Comboboxes
  useEffect(() => {
    getClientes().then(setClientes);
    getUsuarios().then(setUsuarios);
  }, []);

  // Preenchimento do formulário no modo de edição
  useEffect(() => {
    if (isEditing && initialData) {
      reset({
        ...initialData,
        data: dateToYyyyMmDd(safeStringToDate(initialData.data)) || format(new Date(), 'yyyy-MM-dd'), // Ajustado para data
        data_inicio: dateToDateTimeLocalString(initialData.data_inicio),
        data_fim: dateToDateTimeLocalString(initialData.data_fim) || null,
        valor_recebido: initialData.valor_recebido ?? undefined,
        previsao_recebimento: dateToDateTimeLocalString(initialData.previsao_recebimento) || null,
        valor_promotoras: initialData.valor_promotoras ?? undefined,
        previsao_pagamento: dateToDateTimeLocalString(initialData.previsao_pagamento) || null,
        lucro: initialData.lucro ?? undefined,
        itens: initialData.itens?.map(item => ({
          descricao: item.descricao,
          tipo_unidade: item.tipo_unidade,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
        })) || [],
      });
    } else if (!isEditing) {
      reset({
        cliente_id: undefined,
        usuario_id: undefined,
        status: EventoStatusEnum.Orcamento,
        data: format(new Date(), 'yyyy-MM-dd'), // Campo 'data' principal
        data_inicio: dateToDateTimeLocalString(new Date()), // Campo 'data_inicio' com hora
        data_fim: null,
        tipo_evento: '',
        codigo: null,
        valor: 0,
        itens: [],
        valor_recebido: null,
        previsao_recebimento: null,
        valor_promotoras: null,
        previsao_pagamento: null,
        lucro: null,
      });
    }
  }, [isEditing, initialData, reset]);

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
      };


      await onSave(apiPayload);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar o orçamento.';
      // Adiciona toast de erro aqui também
      toast.error(errorMessage);
      setApiError(errorMessage);
    }
  };

  const onValidationErrors = (errors: any) => {
    console.error("======= ERROS DE VALIDAÇÃO DO FORMULÁRIO =======");
    console.log("Erros detalhados:", errors); // Loga o objeto de erros
    setApiError("Por favor, corrija os erros no formulário."); // Mensagem genérica
    toast.error("Existem erros no formulário.");
  };

  return (
    <form id="evento-form" onSubmit={handleSubmit(handleFormSubmit, onValidationErrors)} className="space-y-6">

      {/* O Header/Layout (botão salvar, título) deve ser renderizado pela PÁGINA PAI */}

      <Tabs defaultValue="orcamento" className="w-full">
        <TabsList className="grid w-full grid-cols-1 md:grid-cols-3">
          <TabsTrigger value="orcamento">Orçamento</TabsTrigger>
          <TabsTrigger value="fornecedores" disabled={!showManagementTabs}>Fornecedores</TabsTrigger>
          <TabsTrigger value="promotoras" disabled={!showManagementTabs}>Promotoras</TabsTrigger>
        </TabsList>

        <TabsContent value="orcamento" className="space-y-6">

          {/* --- Seção: Dados Gerais --- */}
          <section className="p-6 bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Dados Gerais</h3>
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

              {/* Data Principal (campo 'data') */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Data Principal *</label>
                <Controller
                  control={control}
                  name="data"
                  render={({ field }) => (
                    <Popover open={openDatePicker === 'data'} onOpenChange={(open) => setOpenDatePicker(open ? 'data' : null)}>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal border-gray-300", // Adicionado border-gray-300
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {/* Usa safeStringToDate para garantir que format receba Date ou undefined */}
                          {field.value ? format(safeStringToDate(field.value) ?? new Date(), "PPP", { locale: ptBR }) : <span>Selecione a data</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0 bg-white" align="start">
                        <Calendar
                          mode="single"
                          // 'selected' espera Date | undefined
                          selected={safeStringToDate(field.value)}
                          onSelect={(date) => {
                            // 'onSelect' retorna Date | undefined, converte para YYYY-MM-DD string ou null
                            field.onChange(date ? format(date, 'yyyy-MM-dd') : null);
                            setOpenDatePicker(null);
                          }}
                          initialFocus
                          locale={ptBR}
                        />
                      </PopoverContent>
                    </Popover>
                  )}
                />
                {/* Exibe o erro vindo do zodResolver */}
                {errors.data && <p className="mt-1 text-sm text-red-600">{errors.data.message}</p>}
              </div>

              {/* Data Início (datetime-local) */}
              <Input
                id="data_inicio"
                label="Data/Hora Início *"
                type="datetime-local"
                {...register('data_inicio')}
                error={errors.data_inicio?.message}
              />

              {/* Data Fim (datetime-local) */}
              <Input
                id="data_fim"
                label="Data/Hora Fim"
                type="datetime-local"
                {...register('data_fim')}
                error={errors.data_fim?.message}
              />

              {/* --- CAMPO DE VALOR MOVIDO PARA CÁ --- */}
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
                {/* O CAMPO 'valor' FOI REMOVIDO DESTA SEÇÃO */}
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
                // readOnly={isEditing} // Lucro pode ser calculado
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
        ========================================================================
        */}
        <TabsContent value="fornecedores" className="p-6">
          <section className="p-6 bg-white rounded-lg shadow-md border">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Fornecedores</h3>
            <p className="text-gray-600">
              TODO: Construir a interface para adicionar/remover fornecedores.
              (Esta aba só é visível na edição e se o status não for 'Orçamento').
            </p>
          </section>
        </TabsContent>

        {/* ========================================================================
                                ABA 3: PROMOTORAS
        ========================================================================
        */}
        <TabsContent value="promotoras" className="p-6">
          <section className="p-6 bg-white rounded-lg shadow-md border">
            <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Promotoras</h3>
            <p className="text-gray-600">
              TODO: Construir a interface para adicionar/remover promotoras.
              (Esta aba só é visível na edição e se o status não for 'Orçamento').
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Usar `addPromotoraToEvento` e `removePromotoraFromEvento` do `eventoService.ts`.
            </p>
          </section>
        </TabsContent>

      </Tabs>
    </form>
  );
};

export default EventoForm;

function getValues(): any {
  throw new Error('Function not implemented.');
}