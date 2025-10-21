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
  PencilIcon 
} from 'lucide-react';

// Tipos
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type FornecedorInterface } from '@/types/Fornecedor/FornecedorInterface';
import { type ModalState } from '../EventoForm'; 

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

// Define a forma das props que este componente espera
interface FornecedoresTabProps {
  // Funções do React Hook Form
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;

  // Funções do useFieldArray para 'fornecedores'
  fornecedorFields: FieldArrayWithId<EventoFormData, "fornecedores", "id">[];
  appendFornecedor: UseFieldArrayAppend<EventoFormData, "fornecedores">;
  removeFornecedor: UseFieldArrayRemove;
  
  // Dados e Estados do formulário pai
  allFornecedores: FornecedorInterface[];
  openFornecedorPickers: Record<string, boolean>;
  setOpenFornecedorPickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  
  // Lógica dos Modais
  setFornecedorModal: React.Dispatch<React.SetStateAction<ModalState<FornecedorInterface>>>;
}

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
  setFornecedorModal
}: FornecedoresTabProps) => {

  return (
    <section className="p-6 bg-white rounded-lg shadow-md border">
      <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Fornecedores</h3>
      
      <div className="space-y-4">
        {fornecedorFields.map((field, index) => {
          // Watch para habilitar o botão de edição desta linha
          const watchedFornecedorId = watch(`fornecedores.${index}.fornecedor_id`);
          
          return (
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
                            ? allFornecedores.find(f => f.id === controllerField.value)?.nome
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
                                <CommandItem key={fornecedor.id} value={fornecedor.nome} onSelect={() => {
                                  controllerField.onChange(fornecedor.id);
                                  setOpenFornecedorPickers(prev => ({ ...prev, [field.id]: false }));
                                }}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === fornecedor.id ? "opacity-100" : "opacity-0")} />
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

              {/* Botões de Ação (Editar/Remover) */}
              <div className="flex items-end justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="w-full md:w-auto"
                  aria-label="Editar Fornecedor"
                  disabled={!watchedFornecedorId}
                  onClick={() => {
                    const fornecedor = allFornecedores.find(f => f.id === watchedFornecedorId);
                    if (fornecedor) {
                      setFornecedorModal({ isOpen: true, data: fornecedor });
                    }
                  }}
                >
                  <PencilIcon size={16} className="text-amber-600" />
                </Button>
                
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
          )
        })}

        <div className="flex space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => appendFornecedor({ fornecedor_id: 0, valor: null, item_descricao: null })}
            className="mt-4 border-blue-500 text-blue-500"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Fornecedor
          </Button>
          
          <Button
            type="button"
            variant="outline"
            onClick={() => setFornecedorModal({ isOpen: true, data: null })}
            className="mt-4 text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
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