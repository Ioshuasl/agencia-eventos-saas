import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Check,
    Loader2,
    Tag
} from 'lucide-react';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';
import { Input } from "@/components/ui/Input";
import {
    getCategorias,
    createCategoria,
    updateCategoria,
    deleteCategoria,
    type CategoriaFornecedor
} from '@/api/Fornecedor/CategoriaService';
import { categoriaFornecedorSchema, type CategoriaFornecedorFormData } from '@/schemas/CategoriaFornecedorSchema';

interface CategoriaManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onRefresh?: () => void; // Para atualizar selects externos quando fechar
}

const CategoriaManagerModal = ({ isOpen, onClose, onRefresh }: CategoriaManagerModalProps) => {
    const [categorias, setCategorias] = useState<CategoriaFornecedor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form para Nova Categoria
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm<CategoriaFornecedorFormData>({
        resolver: zodResolver(categoriaFornecedorSchema)
    });

    const fetchCategorias = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getCategorias();
            setCategorias(data);
        } catch (error) {
            toast.error("Erro ao carregar categorias.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isOpen) fetchCategorias();
    }, [isOpen, fetchCategorias]);

    const handleCreate = async (data: CategoriaFornecedorFormData) => {
        setIsSubmitting(true);
        try {
            await createCategoria(data);
            toast.success("Categoria criada!");
            reset();
            fetchCategorias();
            onRefresh?.();
        } catch (error: any) {
            // Captura erro de nome duplicado definido no controller
            const msg = error.response?.data?.message || "Erro ao criar categoria.";
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdate = async (id: number, novoNome: string) => {
        if (!novoNome.trim()) return;
        try {
            await updateCategoria(id, { nome: novoNome });
            toast.success("Categoria atualizada!");
            setEditingId(null);
            fetchCategorias();
            onRefresh?.();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Erro ao atualizar.");
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await deleteCategoria(id);
            toast.success("Categoria removida.");
            fetchCategorias();
            onRefresh?.();
        } catch (error: any) {
            // Captura restrição de chave estrangeira do backend
            const msg = error.response?.data?.message || "Esta categoria está em uso.";
            toast.error(msg);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md bg-white p-0 overflow-hidden border-none shadow-2xl">
                <DialogHeader className="p-6 bg-gray-50/50 border-b border-gray-300">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-[#e30613]/10 rounded-lg">
                            <Tag className="w-5 h-5 text-[#e30613]" />
                        </div>
                        <div>
                            <DialogTitle className="text-xl">Categorias</DialogTitle>
                            <DialogDescription>Gerencie as classificações de fornecedores</DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="p-6 space-y-6">
                    {/* Formulário de Criação */}
                    <form onSubmit={handleSubmit(handleCreate)} className="flex gap-2 items-end">
                        <div className="flex-1">
                            <Input
                                label="Nome da Categoria" 
                                placeholder="Ex: Alimentos, Logística..."
                                {...register('nome')}
                                className={errors.nome ? "border-red-500" : "focus-visible:ring-[#e30613]"} />
                            {errors.nome && <span className="text-[10px] text-red-500 mt-1 ml-1">{errors.nome.message}</span>}
                        </div>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-[#e30613] hover:bg-[#e30613]/90 text-white"
                        >
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        </Button>
                    </form>

                    {/* Lista de Categorias */}
                    <div className="max-h-[300px] overflow-y-auto rounded-md border border-gray-100">
                        {isLoading ? (
                            <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
                        ) : categorias.length === 0 ? (
                            <div className="p-8 text-center text-gray-500 text-sm">Nenhuma categoria cadastrada.</div>
                        ) : (
                            <div className="divide-y divide-gray-50">
                                {categorias.map((cat) => (
                                    <div key={cat.id} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                                        {editingId === cat.id ? (
                                            <div className="flex-1 flex gap-2 items-center">
                                                <Input
                                                    autoFocus
                                                    defaultValue={cat.nome}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') handleUpdate(cat.id, e.currentTarget.value);
                                                        if (e.key === 'Escape') setEditingId(null);
                                                    }}
                                                    className="h-8 text-sm focus-visible:ring-[#e30613]"
                                                    id={`input-edit-${cat.id}`} label={null} />
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="h-8 w-8 text-green-600"
                                                    onClick={() => {
                                                        const input = document.getElementById(`input-edit-${cat.id}`) as HTMLInputElement;
                                                        handleUpdate(cat.id, input.value);
                                                    }}
                                                >
                                                    <Check className="w-4 h-4" />
                                                </Button>
                                                <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400" onClick={() => setEditingId(null)}>
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ) : (
                                            <>
                                                <span className="text-sm font-medium text-gray-700">{cat.nome}</span>
                                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400 hover:text-blue-600" onClick={() => setEditingId(cat.id)}>
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-gray-400 hover:text-red-600" onClick={() => handleDelete(cat.id)}>
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-300 flex justify-end">
                    <Button variant="outline" onClick={onClose} className="text-xs">Fechar</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default CategoriaManagerModal;