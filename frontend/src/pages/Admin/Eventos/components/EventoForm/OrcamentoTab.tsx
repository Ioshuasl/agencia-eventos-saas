import { useEffect, useState } from 'react';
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
  UnlockIcon
} from 'lucide-react';

import { type EventoFormData } from '@/schemas/EventoSchema';
import { type ClienteInterface } from '@/types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type ModalState } from '../EventoForm';
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';

import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/textarea';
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
import OrcamentoImpressao from '@/pages/Admin/Orcamentos/components/OrcamentoImpressao';
import { MaskedInput } from '@/components/ui/MaskedInput';

interface OrcamentoTabProps {
  control: Control<EventoFormData>;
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
  control,
  register,
  errors,
  watch,
  setValue,
  itemFields,
  appendItem,
  removeItem,
  clientes,
  usuarios,
  tiposEvento,
  clienteComboboxOpen,
  setClienteComboboxOpen,
  usuarioComboboxOpen,
  setUsuarioComboboxOpen,
  tipoEventoComboboxOpen,
  setTipoEventoComboboxOpen,
  apiError,
  watchedClienteId,
  setClienteModal,
  isDisabled,
  isEditing,
  setIsTipoEventoModalOpen
}: OrcamentoTabProps) => {
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";
  const [isPrinting, setIsPrinting] = useState(false);

  // --- NOVO ESTADO: Travar Valor ---
  const isValorLocked = watch('manter_valor_manual');

  const watchedDataInicio = watch('data_inicio');
  const watchedUsuarioId = watch('usuario_id');
  const watchedTipoEventoId = watch('tipo_evento_id');
  
  // O useWatch detecta alterações profundas (dentro dos objetos do array)
  const watchedItens = useWatch({
    control,
    name: 'itens',
  });

  const tipoEventoObj = tiposEvento.find(t => t.id === watchedTipoEventoId);
  const formData = watch();

  // Efeito 1: Sincroniza Data
  useEffect(() => {
    if (watchedDataInicio) {
      try {
        const datePart = watchedDataInicio.split('T')[0];
        setValue('data', datePart, { shouldValidate: true });
      } catch (e) { }
    }
  }, [watchedDataInicio, setValue]);

  // Efeito 2: Cálculo Híbrido com TRAVA
  useEffect(() => {
    // Se estiver travado (vindo do banco ou clicado agora), PARA O CÁLCULO IMEDIATAMENTE.
    if (isValorLocked) return;

    const totalCalculado = watchedItens?.reduce((acc, item) => {
      const qtd = Number(item.quantidade) || 0;
      const valorUnit = Number(item.valor_unitario) || 0;
      return acc + (qtd * valorUnit);
    }, 0) || 0;

    setValue('valor', totalCalculado, { 
      shouldValidate: true, 
      shouldDirty: true 
    });

  }, [watchedItens, setValue, isValorLocked]);

  return (
    <div className="space-y-6">
      <section className="p-6 bg-white rounded-lg shadow-md">
        {isEditing && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPrinting(true)}
            className={cn(
              "float-right -mt-2 mb-2 border-[#e30613] text-[#e30613] hover:text-white hover:bg-[#e30613]",
              focusStyle
            )}
          >
            <PrinterIcon className="w-4 h-4 mr-2" />
            Imprimir Orçamento
          </Button>
        )}

        <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Dados Gerais</h3>

        <input type="hidden" {...register('data')} />
        <input type="hidden" {...register('status')} />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

          {/* Combobox Cliente */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cliente *</label>
            <Controller
              control={control}
              name="cliente_id"
              render={({ field }) => (
                <Popover open={clienteComboboxOpen} onOpenChange={setClienteComboboxOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className={cn("w-full justify-between font-normal border-gray-300", focusStyle)}
                      disabled={isDisabled}
                    >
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
                            <CommandItem
                              key={cliente.id}
                              value={cliente.nome_fantasia}
                              onSelect={() => {
                                field.onChange(cliente.id);
                                setClienteComboboxOpen(false);
                              }}
                              className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                            >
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
            {errors.cliente_id && <p className="mt-1 text-sm text-red-600">{errors.cliente_id.message}</p>}

            <div className="flex space-x-2 mt-1">
              <Button
                type="button"
                variant="link"
                className="p-0 h-auto text-xs text-[#e30613] hover:text-[#e30613]/90"
                onClick={() => setClienteModal({ isOpen: true, data: null })}
                disabled={isDisabled}
              >
                <PlusCircleIcon className="w-3 h-3 mr-1" />
                Cadastrar novo cliente
              </Button>

              <Button
                type="button"
                variant="link"
                className="p-0 h-auto text-xs text-gray-600 hover:text-[#e30613] disabled:text-gray-400"
                disabled={!watchedClienteId || isDisabled}
                onClick={() => {
                  const client = clientes.find(c => c.id === watchedClienteId);
                  if (client) {
                    setClienteModal({ isOpen: true, data: client });
                  }
                }}
              >
                <PencilIcon className="w-3 h-3 mr-1" />
                Editar
              </Button>
            </div>
          </div>

          {/* Combobox Usuário */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Responsável *</label>
            <Controller
              control={control}
              name="usuario_id"
              render={({ field }) => (
                <Popover open={usuarioComboboxOpen} onOpenChange={setUsuarioComboboxOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className={cn("w-full justify-between font-normal border-gray-300", focusStyle)}
                      disabled={isDisabled}
                    >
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
                            <CommandItem
                              key={usuario.id}
                              value={usuario.nome}
                              onSelect={() => {
                                field.onChange(usuario.id);
                                setUsuarioComboboxOpen(false);
                              }}
                              className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                            >
                              <CheckIcon className={cn("mr-2 h-4 w-4", field.value === usuario.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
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

          {/* Combobox Tipo de Evento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Evento *</label>
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <Controller
                  control={control}
                  name="tipo_evento_id"
                  render={({ field }) => (
                    <Popover open={tipoEventoComboboxOpen} onOpenChange={setTipoEventoComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn("w-full justify-between font-normal border-gray-300", focusStyle)}
                          disabled={isDisabled}
                        >
                          {field.value ? tiposEvento.find(t => t.id === field.value)?.nome : "Selecione um tipo..."}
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
                                    setTipoEventoComboboxOpen(false);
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

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setIsTipoEventoModalOpen(true)}
                disabled={isDisabled}
                className={cn("border-gray-300 mt-px", focusStyle)}
              >
                <PlusCircleIcon className="h-4 w-4 text-[#e30613]" />
              </Button>
            </div>
          </div>

          {/* CAMPO DE VALOR COM A TRAVA */}
          {/* --- CAMPO DE VALOR COM LÓGICA DE REGISTRO --- */}
          <div>
            <Controller
              name="valor"
              control={control}
              render={({ field: { onChange, onBlur, value, ref } }) => (
                <MaskedInput
                  id="valor"
                  label="Valor Total *"
                  mask={Number}
                  thousandsSeparator="."
                  radix=","
                  scale={2}
                  padFractionalZeros={true}
                  prefix="R$ "
                  unmask={true}
                  value={String(value ?? '')}
                  
                  // Se o usuário editar, ele muda o valor.
                  // Se o checkbox "manter_valor_manual" estiver marcado,
                  // o useEffect vai ignorar o recálculo dos itens e manter o que foi digitado aqui.
                  onAccept={(val) => onChange(val)}
                  
                  onBlur={onBlur}
                  ref={ref}
                  error={errors.valor?.message}
                  className={focusStyle}
                  disabled={isDisabled}
                />
              )}
            />
            
            {/* CHECKBOX REGISTRADO NO REACT HOOK FORM */}
            <div className="flex items-center space-x-2 mt-2">
              <input
                type="checkbox"
                id="manter-manual"
                // Substitui o onChange/checked manual pelo registro do Zod/Form
                {...register('manter_valor_manual')} 
                className="h-4 w-4 rounded border-gray-300 text-[#e30613] focus:ring-[#e30613] cursor-pointer"
                disabled={isDisabled}
              />
              <label 
                htmlFor="manter-manual" 
                className="text-sm text-gray-600 cursor-pointer select-none flex items-center gap-1"
              >
                {/* Ícone muda visualmente baseado no watch, mas o controle real é o register acima */}
                {isValorLocked ? (
                  <LockIcon className="w-3 h-3 text-[#e30613]" /> 
                ) : (
                  <UnlockIcon className="w-3 h-3 text-gray-400" />
                )}
                Inserir Manualmente? ({isValorLocked ? 'Sim' : 'Não, o valor é calculado'})
              </label>
            </div>
          </div>

          {isEditing && (
            <Input
              id="codigo"
              label="Código"
              {...register('codigo')}
              error={errors.codigo?.message}
              className={focusStyle}
              disabled
            />
          )}

          <Input
            id="data_inicio"
            label="Data/Hora Início *"
            type="datetime-local"
            {...register('data_inicio')}
            error={errors.data_inicio?.message}
            className={focusStyle}
            disabled={isDisabled}
          />

          <Input
            id="data_fim"
            label="Data/Hora Fim"
            type="datetime-local"
            {...register('data_fim')}
            error={errors.data_fim?.message}
            className={focusStyle}
            disabled={isDisabled}
          />

          <Controller
            control={control}
            name="previsao_recebimento"
            render={({ field: { value, onChange, ...field } }) => {
              const dateValue = value ? String(value).split('T')[0] : '';
              return (
                <Input
                  {...field}
                  id="previsao_recebimento"
                  label="Previsão Recebimento"
                  type="date"
                  value={dateValue}
                  onChange={(e) => onChange(e.target.value)}
                  error={errors.previsao_recebimento?.message}
                  className={focusStyle}
                  disabled={isDisabled}
                />
              );
            }}
          />

        </div>
      </section>

      {/* --- Seção: Itens do Orçamento --- */}
      <section className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Itens do Orçamento</h3>
        <div className="space-y-4">
          {itemFields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 border border-gray-300 rounded-md relative items-start">
              
              {/* 1. DATA (2/12) */}
              <div className="md:col-span-2 self-end">
                <Input
                  id={`itens.${index}.data`}
                  label="Data *"
                  type="date"
                  {...register(`itens.${index}.data`)}
                  error={errors.itens?.[index]?.data?.message}
                  className={focusStyle}
                  disabled={isDisabled}
                />
              </div>

              {/* 2. DESCRIÇÃO (4/12) */}
              <div className="md:col-span-4">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">Descrição do Item *</label>
                  <Textarea
                    id={`itens.${index}.descricao`}
                    {...register(`itens.${index}.descricao`)}
                    disabled={isDisabled}
                    placeholder="Descreva o item detalhadamente..."
                    className={cn("min-h-[42px] resize-y", focusStyle, errors.itens?.[index]?.descricao && "border-red-500 focus-visible:border-red-500")}
                  />
                  {errors.itens?.[index]?.descricao && <p className="text-sm text-red-600">{errors.itens?.[index]?.descricao?.message}</p>}
                </div>
              </div>

              {/* 3. DETALHES (3/12) */}
              <div className="md:col-span-3">
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-700">Detalhes *</label>
                  <Textarea
                    id={`itens.${index}.tipo_unidade`}
                    {...register(`itens.${index}.tipo_unidade`)}
                    disabled={isDisabled}
                    placeholder="Ex: Equipe: 03 promotores"
                    className={cn("min-h-[42px] resize-y", focusStyle, errors.itens?.[index]?.tipo_unidade && "border-red-500 focus-visible:border-red-500")}
                  />
                  {errors.itens?.[index]?.tipo_unidade && <p className="text-sm text-red-600">{errors.itens?.[index]?.tipo_unidade?.message}</p>}
                </div>
              </div>

              {/* 4. QUANTIDADE (1/12) */}
              <div className="md:col-span-1 self-end">
                <Input
                  id={`itens.${index}.quantidade`}
                  label="Qtd *"
                  type="number"
                  step="1"
                  {...register(`itens.${index}.quantidade`, { valueAsNumber: true })}
                  error={errors.itens?.[index]?.quantidade?.message}
                  className={focusStyle}
                  disabled={isDisabled}
                />
              </div>

              {/* 5. VALOR UNITÁRIO (2/12) */}
              <div className="md:col-span-2 relative self-end">
                <Controller
                  name={`itens.${index}.valor_unitario`}
                  control={control}
                  render={({ field: { onChange, onBlur, value, ref } }) => (
                    <MaskedInput
                      id={`itens.${index}.valor_unitario`}
                      label="Valor Unit. *"
                      mask={Number}
                      thousandsSeparator="."
                      radix=","
                      scale={2}
                      padFractionalZeros={true}
                      prefix="R$ "
                      unmask={true}
                      value={String(value ?? '')}
                      onAccept={(val) => { onChange(val); }}
                      onBlur={onBlur}
                      ref={ref}
                      error={errors.itens?.[index]?.valor_unitario?.message}
                      className={focusStyle}
                      disabled={isDisabled}
                    />
                  )}
                />
                
                <div className="absolute top-0 right-0 -mr-2 -mt-8 md:mt-0 md:-mr-10 h-full flex items-center">
                   <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    onClick={() => removeItem(index)}
                    aria-label="Remover Item"
                    disabled={isDisabled}
                  >
                    <TrashIcon size={16} />
                  </Button>
                </div>
              </div>

            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={() => appendItem({ data: '', descricao: '', tipo_unidade: '', quantidade: 1, valor_unitario: null })}
            className={cn("mt-4 border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
            disabled={isDisabled}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Item
          </Button>
        </div>
      </section>

      {apiError && (
        <p className="text-sm text-red-600 text-center">{apiError}</p>
      )}

      {isPrinting && (
        <OrcamentoImpressao
          data={formData}
          cliente={clientes.find(c => c.id === watchedClienteId)}
          usuario={usuarios.find(u => u.id === watchedUsuarioId)}
          tipoEvento={tipoEventoObj}
          onClose={() => setIsPrinting(false)}
        />
      )}
    </div>
  );
};

export default OrcamentoTab;