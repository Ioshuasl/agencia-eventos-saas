import { useState, useMemo, useRef, useEffect } from 'react';
import {
  type Control,
  type UseFormRegister,
  type FieldErrors,
  type UseFormWatch,
  type FieldArrayWithId,
  type UseFieldArrayAppend,
  type UseFieldArrayRemove,
  type UseFormSetValue,
  Controller,
} from 'react-hook-form';
import {
  Check,
  ChevronsUpDown,
  Trash2,
  Pencil,
  FileText,
  ChevronDown,
  Calculator,
  Shirt,
  Users,
  CalendarDays,
  Search,
} from 'lucide-react';

import { cn } from "@/lib/utils";
import { type EventoFormData } from '@/schemas/EventoSchema';
import { type PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import { type ModalState } from '../EventoForm';
import { type EventoPromotoraDetalheInterface, type RespostaFormularioInterface } from '@/types/Evento/EventoInterface';
import { type UniformeInterface } from '@/types/Evento/UniformeInterface';

// Modais (Importados normalmente)
import RespostasFormularioModal from '@/pages/Admin/Formularios/components/RespostasFormularioModal';
import CastingPromotoraModal from './CastingPromotoraModal'; 
import PromotoraAgendaModal from './PromotoraAgendaModal';
import PromotoraHistoricoModal from './PromotoraHistoricoModal';
import ConfirmModal from '@/components/ui/ConfirmModal';

// --- COMPONENTES UI INTERNOS (Substituindo Shadcn) ---

// 1. Botão Customizado
const CustomButton = ({ className, variant = 'primary', ...props }: any) => {
  const baseStyles = "inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none h-10 px-4 py-2";
  const variants = {
    primary: "bg-[#e30613] text-white hover:bg-[#c40510] shadow-sm",
    outline: "border border-gray-200 bg-white hover:bg-gray-100 text-gray-700",
    ghost: "hover:bg-gray-100 text-gray-600",
    danger: "text-red-600 bg-red-50 hover:bg-red-100",
    link: "text-[#e30613] underline-offset-4 hover:underline",
  };
  // @ts-ignore
  return <button className={cn(baseStyles, variants[variant] || variants.primary, className)} {...props} />;
};

// 2. Badge Customizado
const CustomBadge = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", className)}>
    {children}
  </span>
);

// 3. Select com Busca (Substitui Command/Popover)
const SearchableSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder = "Selecione...",
  emptyMessage = "Nada encontrado."
}: { 
  options: { value: number | string, label: string }[], 
  value: number | string | null, 
  onChange: (val: any) => void,
  placeholder?: string,
  emptyMessage?: string
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Fecha ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => 
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const selectedLabel = options.find(o => o.value === value)?.label;

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        onClick={() => { setIsOpen(!isOpen); setSearch(""); }} // Limpa busca ao abrir
        className="flex h-10 w-full items-center justify-between rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all"
      >
        <span className={cn("truncate", !selectedLabel && "text-gray-400")}>
          {selectedLabel || placeholder}
        </span>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm animate-in fade-in zoom-in-95 duration-100">
          <div className="sticky top-0 bg-white px-2 py-1.5 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                className="w-full rounded-md border-0 bg-gray-50 py-1.5 pl-8 pr-2 text-xs text-gray-900 focus:ring-0 sm:leading-6 placeholder:text-gray-400"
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
                  className={cn(
                    "relative cursor-pointer select-none py-2 pl-3 pr-9 hover:bg-red-50 hover:text-[#e30613] transition-colors",
                    value === option.value ? "bg-red-50 text-[#e30613] font-medium" : "text-gray-900"
                  )}
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                >
                  <span className="block truncate text-xs sm:text-sm">{option.label}</span>
                  {value === option.value && (
                    <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-[#e30613]">
                      <Check className="h-4 w-4" />
                    </span>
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

interface StatusBadgeData {
  text: string;
  className: string;
}

const getStatusBadge = (status: string): StatusBadgeData => {
  switch (status) {
    case 'confirmado': return { text: 'Confirmado', className: 'bg-green-100 text-green-800 border-green-200' };
    case 'confirmacao pendente': return { text: 'Pendente', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
    case 'não confirmado': return { text: 'Não Confirmado', className: 'bg-red-100 text-red-800 border-red-200' };
    default: return { text: status, className: 'bg-gray-100 text-gray-800 border-gray-200' };
  }
};

interface PromotorasTabProps {
  control: Control<EventoFormData>;
  register: UseFormRegister<EventoFormData>;
  errors: FieldErrors<EventoFormData>;
  watch: UseFormWatch<EventoFormData>;
  setValue: UseFormSetValue<EventoFormData>;
  promotoraFields: FieldArrayWithId<EventoFormData, "promotoras", "id">[];
  appendPromotora: UseFieldArrayAppend<EventoFormData, "promotoras">;
  removePromotora: UseFieldArrayRemove;
  allPromotoras: PromotoraInterface[];
  allUniformes: UniformeInterface[];
  // Props antigas de modal que não precisamos mais gerenciar externamente se usarmos o interno
  // Mas mantendo compatibilidade com a assinatura
  openPromotoraPickers?: any;
  setOpenPromotoraPickers?: any;
  openUniformePickers?: any;
  setOpenUniformePickers?: any;
  setPromotoraModal: React.Dispatch<React.SetStateAction<ModalState<PromotoraInterface>>>;
  detalhesPromotoras?: EventoPromotoraDetalheInterface[];
}

const PromotorasTab = ({
  control,
  watch,
  setValue,
  promotoraFields,
  appendPromotora,
  removePromotora,
  allPromotoras,
  allUniformes,
  setPromotoraModal,
  detalhesPromotoras
}: PromotorasTabProps) => {

  // --- ESTADOS ---
  const [respostasModal, setRespostasModal] = useState<{ isOpen: boolean; data: RespostaFormularioInterface[] }>({ isOpen: false, data: [] });
  const [isCastingOpen, setIsCastingOpen] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null); // Controle manual do Accordion
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; index: number | null }>({
    isOpen: false,
    index: null
  });
  
  // Agenda Modal
  const [agendaModalState, setAgendaModalState] = useState<{
     isOpen: boolean;
     parentIndex: number;
     promotoraName: string;
     promotoraPhoto?: string;
  }>({ isOpen: false, parentIndex: -1, promotoraName: '' });

  // Histórico/Fechamento Modal
  const [historicoModalState, setHistoricoModalState] = useState<{
    isOpen: boolean;
    detalhe: EventoPromotoraDetalheInterface | null;
  }>({ isOpen: false, detalhe: null });

  // --- LÓGICA ---
  const promotorasFieldsValue = watch('promotoras'); 
  const existingPromotoraIds = useMemo(() => {
    if (!promotorasFieldsValue) return [];
    return promotorasFieldsValue
      .map(p => Number(p.promotora_id))
      .filter(id => id > 0);
  }, [promotorasFieldsValue]);

  const promotoraToDeleteName = useMemo(() => {
    if (deleteConfirmation.index === null) return null;
    const promotoraId = promotorasFieldsValue?.[deleteConfirmation.index]?.promotora_id;
    const promotora = allPromotoras.find(p => p.id === promotoraId);
    return promotora ? promotora.nome : "esta promotora";
  }, [deleteConfirmation.index, promotorasFieldsValue, allPromotoras]);

  const handleCastingConfirm = (selectedIds: number[]) => {
    selectedIds.forEach(id => {
      appendPromotora({ 
        promotora_id: id,
        data_pagamento: null,
        uniforme_id: null,
        diarias: [] 
      });
    });
    // Abre o último item adicionado automaticamente
    if (selectedIds.length > 0) {
        setExpandedIndex(promotoraFields.length + selectedIds.length - 1);
    }
  };

  const toggleAccordion = (index: number) => {
    setExpandedIndex(prev => prev === index ? null : index);
  };

  // Preparar opções para os Selects
  const promotoraOptions = useMemo(() => 
    allPromotoras.map(p => ({ value: p.id, label: p.nome })), 
  [allPromotoras]);

  const uniformeOptions = useMemo(() => [
    { value: 'padrao', label: 'Padrão do Evento' }, // Usaremos 'padrao' para representar null na UI
    ...allUniformes.map(u => ({ value: u.id, label: u.nome }))
  ], [allUniformes]);

  const handleConfirmDelete = () => {
    if (deleteConfirmation.index !== null) {
      removePromotora(deleteConfirmation.index);
      setDeleteConfirmation({ isOpen: false, index: null });
    }
  };

  return (
    <section className="space-y-6 animate-in fade-in duration-300">

      {/* 1. HEADER DA TAB */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <div>
           <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
             <div className="w-8 h-8 rounded-lg bg-red-50 text-[#e30613] flex items-center justify-center">
                <Users size={18} />
             </div>
             Equipe de Promotores
           </h3>
           <p className="text-sm text-gray-500 mt-1 ml-10">Gerencie alocação, uniformes e pagamentos.</p>
        </div>
        <CustomButton
          type="button"
          onClick={() => setIsCastingOpen(true)}
          className="w-full sm:w-auto font-semibold shadow-red-100 shadow-lg"
        >
          <Users className="w-4 h-4 mr-2" />
          Adicionar Promotoras
        </CustomButton>
      </div>

      {/* 2. LISTA DE CARDS */}
      <div className="space-y-4">
        {promotoraFields.length === 0 ? (
           <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-200 hover:border-gray-300 transition-colors">
              <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8" />
              </div>
              <h4 className="text-gray-900 font-medium">Nenhuma promotora na equipe</h4>
              <p className="text-gray-500 text-sm mt-1 mb-4">Adicione profissionais para começar a gerenciar.</p>
              <CustomButton variant="outline" onClick={() => setIsCastingOpen(true)} className="text-[#e30613] border-[#e30613]/20 hover:bg-red-50">
                Selecionar do Casting
              </CustomButton>
           </div>
        ) : (
          <div className="space-y-3">
            {promotoraFields.map((field, index) => {
              const watchedPromotoraId = watch(`promotoras.${index}.promotora_id`);
              const watchedUniformeId = watch(`promotoras.${index}.uniforme_id`);
              const numDiarias = watch(`promotoras.${index}.diarias`)?.length || 0;

              const promotoraSelecionada = allPromotoras.find(p => p.id === watchedPromotoraId);
              const detalhePromotora = detalhesPromotoras?.find(d => d.promotora_id === watchedPromotoraId);
              const statusBadgeData = detalhePromotora ? getStatusBadge(detalhePromotora.status_alocacao) : null;
              const uniformeSelecionado = allUniformes.find(u => u.id === watchedUniformeId);

              const isOpen = expandedIndex === index;

              return (
                <div 
                    key={field.id} 
                    className={cn(
                        "bg-white border rounded-xl overflow-hidden transition-all duration-200",
                        isOpen ? "border-[#e30613]/30 shadow-md ring-1 ring-[#e30613]/10" : "border-gray-200 hover:border-gray-300"
                    )}
                >
                  
                  {/* HEADER DO CARD (Clicável) */}
                  <div 
                    onClick={() => toggleAccordion(index)}
                    className="px-5 py-4 cursor-pointer flex items-center gap-4 select-none hover:bg-gray-50/50 transition-colors"
                  >
                    {/* Avatar */}
                    <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border shrink-0 transition-colors",
                        isOpen ? "bg-[#e30613] text-white border-[#e30613]" : "bg-slate-100 text-slate-500 border-slate-200"
                    )}>
                        {promotoraSelecionada?.nome.charAt(0) || '?'}
                    </div>
                    
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                            <h4 className={cn("text-sm font-bold truncate transition-colors", isOpen ? "text-[#e30613]" : "text-gray-900")}>
                                {promotoraSelecionada ? promotoraSelecionada.nome : "Selecione uma promotora"}
                            </h4>
                            {statusBadgeData && (
                                <CustomBadge className={cn("w-fit h-5", statusBadgeData.className)}>
                                {statusBadgeData.text}
                                </CustomBadge>
                            )}
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-gray-500">
                           {uniformeSelecionado && (
                               <span className="flex items-center gap-1 text-gray-700 font-medium">
                                 <Shirt size={12} className="text-[#e30613]" /> {uniformeSelecionado.nome}
                               </span>
                           )}
                           <span className="flex items-center gap-1">
                              <CalendarDays size={12} /> 
                              {numDiarias > 0 ? `${numDiarias} dias de escala` : 'Sem escala definida'}
                           </span>
                        </div>
                    </div>

                    {/* Seta */}
                    <ChevronDown className={cn("h-5 w-5 text-gray-400 transition-transform duration-200", isOpen && "rotate-180 text-[#e30613]")} />
                  </div>

                  {/* BODY DO CARD (Expandable) */}
                  {isOpen && (
                    <div className="px-5 pb-5 pt-0 border-t border-gray-50 bg-gray-50/30 animate-in slide-in-from-top-2 duration-200">
                        
                        {/* Toolbar de Ações */}
                        <div className="flex flex-wrap justify-end gap-2 py-3 mb-2 border-b border-gray-100/50">
                            <CustomButton variant="ghost" className="h-8 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-3"
                                disabled={!detalhePromotora || detalhePromotora.diarias.length === 0}
                                onClick={() => setHistoricoModalState({ isOpen: true, detalhe: detalhePromotora || null })}>
                                <Calculator size={14} className="mr-1.5" /> Fechamento
                            </CustomButton>
                            
                            <CustomButton variant="ghost" className="h-8 text-xs text-gray-600 hover:text-[#e30613] px-3"
                                disabled={!watchedPromotoraId}
                                onClick={() => promotoraSelecionada && setPromotoraModal({ isOpen: true, data: promotoraSelecionada })}>
                                <Pencil size={14} className="mr-1.5" /> Editar Dados
                            </CustomButton>
                            
                            <CustomButton variant="ghost" className="h-8 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-3"
                                onClick={() => setDeleteConfirmation({ isOpen: true, index })}>
                                <Trash2 size={14} className="mr-1.5" /> Remover
                            </CustomButton>
                        </div>

                        {/* Campos do Formulário */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 mt-4">
                            
                            {/* Promotora Select */}
                            <div className="lg:col-span-5 space-y-1.5">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Promotora</label>
                                <Controller 
                                    control={control} 
                                    name={`promotoras.${index}.promotora_id`}
                                    render={({ field }) => (
                                        <SearchableSelect 
                                            options={promotoraOptions}
                                            value={field.value ?? null}
                                            onChange={field.onChange}
                                            placeholder="Busque a promotora..."
                                        />
                                    )} 
                                />
                            </div>

                            {/* Uniforme Select */}
                            <div className="lg:col-span-3 space-y-1.5">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Uniforme</label>
                                <Controller 
                                    control={control} 
                                    name={`promotoras.${index}.uniforme_id`}
                                    render={({ field }) => (
                                        <SearchableSelect 
                                            options={uniformeOptions}
                                            value={field.value || 'padrao'}
                                            onChange={(val) => field.onChange(val === 'padrao' ? null : val)}
                                            placeholder="Selecione..."
                                        />
                                    )} 
                                />
                            </div>

                            {/* Data Pagamento */}
                            <div className="lg:col-span-2 space-y-1.5">
                                <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Prev. Pagto</label>
                                <Controller 
                                    control={control} 
                                    name={`promotoras.${index}.data_pagamento`}
                                    render={({ field }) => (
                                        <input 
                                            type="date" 
                                            className="flex h-10 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all"
                                            value={field.value ? String(field.value).split('T')[0] : ''}
                                            onChange={(e) => field.onChange(e.target.value ? `${e.target.value}T00:00:00.000Z` : null)} 
                                        />
                                    )} 
                                />
                            </div>
                            
                            {/* Botão Escala */}
                            <div className="lg:col-span-2 flex items-end">
                                <CustomButton
                                    type="button"
                                    variant="outline"
                                    className="w-full border-[#e30613] text-[#e30613] hover:bg-red-50 font-bold text-xs h-10"
                                    disabled={!watchedPromotoraId}
                                    onClick={() => setAgendaModalState({ isOpen: true, parentIndex: index, promotoraName: promotoraSelecionada?.nome || 'Promotora' })}
                                >
                                    <CalendarDays size={14} className="mr-2" />
                                    Escala ({numDiarias})
                                </CustomButton>
                            </div>
                        </div>

                        {/* Detalhes Read-Only */}
                        {detalhePromotora && (
                            <div className="mt-6 pt-4 border-t border-gray-200/60">
                                <div className="flex items-center gap-2 mb-3">
                                    <FileText size={14} className="text-gray-400" />
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Informações Cadastrais</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                    <div>
                                        <span className="block text-gray-400 font-bold text-[10px] uppercase mb-0.5">Chave PIX</span>
                                        <span className="text-gray-900 font-semibold text-xs break-all">{detalhePromotora.promotora.chave_pix || '-'}</span>
                                        <span className="text-gray-400 text-[10px] ml-1">({detalhePromotora.promotora.tipo_chave_pix || '-'})</span>
                                    </div>
                                    <div>
                                        <span className="block text-gray-400 font-bold text-[10px] uppercase mb-0.5">Telefone</span>
                                        <span className="text-gray-900 font-semibold text-xs">{detalhePromotora.promotora.telefone || '-'}</span>
                                    </div>
                                    <div>
                                        <span className="block text-gray-400 font-bold text-[10px] uppercase mb-0.5">Transporte</span>
                                        <div className="flex items-center gap-2">
                                            <span className={cn("w-2 h-2 rounded-full", detalhePromotora.promotora.possui_carro ? "bg-green-500" : "bg-orange-400")}></span>
                                            <span className="text-gray-900 font-semibold text-xs">{detalhePromotora.promotora.possui_carro ? "Veículo Próprio" : "Transporte Público/Outros"}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAIS EXTERNOS (Mantidos a lógica de invocação) */}
      {respostasModal.isOpen && (
        <RespostasFormularioModal 
            isOpen={respostasModal.isOpen} 
            onClose={() => setRespostasModal({ isOpen: false, data: [] })} 
            respostas={respostasModal.data} 
        />
      )}
      
      <CastingPromotoraModal 
          isOpen={isCastingOpen}
          onClose={() => setIsCastingOpen(false)}
          allPromotoras={allPromotoras}
          existingPromotoraIds={existingPromotoraIds}
          onConfirm={handleCastingConfirm}
       />

       {agendaModalState.isOpen && (
        <PromotoraAgendaModal 
           isOpen={agendaModalState.isOpen}
           onClose={() => setAgendaModalState(prev => ({ ...prev, isOpen: false }))}
           control={control}
           setValue={setValue}
           parentIndex={agendaModalState.parentIndex}
           promotoraName={agendaModalState.promotoraName}
           promotoraPhoto={agendaModalState.promotoraPhoto}
        />
      )}

      <PromotoraHistoricoModal 
        isOpen={historicoModalState.isOpen}
        onClose={() => setHistoricoModalState({ isOpen: false, detalhe: null })}
        detalhe={historicoModalState.detalhe}
        onViewRespostas={(respostas) => setRespostasModal({ isOpen: true, data: respostas })}
      />

      {/* 5. MODAL DE CONFIRMAÇÃO RENDERIZADO NO FINAL */}
      <ConfirmModal 
        isOpen={deleteConfirmation.isOpen}
        title="Remover Promotora do Evento"
        message={`Tem certeza que deseja remover ${promotoraToDeleteName}? Todas as configurações de escala e pagamentos deste evento para ela serão perdidas.`}
        confirmLabel="Sim, remover"
        cancelLabel="Cancelar"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmation({ isOpen: false, index: null })}
      />
    </section>
  );
};

export default PromotorasTab;