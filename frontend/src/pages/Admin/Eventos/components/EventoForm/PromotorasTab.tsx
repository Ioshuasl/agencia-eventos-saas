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
import { type PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
// Importa o tipo ModalState do componente pai (você precisará exportá-lo)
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
interface PromotorasTabProps {
  // Funções do React Hook Form
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;

  // Funções do useFieldArray para 'promotoras'
  promotoraFields: FieldArrayWithId<EventoFormData, "promotoras", "id">[];
  appendPromotora: UseFieldArrayAppend<EventoFormData, "promotoras">;
  removePromotora: UseFieldArrayRemove;
  
  // Dados e Estados do formulário pai
  allPromotoras: PromotoraInterface[];
  openPromotoraPickers: Record<string, boolean>;
  setOpenPromotoraPickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  
  // Lógica dos Modais
  setPromotoraModal: React.Dispatch<React.SetStateAction<ModalState<PromotoraInterface>>>;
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
  setPromotoraModal
}: PromotorasTabProps) => {

  return (
    <section className="p-6 bg-white rounded-lg shadow-md border">
      <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2 border-b">Gerenciar Promotoras</h3>

      <div className="space-y-4">
        {promotoraFields.map((field, index) => {
          // Watch para habilitar o botão de edição desta linha
          const watchedPromotoraId = watch(`promotoras.${index}.promotora_id`);

          return (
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
                            ? allPromotoras.find(p => p.id === controllerField.value)?.nome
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
                                <CommandItem key={promotora.id} value={promotora.nome} onSelect={() => {
                                  controllerField.onChange(promotora.id);
                                  setOpenPromotoraPickers(prev => ({ ...prev, [field.id]: false }));
                                }}>
                                  <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === promotora.id ? "opacity-100" : "opacity-0")} />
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

              {/* Valor (Cachê) */}
              <Input
                id={`promotoras.${index}.valor`}
                label="Valor (Cachê)"
                type="number"
                step="0.01"
                {...register(`promotoras.${index}.valor`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                error={errors.promotoras?.[index]?.valor?.message}
              />

              {/* Botões de Ação (Editar/Remover) */}
              <div className="md:absolute md:top-2 md:right-4 mt-2 md:mt-0 flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="w-full md:w-auto"
                  aria-label="Editar Promotora"
                  disabled={!watchedPromotoraId}
                  onClick={() => {
                    const promotora = allPromotoras.find(p => p.id === watchedPromotoraId);
                    if (promotora) {
                      setPromotoraModal({ isOpen: true, data: promotora });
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
                  onClick={() => removePromotora(index)}
                  aria-label="Remover Promotora"
                >
                  <TrashIcon size={16} color='red' />
                </Button>
              </div>
            </div>
          )
        })}

        <div className="flex space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => appendPromotora({ promotora_id: 0, valor: null })}
            className="mt-4 border-blue-500 text-blue-500"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Promotora
          </Button>
          
          <Button
            type="button"
            variant="outline"
            onClick={() => setPromotoraModal({ isOpen: true, data: null })}
            className="mt-4 text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Cadastrar Nova Promotora
          </Button>
        </div>
      </div>
    </section>
  );
};

export default PromotorasTab;