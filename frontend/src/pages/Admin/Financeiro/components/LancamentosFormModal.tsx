import { useEffect, useState, useMemo } from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { Check, ChevronsUpDown, Loader2, Plus } from 'lucide-react'; // <--- Import Plus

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

// Componentes da UI
import { Input } from '../../../../components/ui/Input';
import { Button } from '../../../../components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { cn } from "@/lib/utils";
import {
    Dialog,
    DialogContent,
    DialogHeader,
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
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

// --- NOVO IMPORT ---
import CategoriaFinanceiraQuickModal from './CategoriaFinanceiraQuickModal';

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

const formatarDataParaInput = (dateString: string | null | undefined): string => {
    if (!dateString) return '';
    try {
        const iso = new Date(dateString).toISOString(); 
        return iso.split('T')[0];
    } catch (e) {
        return '';
    }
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
    const [isLoadingCategorias, setIsLoadingCategorias] = useState(false);
    
    // Estado para o Modal de Cadastro Rápido
    const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);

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
    } = useForm<CreateLancamentoFormData>({
        resolver: zodResolver(createLancamentoSchema),
        defaultValues: defaultFormValues,
    });

    const watchedCategoria = watch('categoria_entidade');
    const [entidadePopoverOpen, setEntidadePopoverOpen] = useState(false);

    // Função para recarregar categorias (usada na abertura e após criar nova)
    const fetchCategorias = async () => {
        setIsLoadingCategorias(true);
        try {
            const data = await getCategoriasFinanceiras(true);
            setCategoriasFinanceiras(data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoadingCategorias(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchCategorias();
        }
    }, [isOpen]);

    // Callback quando cria uma nova categoria
    const handleCategoriaCreated = (novaCategoria: { id: number, nome: string }) => {
        // Recarrega a lista para incluir a nova
        fetchCategorias().then(() => {
            // Seleciona automaticamente a nova categoria criada
            setValue('categoria_financeira_id', novaCategoria.id);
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
                };
                reset(formData);
            } else {
                reset(defaultFormValues);
            }
        }
    }, [isOpen, isEditing, lancamentoToEdit, reset]);

    const entidadeOptions = useMemo(() => {
        let list: ListaEntidade[] = [];
        switch (watchedCategoria) {
            case CategoriaEntidadeEnum.Cliente: list = clientesList; break;
            case CategoriaEntidadeEnum.Fornecedor: list = fornecedoresList; break;
            case CategoriaEntidadeEnum.Promotora: list = promotorasList; break;
            default: list = [];
        }
        return list.map(item => ({ value: item.id.toString(), label: item.nome }));
    }, [watchedCategoria, clientesList, fornecedoresList, promotorasList]);

    const isOutrosLancamentos = watchedCategoria === CategoriaEntidadeEnum.OutrosLancamentos;
    const isEntidadeDisabled = !isOutrosLancamentos && entidadeOptions.length === 0;

    const onSubmit: SubmitHandler<CreateLancamentoFormData> = async (data) => {
        setApiError(null);
        try {
            const payload = {
                ...data,
                // Garante que string vazia vire null
                data_liquidacao: data.data_liquidacao || null, 
                evento_id: data.evento_id || null,
                entidade_id: data.entidade_id || null
            } as any;
            
            if (payload.categoria_entidade === CategoriaEntidadeEnum.OutrosLancamentos) {
                payload.entidade_id = null;
            } else {
                payload.categoria_financeira_id = null;
            }

            if (isEditing && lancamentoToEdit) {
                await updateLancamento(lancamentoToEdit.id, payload);
                toast.success('Lançamento atualizado!');
            } else {
                await createLancamento(payload);
                toast.success('Lançamento criado!');
            }
            onSuccess();
            onClose();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || 'Erro ao salvar o lançamento.';
            setApiError(errorMessage);
            toast.error(errorMessage);
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 bg-white">
                <DialogHeader className="p-6 pb-2">
                    <DialogTitle className="text-2xl text-[#2d2d2d]">
                        {isEditing ? 'Editar Lançamento' : 'Novo Lançamento'}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing ? 'Altere os dados.' : 'Preencha os dados.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-4">

                        <Input id="descricao" label="Descrição *" {...register('descricao')} error={errors.descricao?.message} className={cn(focusStyle)} />

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Input id="valor" label="Valor (R$) *" type="number" step="0.01" {...register('valor', { valueAsNumber: true })} error={errors.valor?.message} className={cn(focusStyle)} />
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Tipo *</label>
                                <select {...register('tipo')} className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm h-10", focusStyle)}>
                                    {Object.values(LancamentoTipoEnum).map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">Status *</label>
                                <select {...register('status')} className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm h-10", focusStyle)}>
                                    {Object.values(LancamentoStatusEnum).map(status => <option key={status} value={status}>{status}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input id="data_vencimento" label="Data Vencimento *" type="date" {...register('data_vencimento')} error={errors.data_vencimento?.message} className={cn(focusStyle)} />
                            <Input id="data_liquidacao" label="Data Pagamento" type="date" {...register('data_liquidacao', { setValueAs: v => v || null })} className={cn(focusStyle)} />
                        </div>

                        <h3 className="text-lg font-medium text-[#2d2d2d] mt-2 border-b pb-1">Classificação</h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Vincular a *</label>
                                <select 
                                    {...register('categoria_entidade', {
                                        onChange: () => {
                                            setValue('entidade_id', null);
                                            setValue('categoria_financeira_id', null);
                                        }
                                    })} 
                                    className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm h-10", focusStyle)}
                                >
                                    {Object.values(CategoriaEntidadeEnum).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                            </div>

                            {/* SELECT DINÂMICO OU COMBOBOX */}
                            {isOutrosLancamentos ? (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Categoria da Conta
                                        {isLoadingCategorias && <Loader2 className="inline ml-2 h-3 w-3 animate-spin" />}
                                    </label>
                                    
                                    {/* FLEX PARA UNIR SELECT + BOTÃO ADICIONAR */}
                                    <div className="flex gap-2">
                                        <select
                                            {...register('categoria_financeira_id', { setValueAs: v => v ? Number(v) : null })}
                                            className={cn("block w-full rounded-md border-gray-300 shadow-sm h-10", focusStyle)}
                                        >
                                            <option value="">Selecione...</option>
                                            {categoriasFinanceiras.map(cat => (
                                                <option key={cat.id} value={cat.id}>{cat.nome}</option>
                                            ))}
                                        </select>
                                        
                                        <Button 
                                            type="button" 
                                            variant="outline"
                                            size="icon"
                                            onClick={() => setIsQuickModalOpen(true)}
                                            title="Criar nova categoria"
                                            className="border-gray-300 shadow-sm h-10 w-10 flex-shrink-0"
                                        >
                                            <Plus className="h-4 w-4 text-gray-600" />
                                        </Button>
                                    </div>
                                    {errors.categoria_financeira_id && <p className="mt-1 text-sm text-red-600">{errors.categoria_financeira_id.message}</p>}
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Entidade</label>
                                    <Controller
                                        control={control}
                                        name="entidade_id"
                                        render={({ field }) => (
                                            <Popover open={entidadePopoverOpen} onOpenChange={setEntidadePopoverOpen}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className={cn("w-full justify-between h-10 font-normal", focusStyle, !field.value && "text-muted-foreground")}
                                                        disabled={isEntidadeDisabled}
                                                    >
                                                        {field.value
                                                            ? entidadeOptions.find(opt => opt.value === field.value?.toString())?.label || "(Desconhecido)"
                                                            : (isEntidadeDisabled ? '(N/A)' : 'Selecione...')}
                                                        <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-[300px] p-0 bg-white">
                                                    <Command>
                                                        <CommandInput placeholder="Procurar..." />
                                                        <CommandEmpty>Não encontrado.</CommandEmpty>
                                                        <CommandList>
                                                            <CommandGroup>
                                                                {entidadeOptions.map((option) => (
                                                                    <CommandItem
                                                                        key={option.value}
                                                                        value={option.label}
                                                                        onSelect={() => {
                                                                            field.onChange(Number(option.value));
                                                                            setEntidadePopoverOpen(false);
                                                                        }}
                                                                    >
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
                                    {errors.entidade_id && <p className="mt-1 text-sm text-red-600">{errors.entidade_id.message}</p>}
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">Evento (Opcional)</label>
                            <select
                                {...register('evento_id', { setValueAs: v => v ? Number(v) : null })}
                                className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm h-10", focusStyle)}
                            >
                                <option value="">Nenhum</option>
                                {eventosList.map(item => (
                                    <option key={item.id} value={item.id}>{item.nome}</option>
                                ))}
                            </select>
                        </div>

                        {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
                    </div>

                    <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>Cancelar</Button>
                        <LoadingButton type="submit" isLoading={isSubmitting} className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}>Salvar</LoadingButton>
                    </DialogFooter>
                </form>
            </DialogContent>

            {/* Modal de Cadastro Rápido de Categoria */}
            <CategoriaFinanceiraQuickModal 
                isOpen={isQuickModalOpen}
                onClose={() => setIsQuickModalOpen(false)}
                onSuccess={handleCategoriaCreated}
            />
        </Dialog>
    );
};

export default LancamentosFormModal;