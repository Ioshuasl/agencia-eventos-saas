// OrcamentoTab.tsx (Refatorado)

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
} from 'react-hook-form';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  PlusCircleIcon,
  TrashIcon,
  PencilIcon,
  PrinterIcon
} from 'lucide-react';

// Tipos
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type ClienteInterface } from '@/types/Cliente/ClienteInterface';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type ModalState } from '../EventoForm';
// --- (INÍCIO DA REFATORAÇÃO) ---
import { type TipoEventoInterface } from '@/types/Evento/TipoEventoInterface';
// --- (FIM DA REFATORAÇÃO) ---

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
import OrcamentoImpressao from '@/pages/Admin/Orcamentos/components/OrcamentoImpressao';
import { MaskedInput } from '@/components/ui/MaskedInput';

// Define a forma das props que este componente espera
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

  // --- (INÍCIO DA REFATORAÇÃO) ---
  tiposEvento: TipoEventoInterface[];
  // --- (FIM DA REFATORAÇÃO) ---

  clienteComboboxOpen: boolean;
  setClienteComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  usuarioComboboxOpen: boolean;
  setUsuarioComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;

  // --- (INÍCIO DA REFATORAÇÃO) ---
  tipoEventoComboboxOpen: boolean;
  setTipoEventoComboboxOpen: React.Dispatch<React.SetStateAction<boolean>>;
  // --- (FIM DA REFATORAÇÃO) ---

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

  const watchedDataInicio = watch('data_inicio');
  const watchedUsuarioId = watch('usuario_id');
  // --- (INÍCIO DA REFATORAÇÃO) ---
  const watchedTipoEventoId = watch('tipo_evento_id');
  const tipoEventoObj = tiposEvento.find(t => t.id === watchedTipoEventoId);
  // --- (FIM DA REFATORAÇÃO) ---
  const formData = watch();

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

            {/* Botões de Ação Cliente (Criar/Editar) */}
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

          {/* Combobox Usuário Responsável */}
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

          {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
          {/* Combobox Tipo de Evento */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Evento *</label>

            <div className="flex items-start gap-2"> {/* Wrapper Flex */}

              <div className="flex-1"> {/* Div para Combobox + Erro */}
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

              {/* Botão para abrir o Quick Modal */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setIsTipoEventoModalOpen(true)} // <-- Ação
                disabled={isDisabled}
                className={cn("border-gray-300 mt-px", focusStyle)} // mt-px para alinhar com o input
              >
                <PlusCircleIcon className="h-4 w-4 text-[#e30613]" />
              </Button>
            </div>
          </div>
          {/* --- (FIM DA REFATORAÇÃO) --- */}

          <Controller
            name="valor"
            control={control}
            render={({ field: { onChange, onBlur, value, ref } }) => (
              // 2. Usar MaskedInput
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

                value={String(value ?? '')} // 'value' pode ser number ou string limpa do RHF/Zod
                onAccept={(val) => onChange(val)} // Envia string numérica limpa para o RHF
                onBlur={onBlur}
                ref={ref}

                error={errors.valor?.message}
                className={focusStyle}
                disabled={isDisabled}
              />
            )}
          />

          {isEditing && (
            <Input
              id="codigo"
              label="Código" // Label corrigida
              {...register('codigo')}
              error={errors.codigo?.message}
              className={focusStyle}
              disabled // <-- ADICIONADO: Campo é somente leitura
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

        </div>
      </section>

      {/* --- Seção: Itens do Evento --- */}
      <section className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b border-gray-300">Itens do Orçamento</h3>
        <div className="space-y-4">
          {itemFields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 border border-gray-300 rounded-md relative">

              <div className="md:col-span-2">
                <Input
                  id={`itens.${index}.descricao`}
                  label="Descrição do Item *"
                  {...register(`itens.${index}.descricao`)}
                  error={errors.itens?.[index]?.descricao?.message}
                  className={focusStyle}
                  disabled={isDisabled}
                />
              </div>

              <Input
                id={`itens.${index}.tipo_unidade`}
                label="Unidade (ex: hora, un, dia) *"
                {...register(`itens.${index}.tipo_unidade`)}
                error={errors.itens?.[index]?.tipo_unidade?.message}
                className={focusStyle}
                disabled={isDisabled}
              />

              <Input
                id={`itens.${index}.quantidade`}
                label="Quantidade *"
                type="number"
                step="1"
                {...register(`itens.${index}.quantidade`, { valueAsNumber: true })}
                error={errors.itens?.[index]?.quantidade?.message}
                className={focusStyle}
                disabled={isDisabled}
              />

              <Controller
                name={`itens.${index}.valor_unitario`}
                control={control}
                render={({ field: { onChange, onBlur, value, ref } }) => (
                  <MaskedInput
                    id={`itens.${index}.valor_unitario`}
                    label="Valor Unitário *"
                    mask={Number}
                    thousandsSeparator="."
                    radix=","
  

                    scale={2}
                    padFractionalZeros={true}
                    prefix="R$ "
                    unmask={true}

                    value={String(value ?? '')}
                    onAccept={(val) => onChange(val)} // Envia string numérica limpa para o RHF
                    onBlur={onBlur}
                    ref={ref}

                    error={errors.itens?.[index]?.valor_unitario?.message}
                    className={focusStyle}
                    disabled={isDisabled}
                  />
                )}
              />

              <div className="md:absolute md:top-2 md:right-4 mt-2 md:mt-0 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="w-full md:w-auto text-red-500 hover:text-red-700 hover:bg-red-50"
                  onClick={() => removeItem(index)}
                  aria-label="Remover Item"
                  disabled={isDisabled}
                >
                  <TrashIcon size={16} />
                </Button>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={() => appendItem({ descricao: '', tipo_unidade: '', quantidade: 1, valor_unitario: 0 })}
            className={cn("mt-4 border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
            disabled={isDisabled}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Item
          </Button>
        </div>
      </section>

      {/* --- SEÇÃO DE VALORES (CONDICIONAL) --- */}
      <section className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Valores e Pagamentos</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Controller
            name="valor_recebido"
            control={control}
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <MaskedInput
                id="valor_recebido"
                label="Valor a Receber"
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

                error={errors.valor_recebido?.message}
                className={focusStyle}
                disabled={isDisabled}
              />
            )}
          />
          <Input
            id="previsao_recebimento"
            label="Previsão Recebimento"
            type="datetime-local"
            {...register('previsao_recebimento')}
            error={errors.previsao_recebimento?.message}
            className={focusStyle}
            disabled={isDisabled}
          />
          <Controller
            name="valor_promotoras"
            control={control}
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <MaskedInput
                id="valor_promotoras"
                label="Custo Promotoras"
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

                error={errors.valor_promotoras?.message}
                className={focusStyle}
                disabled={isDisabled}
              />
            )}
          />
          <Input
            id="previsao_pagamento"
            label="Previsão Pagamento"
            type="datetime-local"
            {...register('previsao_pagamento')}
            error={errors.previsao_pagamento?.message}
            className={focusStyle}
            disabled={isDisabled}
          />
          <Controller
            name="lucro"
            control={control}
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <MaskedInput
                id="lucro"
                label="Lucro"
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

                error={errors.lucro?.message}
                className={focusStyle}
                disabled={isDisabled}
              />
            )}
          />
        </div>
      </section>

      {apiError && (
        <p className="text-sm text-red-600 text-center">{apiError}</p>
      )}

      {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
      {/* Passando o objeto 'tipoEventoObj' para o componente de impressão */}
      {isPrinting && (
        <OrcamentoImpressao
          data={formData}
          cliente={clientes.find(c => c.id === watchedClienteId)}
          usuario={usuarios.find(u => u.id === watchedUsuarioId)}
          tipoEvento={tipoEventoObj}
          onClose={() => setIsPrinting(false)}
        />
      )}
      {/* --- (FIM DA REFATORAÇÃO) --- */}
    </div>
  );
};

export default OrcamentoTab;