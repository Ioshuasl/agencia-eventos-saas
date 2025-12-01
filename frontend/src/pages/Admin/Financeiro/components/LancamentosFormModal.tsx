import { useEffect, useState, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { Check, ChevronsUpDown } from 'lucide-react';

// Tipos, Schemas e Serviços
import { type LancamentoFinanceiroInterface } from '../../../../types/Financeiro/LancamentoFinanceiroInterface';
import { createLancamentoSchema, type CreateLancamentoFormData } from '../../../../schemas/LancamentoFinanceiroSchema';
import { createLancamento, updateLancamento } from '../../../../api/Financeiro/lancamentoFinanceiroService';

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

// Componentes do Combobox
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

// Tipos para Props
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

// Função auxiliar para datas
const formatarDataParaInput = (dateString: string | null | undefined): string => {
    if (!dateString) return '';
    try {
        return new Date(dateString).toISOString().split('T')[0];
    } catch (e) {
        return '';
    }
};

// Valores Padrão
const defaultFormValues: CreateLancamentoFormData = {
    descricao: '',
    valor: 0,
    tipo: LancamentoTipoEnum.Pagar,
    status: LancamentoStatusEnum.Pendente,
    data_vencimento: null,
    data_liquidacao: null,
    categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos,
    entidade_id: null,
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

    // Observa a categoria para filtrar a lista correta
    const watchedCategoria = watch('categoria_entidade');
    const [entidadePopoverOpen, setEntidadePopoverOpen] = useState(false);

    // Efeito para popular o formulário ao abrir (Criação ou Edição)
    useEffect(() => {
        if (isOpen) {
            if (isEditing && lancamentoToEdit) {
                // Conversão dos dados vindos do Backend (JSON novo) para o formato do Formulário
                const formData: CreateLancamentoFormData = {
                    descricao: lancamentoToEdit.descricao,
                    // Converte string "5400.00" para number 5400.00
                    valor: Number(lancamentoToEdit.valor) || 0, 
                    tipo: lancamentoToEdit.tipo,
                    status: lancamentoToEdit.status,
                    data_vencimento: formatarDataParaInput(lancamentoToEdit.data_vencimento),
                    data_liquidacao: formatarDataParaInput(lancamentoToEdit.data_liquidacao),
                    categoria_entidade: lancamentoToEdit.categoria_entidade,
                    // Pega o ID da raiz. Se vier null, mantém null.
                    entidade_id: lancamentoToEdit.entidade_id ? Number(lancamentoToEdit.entidade_id) : null,
                    // Tenta pegar o ID direto ou do objeto aninhado, se houver
                    evento_id: lancamentoToEdit.evento_id 
                        ? Number(lancamentoToEdit.evento_id) 
                        : (lancamentoToEdit.evento?.id ? Number(lancamentoToEdit.evento.id) : null),
                };
                
                // Reseta o form com os dados processados. 
                // IMPORTANTE: Isso não dispara o onChange do register, evitando limpar o entidade_id acidentalmente.
                reset(formData);

            } else {
                // Modo Criação: limpa tudo
                reset(defaultFormValues);
            }
        }
    }, [isOpen, isEditing, lancamentoToEdit, reset]);

    // Lógica da lista do Combobox baseada na categoria selecionada
    const entidadeOptions = useMemo(() => {
        let list: ListaEntidade[] = [];
        
        // Garante a tipagem correta na comparação
        switch (watchedCategoria) {
            case CategoriaEntidadeEnum.Cliente:
                list = clientesList;
                break;
            case CategoriaEntidadeEnum.Fornecedor:
                list = fornecedoresList;
                break;
            case CategoriaEntidadeEnum.Promotora:
                list = promotorasList;
                break;
            default:
                list = [];
        }

        return list.map(item => ({
            value: item.id.toString(), // O Command value deve ser string
            label: item.nome,
        }));

    }, [watchedCategoria, clientesList, fornecedoresList, promotorasList]);

    const isEntidadeDisabled =
        (watchedCategoria as CategoriaEntidadeEnum) === CategoriaEntidadeEnum.OutrosLancamentos ||
        !watchedCategoria ||
        ((watchedCategoria as CategoriaEntidadeEnum) !== CategoriaEntidadeEnum.OutrosLancamentos && entidadeOptions.length === 0);

    const onSubmit = async (data: CreateLancamentoFormData) => {
        setApiError(null);
        try {
            if (isEditing) {
                await updateLancamento(lancamentoToEdit!.id, data);
                toast.success('Lançamento atualizado com sucesso!');
            } else {
                // Type assertion seguro aqui, pois o FormData é compatível com o esperado pela API
                await createLancamento(data as any);
                toast.success('Lançamento criado com sucesso!');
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
                        {isEditing ? 'Altere os dados do lançamento.' : 'Preencha os dados para criar um novo lançamento.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-4 pt-0 space-y-4">

                        {/* DESCRIÇÃO */}
                        <Input 
                            id="descricao" 
                            label="Descrição *" 
                            {...register('descricao')} 
                            error={errors.descricao?.message} 
                            className={cn(focusStyle)} 
                        />

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* VALOR */}
                            <Input
                                id="valor"
                                label="Valor (R$) *"
                                type="number"
                                step="0.01"
                                {...register('valor', { valueAsNumber: true })}
                                error={errors.valor?.message}
                                className={cn(focusStyle)}
                            />

                            {/* TIPO */}
                            <div>
                                <label htmlFor="tipo" className="block text-sm font-medium text-gray-700">Tipo *</label>
                                <select 
                                    id="tipo" 
                                    {...register('tipo')} 
                                    className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm", focusStyle)}
                                >
                                    {Object.values(LancamentoTipoEnum).map(tipo => (
                                        <option key={tipo} value={tipo}>{tipo}</option>
                                    ))}
                                </select>
                                {errors.tipo && <p className="mt-1 text-sm text-red-600">{errors.tipo.message}</p>}
                            </div>

                            {/* STATUS */}
                            <div>
                                <label htmlFor="status" className="block text-sm font-medium text-gray-700">Status *</label>
                                <select 
                                    id="status" 
                                    {...register('status')} 
                                    className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm", focusStyle)}
                                >
                                    {Object.values(LancamentoStatusEnum).map(status => (
                                        <option key={status} value={status}>{status}</option>
                                    ))}
                                </select>
                                {errors.status && <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* VENCIMENTO */}
                            <Input
                                id="data_vencimento"
                                label="Data Vencimento *"
                                type="date"
                                {...register('data_vencimento', {
                                    setValueAs: (value) => (value === '' ? null : value)
                                })}
                                error={errors.data_vencimento?.message}
                                className={cn(focusStyle)}
                            />

                            {/* DATA PAGAMENTO */}
                            <Input
                                id="data_liquidacao"
                                label="Data Pagamento (Opcional)"
                                type="date"
                                {...register('data_liquidacao', {
                                    setValueAs: (value) => (value === '' ? null : value)
                                })}
                                error={errors.data_liquidacao?.message}
                                className={cn(focusStyle)}
                            />
                        </div>

                        <h3 className="text-lg font-medium text-[#2d2d2d] mt-2">Associação</h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* CATEGORIA DA ENTIDADE */}
                            <div>
                                <label htmlFor="categoria_entidade" className="block text-sm font-medium text-gray-700">Categoria *</label>
                                <select 
                                    id="categoria_entidade" 
                                    {...register('categoria_entidade', {
                                        // IMPORTANTE: Limpa a entidade APENAS quando o usuário muda a categoria manualmente.
                                        onChange: () => setValue('entidade_id', null) 
                                    })} 
                                    className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm", focusStyle)}
                                >
                                    {Object.values(CategoriaEntidadeEnum).map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                                {errors.categoria_entidade && <p className="mt-1 text-sm text-red-600">{errors.categoria_entidade.message}</p>}
                            </div>

                            {/* ENTIDADE (Combobox) */}
                            <div>
                                <label htmlFor="entidade_id" className="block text-sm font-medium text-gray-700">Nome</label>
                                <Controller
                                    control={control}
                                    name="entidade_id"
                                    render={({ field }) => (
                                        <Popover open={entidadePopoverOpen} onOpenChange={setEntidadePopoverOpen}>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    aria-expanded={entidadePopoverOpen}
                                                    className={cn("w-full justify-between mt-1", focusStyle, !field.value && "text-muted-foreground")}
                                                    disabled={isEntidadeDisabled}
                                                >
                                                    {field.value
                                                        ? entidadeOptions.find(option => option.value === field.value?.toString())?.label || "(ID desconhecido)"
                                                        : (isEntidadeDisabled ? '(N/A)' : 'Selecione a entidade...')}
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                                                <Command>
                                                    <CommandInput placeholder="Procurar entidade..." />
                                                    <CommandEmpty>Nenhuma entidade encontrada.</CommandEmpty>
                                                    <CommandList>
                                                        <CommandGroup>
                                                            {entidadeOptions.map((option) => (
                                                                <CommandItem
                                                                    key={option.value}
                                                                    value={option.label} // Filtra pelo Label (Nome)
                                                                    onSelect={() => {
                                                                        field.onChange(Number(option.value));
                                                                        setEntidadePopoverOpen(false);
                                                                    }}
                                                                >
                                                                    <Check
                                                                        className={cn(
                                                                            "mr-2 h-4 w-4",
                                                                            field.value?.toString() === option.value ? "opacity-100" : "opacity-0"
                                                                        )}
                                                                    />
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
                        </div>

                        {/* EVENTO */}
                        <div>
                            <label htmlFor="evento_id" className="block text-sm font-medium text-gray-700">Evento (Opcional)</label>
                            <select
                                id="evento_id"
                                {...register('evento_id', {
                                    setValueAs: (value) => (value ? Number(value) : null)
                                })}
                                className={cn("mt-1 block w-full rounded-md border-gray-300 shadow-sm", focusStyle)}
                            >
                                <option value="">Nenhum</option>
                                {eventosList.map(item => (
                                    <option key={item.id} value={item.id}>{item.nome}</option>
                                ))}
                            </select>
                            {errors.evento_id && <p className="mt-1 text-sm text-red-600">{errors.evento_id.message}</p>}
                        </div>

                        {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
                    </div>

                    <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50">
                        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>
                            Cancelar
                        </Button>
                        <LoadingButton
                            type="submit"
                            isLoading={isSubmitting}
                            className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
                        >
                            {isSubmitting ? 'Salvando...' : 'Salvar Lançamento'}
                        </LoadingButton>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default LancamentosFormModal;