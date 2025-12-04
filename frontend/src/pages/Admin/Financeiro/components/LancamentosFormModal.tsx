import { useEffect, useState, useMemo } from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import {
    Check, ChevronsUpDown, Plus,
    User, Building2, Briefcase, Tag, ArrowRight,
    ArrowDownCircle, ArrowUpCircle, Repeat
} from 'lucide-react';

// Tipos, Schemas e Serviços
import { type LancamentoFinanceiroInterface } from '../../../../types/Financeiro/LancamentoFinanceiroInterface';
import { type CategoriaFinanceiraInterface } from '@/types/Financeiro/CategoriaFinanceiraInterface';
import { createLancamentoSchema, type CreateLancamentoFormData } from '../../../../schemas/LancamentoFinanceiroSchema';
import { createLancamento, updateLancamento } from '../../../../api/Financeiro/lancamentoFinanceiroService';
import { getCategoriasFinanceiras } from '@/api/Financeiro/categoriaFinanceiraService';

// Enums
import { LancamentoTipoEnum } from '../../../../enum/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../../../enum/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../../../enum/LancamentoStatusEnum';
import { UnidadeTempoEnum } from '../../../../enum/UnidadeTempoEnum';

// Componentes da UI
import { Input } from '../../../../components/ui/Input';
import { Button } from '../../../../components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { MaskedInput } from '@/components/ui/MaskedInput';
import { cn } from "@/lib/utils";
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from "@/components/ui/dialog";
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
import { Badge } from '@/components/ui/badge';
import CategoriaFinanceiraQuickModal from './CategoriaFinanceiraQuickModal';

// Configuração de Modo de UX (Mantido conforme original)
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
    eventosList?: ListaEntidade[];
}

interface UnifiedOption {
    value: string;
    label: string;
    originalId: number;
    type: 'CATEGORIA' | 'CLIENTE' | 'FORNECEDOR' | 'PROMOTORA';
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
    // Default da recorrência (desativado inicialmente)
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
    eventosList = []
}: LancamentosFormModalProps) => {

    const [apiError, setApiError] = useState<string | null>(null);
    const [categoriasFinanceiras, setCategoriasFinanceiras] = useState<CategoriaFinanceiraInterface[]>([]);

    // Estados de UI
    const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
    const [comboboxOpen, setComboboxOpen] = useState(false);
    const [entidadePopoverOpen, setEntidadePopoverOpen] = useState(false);

    const isEditing = !!lancamentoToEdit;
    const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        reset,
        watch,
        control,
        setValue,
        trigger
    } = useForm<CreateLancamentoFormData>({
        resolver: zodResolver(createLancamentoSchema),
        defaultValues: defaultFormValues,
    });

    const watchedCatEntidade = watch('categoria_entidade');
    const watchedEntidadeId = watch('entidade_id');
    const watchedCatFinanceiraId = watch('categoria_financeira_id');
    const watchedTipo = watch('tipo');
    
    // Monitora a recorrência para exibir/ocultar os campos extras
    const isRecorrente = watch('recorrencia.ativar');

    // --- Lógica Unificada e Híbrida ---
    const unifiedOptions = useMemo(() => {
        if (UX_MODE !== 'UNIFIED') return [];
        const options: UnifiedOption[] = [];
        categoriasFinanceiras.forEach(c => options.push({ value: `CAT-${c.id}`, label: c.nome, originalId: c.id, type: 'CATEGORIA' }));
        clientesList.forEach(c => options.push({ value: `CLI-${c.id}`, label: c.nome, originalId: c.id, type: 'CLIENTE' }));
        fornecedoresList.forEach(f => options.push({ value: `FOR-${f.id}`, label: f.nome, originalId: f.id, type: 'FORNECEDOR' }));
        promotorasList.forEach(p => options.push({ value: `PRO-${p.id}`, label: p.nome, originalId: p.id, type: 'PROMOTORA' }));
        return options;
    }, [categoriasFinanceiras, clientesList, fornecedoresList, promotorasList]);

    const currentUnifiedValue = useMemo(() => {
        if (watchedCatEntidade === CategoriaEntidadeEnum.OutrosLancamentos && watchedCatFinanceiraId) return `CAT-${watchedCatFinanceiraId}`;
        if (watchedCatEntidade === CategoriaEntidadeEnum.Cliente && watchedEntidadeId) return `CLI-${watchedEntidadeId}`;
        if (watchedCatEntidade === CategoriaEntidadeEnum.Fornecedor && watchedEntidadeId) return `FOR-${watchedEntidadeId}`;
        if (watchedCatEntidade === CategoriaEntidadeEnum.Promotora && watchedEntidadeId) return `PRO-${watchedEntidadeId}`;
        return null;
    }, [watchedCatEntidade, watchedEntidadeId, watchedCatFinanceiraId]);

    const handleUnifiedSelect = (selectedValue: string) => {
        const opt = unifiedOptions.find(o => o.value === selectedValue);
        if (!opt) return;
        setValue('entidade_id', null);
        setValue('categoria_financeira_id', null);
        if (opt.type === 'CATEGORIA') {
            setValue('categoria_entidade', CategoriaEntidadeEnum.OutrosLancamentos);
            setValue('categoria_financeira_id', opt.originalId);
        } else {
            const mapEnum = { 'CLIENTE': CategoriaEntidadeEnum.Cliente, 'FORNECEDOR': CategoriaEntidadeEnum.Fornecedor, 'PROMOTORA': CategoriaEntidadeEnum.Promotora };
            setValue('categoria_entidade', mapEnum[opt.type]);
            setValue('entidade_id', opt.originalId);
        }
        trigger(['categoria_entidade', 'entidade_id', 'categoria_financeira_id']);
        setComboboxOpen(false);
    };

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
            setTimeout(() => setEntidadePopoverOpen(true), 150);
        } else {
            setValue('categoria_entidade', CategoriaEntidadeEnum.OutrosLancamentos);
            setValue('categoria_financeira_id', option.originalValue as number);
            setValue('entidade_id', null);
        }
        setComboboxOpen(false);
        trigger(['categoria_entidade', 'categoria_financeira_id']);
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

    useEffect(() => {
        if (isOpen) {
            if (isEditing && lancamentoToEdit) {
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
                        : (lancamentoToEdit.evento?.id ? Number(lancamentoToEdit.evento.id) : null),
                    
                    // Na edição, geralmente não editamos a regra de recorrência aqui para simplificar a UX.
                    // Carregamos desativado por padrão ao editar um lançamento filho.
                    recorrencia: {
                        ativar: false,
                        intervalo: 1,
                        unidade: UnidadeTempoEnum.MESES,
                        ocorrencias: 12
                    }
                };
                reset(formData);
            } else { reset(defaultFormValues); }
        }
    }, [isOpen, isEditing, lancamentoToEdit, reset]);

    const onSubmit: SubmitHandler<CreateLancamentoFormData> = async (data) => {
        setApiError(null);
        try {
            if (data.categoria_entidade !== CategoriaEntidadeEnum.OutrosLancamentos && !data.entidade_id) {
                toast.error(`Selecione um ${data.categoria_entidade} válido.`); return;
            }
            if (data.categoria_entidade === CategoriaEntidadeEnum.OutrosLancamentos && !data.categoria_financeira_id) {
                toast.error("Selecione uma categoria financeira."); return;
            }

            const payload = { ...data, data_liquidacao: data.data_liquidacao || null, evento_id: data.evento_id || null } as any;
            if (payload.categoria_entidade === CategoriaEntidadeEnum.OutrosLancamentos) payload.entidade_id = null;
            else payload.categoria_financeira_id = null;

            // Limpeza: Se recorrencia.ativar for false, removemos o objeto para não enviar lixo ao backend
            if (!data.recorrencia?.ativar) {
                delete payload.recorrencia;
            }

            if (isEditing && lancamentoToEdit) {
                await updateLancamento(lancamentoToEdit.id, payload);
                toast.success('Lançamento atualizado!');
            } else {
                await createLancamento(payload);
                if (data.recorrencia?.ativar) {
                    toast.success(`Recorrência criada com ${data.recorrencia.ocorrencias} lançamentos!`);
                } else {
                    toast.success('Lançamento criado!');
                }
            }
            onSuccess(); onClose();
        } catch (error: any) {
            setApiError(error.response?.data?.message || 'Erro ao salvar o lançamento.');
            toast.error(error.response?.data?.message || 'Erro ao salvar.');
        }
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'CATEGORIA': return <Tag className="mr-2 h-3 w-3 text-orange-500" />;
            case 'CLIENTE': return <User className="mr-2 h-3 w-3 text-blue-500" />;
            case 'FORNECEDOR': return <Briefcase className="mr-2 h-3 w-3 text-purple-500" />;
            case 'PROMOTORA': return <Building2 className="mr-2 h-3 w-3 text-green-500" />;
            default: return null;
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 bg-white">

                {/* --- HEADER: TOGGLE PAGAR/RECEBER --- */}
                <div className="flex w-full bg-gray-100 p-1">
                    <button
                        type="button"
                        onClick={() => setValue('tipo', LancamentoTipoEnum.Pagar)}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-3 rounded-md text-sm font-semibold transition-all duration-200",
                            watchedTipo === LancamentoTipoEnum.Pagar
                                ? "bg-white text-red-600 shadow-sm ring-1 ring-black/5"
                                : "text-gray-500 hover:bg-gray-200/50"
                        )}
                    >
                        <ArrowDownCircle size={18} />
                        A PAGAR
                    </button>
                    <button
                        type="button"
                        onClick={() => setValue('tipo', LancamentoTipoEnum.Receber)}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-3 rounded-md text-sm font-semibold transition-all duration-200",
                            watchedTipo === LancamentoTipoEnum.Receber
                                ? "bg-white text-emerald-600 shadow-sm ring-1 ring-black/5"
                                : "text-gray-500 hover:bg-gray-200/50"
                        )}
                    >
                        <ArrowUpCircle size={18} />
                        A RECEBER
                    </button>
                </div>

                <div className="px-6 pt-4 pb-2">
                    <DialogTitle className="text-xl text-[#2d2d2d]">
                        {isEditing ? 'Editar Lançamento' : 'Novo Lançamento'}
                    </DialogTitle>
                    <DialogDescription>
                        Preencha os dados do lançamento financeiro.
                    </DialogDescription>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-6">

                        {/* --- PARTE 1: PRINCIPAL (DESCRIÇÃO E VALOR COM MÁSCARA) --- */}
                        <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-4">
                            <Input
                                id="descricao"
                                label="Descrição *"
                                placeholder="Ex: Conta de Luz, Recebimento Cliente X"
                                {...register('descricao')}
                                error={errors.descricao?.message}
                                className={cn(focusStyle)}
                            />

                            <Controller
                                control={control}
                                name="valor"
                                render={({ field: { onChange, onBlur, value, ref } }) => (
                                    <MaskedInput
                                        label="Valor (R$) *"
                                        mask={Number}
                                        thousandsSeparator="."
                                        radix=","
                                        scale={2}
                                        padFractionalZeros={true}
                                        prefix="R$ "
                                        unmask={true}
                                        onAccept={(_, mask: any) => {
                                            onChange(Number(mask.unmaskedValue));
                                        }}
                                        value={String(value || '')}
                                        onBlur={onBlur}
                                        ref={ref}
                                        error={errors.valor?.message}
                                        className={cn("text-right font-medium", focusStyle)}
                                    />
                                )}
                            />
                        </div>

                        {/* --- PARTE 2: AGRUPAMENTO DE METADADOS (Datas e Status) --- */}
                        <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Vencimento */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Data Vencimento *</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        {...register('data_vencimento')}
                                        className={cn("block w-full rounded-md border-gray-300 shadow-sm h-10 text-sm focus:ring-0", focusStyle)}
                                    />
                                    {errors.data_vencimento && <span className="text-xs text-red-500 mt-1">{errors.data_vencimento.message}</span>}
                                </div>
                            </div>

                            {/* Status */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                                <select
                                    {...register('status')}
                                    className={cn("block w-full rounded-md border-gray-300 shadow-sm h-10 text-sm focus:ring-0", focusStyle)}
                                >
                                    {Object.values(LancamentoStatusEnum).map(status => <option key={status} value={status}>{status}</option>)}
                                </select>
                            </div>

                            {/* Liquidação */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Data Pagamento</label>
                                <input
                                    type="date"
                                    {...register('data_liquidacao', { setValueAs: v => v || null })}
                                    className={cn("block w-full rounded-md border-gray-300 shadow-sm h-10 text-sm focus:ring-0", focusStyle)}
                                />
                            </div>
                        </div>

                        {/* --- NOVA SEÇÃO: RECORRÊNCIA (Apenas na Criação) --- */}
                        {!isEditing && (
                            <div className={cn("border rounded-xl transition-all duration-300", isRecorrente ? "border-gray-200" : "bg-white border-gray-200")}>
                                <div className="p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className={cn("p-2 rounded-full", watchedTipo === LancamentoTipoEnum.Receber
                                    ? "text-emerald-600 hover:text-emerald-700"
                                    : "text-red-600 hover:text-red-700")}>
                                            <Repeat size={18} />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium text-gray-900">Repetir lançamento?</span>
                                            <span className="text-xs text-gray-500">Cria parcelas automáticas e futuras.</span>
                                        </div>
                                    </div>
                                    <Controller
                                        control={control}
                                        name="recorrencia.ativar"
                                        render={({ field: { value, onChange } }) => (
                                            <div className="flex items-center">
                                                <input 
                                                    type="checkbox" 
                                                    id="toggle-recorrencia"
                                                    checked={value}
                                                    onChange={onChange}
                                                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                                                />
                                            </div>
                                        )}
                                    />
                                </div>

                                {isRecorrente && (
                                    <div className="px-4 pb-4 pt-0 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                                        {/* Intervalo e Unidade */}
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Repetir a cada</label>
                                            <div className="flex gap-2">
                                                <input
                                                    type="number"
                                                    min={1}
                                                    {...register('recorrencia.intervalo', { valueAsNumber: true })}
                                                    className={cn("block w-20 rounded-md border-gray-300 shadow-sm h-9 text-sm focus:ring-0 text-center", focusStyle)}
                                                />
                                                <select
                                                    {...register('recorrencia.unidade')}
                                                    className={cn("block w-full rounded-md border-gray-300 shadow-sm h-9 text-sm focus:ring-0", focusStyle)}
                                                >
                                                    {Object.values(UnidadeTempoEnum).map(u => (
                                                        <option key={u} value={u} className="capitalize">{u}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* Ocorrências */}
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Quantidade de Parcelas</label>
                                            <input
                                                type="number"
                                                min={2}
                                                {...register('recorrencia.ocorrencias', { valueAsNumber: true })}
                                                className={cn("block w-full rounded-md border-gray-300 shadow-sm h-9 text-sm focus:ring-0", focusStyle)}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* --- PARTE 3: CLASSIFICAÇÃO (HÍBRIDA/UNIFICADA) --- */}
                        <div className="flex flex-col gap-3">

                            {UX_MODE === 'UNIFIED' ? (
                                <div className="flex flex-col gap-1">
                                    <label className="block text-sm font-medium text-gray-700">Beneficiário ou Categoria *</label>
                                    <div className="flex w-full gap-2">
                                        <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                                            <PopoverTrigger asChild>
                                                <Button variant="outline" role="combobox" aria-expanded={comboboxOpen} className={cn("flex-1 justify-between h-10 font-normal truncate", focusStyle, !currentUnifiedValue && "text-muted-foreground")}>
                                                    <span className="truncate">{currentUnifiedValue ? unifiedOptions.find(o => o.value === currentUnifiedValue)?.label : "Buscar Cliente, Fornecedor ou Categoria..."}</span>
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 bg-white" align="start">
                                                <Command>
                                                    <CommandInput placeholder="Digite para buscar..." />
                                                    <CommandEmpty className="py-4 text-center text-sm text-gray-500">Nenhum resultado.</CommandEmpty>
                                                    <CommandList className="max-h-[300px]">
                                                        <CommandGroup>
                                                            {unifiedOptions.map((option) => (
                                                                <CommandItem key={option.value} value={option.label} onSelect={() => handleUnifiedSelect(option.value)} className="cursor-pointer">
                                                                    <Check className={cn("mr-2 h-4 w-4", currentUnifiedValue === option.value ? "opacity-100" : "opacity-0")} />
                                                                    <div className="flex items-center justify-between w-full">
                                                                        <span className="flex items-center">{getTypeIcon(option.type)} {option.label}</span>
                                                                        <Badge variant="secondary" className="text-[10px] h-5 px-1.5 font-normal text-gray-500">{option.type}</Badge>
                                                                    </div>
                                                                </CommandItem>
                                                            ))}
                                                        </CommandGroup>
                                                    </CommandList>
                                                </Command>
                                            </PopoverContent>
                                        </Popover>
                                        <Button type="button" variant="outline" size="icon" onClick={() => setIsQuickModalOpen(true)} className="border-gray-300 shadow-sm h-10 w-10 flex-shrink-0" title="Nova Categoria">
                                            <Plus className="h-4 w-4 text-gray-600" />
                                        </Button>
                                    </div>
                                    {(!watchedCatFinanceiraId && !watchedEntidadeId && errors.categoria_entidade) && <p className="text-sm text-red-600">Selecione uma opção.</p>}
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="block text-sm font-medium text-gray-700">Categoria ou Tipo de Vínculo *</label>
                                        <div className="flex w-full gap-2">
                                            <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                                                <PopoverTrigger asChild>
                                                    <Button variant="outline" role="combobox" aria-expanded={comboboxOpen} className={cn("flex-1 justify-between h-10 border-gray-200 font-normal truncate", focusStyle)}>
                                                        <span className="truncate">{currentHybridValue ? classificacaoOptions.find(o => o.value === currentHybridValue)?.label : "Selecione..."}</span>
                                                        <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50 flex-shrink-0" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 bg-white" align="start">
                                                    <Command>
                                                        <CommandInput placeholder="Buscar classificação..." />
                                                        <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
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
                                                                        <Tag className="mr-2 h-4 w-4 text-gray-400" /> {option.label}
                                                                        {currentHybridValue === option.value && <Check className="ml-auto h-4 w-4" />}
                                                                    </CommandItem>
                                                                ))}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </PopoverContent>
                                            </Popover>
                                            <Button type="button" variant="outline" size="icon" onClick={() => setIsQuickModalOpen(true)} className="border-gray-300 shadow-sm h-10 w-10 flex-shrink-0" title="Nova Categoria">
                                                <Plus className="h-4 w-4 text-gray-600" />
                                            </Button>
                                        </div>
                                        {errors.categoria_financeira_id && watchedCatEntidade === CategoriaEntidadeEnum.OutrosLancamentos && <p className="text-sm text-red-600">Categoria obrigatória.</p>}
                                    </div>

                                    {watchedCatEntidade !== CategoriaEntidadeEnum.OutrosLancamentos && (
                                        <div className="p-4 bg-gray-50 border border-gray-200 rounded-md animate-in fade-in slide-in-from-top-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Selecione o {watchedCatEntidade}:</label>
                                            <Controller
                                                control={control}
                                                name="entidade_id"
                                                render={({ field }) => (
                                                    <Popover open={entidadePopoverOpen} onOpenChange={setEntidadePopoverOpen}>
                                                        <PopoverTrigger asChild>
                                                            <Button variant="outline" role="combobox" className={cn("w-full justify-between h-10 font-normal bg-white border-gray-200", focusStyle, !field.value && "text-muted-foreground")}>
                                                                {field.value ? hybridEntidadeOptions.find(o => o.value === field.value?.toString())?.label || "(Item não encontrado)" : "Pesquisar..."}
                                                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                                                            </Button>
                                                        </PopoverTrigger>
                                                        <PopoverContent className="w-[400px] p-0 bg-white " align="start">
                                                            <Command>
                                                                <CommandInput placeholder={`Buscar ${watchedCatEntidade}...`} />
                                                                <CommandEmpty>Nada encontrado.</CommandEmpty>
                                                                <CommandList>
                                                                    <CommandGroup>
                                                                        {hybridEntidadeOptions.map((option) => (
                                                                            <CommandItem key={option.value} value={option.label} onSelect={() => { field.onChange(Number(option.value)); setEntidadePopoverOpen(false); }}>
                                                                                <Check className={cn("mr-2 h-4 w-4", field.value?.toString() === option.value ? "opacity-100" : "opacity-0")} />
                                                                                {option.label}
                                                                            </CommandItem>
                                                                        ))}
                                                                    </CommandGroup>
                                                                </CommandList>
                                                            </Command>
                                                        </PopoverContent>
                                                    </Popover>
                                                )}
                                            />
                                            {errors.entidade_id && <p className="mt-1 text-sm text-red-600">Obrigatório.</p>}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                            <span className="text-sm font-medium text-gray-500 whitespace-nowrap">Vincular Evento:</span>
                            <select
                                {...register('evento_id', { setValueAs: v => v ? Number(v) : null })}
                                className="block w-full rounded-md border-gray-200 text-sm text-gray-600 h-8 py-0 pl-2 bg-transparent hover:bg-gray-50 focus:ring-0 focus:border-gray-300 transition-colors cursor-pointer"
                            >
                                <option value="">Nenhum evento vinculado</option>
                                {eventosList.map(item => (
                                    <option key={item.id} value={item.id}>{item.nome}</option>
                                ))}
                            </select>
                        </div>

                        {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
                    </div>

                    <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50 flex items-center justify-between sm:justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>Cancelar</Button>
                        <LoadingButton
                            type="submit"
                            isLoading={isSubmitting}
                            className={cn(
                                "min-w-[120px] text-white font-semibold transition-colors shadow-sm",
                                focusStyle,
                                watchedTipo === LancamentoTipoEnum.Receber
                                    ? "bg-emerald-600 hover:bg-emerald-700"
                                    : "bg-red-600 hover:bg-red-700"
                            )}
                        >
                            {isEditing ? 'Salvar Alterações' : 'Criar Lançamento'}
                        </LoadingButton>
                    </DialogFooter>
                </form>
            </DialogContent>

            <CategoriaFinanceiraQuickModal
                isOpen={isQuickModalOpen}
                onClose={() => setIsQuickModalOpen(false)}
                onSuccess={handleCategoriaCreated}
            />
        </Dialog>
    );
};

export default LancamentosFormModal;