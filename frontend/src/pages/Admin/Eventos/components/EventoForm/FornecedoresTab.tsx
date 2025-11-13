import {
  Controller,
  type Control,
  type UseFormRegister,
  type FieldErrors,
  type UseFormWatch,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  useFieldArray, // Continua sendo importado aqui
} from 'react-hook-form';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  PlusCircleIcon,
  TrashIcon,
  PencilIcon,
  ChevronDownIcon,
  PackageIcon,
} from 'lucide-react';

// Tipos
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type FornecedorInterface } from '@/types/Fornecedor/FornecedorInterface';
import { type ModalState } from '../EventoForm';

// Componentes de UI
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

// ====================================================================
// --- INÍCIO DA CORREÇÃO ---
//
// 1. Criação de um sub-componente para os "Itens de Entrega".
// Este componente pode chamar 'useFieldArray' com segurança, pois
// ele é chamado no nível superior *deste* componente.
//
// ====================================================================

interface FornecedorItemContentProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  parentIndex: number; // O 'index' do fornecedor pai
  focusStyle: string;
}

const FornecedorItemContent: React.FC<FornecedorItemContentProps> = ({
  control,
  register,
  errors,
  parentIndex,
  focusStyle,
}) => {
  // ✅ Hook é chamado no topo do componente, usando o 'parentIndex'
  const {
    fields: itemFields,
    append: appendItem,
    remove: removeItem,
  } = useFieldArray({
    control,
    name: `fornecedores.${parentIndex}.itens_entrega` as const,
  });

  return (
    <div className="pt-4 space-y-4">
      <h5 className="text-md font-semibold text-gray-800 flex items-center">
        <PackageIcon className="w-5 h-5 mr-2 text-[#e30613]" />
        Itens de Entrega
      </h5>

      <div className="space-y-3">
        {itemFields.map((itemField, itemIndex) => (
          <div
            key={itemField.id}
            className="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-2 p-3 bg-gray-50 rounded-md border border-gray-300"
          >
            {/* Nome do Produto */}
            <div className="md:col-span-5">
              <Input
                id={`item-nome-${itemField.id}`}
                label="Nome do Produto"
                {...register(
                  `fornecedores.${parentIndex}.itens_entrega.${itemIndex}.nome_produto`
                )}
                error={
                  errors.fornecedores?.[parentIndex]?.itens_entrega?.[
                    itemIndex
                  ]?.nome_produto?.message
                }
                className={focusStyle}
              />
            </div>

            {/* Data/Hora Entrega */}
            <div className="md:col-span-4">
              <Input
                id={`item-data-${itemField.id}`}
                label="Data/Hora da Entrega"
                type="datetime-local"
                {...register(
                  `fornecedores.${parentIndex}.itens_entrega.${itemIndex}.data_hora_entrega`
                )}
                error={
                  errors.fornecedores?.[parentIndex]?.itens_entrega?.[
                    itemIndex
                  ]?.data_hora_entrega?.message
                }
                className={focusStyle}
              />
            </div>

            {/* Checkbox "Entregue" */}
            <div className="md:col-span-2 flex items-end pb-2">
              <Controller
                control={control}
                name={`fornecedores.${parentIndex}.itens_entrega.${itemIndex}.entregue`}
                render={({ field }) => (
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`item-entregue-${itemField.id}`}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]"
                    />
                    <Label
                      htmlFor={`item-entregue-${itemField.id}`}
                      className="text-sm font-medium text-gray-700"
                    >
                      Entregue
                    </Label>
                  </div>
                )}
              />
            </div>

            {/* Botão Remover Item */}
            <div className="md:col-span-1 flex items-end pb-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  'text-red-500 hover:text-red-700 hover:bg-red-50 h-9 w-9',
                  focusStyle
                )}
                onClick={() => removeItem(itemIndex)}
                aria-label="Remover Item"
              >
                <TrashIcon size={16} />
              </Button>
            </div>
          </div>
        ))}

        {/* Botão Adicionar Item */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            appendItem({
              nome_produto: '',
              data_hora_entrega: '',
              entregue: false,
            })
          }
          className={cn(
            'text-[#e30613] border-[#e30613]/50 hover:bg-[#e30613]/10 hover:text-[#e30613]',
            focusStyle
          )}
        >
          <PlusCircleIcon className="w-4 h-4 mr-2" />
          Adicionar Item de Entrega
        </Button>
      </div>
    </div>
  );
};
// ====================================================================
// --- FIM DA CORREÇÃO ---
// ====================================================================

// Props Interface (Original, sem alterações)
interface FornecedoresTabProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;
  fornecedorFields: FieldArrayWithId<EventoFormData, 'fornecedores', 'id'>[];
  appendFornecedor: UseFieldArrayAppend<EventoFormData, 'fornecedores'>;
  removeFornecedor: UseFieldArrayRemove;
  allFornecedores: FornecedorInterface[];
  openFornecedorPickers: Record<string, boolean>;
  setOpenFornecedorPickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setFornecedorModal: React.Dispatch<React.SetStateAction<ModalState<FornecedorInterface>>>;
}

// Componente Principal 'FornecedoresTab'
const FornecedoresTab = ({
  control,
  register,
  errors,
  watch,
  fornecedorFields,
  appendFornecedor,
  removeFornecedor,
  allFornecedores,
  openFornecedorPickers,
  setOpenFornecedorPickers,
  setFornecedorModal,
}: FornecedoresTabProps) => {
  const focusStyle = 'focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none';

  return (
    <section className="p-6 bg-white rounded-lg shadow-md">
      <div className="space-y-4">
        <Accordion type="single" collapsible className="w-full">
          {fornecedorFields.map((field, index) => {
            const watchedFornecedorId = watch(`fornecedores.${index}.fornecedor_id`);
            const fornecedorSelecionado = allFornecedores.find(
              f => f.id === watchedFornecedorId
            );

            // --- CORREÇÃO ---
            // O hook 'useFieldArray' foi REMOVIDO daqui.
            // --- FIM DA CORREÇÃO ---

            return (
              <AccordionItem
                value={`item-${index}`}
                key={field.id}
              >
                {/* Cabeçalho do Accordion (Trigger e Botões) - Sem alterações */}
                <div className="flex items-center justify-between w-full p-4">
                  <AccordionTrigger
                    className={cn(
                      'group flex-1 text-left p-0 hover:no-underline mr-4 rounded-sm',
                      'focus-visible:ring-2 focus-visible:ring-[#e30613] focus-visible:ring-offset-2 focus-visible:outline-none'
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <h4 className="text-lg font-semibold text-[#2d2d2d] group-hover:text-[#e30613] transition-colors">
                        {fornecedorSelecionado
                          ? fornecedorSelecionado.nome
                          : 'Selecione um fornecedor'}
                      </h4>
                      <ChevronDownIcon className="h-5 w-5 shrink-0 text-gray-500 transition-transform duration-300 group-data-[state=open]:rotate-180" />
                    </div>
                  </AccordionTrigger>
                  <div
                    className="flex items-center space-x-2 pl-4"
                    onClick={e => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(
                        'text-gray-600 hover:text-[#e30613] hover:bg-[#e30613]/10',
                        focusStyle
                      )}
                      aria-label="Editar Fornecedor"
                      disabled={!watchedFornecedorId}
                      onClick={() => {
                        if (fornecedorSelecionado) {
                          setFornecedorModal({
                            isOpen: true,
                            data: fornecedorSelecionado,
                          });
                        }
                      }}
                    >
                      <PencilIcon size={16} />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(
                        'text-red-500 hover:text-red-700 hover:bg-red-50',
                        focusStyle
                      )}
                      onClick={() => removeFornecedor(index)}
                      aria-label="Remover Fornecedor"
                    >
                      <TrashIcon size={16} />
                    </Button>
                  </div>
                </div>

                <AccordionContent
                  className={cn(
                    'p-4 pt-0 space-y-6 overflow-hidden',
                    'data-[state=closed]:animate-accordion-up',
                    'data-[state=open]:animate-accordion-down'
                  )}
                >
                  {/* SEÇÃO 1: Dados do Fornecedor - Sem alterações */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Fornecedor *
                      </label>
                      <Controller
                        control={control}
                        name={`fornecedores.${index}.fornecedor_id`}
                        render={({ field: controllerField }) => (
                          <Popover
                            open={!!openFornecedorPickers[field.id]}
                            onOpenChange={isOpen =>
                              setOpenFornecedorPickers(prev => ({
                                ...prev,
                                [field.id]: isOpen,
                              }))
                            }
                          >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  'w-full justify-between font-normal border-gray-300',
                                  focusStyle
                                )}
                              >
                                {fornecedorSelecionado
                                  ? fornecedorSelecionado.nome
                                  : 'Selecione...'}
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                              <Command>
                                <CommandInput placeholder="Buscar fornecedor..." />
                                <CommandList>
                                  <CommandEmpty>
                                    Nenhum fornecedor encontrado.
                                  </CommandEmpty>
                                  <CommandGroup>
                                    {allFornecedores.map(fornecedor => (
                                      <CommandItem
                                        key={fornecedor.id}
                                        value={fornecedor.nome}
                                        onSelect={() => {
                                          controllerField.onChange(
                                            fornecedor.id
                                          );
                                          setOpenFornecedorPickers(prev => ({
                                            ...prev,
                                            [field.id]: false,
                                          }));
                                        }}
                                        className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                                      >
                                        <CheckIcon
                                          className={cn(
                                            'mr-2 h-4 w-4',
                                            controllerField.value ===
                                              fornecedor.id
                                              ? 'opacity-100 text-[#e30613]'
                                              : 'opacity-0'
                                          )}
                                        />
                                        {fornecedor.nome}
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                </CommandList>
                              </Command>
                            </PopoverContent>
                          </Popover>
                        )}
                      />
                      {errors.fornecedores?.[index]?.fornecedor_id && (
                        <p className="mt-1 text-sm text-red-600">
                          {
                            errors.fornecedores?.[index]?.fornecedor_id
                              ?.message
                          }
                        </p>
                      )}
                    </div>

                    <Input
                      id={`fornecedores.${index}.valor`}
                      label="Valor (Custo)"
                      type="number"
                      step="0.01"
                      {...register(`fornecedores.${index}.valor`, {
                        setValueAs: v => (v === '' ? null : Number(v)),
                      })}
                      error={errors.fornecedores?.[index]?.valor?.message}
                      className={focusStyle}
                    />

                    <Input
                      id={`fornecedores.${index}.data_previsao_pagamento`}
                      label="Previsão Pagamento"
                      type="date"
                      {...register(
                        `fornecedores.${index}.data_previsao_pagamento`
                      )}
                      error={
                        errors.fornecedores?.[index]?.data_previsao_pagamento
                          ?.message
                      }
                      className={focusStyle}
                    />
                  </div>

                  {/* --- INÍCIO DA CORREÇÃO --- */}
                  {/* 2. Renderiza o novo sub-componente */}
                  <FornecedorItemContent
                    control={control}
                    register={register}
                    errors={errors}
                    parentIndex={index}
                    focusStyle={focusStyle}
                  />
                  {/* --- FIM DA CORREÇÃO --- */}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>

        {/* Botão "Adicionar Fornecedor" (Original, mas com 'itens_entrega' adicionado) */}
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 mt-6">
          <Button
            type="button"
            variant="default"
            onClick={() =>
              appendFornecedor({
                fornecedor_id: 0,
                valor: null,
                data_previsao_pagamento: null,
                itens_entrega: [], // Mantém a inicialização do array
              })
            }
            className={cn(
              'bg-[#e30613] text-white hover:bg-[#e30613]/90',
              focusStyle
            )}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Fornecedor
          </Button>

          <Button
            type="button"
            variant="link"
            onClick={() => setFornecedorModal({ isOpen: true, data: null })}
            className={cn(
              'p-0 h-auto text-[#e30613] hover:text-[#e30613]/90 justify-start sm:justify-center',
              focusStyle
            )}
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Cadastrar Novo Fornecedor
          </Button>
        </div>
      </div>
    </section>
  );
};

export default FornecedoresTab;