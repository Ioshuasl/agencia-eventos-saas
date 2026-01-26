import React, { useEffect } from 'react';
import {
    X, Package, DollarSign, Calendar, Trash2, Plus, 
    FileText, CheckSquare, Truck, ArrowRight
} from 'lucide-react';
import {
    type Control,
    type UseFormRegister,
    type FieldErrors,
    useFieldArray,
    Controller
} from 'react-hook-form';

import { Button } from "@/components/ui/Button";
import { MaskedInput } from '@/components/ui/MaskedInput';
import { cn } from '@/lib/utils';
import { type EventoFormData } from '@/schemas/EventoSchema';

interface FornecedorDetalhesModalProps {
    isOpen: boolean;
    onClose: () => void;
    supplierIndex: number;
    supplierName: string;
    control: Control<EventoFormData>;
    register: UseFormRegister<EventoFormData>;
    errors: FieldErrors<EventoFormData>;
}

export const FornecedorDetalhesModal: React.FC<FornecedorDetalhesModalProps> = ({
    isOpen, onClose, supplierIndex, supplierName, control, register, errors
}) => {
    const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
        control,
        name: `fornecedores.${supplierIndex}.itens_entrega` as const,
    });

    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        if (isOpen) window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-7xl h-[100dvh] sm:h-[90vh] sm:rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
                
                {/* HEADER */}
                <div className="px-4 sm:px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3 sm:gap-4">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-red-50 text-[#e30613] border border-red-100 flex items-center justify-center shadow-sm shrink-0">
                            <Truck size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight">Gestão de Entregas</h2>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fornecedor:</span>
                                <span className="text-sm font-bold text-[#e30613]">{supplierName || 'Não identificado'}</span>
                            </div>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-[#e30613] hover:bg-red-50 rounded-full transition-all">
                        <X size={20} />
                    </button>
                </div>

                {/* BODY (Split Layout) */}
                <div className="flex flex-col lg:flex-row flex-1 overflow-hidden bg-slate-50">
                    
                    {/* ESQUERDA: LISTA DE ITENS */}
                    <div className="flex-1 flex flex-col min-h-0 bg-white lg:bg-slate-50 border-r border-gray-200">
                        {/* Toolbar */}
                        <div className="px-4 sm:px-6 py-3 border-b border-gray-100 bg-white/95 backdrop-blur z-10 sticky top-0 flex justify-between items-center">
                            <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                <Package size={14} /> Itens ({itemFields.length})
                            </h3>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => appendItem({ nome_produto: '', data_hora_entrega: '', entregue: false })}
                                className="text-[#e30613] hover:bg-red-50 hover:text-[#c40510] h-8 text-xs font-bold uppercase tracking-wide"
                            >
                                <Plus size={14} className="mr-1.5" /> Adicionar
                            </Button>
                        </div>

                        {/* Lista Scrollável */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 custom-scrollbar">
                            {itemFields.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60 min-h-[200px]">
                                    <Package size={48} className="mb-3 opacity-50" />
                                    <p className="font-medium text-sm">Nenhum item de entrega.</p>
                                </div>
                            ) : (
                                itemFields.map((item, idx) => (
                                    <div key={item.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:border-[#e30613]/30 transition-all group">
                                        <div className="flex flex-col sm:flex-row gap-4 items-start">
                                            {/* Descrição */}
                                            <div className="flex-1 w-full">
                                                <label className="text-[9px] font-black text-gray-400 uppercase mb-1 block">Produto / Serviço</label>
                                                <input
                                                    {...register(`fornecedores.${supplierIndex}.itens_entrega.${idx}.nome_produto`)}
                                                    placeholder="Ex: 500un Copos Personalizados"
                                                    className="w-full h-9 bg-gray-50 border border-gray-200 rounded-lg px-3 text-sm font-medium focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all"
                                                />
                                            </div>

                                            {/* Data/Hora */}
                                            <div className="w-full sm:w-48">
                                                <label className="text-[9px] font-black text-gray-400 uppercase mb-1 block">Prev. Entrega</label>
                                                <input
                                                    type="datetime-local"
                                                    {...register(`fornecedores.${supplierIndex}.itens_entrega.${idx}.data_hora_entrega`)}
                                                    className="w-full h-9 bg-gray-50 border border-gray-200 rounded-lg px-3 text-xs font-medium focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all"
                                                />
                                            </div>

                                            {/* Checkbox Entregue */}
                                            <div className="pt-5">
                                                <Controller
                                                    control={control}
                                                    name={`fornecedores.${supplierIndex}.itens_entrega.${idx}.entregue`}
                                                    render={({ field }) => (
                                                        <label className="flex items-center gap-2 cursor-pointer select-none group/chk px-2 py-1 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all">
                                                            <div className={cn(
                                                                "w-5 h-5 rounded border flex items-center justify-center transition-all",
                                                                field.value ? "bg-green-500 border-green-500 text-white" : "border-gray-300 bg-white"
                                                            )}>
                                                                {field.value && <CheckSquare size={12} />}
                                                            </div>
                                                            <span className={cn(
                                                                "text-xs font-bold uppercase",
                                                                field.value ? "text-green-600" : "text-gray-400"
                                                            )}>
                                                                {field.value ? 'Entregue' : 'Pendente'}
                                                            </span>
                                                            <input 
                                                                type="checkbox" 
                                                                checked={field.value} 
                                                                onChange={field.onChange} 
                                                                className="hidden" 
                                                            />
                                                        </label>
                                                    )}
                                                />
                                            </div>

                                            {/* Delete */}
                                            <div className="pt-5">
                                                <button type="button" onClick={() => removeItem(idx)} className="text-gray-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Obs Footer */}
                        <div className="p-4 bg-white border-t border-gray-200 shrink-0">
                             <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1">
                                <FileText size={12} /> Observações Gerais
                            </label>
                            <textarea
                                {...register(`fornecedores.${supplierIndex}.observacao`)}
                                placeholder="Instruções de entrega, contato do motorista, etc..."
                                className="w-full min-h-[80px] rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all resize-none"
                            />
                        </div>
                    </div>

                    {/* DIREITA: DADOS FINANCEIROS */}
                    <div className="w-full lg:w-[380px] bg-white border-t lg:border-t-0 lg:border-l border-gray-100 flex flex-col shadow-[-4px_0_20px_-5px_rgba(0,0,0,0.05)] z-20 shrink-0">
                        <div className="p-5 border-b border-gray-100">
                            <h3 className="font-bold text-gray-900 flex items-center gap-2 text-base">
                                <DollarSign className="text-[#e30613]" size={18} />
                                Dados Financeiros
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">Valores e previsão de pagamento.</p>
                        </div>

                        <div className="p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
                            
                            {/* Valor Total */}
                            <div className="bg-[#e30613]/5 rounded-xl p-4 border border-[#e30613]/10">
                                <label className="text-xs font-bold text-[#e30613] uppercase mb-1 block">Custo Total</label>
                                <div className="relative group">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#e30613] font-bold text-lg">R$</span>
                                    <Controller
                                        name={`fornecedores.${supplierIndex}.valor`}
                                        control={control}
                                        render={({ field: { onChange, onBlur, value, ref } }) => (
                                            <MaskedInput
                                                mask={Number}
                                                thousandsSeparator="."
                                                radix=","
                                                scale={2}
                                                padFractionalZeros={true}
                                                unmask={true}
                                                value={String(value ?? '')}
                                                onAccept={(val) => onChange(val)}
                                                onBlur={onBlur}
                                                ref={ref}
                                                className="w-full pl-10 pr-4 py-3 bg-white border border-red-100 rounded-lg text-2xl font-black text-gray-900 focus:ring-2 focus:ring-[#e30613]/20 focus:border-[#e30613] outline-none transition-all"
                                                placeholder="0,00"
                                            />
                                        )}
                                    />
                                </div>
                                {errors.fornecedores?.[supplierIndex]?.valor && (
                                    <p className="mt-1 text-xs text-red-600 font-medium">{errors.fornecedores[supplierIndex]?.valor?.message}</p>
                                )}
                            </div>

                            {/* Data Pagamento */}
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-1.5 block">Previsão de Pagamento</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        {...register(`fornecedores.${supplierIndex}.data_previsao_pagamento`)}
                                        className="w-full h-11 pl-3 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] outline-none transition-all" 
                                    />
                                    <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                                </div>
                                {errors.fornecedores?.[supplierIndex]?.data_previsao_pagamento && (
                                    <p className="mt-1 text-xs text-red-600">{errors.fornecedores[supplierIndex]?.data_previsao_pagamento?.message}</p>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-5 border-t border-gray-100 bg-gray-50 mt-auto">
                            <button 
                                type="button"
                                onClick={onClose} 
                                className="w-full py-3 bg-[#1a1a1a] text-white hover:bg-black shadow-lg shadow-gray-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2"
                            >
                                Salvar e Fechar <ArrowRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};