import React, { useEffect, useRef } from 'react';
import {
  type Control,
  type UseFormRegister,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  Controller,
  useWatch
} from 'react-hook-form';
import {
  TrashIcon,
  PlusIcon,
  ShirtIcon,
  ChevronsUpDownIcon,
  CheckIcon,
  CalendarIcon,
  AlignLeft,
  Package,
  Calculator
} from 'lucide-react';
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface';

import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MaskedInput } from '@/components/ui/MaskedInput';
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
  CommandEmpty,
  CommandGroup
} from "@/components/ui/command";

// --- 1. Componente Customizado: Textarea que cresce sozinho ---
// Isso elimina a barra de rolagem e a altura fixa feia
interface AutoResizeTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

const AutoResizeTextarea = React.forwardRef<HTMLTextAreaElement, AutoResizeTextareaProps>(
  ({ className, value, onChange, ...props }, ref) => {
    const internalRef = useRef<HTMLTextAreaElement | null>(null);

    // Combina a ref do React Hook Form com a nossa ref interna
    const setRefs = (element: HTMLTextAreaElement | null) => {
      internalRef.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = element;
    };

    // Ajusta a altura automaticamente
    const adjustHeight = () => {
      const textarea = internalRef.current;
      if (textarea) {
        textarea.style.height = 'auto'; // Reseta para calcular corretamente
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    };

    // Ajusta sempre que o valor mudar
    useEffect(() => {
      adjustHeight();
    }, [value]);

    return (
      <textarea
        {...props}
        ref={setRefs}
        value={value}
        onChange={(e) => {
          adjustHeight();
          onChange?.(e);
        }}
        rows={1}
        className={cn(
          "flex min-h-[38px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none overflow-hidden transition-all duration-200",
          className
        )}
      />
    );
  }
);
AutoResizeTextarea.displayName = "AutoResizeTextarea";

// --- 2. Componente da Linha (Item Row) ---
interface ItemRowProps {
  index: number;
  field: FieldArrayWithId<EventoFormData, "itens", "id">;
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  remove: () => void;
  isDisabled: boolean;
  allUniformes: UniformeInterface[];
  openUniformePicker: boolean;
  setOpenUniformePicker: (isOpen: boolean) => void;
}

const OrcamentoItemRow = ({
  index,
  control,
  register,
  remove,
  isDisabled,
  allUniformes,
  openUniformePicker,
  setOpenUniformePicker
}: ItemRowProps) => {
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-[#e30613]/20 focus-visible:outline-none border-transparent bg-white shadow-sm hover:border-gray-200";

  // Monitora valores para cálculo em tempo real
  const quantidade = useWatch({ control, name: `itens.${index}.quantidade` }) || 0;
  const valorUnitario = useWatch({ control, name: `itens.${index}.valor_unitario` }) || 0;
  
  const valorTotalItem = (Number(quantidade) * Number(valorUnitario));

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const itemNumber = index + 1;

  return (
    <div className="group relative bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 overflow-visible">
      
      {/* Indicador lateral sutil */}
      <div className="absolute left-0 top-4 bottom-4 w-1 bg-gray-100 rounded-r-full group-hover:bg-[#e30613] transition-colors duration-300" />

      <div className="p-4 pl-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Coluna Esquerda: Informações de Texto (Expandidas) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
            
            {/* Cabeçalho do Item dentro da coluna de texto */}
            <div className="flex items-center gap-3 mb-1">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-50 text-xs font-bold text-gray-500 border border-gray-100 shadow-sm">
                    {itemNumber}
                </span>
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Descrição & Detalhes</span>
            </div>

            {/* Campo Descrição - Estilo Clean */}
            <div className="relative group/input">
                <div className="absolute left-3 top-2.5 text-gray-400 group-focus-within/input:text-[#e30613] transition-colors">
                    <AlignLeft size={16} />
                </div>
                <AutoResizeTextarea 
                  placeholder="Descrição do Serviço/Produto..."
                  {...register(`itens.${index}.descricao`)} 
                  disabled={isDisabled} 
                  className={cn("pl-9 bg-gray-50/50 border-gray-100 focus:bg-white min-h-[50px]", focusStyle)} 
                />
            </div>

            {/* Campo Detalhes - Estilo Clean */}
            <div className="relative group/input">
                <div className="absolute left-3 top-2.5 text-gray-400 group-focus-within/input:text-[#e30613] transition-colors">
                    <Package size={16} />
                </div>
                <AutoResizeTextarea 
                  placeholder="Detalhes Técnicos / Unidade (Opcional)"
                  {...register(`itens.${index}.tipo_unidade`)} 
                  disabled={isDisabled} 
                  className={cn("pl-9 bg-gray-50/50 border-gray-100 focus:bg-white text-gray-600 text-sm", focusStyle)} 
                />
            </div>
        </div>

        {/* Separador Vertical (apenas desktop) */}
        <div className="hidden lg:block w-px bg-gray-100 absolute top-4 bottom-4 left-[58%]" />

        {/* Coluna Direita: Logística e Financeiro (Compacta) */}
        <div className="lg:col-span-5 flex flex-col gap-4 bg-gray-50/30 p-4 rounded-xl border border-dashed border-gray-200 lg:border-none lg:bg-transparent lg:p-0">
            
            <div className="flex justify-between items-center lg:hidden mb-2">
                 <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Logística & Valores</span>
                 <Button type="button" variant="ghost" size="sm" onClick={remove} className="h-6 text-red-500 hover:bg-red-50">Excluir Item</Button>
            </div>

             {/* Botão de Excluir (Desktop - Flutuante no topo direito) */}
             <div className="hidden lg:block absolute top-2 right-2">
                 <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 text-gray-300 hover:text-red-600 hover:bg-red-50 transition-colors rounded-full" 
                    onClick={remove} 
                    disabled={isDisabled}
                    title="Remover item"
                >
                    <TrashIcon size={14} />
                </Button>
            </div>

            {/* Linha 1: Data e Uniforme */}
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">Data</label>
                    <div className="relative">
                        <CalendarIcon className="absolute left-2.5 top-2 h-3.5 w-3.5 text-gray-400" />
                        <Input 
                            type="date" 
                            {...register(`itens.${index}.data`)} 
                            className={cn("pl-8 bg-white h-8 text-xs border-gray-200 shadow-sm", focusStyle)} 
                            disabled={isDisabled} 
                        />
                    </div>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1">Uniforme</label>
                    <Controller
                        control={control}
                        name={`itens.${index}.uniforme_id`}
                        render={({ field: controllerField }) => (
                        <Popover 
                            open={openUniformePicker} 
                            onOpenChange={setOpenUniformePicker}
                        >
                            <PopoverTrigger asChild>
                            <Button 
                                variant="outline" 
                                className={cn("w-full justify-between font-normal border-gray-200 shadow-sm text-xs bg-white h-8 px-2", focusStyle)} 
                                disabled={isDisabled}
                            >
                                <div className="flex items-center truncate">
                                    <ShirtIcon className="mr-2 h-3.5 w-3.5 text-gray-400" />
                                    <span className="truncate">
                                        {allUniformes.find(u => u.id === controllerField.value)?.nome || "Padrão"}
                                    </span>
                                </div>
                                <ChevronsUpDownIcon className="ml-1 h-3 w-3 opacity-30 shrink-0" />
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[180px] p-0 bg-white" align="end">
                            <Command>
                                <CommandInput placeholder="Buscar..." className="h-8 text-xs" />
                                <CommandList>
                                <CommandEmpty>Não encontrado.</CommandEmpty>
                                <CommandGroup>
                                    <CommandItem onSelect={() => { controllerField.onChange(null); setOpenUniformePicker(false); }} className="cursor-pointer italic text-gray-500 text-xs">
                                        Nenhum / Padrão
                                    </CommandItem>
                                    {allUniformes.map(u => (
                                    <CommandItem key={u.id} value={u.nome} onSelect={() => { controllerField.onChange(u.id); setOpenUniformePicker(false); }} className="text-xs">
                                        <CheckIcon className={cn("mr-2 h-3 w-3", controllerField.value === u.id ? "opacity-100 text-[#e30613]" : "opacity-0")} /> 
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
            </div>

            {/* Linha 2: Financeiro (Destaque) */}
            <div className="grid grid-cols-12 gap-3 mt-1 bg-gradient-to-br from-gray-50 to-white p-3 rounded-lg border border-gray-100 shadow-sm">
                
                {/* Qtd */}
                <div className="col-span-3 space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block text-center">Qtd</label>
                    <Input 
                        type="number" 
                        {...register(`itens.${index}.quantidade`, { valueAsNumber: true })} 
                        className={cn("bg-white h-8 font-semibold text-center border-gray-200 text-sm", focusStyle)} 
                        disabled={isDisabled} 
                    />
                </div>

                {/* Unitário */}
                <div className="col-span-4 space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block text-center">Unitário</label>
                    <Controller
                        name={`itens.${index}.valor_unitario`}
                        control={control}
                        render={({ field: { onChange, value } }) => (
                        <MaskedInput 
                            mask={Number} 
                            thousandsSeparator="." 
                            radix="," 
                            scale={2} 
                            padFractionalZeros={true} 
                            prefix="R$ " 
                            unmask={true} 
                            value={String(value ?? '')} 
                            onAccept={onChange} 
                            className={cn("bg-white h-8 font-medium text-right text-gray-700 border-gray-200 text-xs", focusStyle)} 
                            disabled={isDisabled} 
                            placeholder="0,00"
                        />
                        )}
                    />
                </div>

                {/* Total Item */}
                <div className="col-span-5 space-y-1 relative">
                    <label className="flex items-center justify-end gap-1 text-[9px] font-bold text-[#e30613] uppercase tracking-wider">
                        <Calculator size={9} /> Total
                    </label>
                    <Input 
                        readOnly
                        value={formatCurrency(valorTotalItem)}
                        className="bg-red-50/50 h-8 font-bold text-right text-[#e30613] border-red-100 focus-visible:ring-0 cursor-default text-xs"
                        tabIndex={-1} 
                    />
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

// --- Componente Principal ---
interface OrcamentoItensListProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  itemFields: FieldArrayWithId<EventoFormData, "itens", "id">[];
  appendItem: UseFieldArrayAppend<EventoFormData, "itens">;
  removeItem: UseFieldArrayRemove;
  isDisabled: boolean;
  allUniformes: UniformeInterface[];
  openUniformePickers: Record<string, boolean>;
  setOpenUniformePickers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}

const OrcamentoItensList = ({
  control,
  register,
  itemFields,
  appendItem,
  removeItem,
  isDisabled,
  allUniformes,
  openUniformePickers,
  setOpenUniformePickers
}: OrcamentoItensListProps) => {

  return (
    <section className="space-y-6 p-4">
      {/* Header da Seção */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white border border-gray-100 rounded-xl shadow-sm">
                <Package className="w-5 h-5 text-[#e30613]" />
            </div>
            <div>
                <h3 className="text-lg font-bold text-gray-800 leading-tight">Itens do Orçamento</h3>
                <p className="text-xs text-gray-500">Discrimine os serviços e custos.</p>
            </div>
            <Badge variant="secondary" className="ml-2 bg-gray-100 text-gray-600 hover:bg-gray-200 border-none">
               {itemFields.length}
            </Badge>
        </div>

        <Button 
          type="button" 
          onClick={() => appendItem({ 
            data: '', 
            descricao: '', 
            tipo_unidade: '', 
            quantidade: 1, 
            valor_unitario: null, 
            uniforme_id: null 
          })} 
          className="bg-white border border-gray-200 text-gray-700 hover:border-[#e30613] hover:text-[#e30613] hover:bg-white shadow-sm transition-all"
          disabled={isDisabled}
        >
          <PlusIcon className="w-4 h-4 mr-2" /> 
          Adicionar Item
        </Button>
      </div>
      
      {/* Lista */}
      <div className="space-y-4">
        {itemFields.map((field, index) => {
           const itemKey = `item-${index}`;
           return (
            <OrcamentoItemRow
                key={field.id}
                index={index}
                field={field}
                control={control}
                register={register}
                remove={() => removeItem(index)}
                isDisabled={isDisabled}
                allUniformes={allUniformes}
                openUniformePicker={!!openUniformePickers[itemKey]}
                setOpenUniformePicker={(isOpen) => setOpenUniformePickers(prev => ({ ...prev, [itemKey]: isOpen }))}
            />
           );
        })}

        {/* Empty State */}
        {itemFields.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 border border-dashed border-gray-200 rounded-xl bg-gray-50/30 text-center">
                <div className="p-3 bg-white rounded-full shadow-sm mb-3">
                    <Package className="h-6 w-6 text-gray-300" />
                </div>
                <h3 className="text-sm font-medium text-gray-900">Lista de itens vazia</h3>
                <p className="text-xs text-gray-500 max-w-[250px] mt-1 mb-4">
                    Adicione serviços, cachês ou materiais para compor o valor total do evento.
                </p>
                <Button 
                    type="button" 
                    variant="ghost"
                    size="sm"
                    onClick={() => appendItem({ 
                        data: '', descricao: '', tipo_unidade: '', quantidade: 1, valor_unitario: null, uniforme_id: null 
                    })} 
                    className="text-[#e30613] bg-red-50 hover:bg-red-100 hover:text-[#e30613]"
                    disabled={isDisabled}
                >
                    Adicionar Primeiro Item
                </Button>
            </div>
        )}
      </div>
    </section>
  );
};

export default OrcamentoItensList;