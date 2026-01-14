import { useMemo, useState } from 'react';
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
  TrashIcon,
  PackageIcon,
  UsersIcon,
  Settings2Icon,
  TruckIcon,
  DollarSignIcon
} from 'lucide-react';

import { type EventoFormData } from '@/schemas/EventoSchema';
import { type FornecedorInterface } from '@/types/Fornecedor/FornecedorInterface';
import { type ModalState } from '../EventoForm';
import CastingFornecedorModal from './CastingFornecedorModal';
import { FornecedorDetalhesModal } from './FornecedorDetalhesModal';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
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

// Removi o import do Card, pois vamos criar o nosso próprio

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

  const [isCastingOpen, setIsCastingOpen] = useState(false);
  const [editingSupplierIndex, setEditingSupplierIndex] = useState<number | null>(null);

  const focusStyle = 'focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none';

  const fornecedoresValues = watch('fornecedores');
  const existingFornecedorIds = useMemo(() => {
    if (!fornecedoresValues) return [];
    return fornecedoresValues
      .map(f => Number(f.fornecedor_id))
      .filter(id => id > 0);
  }, [fornecedoresValues]);
  
  const handleCastingConfirm = (selectedIds: number[]) => {
    selectedIds.forEach(id => {
      appendFornecedor({
        fornecedor_id: id,
        valor: null,
        data_previsao_pagamento: null,
        itens_entrega: [] 
      });
    });
  };

  const getSupplierName = (index: number) => {
    const id = fornecedoresValues?.[index]?.fornecedor_id;
    const fornecedor = allFornecedores.find(f => f.id === id);
    return fornecedor?.nome || 'Novo Fornecedor';
  }
  
  return (
    <section className="p-6 bg-white rounded-lg shadow-md min-h-[500px] flex flex-col">
      {/* HEADER DA TAB */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div>
            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <TruckIcon className="text-[#e30613]" size={24} />
                Gestão de Fornecedores
            </h3>
            <p className="text-sm text-gray-500 mt-1">Gerencie parceiros, entregas e fluxo financeiro do evento.</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
            <Button
                type="button"
                variant="outline"
                onClick={() => setIsCastingOpen(true)}
                className="border-[#e30613] text-[#e30613] hover:bg-red-50"
            >
                <UsersIcon className="w-4 h-4 mr-2" />
                Selecionar Fornecedore(s)
            </Button>
        </div>
      </div>

      {/* LISTA DE CARDS CUSTOMIZADOS */}
      <div className="flex-1 space-y-4">
          {fornecedorFields.length === 0 ? (
               <div className="border-2 border-dashed border-gray-200 rounded-2xl p-16 flex flex-col items-center justify-center text-gray-400 bg-gray-50/50">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                        <TruckIcon size={32} className="opacity-20 text-gray-900" />
                    </div>
                    <p className="font-medium text-lg">Nenhum fornecedor vinculado</p>
                    <p className="text-sm opacity-70">Adicione parceiros para gerenciar custos e entregas.</p>
               </div>
          ) : (
            fornecedorFields.map((field, index) => {
                const watchedFornecedorId = watch(`fornecedores.${index}.fornecedor_id`);
                const fornecedorSelecionado = allFornecedores.find(f => f.id === watchedFornecedorId);
                const qtdItens = watch(`fornecedores.${index}.itens_entrega`)?.length || 0;
                const valorAtual = watch(`fornecedores.${index}.valor`);

                return (
                    // === INÍCIO DO CARD CUSTOMIZADO ===
                    <div 
                        key={field.id} 
                        className={cn(
                            "group relative flex flex-col md:flex-row items-start md:items-center gap-5 p-5",
                            "rounded-xl bg-white border border-gray-200 shadow-sm",
                            "transition-all duration-200 ease-in-out",
                            "hover:shadow-md hover:border-red-200", // Efeito Hover
                            "border-l-4 border-l-[#e30613]" // Marca visual lateral
                        )}
                    >
                        
                        {/* 1. SELEÇÃO DO FORNECEDOR */}
                        <div className="flex-1 w-full md:w-auto min-w-[250px]">
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 block">
                                Parceiro / Fornecedor
                            </label>
                            <Controller
                                control={control}
                                name={`fornecedores.${index}.fornecedor_id`}
                                render={({ field: controllerField }) => (
                                    <Popover
                                        open={!!openFornecedorPickers[field.id]}
                                        onOpenChange={isOpen => setOpenFornecedorPickers(prev => ({ ...prev, [field.id]: isOpen }))}
                                    >
                                        <PopoverTrigger asChild>
                                            <Button
                                                variant="outline"
                                                role="combobox"
                                                className={cn(
                                                    "w-full justify-between h-10 px-3 bg-gray-50/50 border-gray-200 text-gray-700 font-medium",
                                                    "hover:bg-white hover:border-[#e30613]/50",
                                                    focusStyle
                                                )}
                                            >
                                                {fornecedorSelecionado ? (
                                                    <span className="truncate">{fornecedorSelecionado.nome}</span>
                                                ) : (
                                                    <span className="text-gray-400 font-normal">Selecione...</span>
                                                )}
                                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-40" />
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[300px] p-0 bg-white" align="start">
                                            <Command>
                                                <CommandInput placeholder="Buscar fornecedor..." />
                                                <CommandList>
                                                    <CommandEmpty>
                                                        <div className="p-4 text-center">
                                                            <p className="text-sm text-gray-500 mb-2">Não encontrado.</p>
                                                            <Button 
                                                                variant="link" 
                                                                className="text-[#e30613] h-auto p-0"
                                                                onClick={() => setFornecedorModal({ isOpen: true, data: null })}
                                                            >
                                                                Cadastrar Novo
                                                            </Button>
                                                        </div>
                                                    </CommandEmpty>
                                                    <CommandGroup>
                                                        {allFornecedores.map(fornecedor => (
                                                            <CommandItem
                                                                key={fornecedor.id}
                                                                value={fornecedor.nome}
                                                                onSelect={() => {
                                                                    controllerField.onChange(fornecedor.id);
                                                                    setOpenFornecedorPickers(prev => ({ ...prev, [field.id]: false }));
                                                                }}
                                                            >
                                                                <CheckIcon className={cn("mr-2 h-4 w-4", controllerField.value === fornecedor.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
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
                        </div>

                        {/* 2. INFO CARDS (Resumo) */}
                        <div className="flex items-center gap-6 px-2 w-full md:w-auto">
                            <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Entregas</span>
                                <div className="flex items-center gap-2 text-gray-700 font-semibold bg-gray-50 px-2 py-1 rounded-md border border-gray-100">
                                    <PackageIcon size={14} className="text-blue-500" />
                                    <span>{qtdItens}</span>
                                </div>
                            </div>

                            <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Custo</span>
                                <div className="flex items-center gap-2 text-gray-700 font-semibold bg-gray-50 px-2 py-1 rounded-md border border-gray-100">
                                    <DollarSignIcon size={14} className="text-green-600" />
                                    <span>{valorAtual ? `R$ ${valorAtual}` : '-'}</span>
                                </div>
                            </div>
                        </div>

                        {/* 3. AÇÕES */}
                        <div className="flex items-center gap-3 w-full md:w-auto md:ml-auto pt-2 md:pt-0 border-t md:border-t-0 border-gray-100 mt-2 md:mt-0 justify-end">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setEditingSupplierIndex(index)}
                                disabled={!watchedFornecedorId}
                                className="text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                                <Settings2Icon className="w-4 h-4 mr-2" />
                            </Button>
                            
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeFornecedor(index)}
                                className="text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                                <TrashIcon size={18} />
                            </Button>
                        </div>
                    </div>
                    // === FIM DO CARD CUSTOMIZADO ===
                );
            })
          )}
      </div>

      <CastingFornecedorModal 
         isOpen={isCastingOpen}
         onClose={() => setIsCastingOpen(false)}
         allFornecedores={allFornecedores}
         existingFornecedorIds={existingFornecedorIds}
         onConfirm={handleCastingConfirm}
      />

      {editingSupplierIndex !== null && (
          <FornecedorDetalhesModal 
            isOpen={editingSupplierIndex !== null}
            onClose={() => setEditingSupplierIndex(null)}
            supplierIndex={editingSupplierIndex}
            supplierName={getSupplierName(editingSupplierIndex)}
            control={control}
            register={register}
            errors={errors}
          />
      )}
    </section>
  );
};

export default FornecedoresTab;