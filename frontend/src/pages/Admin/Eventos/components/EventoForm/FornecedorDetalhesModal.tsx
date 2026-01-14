import React, { useEffect } from 'react';
import {
    XIcon,
    PackageIcon,
    DollarSignIcon,
    CalendarIcon,
    TrashIcon,
    PlusCircleIcon
} from 'lucide-react';

import {
    type Control,
    type UseFormRegister,
    type FieldErrors,
    useFieldArray,
    Controller
} from 'react-hook-form';

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MaskedInput } from '@/components/ui/MaskedInput';
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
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
    isOpen,
    onClose,
    supplierIndex,
    supplierName,
    control,
    register,
    errors
}) => {
    // Field Array para os itens DESTE fornecedor específico
    const {
        fields: itemFields,
        append: appendItem,
        remove: removeItem,
    } = useFieldArray({
        control,
        name: `fornecedores.${supplierIndex}.itens_entrega` as const,
    });

    // 1. Fechar com tecla ESC
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    // 2. Bloquear Scroll do Body quando aberto
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    if (!isOpen) return null;

    const focusStyle = 'focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none';

    return (
        // OVERLAY (Fundo Escuro)
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">

            {/* CONTAINER DO MODAL (Borda Branca) */}
            {/* AQUI VOCÊ CONTROLA A LARGURA: w-full max-w-7xl */}
            <div
                className="relative bg-white w-full max-w-7xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100"
                role="dialog"
                aria-modal="true"
            >

                {/* HEADER */}
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white border border-gray-200 text-[#e30613] rounded-xl flex items-center justify-center shadow-sm">
                            <PackageIcon size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-800 leading-tight">Gerenciar Entregas e Pagamento</h2>
                            <p className="text-sm text-gray-500">
                                Fornecedor: <span className="font-semibold text-gray-700">{supplierName || 'Não identificado'}</span>
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors"
                    >
                        <XIcon size={20} />
                    </button>
                </div>

                {/* BODY - LAYOUT DIVIDIDO */}
                <div className="flex flex-1 overflow-hidden flex-col md:flex-row">

                    {/* LADO ESQUERDO: ITENS DE ENTREGA (Flex-1 para ocupar o espaço restante) */}
                    <div className="flex-1 flex flex-col bg-slate-50/50 border-r border-gray-200 min-h-0">
                        {/* Toolbar da Lista */}
                        <div className="px-6 py-3 border-b bg-white flex justify-between items-center shadow-sm z-10 shrink-0">
                            <h3 className="text-sm font-bold text-gray-600 uppercase tracking-wide flex items-center gap-2">
                                Lista de Itens ({itemFields.length})
                            </h3>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => appendItem({ nome_produto: '', data_hora_entrega: '', entregue: false })}
                                className="text-[#e30613] border-[#e30613]/30 hover:bg-[#e30613]/10 h-8 text-xs font-semibold"
                            >
                                <PlusCircleIcon className="w-3.5 h-3.5 mr-2" />
                                ADICIONAR ITEM
                            </Button>
                        </div>

                        {/* Área de Scroll dos Itens */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
                            {itemFields.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-60">
                                    <PackageIcon size={48} strokeWidth={1} className="mb-3" />
                                    <p className="font-medium">Nenhum item de entrega cadastrado.</p>
                                    <p className="text-sm">Clique em adicionar para começar.</p>
                                </div>
                            ) : (
                                itemFields.map((item, idx) => (
                                    <div key={item.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:border-red-200 hover:shadow-md transition-all group">
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">

                                            {/* Campo: Nome Produto */}
                                            <div className="md:col-span-5">
                                                <Label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Descrição do Produto</Label>
                                                <Input
                                                    label={null} {...register(`fornecedores.${supplierIndex}.itens_entrega.${idx}.nome_produto`)}
                                                    placeholder="Ex: 500un Copos Personalizados"
                                                    className={cn("bg-gray-50/50 h-9 text-sm", focusStyle)} />
                                            </div>

                                            {/* Campo: Data */}
                                            <div className="md:col-span-4">
                                                <Label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Prev. Entrega</Label>
                                                <Input
                                                    label={null} type="datetime-local"
                                                    {...register(`fornecedores.${supplierIndex}.itens_entrega.${idx}.data_hora_entrega`)}
                                                    className={cn("bg-gray-50/50 h-9 text-sm", focusStyle)} />
                                            </div>

                                            {/* Campo: Checkbox */}
                                            <div className="md:col-span-2 flex items-center justify-center h-full pt-4">
                                                <Controller
                                                    control={control}
                                                    name={`fornecedores.${supplierIndex}.itens_entrega.${idx}.entregue`}
                                                    render={({ field }) => {
                                                        // Criamos um ID único para vincular a label ao input
                                                        const checkboxId = `chk-${supplierIndex}-${idx}`;

                                                        return (
                                                            <div className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-gray-50 transition-colors">
                                                                <Checkbox
                                                                    id={checkboxId} // ID único
                                                                    checked={field.value}
                                                                    onCheckedChange={field.onChange} // Apenas este evento controla o estado
                                                                    className="data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]"
                                                                />
                                                                {/* A Label usa htmlFor para clicar no texto e marcar o checkbox nativamente */}
                                                                <Label
                                                                    htmlFor={checkboxId}
                                                                    className={cn(
                                                                        "text-xs font-bold select-none cursor-pointer", // cursor-pointer é essencial aqui
                                                                        field.value ? "text-green-600" : "text-gray-400"
                                                                    )}
                                                                >
                                                                    {field.value ? 'ENTREGUE' : 'PENDENTE'}
                                                                </Label>
                                                            </div>
                                                        );
                                                    }}
                                                />
                                            </div>

                                            {/* Botão Remover */}
                                            <div className="md:col-span-1 flex justify-end pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(idx)}
                                                    className="text-gray-300 hover:text-red-600 transition-colors p-1"
                                                    title="Remover item"
                                                >
                                                    <TrashIcon size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* LADO DIREITO: DADOS FINANCEIROS (Largura Fixa) */}
                    <div className="w-full md:w-[380px] lg:w-[420px] flex-shrink-0 bg-white flex flex-col h-full shadow-[-4px_0_20px_-5px_rgba(0,0,0,0.05)] z-20">
                        <div className="p-5 border-b bg-white">
                            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                                <DollarSignIcon className="text-[#e30613]" size={20} />
                                Financeiro
                            </h3>
                            <p className="text-xs text-gray-500 mt-1">Dados de faturamento e fluxo de caixa.</p>
                        </div>

                        <div className="p-6 space-y-8 flex-1 overflow-y-auto bg-white">

                            {/* Card Informativo */}
                            <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
                                <p className="text-sm text-blue-800 leading-relaxed">
                                    <span className="font-bold">Nota:</span> O valor inserido aqui será contabilizado no custo total do evento e impactará o cálculo de lucro final.
                                </p>
                            </div>

                            <div className="space-y-6">
                                {/* Input Valor */}
                                <div>
                                    <Label className="text-gray-700 font-bold mb-2 block">Valor Total Acordado (Custo)</Label>
                                    <div className="relative group">
                                        <Controller
                                            name={`fornecedores.${supplierIndex}.valor`}
                                            control={control}
                                            render={({ field: { onChange, onBlur, value, ref } }) => (
                                                <MaskedInput
                                                    label=''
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
                                                    className={cn("text-2xl font-bold py-7 pl-4 text-gray-800 border-gray-300 group-hover:border-[#e30613] transition-colors", focusStyle)}
                                                    placeholder="0,00"
                                                />
                                            )}
                                        />
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-gray-100 text-gray-500 px-2 py-1 rounded text-xs font-bold pointer-events-none">
                                            BRL
                                        </div>
                                    </div>
                                    {errors.fornecedores?.[supplierIndex]?.valor && (
                                        <p className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
                                            {errors.fornecedores[supplierIndex]?.valor?.message}
                                        </p>
                                    )}
                                </div>

                                <Separator className="bg-gray-100" />

                                {/* Input Data */}
                                <div>
                                    <Label className="text-gray-700 font-bold mb-2 block">Previsão de Pagamento</Label>
                                    <div className="relative">
                                        <Input
                                            label={null} type="date"
                                            {...register(`fornecedores.${supplierIndex}.data_previsao_pagamento`)}
                                            className={cn("py-6 border-gray-300", focusStyle)} />
                                        <CalendarIcon className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                                    </div>
                                    <p className="text-[11px] text-gray-400 mt-2">Esta data será usada no relatório de fluxo de caixa futuro.</p>

                                    {errors.fornecedores?.[supplierIndex]?.data_previsao_pagamento && (
                                        <p className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
                                            {errors.fornecedores[supplierIndex]?.data_previsao_pagamento?.message}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Footer do Lado Direito */}
                        <div className="p-5 border-t border-gray-100 bg-gray-50 mt-auto">
                            <Button
                                onClick={onClose}
                                className="w-full h-11 bg-gray-900 text-white hover:bg-gray-800 shadow-lg shadow-gray-200 rounded-xl font-bold tracking-wide"
                            >
                                CONCLUIR EDIÇÃO
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};