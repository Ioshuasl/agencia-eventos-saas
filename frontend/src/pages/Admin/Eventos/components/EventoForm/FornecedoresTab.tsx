import { useState, useMemo, useRef, useEffect } from 'react';
import {
  type Control,
  type UseFormRegister,
  type FieldErrors,
  type UseFormWatch,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  Controller,
} from 'react-hook-form';
import {
  Check, ChevronsUpDown, Trash2, Pencil, Package, 
  ChevronDown, Truck, DollarSign, Search, Box
} from 'lucide-react';

import { cn } from "@/lib/utils";
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type FornecedorInterface } from '@/types/Fornecedor/FornecedorInterface';
import { type ModalState } from '../EventoForm';

// Modais
import CastingFornecedorModal from './CastingFornecedorModal';
import { FornecedorDetalhesModal } from './FornecedorDetalhesModal';
import ConfirmModal from '@/components/ui/ConfirmModal';

// --- COMPONENTES UI INTERNOS ---

const CustomButton = ({ className, variant = 'primary', ...props }: any) => {
  const baseStyles = "inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none h-10 px-4 py-2";
  const variants = {
    primary: "bg-[#e30613] text-white hover:bg-[#c40510] shadow-sm",
    outline: "border border-gray-200 bg-white hover:bg-gray-100 text-gray-700",
    ghost: "hover:bg-gray-100 text-gray-600",
    danger: "text-red-600 bg-red-50 hover:bg-red-100",
  };
  // @ts-ignore
  return <button type="button" className={cn(baseStyles, variants[variant] || variants.primary, className)} {...props} />;
};

const SearchableSelect = ({ 
  options, value, onChange, placeholder = "Selecione...", emptyMessage = "Nada encontrado."
}: { 
  options: { value: number | string, label: string }[], 
  value: number | string | null | undefined, 
  onChange: (val: any) => void, placeholder?: string, emptyMessage?: string
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => opt.label.toLowerCase().includes(search.toLowerCase()));
  const selectedLabel = options.find(o => o.value === value)?.label;

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        onClick={() => { setIsOpen(!isOpen); setSearch(""); }}
        className="flex h-10 w-full items-center justify-between rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all"
      >
        <span className={cn("truncate", !selectedLabel && "text-gray-400")}>{selectedLabel || placeholder}</span>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </button>
      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm animate-in fade-in zoom-in-95 duration-100">
          <div className="sticky top-0 bg-white px-2 py-1.5 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                className="w-full rounded-md border-0 bg-gray-50 py-1.5 pl-8 pr-2 text-xs text-gray-900 focus:ring-0 placeholder:text-gray-400 outline-none"
                placeholder="Buscar..."
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-2 text-xs text-gray-500 italic text-center">{emptyMessage}</div>
            ) : (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className={cn("relative cursor-pointer select-none py-2 pl-3 pr-9 hover:bg-red-50 hover:text-[#e30613] transition-colors", value === option.value ? "bg-red-50 text-[#e30613] font-medium" : "text-gray-900")}
                  onClick={() => { onChange(option.value); setIsOpen(false); }}
                >
                  <span className="block truncate text-xs sm:text-sm">{option.label}</span>
                  {value === option.value && (
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#e30613]"><Check className="h-4 w-4" /></span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// --- COMPONENTE PRINCIPAL ---

interface FornecedoresTabProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>; // Adicionado
  errors: FieldErrors<EventoFormData>;       // Adicionado
  watch: UseFormWatch<EventoFormData>;
  fornecedorFields: FieldArrayWithId<EventoFormData, "fornecedores", "id">[];
  appendFornecedor: UseFieldArrayAppend<EventoFormData, "fornecedores">;
  removeFornecedor: UseFieldArrayRemove;
  allFornecedores: FornecedorInterface[];
  openFornecedorPickers?: any;
  setOpenFornecedorPickers?: any;
  setFornecedorModal: React.Dispatch<React.SetStateAction<ModalState<FornecedorInterface>>>;
}

const FornecedoresTab = ({
  control, 
  register, // Adicionado na desestruturação
  errors,   // Adicionado na desestruturação
  watch, 
  fornecedorFields, 
  appendFornecedor, 
  removeFornecedor, 
  allFornecedores, 
  setFornecedorModal
}: FornecedoresTabProps) => {

  const [isCastingOpen, setIsCastingOpen] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  
  // Confirmação de Exclusão
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; index: number | null }>({
    isOpen: false, index: null
  });

  // Modal de Detalhes (Itens)
  const [detalhesModalState, setDetalhesModalState] = useState<{ isOpen: boolean; index: number; name: string }>({
    isOpen: false, index: -1, name: ''
  });

  const fornecedoresFieldsValue = watch('fornecedores');
  const existingFornecedorIds = useMemo(() => {
    if (!fornecedoresFieldsValue) return [];
    return fornecedoresFieldsValue.map(f => Number(f.fornecedor_id)).filter(id => id > 0);
  }, [fornecedoresFieldsValue]);

  // Helper para nome na exclusão
  const fornecedorToDeleteName = useMemo(() => {
    if (deleteConfirmation.index === null) return null;
    const fId = fornecedoresFieldsValue?.[deleteConfirmation.index]?.fornecedor_id;
    const f = allFornecedores.find(item => item.id === fId);
    return f ? f.nome : "este fornecedor";
  }, [deleteConfirmation.index, fornecedoresFieldsValue, allFornecedores]);

  const handleCastingConfirm = (selectedIds: number[]) => {
    selectedIds.forEach(id => {
      appendFornecedor({ 
        fornecedor_id: id, 
        valor: null, 
        data_previsao_pagamento: null, 
        observacao: null, 
        itens_entrega: [] 
      });
    });
    if (selectedIds.length > 0) setExpandedIndex(fornecedorFields.length + selectedIds.length - 1);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmation.index !== null) {
      removeFornecedor(deleteConfirmation.index);
      setDeleteConfirmation({ isOpen: false, index: null });
    }
  };

  const toggleAccordion = (index: number) => {
    setExpandedIndex(prev => prev === index ? null : index);
  };

  const fornecedorOptions = useMemo(() => 
    allFornecedores.map(f => ({ value: f.id, label: f.nome })), 
  [allFornecedores]);

  return (
    <section className="space-y-6 animate-in fade-in duration-300">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <div>
           <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
             <div className="w-8 h-8 rounded-lg bg-red-50 text-[#e30613] flex items-center justify-center">
                <Truck size={18} />
             </div>
             Fornecedores & Entregas
           </h3>
           <p className="text-sm text-gray-500 mt-1 ml-10">Gerencie contratos, itens de entrega e pagamentos.</p>
        </div>
        <CustomButton
          onClick={() => setIsCastingOpen(true)}
          className="w-full sm:w-auto font-semibold shadow-red-100 shadow-lg"
        >
          <Truck className="w-4 h-4 mr-2" />
          Adicionar Fornecedor
        </CustomButton>
      </div>

      {/* LISTA */}
      <div className="space-y-4">
        {fornecedorFields.length === 0 ? (
           <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-200 hover:border-gray-300 transition-colors">
              <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8" />
              </div>
              <h4 className="text-gray-900 font-medium">Nenhum fornecedor vinculado</h4>
              <p className="text-gray-500 text-sm mt-1 mb-4">Adicione parceiros para gerenciar as entregas do evento.</p>
              <CustomButton variant="outline" onClick={() => setIsCastingOpen(true)} className="text-[#e30613] border-[#e30613]/20 hover:bg-red-50">
                Selecionar Fornecedor
              </CustomButton>
           </div>
        ) : (
          <div className="space-y-3">
            {fornecedorFields.map((field, index) => {
              const watchedFornecedorId = watch(`fornecedores.${index}.fornecedor_id`);
              const watchedItens = watch(`fornecedores.${index}.itens_entrega`) || [];
              const watchedValor = watch(`fornecedores.${index}.valor`);
              
              const fornecedorSelecionado = allFornecedores.find(f => f.id === watchedFornecedorId);
              const isOpen = expandedIndex === index;

              return (
                <div 
                    key={field.id} 
                    className={cn(
                        "bg-white border rounded-xl overflow-hidden transition-all duration-200",
                        isOpen ? "border-[#e30613]/30 shadow-md ring-1 ring-[#e30613]/10" : "border-gray-200 hover:border-gray-300"
                    )}
                >
                  
                  {/* HEADER CARD */}
                  <div 
                    onClick={() => toggleAccordion(index)}
                    className="px-5 py-4 cursor-pointer flex items-center gap-4 select-none hover:bg-gray-50/50 transition-colors"
                  >
                    <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold border shrink-0 transition-colors",
                        isOpen ? "bg-[#e30613] text-white border-[#e30613]" : "bg-slate-50 text-slate-500 border-slate-200"
                    )}>
                        <Truck size={18} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                            <h4 className={cn("text-sm font-bold truncate transition-colors", isOpen ? "text-[#e30613]" : "text-gray-900")}>
                                {fornecedorSelecionado ? fornecedorSelecionado.nome : "Selecione um fornecedor"}
                            </h4>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-gray-500">
                           <span className="flex items-center gap-1">
                              <Box size={12} /> 
                              {watchedItens.length} itens de entrega
                           </span>
                           {Number(watchedValor) > 0 && (
                               <span className="flex items-center gap-1 font-medium text-green-600">
                                  <DollarSign size={12} />
                                  {Number(watchedValor).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}
                               </span>
                           )}
                        </div>
                    </div>

                    <ChevronDown className={cn("h-5 w-5 text-gray-400 transition-transform duration-200", isOpen && "rotate-180 text-[#e30613]")} />
                  </div>

                  {/* BODY CARD */}
                  {isOpen && (
                    <div className="px-5 pb-5 pt-0 border-t border-gray-50 bg-gray-50/30 animate-in slide-in-from-top-2 duration-200">
                        
                        {/* Toolbar */}
                        <div className="flex flex-wrap justify-end gap-2 py-3 mb-2 border-b border-gray-100/50">
                            <CustomButton variant="ghost" className="h-8 text-xs text-gray-600 hover:text-[#e30613] px-3"
                                disabled={!watchedFornecedorId}
                                onClick={() => fornecedorSelecionado && setFornecedorModal({ isOpen: true, data: fornecedorSelecionado })}>
                                <Pencil size={14} className="mr-1.5" /> Editar Cadastro
                            </CustomButton>
                            
                            <CustomButton variant="ghost" className="h-8 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-3"
                                onClick={() => setDeleteConfirmation({ isOpen: true, index })}>
                                <Trash2 size={14} className="mr-1.5" /> Remover
                            </CustomButton>
                        </div>

                        {/* Formulário Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 mt-2">
                            
                            {/* Fornecedor Select */}
                            <div className="lg:col-span-6 space-y-1.5">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Fornecedor</label>
                                <Controller 
                                    control={control} 
                                    name={`fornecedores.${index}.fornecedor_id`}
                                    render={({ field }) => (
                                        <SearchableSelect 
                                            options={fornecedorOptions}
                                            value={field.value ?? null}
                                            onChange={field.onChange}
                                            placeholder="Busque o fornecedor..."
                                        />
                                    )} 
                                />
                            </div>

                            {/* Botão de Gestão (Principal Action) */}
                            <div className="lg:col-span-6 flex items-end">
                                <CustomButton
                                    variant="outline"
                                    className="w-full border-[#e30613] text-[#e30613] hover:bg-red-50 font-bold text-xs h-10"
                                    disabled={!watchedFornecedorId}
                                    onClick={() => setDetalhesModalState({ 
                                        isOpen: true, 
                                        index: index, 
                                        name: fornecedorSelecionado?.nome || 'Fornecedor' 
                                    })}
                                >
                                    <Package size={14} className="mr-2" />
                                    Gerenciar Entregas e Valores
                                </CustomButton>
                            </div>

                            {/* Campos Read-Only (Para visualização rápida sem abrir o modal) */}
                            <div className="lg:col-span-4 space-y-1.5 opacity-70 pointer-events-none">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-wide">Previsão Pagto</label>
                                <Controller 
                                    control={control} 
                                    name={`fornecedores.${index}.data_previsao_pagamento`}
                                    render={({ field }) => (
                                        <input 
                                            type="date" 
                                            tabIndex={-1}
                                            className="flex h-10 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
                                            value={field.value ? String(field.value).split('T')[0] : ''}
                                            readOnly
                                        />
                                    )} 
                                />
                            </div>
                        </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAIS */}
      <CastingFornecedorModal 
          isOpen={isCastingOpen}
          onClose={() => setIsCastingOpen(false)}
          allFornecedores={allFornecedores}
          existingFornecedorIds={existingFornecedorIds}
          onConfirm={handleCastingConfirm}
       />

       {detalhesModalState.isOpen && (
           <FornecedorDetalhesModal
               isOpen={detalhesModalState.isOpen}
               onClose={() => setDetalhesModalState(prev => ({ ...prev, isOpen: false }))}
               supplierIndex={detalhesModalState.index}
               supplierName={detalhesModalState.name}
               control={control}
               register={register} // Agora disponível
               errors={errors}     // Agora disponível
           />
       )}

      <ConfirmModal 
        isOpen={deleteConfirmation.isOpen}
        title="Remover Fornecedor"
        message={`Tem certeza que deseja remover ${fornecedorToDeleteName} deste evento? Todos os itens de entrega e dados financeiros vinculados serão perdidos.`}
        confirmLabel="Sim, remover"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmation({ isOpen: false, index: null })}
      />
    </section>
  );
};

export default FornecedoresTab;