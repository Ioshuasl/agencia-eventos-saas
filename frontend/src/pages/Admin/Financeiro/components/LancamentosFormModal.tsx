import { useEffect, useState, useMemo } from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
    X, CheckCircle2, ArrowUpRight, ArrowDownRight,
    Calendar, Clock, Tag, Repeat, Layers, CalendarClock,
    ChevronsUpDown, Plus, Check, Search,
    ArrowRight
} from 'lucide-react';

import { type LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import { type CategoriaFinanceiraInterface } from '@/types/Financeiro/CategoriaFinanceiraInterface';
import { createLancamentoSchema, type CreateLancamentoFormData } from '@/schemas/LancamentoFinanceiroSchema';
import { createLancamento, updateLancamento } from '@/api/Financeiro/lancamentoFinanceiroService';
import { getCategoriasFinanceiras } from '@/api/Financeiro/categoriaFinanceiraService';

import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '@/enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';
import { UnidadeTempoEnum } from '@/enum/UnidadeTempoEnum';

import { MaskedInput } from '@/components/ui/MaskedInput';
import { cn } from "@/lib/utils";

// Componentes Shadcn
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

import CategoriaFinanceiraQuickModal from './CategoriaFinanceiraQuickModal';
import { EntidadeSelectionModal } from './EntidadeSelectionModal';
import { EventoSelectionModal } from './EventoSelectionModal';
import type { EventoListItem } from '@/api/Evento/eventoService';

const UX_MODE: string = 'HYBRID';

interface ListaEntidade {
    id: number;
    nome: string;
}

interface LancamentosFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    lancamentoToEdit: LancamentoFinanceiroInterface | null;
    clientesList?: ListaEntidade[];
    promotorasList?: ListaEntidade[];
    fornecedoresList?: ListaEntidade[];
    // eventosList?: ListaEntidade[]; // ❌ REMOVIDO: O modal agora busca sozinho
    defaultEventoId?: number;
}

interface ClassificacaoOption {
    value: string;
    label: string;
    type: 'TIPO_ENTIDADE' | 'CATEGORIA_FINANCEIRA';
    originalValue: CategoriaEntidadeEnum | number;
}

const formatarDataParaInput = (dateString: string | null | undefined): string => {
    if (!dateString) return '';
    try {
        const iso = new Date(dateString).toISOString();
        return iso.split('T')[0];
    } catch (e) { return ''; }
};

const defaultFormValues: CreateLancamentoFormData = {
    descricao: '',
    valor: 0,
    tipo: LancamentoTipoEnum.Pagar,
    status: LancamentoStatusEnum.Pendente,
    data_vencimento: '',
    data_liquidacao: null,
    categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos,
    entidade_id: null,
    categoria_financeira_id: null,
    evento_id: null,
    recorrencia: {
        ativar: false,
        intervalo: 1,
        unidade: UnidadeTempoEnum.MESES,
        ocorrencias: 12
    }
};

const LancamentosFormModal = ({
    isOpen,
    onClose,
    onSuccess,
    lancamentoToEdit,
    clientesList = [],
    promotorasList = [],
    fornecedoresList = [],
    // eventosList removido
    defaultEventoId
}: LancamentosFormModalProps) => {

    const [apiError, setApiError] = useState<string | null>(null);
    const [categoriasFinanceiras, setCategoriasFinanceiras] = useState<CategoriaFinanceiraInterface[]>([]);

    const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
    const [comboboxOpen, setComboboxOpen] = useState(false);
    const [isEntidadeModalOpen, setIsEntidadeModalOpen] = useState(false);
    const [isEventoModalOpen, setIsEventoModalOpen] = useState(false);

    // ✅ NOVO: Estado para mostrar o nome do evento selecionado
    const [selectedEventLabel, setSelectedEventLabel] = useState<string>("");

    const isEditing = !!lancamentoToEdit;
    
    const labelStyle = "block text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider";
    const inputStyle = "w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-[#e30613] outline-none transition-all font-medium placeholder:text-slate-300";
    const inputErrorStyle = "border-red-300 focus:ring-red-200";

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        reset,
        watch,
        control,
        setValue,
        getValues,
        trigger
    } = useForm<CreateLancamentoFormData>({
        resolver: zodResolver(createLancamentoSchema),
        defaultValues: defaultFormValues,
    });

    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (isEntidadeModalOpen) setIsEntidadeModalOpen(false);
                else if (isEventoModalOpen) setIsEventoModalOpen(false);
                else if (isQuickModalOpen) setIsQuickModalOpen(false);
                else onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEsc);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEsc);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose, isEntidadeModalOpen, isQuickModalOpen, isEventoModalOpen]);

    const watchedCatEntidade = watch('categoria_entidade');
    const watchedEntidadeId = watch('entidade_id');
    const watchedCatFinanceiraId = watch('categoria_financeira_id');
    const watchedTipo = watch('tipo');
    const isRecorrente = watch('recorrencia.ativar');
    const watchedEventoId = watch('evento_id');

    // --- Lógica Inteligente de Status ---
    const statusOptions = useMemo(() => {
        if (watchedTipo === LancamentoTipoEnum.Receber) {
            return [
                { value: LancamentoStatusEnum.Pendente, label: 'Pendente' },
                { value: LancamentoStatusEnum.Recebido, label: 'Recebido / Liquidado' },
                { value: LancamentoStatusEnum.Cancelado, label: 'Cancelado' },
            ];
        } else {
            return [
                { value: LancamentoStatusEnum.Pendente, label: 'Pendente' },
                { value: LancamentoStatusEnum.Pago, label: 'Pago / Liquidado' },
                { value: LancamentoStatusEnum.Cancelado, label: 'Cancelado' },
            ];
        }
    }, [watchedTipo]);

    useEffect(() => {
        const currentStatus = getValues('status');
        if (watchedTipo === LancamentoTipoEnum.Receber && currentStatus === LancamentoStatusEnum.Pago) {
            setValue('status', LancamentoStatusEnum.Recebido);
        } 
        else if (watchedTipo === LancamentoTipoEnum.Pagar && currentStatus === LancamentoStatusEnum.Recebido) {
            setValue('status', LancamentoStatusEnum.Pago);
        }
    }, [watchedTipo, setValue, getValues]);

    const classificacaoOptions = useMemo(() => {
        if (UX_MODE !== 'HYBRID') return [];
        const options: ClassificacaoOption[] = [];
        options.push({ value: CategoriaEntidadeEnum.Cliente, label: 'Vincular a um Cliente', type: 'TIPO_ENTIDADE', originalValue: CategoriaEntidadeEnum.Cliente });
        options.push({ value: CategoriaEntidadeEnum.Fornecedor, label: 'Vincular a um Fornecedor', type: 'TIPO_ENTIDADE', originalValue: CategoriaEntidadeEnum.Fornecedor });
        options.push({ value: CategoriaEntidadeEnum.Promotora, label: 'Vincular a uma Promotora', type: 'TIPO_ENTIDADE', originalValue: CategoriaEntidadeEnum.Promotora });
        categoriasFinanceiras.forEach(cat => {
            options.push({ value: `CAT-${cat.id}`, label: cat.nome, type: 'CATEGORIA_FINANCEIRA', originalValue: cat.id });
        });
        return options;
    }, [categoriasFinanceiras]);

    const currentHybridValue = useMemo(() => {
        if (watchedCatEntidade === CategoriaEntidadeEnum.OutrosLancamentos && watchedCatFinanceiraId) return `CAT-${watchedCatFinanceiraId}`;
        if (watchedCatEntidade !== CategoriaEntidadeEnum.OutrosLancamentos) return watchedCatEntidade;
        return null;
    }, [watchedCatEntidade, watchedCatFinanceiraId]);

    const hybridEntidadeOptions = useMemo(() => {
        let list: ListaEntidade[] = [];
        switch (watchedCatEntidade) {
            case CategoriaEntidadeEnum.Cliente: list = clientesList; break;
            case CategoriaEntidadeEnum.Fornecedor: list = fornecedoresList; break;
            case CategoriaEntidadeEnum.Promotora: list = promotorasList; break;
        }
        return list.map(item => ({ value: item.id.toString(), label: item.nome }));
    }, [watchedCatEntidade, clientesList, fornecedoresList, promotorasList]);

    const handleHybridSelect = (option: ClassificacaoOption) => {
        if (option.type === 'TIPO_ENTIDADE') {
            setValue('categoria_entidade', option.originalValue as CategoriaEntidadeEnum);
            setValue('categoria_financeira_id', null);
            setValue('entidade_id', null);
            setTimeout(() => setIsEntidadeModalOpen(true), 150); 
        } else {
            setValue('categoria_entidade', CategoriaEntidadeEnum.OutrosLancamentos);
            setValue('categoria_financeira_id', option.originalValue as number);
            setValue('entidade_id', null);
        }
        setComboboxOpen(false);
        trigger(['categoria_entidade', 'categoria_financeira_id']);
    };

    const handleEntidadeSelected = (id: number) => {
        setValue('entidade_id', id);
        trigger('entidade_id');
        setIsEntidadeModalOpen(false);
    };

    // ✅ Handler Atualizado: Recebe o objeto completo
    const handleEventoSelected = (evento: EventoListItem) => {
        setValue('evento_id', evento.id);
        setSelectedEventLabel(`${evento.codigo || 'S/COD'} - ${evento.cliente.nome_fantasia}`);
        setIsEventoModalOpen(false);
    };

    const fetchCategorias = async () => {
        try {
            const data = await getCategoriasFinanceiras(true);
            setCategoriasFinanceiras(data);
        } catch (error) { console.error(error); }
    };

    useEffect(() => { if (isOpen) fetchCategorias(); }, [isOpen]);

    const handleCategoriaCreated = (novaCategoria: { id: number, nome: string }) => {
        fetchCategorias().then(() => {
            setValue('categoria_entidade', CategoriaEntidadeEnum.OutrosLancamentos);
            setValue('categoria_financeira_id', novaCategoria.id);
            setValue('entidade_id', null);
        });
        setIsQuickModalOpen(false);
    };

    // SETUP DE EDIÇÃO OU CRIAÇÃO
    useEffect(() => {
        if (isOpen) {
            if (isEditing && lancamentoToEdit) {
                // Preenche dados do formulário
                const formData: CreateLancamentoFormData = {
                    descricao: lancamentoToEdit.descricao,
                    valor: Number(lancamentoToEdit.valor) || 0,
                    tipo: lancamentoToEdit.tipo,
                    status: lancamentoToEdit.status,
                    data_vencimento: formatarDataParaInput(lancamentoToEdit.data_vencimento),
                    data_liquidacao: lancamentoToEdit.data_liquidacao ? formatarDataParaInput(lancamentoToEdit.data_liquidacao) : null,
                    categoria_entidade: lancamentoToEdit.categoria_entidade,
                    entidade_id: lancamentoToEdit.entidade_id ? Number(lancamentoToEdit.entidade_id) : null,
                    categoria_financeira_id: lancamentoToEdit.categoria_financeira_id ? Number(lancamentoToEdit.categoria_financeira_id) : null,
                    evento_id: lancamentoToEdit.evento_id
                        ? Number(lancamentoToEdit.evento_id)
                        : (lancamentoToEdit.evento_id ? Number(lancamentoToEdit.evento_id) : null), // Fallback
                    recorrencia: { ativar: false, intervalo: 1, unidade: UnidadeTempoEnum.MESES, ocorrencias: 12 }
                };
                reset(formData);

                // ✅ Tenta montar o label do evento a partir do objeto 'evento' aninhado (se existir)
                // O LancamentoFinanceiroInterface do frontend precisa ter o campo 'evento?' para isso funcionar bem,
                // ou usamos 'any' temporariamente se a interface não estiver atualizada.
                const evt = (lancamentoToEdit as any).evento;
                if (evt && evt.codigo) {
                     setSelectedEventLabel(`${evt.codigo}`);
                } else if (lancamentoToEdit.evento_id) {
                     setSelectedEventLabel(`Evento ID: ${lancamentoToEdit.evento_id}`);
                } else {
                     setSelectedEventLabel("");
                }

            } else { 
                // Modo Criação
                reset({ ...defaultFormValues, evento_id: defaultEventoId });
                if (defaultEventoId) setSelectedEventLabel(`Evento ID: ${defaultEventoId}`);
                else setSelectedEventLabel("");
            }
        }
    }, [isOpen, isEditing, lancamentoToEdit, reset, defaultEventoId]);

    const onSubmit: SubmitHandler<CreateLancamentoFormData> = async (data) => {
        setApiError(null);
        try {
            if (data.categoria_entidade !== CategoriaEntidadeEnum.OutrosLancamentos && !data.entidade_id) {
                toast.warning('Atenção', { description: `Selecione um ${data.categoria_entidade} válido.` });
                return;
            }
            if (data.categoria_entidade === CategoriaEntidadeEnum.OutrosLancamentos && !data.categoria_financeira_id) {
                toast.warning('Atenção', { description: "Selecione uma categoria financeira." });
                return;
            }
            const payload = { ...data, data_liquidacao: data.data_liquidacao || null, evento_id: data.evento_id || null } as any;
            if (defaultEventoId && !payload.evento_id) payload.evento_id = defaultEventoId;
            if (payload.categoria_entidade === CategoriaEntidadeEnum.OutrosLancamentos) payload.entidade_id = null;
            else payload.categoria_financeira_id = null;
            if (!data.recorrencia?.ativar) delete payload.recorrencia;

            if (isEditing && lancamentoToEdit) {
                await updateLancamento(lancamentoToEdit.id, payload);
                toast.success('Sucesso', { description: 'Lançamento atualizado!' });
            } else {
                await createLancamento(payload);
                if (data.recorrencia?.ativar) toast.success('Sucesso', { description: `Recorrência criada com ${data.recorrencia.ocorrencias} lançamentos!` });
                else toast.success('Sucesso', { description: 'Lançamento criado!' });
            }
            onSuccess(); onClose();
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Erro ao salvar.';
            setApiError(msg);
            toast.error('Erro', { description: msg });
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-end bg-slate-900/40 backdrop-blur-sm">
            <div className="w-full max-w-xl h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                
                {/* HEADER */}
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">{isEditing ? 'Editar Lançamento' : 'Novo Lançamento'}</h3>
                        <p className="text-sm text-slate-500">Gestão de fluxo de caixa.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                        <X size={24} />
                    </button>
                </div>

                {/* FORM BODY */}
                <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/30 custom-scrollbar">
                    
                    {/* TIPO */}
                    <div>
                        <label className={labelStyle}>Tipo de Fluxo *</label>
                        <div className="flex p-1 bg-slate-200 rounded-xl w-full">
                            <button type="button" onClick={() => setValue('tipo', LancamentoTipoEnum.Receber)} className={cn("flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all", watchedTipo === LancamentoTipoEnum.Receber ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}>
                                <ArrowUpRight size={18} strokeWidth={2.5} /> A Receber
                            </button>
                            <button type="button" onClick={() => setValue('tipo', LancamentoTipoEnum.Pagar)} className={cn("flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all", watchedTipo === LancamentoTipoEnum.Pagar ? "bg-white text-rose-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}>
                                <ArrowDownRight size={18} strokeWidth={2.5} /> A Pagar
                            </button>
                        </div>
                    </div>

                    <div className="space-y-5">
                        {/* DESCRIÇÃO */}
                        <div>
                            <label className={labelStyle}>Descrição do Lançamento *</label>
                            <Input id="descricao" placeholder="Ex: Aluguel Escritório ou Venda Evento X" {...register('descricao')} error={errors.descricao?.message} className={cn(inputStyle, errors.descricao && inputErrorStyle)} autoFocus />
                        </div>

                        {/* VALOR E DATA */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={cn(labelStyle, "flex items-center gap-1")}>Valor (R$) *</label>
                                <Controller control={control} name="valor" render={({ field: { onChange, onBlur, value, ref } }) => (
                                    <MaskedInput mask={Number} thousandsSeparator="." radix="," scale={2} padFractionalZeros={true} prefix="R$ " unmask={true} onAccept={(_, mask: any) => onChange(Number(mask.unmaskedValue))} value={String(value || '')} onBlur={onBlur} ref={ref} error={errors.valor?.message} className={cn(inputStyle, "font-bold text-lg", errors.valor && inputErrorStyle)} placeholder="0,00" />
                                )} />
                            </div>
                            <div>
                                <label className={cn(labelStyle, "flex items-center gap-1", watchedTipo === LancamentoTipoEnum.Pagar ? "text-rose-500/80" : "text-emerald-500/80")}><Clock size={12} /> Data Vencimento *</label>
                                <input type="date" {...register('data_vencimento')} className={cn(inputStyle, errors.data_vencimento && inputErrorStyle)} />
                                {errors.data_vencimento && <span className="text-xs text-red-500 mt-1">{errors.data_vencimento.message}</span>}
                            </div>
                        </div>

                        {/* CATEGORIA E STATUS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className={cn(labelStyle, "flex items-center gap-1 mb-0")}><Tag size={12} /> Categoria / Entidade *</label>
                                    <button type="button" onClick={() => setIsQuickModalOpen(true)} className="text-[10px] font-bold text-indigo-600 flex items-center gap-1 hover:underline uppercase tracking-wide"><Plus size={10} /> Nova</button>
                                </div>
                                
                                <div className="flex flex-col gap-2">
                                    <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                                        <PopoverTrigger asChild>
                                            <button type="button" className={cn("flex w-full items-center justify-between", inputStyle, "text-left h-[46px] truncate", !currentHybridValue && "text-slate-400")}>
                                                <span className="truncate">{currentHybridValue ? classificacaoOptions.find(o => o.value === currentHybridValue)?.label : "Selecione..."}</span>
                                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[300px] p-0 bg-white z-[100]" align="start">
                                            <Command>
                                                <CommandInput placeholder="Buscar classificação..." />
                                                <CommandEmpty>Nenhuma categoria.</CommandEmpty>
                                                <CommandList className="max-h-[300px]">
                                                    <CommandGroup heading="Vincular a Entidades">
                                                        {classificacaoOptions.filter(o => o.type === 'TIPO_ENTIDADE').map((option) => (
                                                            <CommandItem key={option.value} value={option.label} onSelect={() => handleHybridSelect(option)} className="cursor-pointer font-medium text-blue-700 bg-blue-50/50 mb-1">
                                                                <ArrowRight className="mr-2 h-4 w-4" /> {option.label}
                                                                {currentHybridValue === option.value && <Check className="ml-auto h-4 w-4" />}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                    <CommandSeparator />
                                                    <CommandGroup heading="Categorias">
                                                        {classificacaoOptions.filter(o => o.type === 'CATEGORIA_FINANCEIRA').map((option) => (
                                                            <CommandItem key={option.value} value={option.label} onSelect={() => handleHybridSelect(option)} className="cursor-pointer">
                                                                <Tag className="mr-2 h-4 w-4 text-slate-400" /> {option.label}
                                                                {currentHybridValue === option.value && <Check className="ml-auto h-4 w-4" />}
                                                            </CommandItem>
                                                        ))}
                                                    </CommandGroup>
                                                </CommandList>
                                            </Command>
                                        </PopoverContent>
                                    </Popover>
                                    
                                    {watchedCatEntidade !== CategoriaEntidadeEnum.OutrosLancamentos && (
                                        <div className="animate-in fade-in slide-in-from-top-2">
                                            <div 
                                                onClick={() => setIsEntidadeModalOpen(true)}
                                                className={cn(
                                                    inputStyle, 
                                                    "cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/20 flex items-center justify-between text-left h-[42px] transition-colors group"
                                                )}
                                            >
                                                <span className={!watchedEntidadeId ? "text-slate-400 font-normal" : "font-medium text-slate-700"}>
                                                    {watchedEntidadeId
                                                        ? hybridEntidadeOptions.find(o => o.value === watchedEntidadeId?.toString())?.label 
                                                        : `Clique para selecionar ${watchedCatEntidade}...`}
                                                </span>
                                                <Search className="h-4 w-4 text-slate-300 group-hover:text-indigo-500" />
                                            </div>
                                            {errors.entidade_id && <p className="mt-1 text-xs text-red-500">Selecione uma opção válida.</p>}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className={cn(labelStyle, "flex items-center gap-1")}><CheckCircle2 size={12} /> Status</label>
                                <select {...register('status')} className={inputStyle}>
                                    {statusOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* RECORRÊNCIA */}
                        {!isEditing && (
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={cn("p-2 rounded-lg", isRecorrente ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400")}><Repeat size={18} /></div>
                                        <div><h4 className="text-sm font-bold text-slate-800">Repetir Lançamento?</h4><p className="text-[10px] text-slate-400 font-bold uppercase">Parcelamentos ou Custos Fixos</p></div>
                                    </div>
                                    <Controller control={control} name="recorrencia.ativar" render={({ field: { value, onChange } }) => (
                                        <button type="button" onClick={() => onChange(!value)} className={cn("relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none", value ? 'bg-indigo-600' : 'bg-slate-200')}>
                                            <span className={cn("inline-block h-4 w-4 transform rounded-full bg-white transition-transform", value ? 'translate-x-6' : 'translate-x-1')} />
                                        </button>
                                    )} />
                                </div>
                                {isRecorrente && (
                                    <div className="space-y-4 pt-4 border-t border-slate-50 animate-in fade-in slide-in-from-top-2">
                                        <div className="flex items-center gap-2 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100"><Layers size={16} className="text-indigo-600" /><p className="text-xs text-indigo-700">O sistema irá gerar lançamentos futuros automaticamente.</p></div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div><label className={labelStyle}>Repetir a cada</label><div className="flex gap-2"><input type="number" min={1} {...register('recorrencia.intervalo', { valueAsNumber: true })} className={cn(inputStyle, "w-20 text-center px-1")} /><select {...register('recorrencia.unidade')} className={inputStyle}>{Object.values(UnidadeTempoEnum).map(u => <option key={u} value={u} className="capitalize">{u}</option>)}</select></div></div>
                                            <div><label className={labelStyle}>Ocorrências (Parcelas)</label><input type="number" min={2} {...register('recorrencia.ocorrencias', { valueAsNumber: true })} className={inputStyle} /></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* EXTRAS */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div><label className={cn(labelStyle, "flex items-center gap-1")}><Calendar size={12} /> Data Pagamento (Opcional)</label><input type="date" {...register('data_liquidacao', { setValueAs: v => v || null })} className={inputStyle} /></div>
                            
                            {/* SELEÇÃO DE EVENTO ATUALIZADA */}
                            <div>
                                <label className={cn(labelStyle, "flex items-center gap-1")}><CalendarClock size={12} /> Vincular Evento</label>
                                <div 
                                    onClick={() => setIsEventoModalOpen(true)}
                                    className={cn(
                                        inputStyle, 
                                        "cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/20 flex items-center justify-between text-left h-[42px] transition-colors group"
                                    )}
                                >
                                    <span className={!watchedEventoId ? "text-slate-400 font-normal" : "font-medium text-slate-700"}>
                                        {/* ✅ Agora usa o estado local para mostrar o nome, não a lista de props */}
                                        {watchedEventoId && selectedEventLabel
                                            ? selectedEventLabel
                                            : (watchedEventoId ? `Evento ID: ${watchedEventoId}` : "Nenhum evento vinculado")
                                        }
                                    </span>
                                    <Search className="h-4 w-4 text-slate-300 group-hover:text-indigo-500" />
                                </div>
                            </div>
                        </div>

                        {apiError && <p className="text-sm text-red-600 text-center font-medium bg-red-50 p-2 rounded-lg">{apiError}</p>}
                    </div>
                </form>

                <div className="px-8 py-6 border-t border-slate-100 bg-white flex items-center justify-end gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] shrink-0">
                    <button type="button" onClick={onClose} disabled={isSubmitting} className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-all">Cancelar</button>
                    <button type="submit" onClick={handleSubmit(onSubmit)} disabled={isSubmitting} className={cn("px-8 py-2.5 rounded-xl font-bold text-sm shadow-lg transition-all active:scale-95 flex items-center gap-2 text-white", watchedTipo === LancamentoTipoEnum.Receber ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20" : "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20", isSubmitting && "opacity-70 cursor-not-allowed")}>
                        <CheckCircle2 size={18} /> {isSubmitting ? 'Salvando...' : (isEditing ? 'Salvar Alterações' : 'Gerar Lançamento')}
                    </button>
                </div>
            </div>

            {/* MODALS AUXILIARES */}
            <EntidadeSelectionModal 
                isOpen={isEntidadeModalOpen}
                onClose={() => setIsEntidadeModalOpen(false)}
                title={`Selecionar ${watchedCatEntidade}`}
                options={hybridEntidadeOptions}
                onSelect={handleEntidadeSelected}
            />

            <EventoSelectionModal
                isOpen={isEventoModalOpen}
                onClose={() => setIsEventoModalOpen(false)}
                // ❌ options removido
                onSelect={handleEventoSelected}
            />

            <CategoriaFinanceiraQuickModal
                isOpen={isQuickModalOpen}
                onClose={() => setIsQuickModalOpen(false)}
                onSuccess={handleCategoriaCreated}
            />
        </div>
    );
};

const Input = ({ className, error, ...props }: any) => (
    <div className="relative">
        <input className={className} {...props} />
        {error && <span className="text-xs text-red-500 mt-1 ml-1">{error}</span>}
    </div>
);

export default LancamentosFormModal;