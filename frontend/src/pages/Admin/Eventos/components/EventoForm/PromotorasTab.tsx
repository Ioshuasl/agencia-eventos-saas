import {
  Controller, 
  type Control, 
  type UseFormRegister, 
  type FieldErrors, 
  type UseFormWatch,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove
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
import { type ModalState } from '../EventoForm'; // Importa o tipo ModalState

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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"; // Importa o Accordion

// Props Interface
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
          const watchedPromotoraId = watch(`promotoras.${index}.promotora_id`);
          const promotoraSelecionada = allPromotoras.find(p => p.id === watchedPromotoraId);

          return (
            <Accordion type="single" collapsible key={field.id} className="w-full bg-white rounded-lg shadow-sm border">
              <AccordionItem value={`item-${index}`} className="border-b-0">

                {/* --- TRIGGER HEADER --- */}
                <div className="flex items-center justify-between w-full p-4">
                  {/* Trigger envolve apenas o título */}
                  <AccordionTrigger className="p-0 hover:no-underline flex-1 mr-4">
                    <div className="text-left">
                      <h4 className="text-lg font-semibold text-gray-900">
                        {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione uma promotora"}
                      </h4>
                    </div>
                  </AccordionTrigger>

                  {/* Botões de Ação (Editar/Remover) */}
                  <div
                    className="flex items-center space-x-2 pl-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="default"
                      size="icon"
                      className="w-full md:w-auto"
                      aria-label="Editar Promotora"
                      disabled={!watchedPromotoraId}
                      onClick={() => {
                        if (promotoraSelecionada) {
                          setPromotoraModal({ isOpen: true, data: promotoraSelecionada });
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

                {/* --- ACCORDION CONTENT --- */}
                <AccordionContent className="p-4 pt-0 space-y-4">
                  {/* Grid com Combobox e Valor */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">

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

                    <Input
                      id={`promotoras.${index}.valor`}
                      label="Valor (Cachê)"
                      type="number"
                      step="0.01"
                      {...register(`promotoras.${index}.valor`, { setValueAs: (v) => (v === "" ? null : Number(v)) })}
                      error={errors.promotoras?.[index]?.valor?.message}
                    />
                  </div>

                  {/* --- ESPAÇO PARA FUTUROS DETALHES --- */}
                  <div className="border-t pt-4">
                     <h5 className="text-sm font-medium text-gray-600">Outros Detalhes (Ex: Custos Extras)</h5>
                     {/* Aqui você poderá adicionar futuros inputs */}
                  </div>

                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )
        })}

        {/* Botões de Ação Principais (Adicionar / Cadastrar Novo) */}
        <div className="flex space-x-4 mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => appendPromotora({ promotora_id: 0, valor: null })}
            className="border-blue-500 text-blue-500"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Promotora
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setPromotoraModal({ isOpen: true, data: null })}
            className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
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