import { useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import {
    Loader2,
    Plus,
    Trash2,
    X,
    AlertCircle,
    Search,
    Tag
} from 'lucide-react';

import {
    getCategorias,
    createCategoria,
    updateCategoria,
    deleteCategoria,
    type CategoriaFornecedor
} from '@/api/Fornecedor/CategoriaService';
import { categoriaFornecedorSchema } from '@/schemas/CategoriaFornecedorSchema';
import { cn } from "@/lib/utils";

interface CategoriaManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onRefresh?: () => void;
}

export default function CategoriaManagerModal({ isOpen, onClose, onRefresh }: CategoriaManagerModalProps) {
    const [categorias, setCategorias] = useState<CategoriaFornecedor[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Estado para NOVA categoria (Input do topo)
    const [newCategoryName, setNewCategoryName] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    // Estados para EDIÇÃO INLINE
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValue, setEditValue] = useState('');
    const [isSavingEdit, setIsSavingEdit] = useState(false);

    // Estado de Deleção
    const [categoriaToDelete, setCategoriaToDelete] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Busca
    const [searchTerm, setSearchTerm] = useState('');

    const listRef = useRef<HTMLDivElement>(null);

    // --- CARREGAMENTO ---
    const fetchCategorias = async () => {
        setIsLoading(true);
        try {
            const data = await getCategorias();
            setCategorias(data.sort((a, b) => a.nome.localeCompare(b.nome)));
        } catch (error) {
            toast.error("Erro ao carregar categorias.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchCategorias();
            setNewCategoryName('');
            setEditingId(null);
            setSearchTerm('');
            document.body.style.overflow = 'hidden';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    // --- CRIAÇÃO AUTOMÁTICA (Auto-Save) ---
    const handleCreate = async () => {
        if (isCreating) return; 
        if (!newCategoryName.trim()) return;

        const validation = categoriaFornecedorSchema.safeParse({ nome: newCategoryName });
        if (!validation.success) {
            toast.error("O nome deve ter pelo menos 3 caracteres.");
            return;
        }

        setIsCreating(true);
        try {
            await createCategoria({ nome: newCategoryName });
            toast.success("Categoria criada!");
            setNewCategoryName('');
            await fetchCategorias();
            onRefresh?.();
        } catch (error: any) {
            const msg = error.response?.data?.message || "Erro ao criar categoria.";
            toast.error(msg);
        } finally {
            setIsCreating(false);
        }
    };

    // --- EDIÇÃO INLINE ---
    const startEditing = (categoria: CategoriaFornecedor) => {
        setEditingId(categoria.id);
        setEditValue(categoria.nome);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditValue('');
    };

    const saveEdit = async (id: number) => {
        if (isSavingEdit) return;
        
        const original = categorias.find(c => c.id === id);
        if (!editValue.trim() || editValue === original?.nome) {
            cancelEditing();
            return;
        }

        const validation = categoriaFornecedorSchema.safeParse({ nome: editValue });
        if (!validation.success) {
            toast.error("O nome deve ter pelo menos 3 caracteres.");
            return;
        }

        setIsSavingEdit(true);
        try {
            await updateCategoria(id, { nome: editValue });
            toast.success("Categoria atualizada!");
            
            // Atualização Otimista
            setCategorias(prev => prev.map(c => c.id === id ? { ...c, nome: editValue } : c));
            onRefresh?.();
            cancelEditing();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Erro ao atualizar.");
        } finally {
            setIsSavingEdit(false);
        }
    };

    const handleKeyDownEdit = (e: React.KeyboardEvent, id: number) => {
        if (e.key === 'Enter') saveEdit(id);
        else if (e.key === 'Escape') cancelEditing();
    };

    // --- DELEÇÃO ---
    const handleDelete = async () => {
        if (!categoriaToDelete) return;
        setIsDeleting(true);
        try {
            await deleteCategoria(categoriaToDelete);
            toast.success("Categoria removida.");
            await fetchCategorias();
            onRefresh?.();
        } catch (error: any) {
            const msg = error.response?.data?.message || "Esta categoria está em uso e não pode ser excluída.";
            toast.error(msg);
        } finally {
            setIsDeleting(false);
            setCategoriaToDelete(null);
        }
    };

    const filteredCategorias = categorias.filter(c => 
        c.nome.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!isOpen) return null;

    return (
        // Overlay Fixo (Full mobile / Center desktop)
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
            
            <div className="bg-white w-full h-[100dvh] md:h-[600px] md:max-h-[90vh] md:max-w-md md:rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in-95 md:slide-in-from-bottom-5 duration-200">
                
                {/* Header */}
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#e30613]/10 rounded-lg">
                            <Tag className="w-5 h-5 text-[#e30613]" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-800 leading-tight">Categorias</h2>
                            <p className="text-xs text-gray-500 mt-0.5">Clique no nome para editar.</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                <div className="p-5 flex flex-col gap-4 flex-1 overflow-hidden">
                    
                    {/* Criação Fixa no Topo */}
                    <div className="flex flex-col gap-2 shrink-0">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Adicionar Nova
                        </label>
                        <div className="flex gap-2">
                            <input
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                onBlur={handleCreate} // Auto-Save
                                placeholder="Ex: Alimentos, Logística..."
                                className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder:text-gray-400"
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                            />
                            <button
                                onClick={handleCreate}
                                disabled={isCreating || !newCategoryName.trim()}
                                className="flex items-center justify-center rounded-lg transition-colors font-medium text-sm bg-[#e30613] hover:bg-[#c90511] text-white w-12 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Adicionar"
                            >
                                {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>

                    <div className="h-px bg-gray-100 shrink-0 my-1" />

                    {/* Barra de Busca e Lista */}
                    <div className="flex flex-col flex-1 overflow-hidden">
                         <div className="flex items-center justify-between mb-2 shrink-0">
                             <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                Cadastradas ({filteredCategorias.length})
                            </h3>
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input 
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Filtrar..."
                                    className="pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-md bg-gray-50 focus:bg-white outline-none focus:border-[#e30613] transition-all w-36"
                                />
                            </div>
                         </div>

                        <div 
                            ref={listRef}
                            className="flex-1 overflow-y-auto border border-gray-100 rounded-lg bg-gray-50/30 p-1 custom-scrollbar relative"
                        >
                            {isLoading ? (
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 gap-2 bg-white/50">
                                    <Loader2 className="w-6 h-6 animate-spin" />
                                    <span className="text-xs">Carregando...</span>
                                </div>
                            ) : filteredCategorias.length === 0 ? (
                                <div className="text-center py-10 text-sm text-gray-400 italic flex flex-col items-center gap-2">
                                    <span>Nenhuma categoria encontrada.</span>
                                </div>
                            ) : (
                                <ul className="space-y-1 pb-2">
                                    {filteredCategorias.map(categoria => {
                                        const isEditing = editingId === categoria.id;

                                        return (
                                            <li 
                                                key={categoria.id} 
                                                className={cn(
                                                    "group flex items-center justify-between p-2 rounded-md border transition-all",
                                                    isEditing 
                                                        ? "bg-white border-[#e30613] shadow-sm ring-1 ring-[#e30613]/10" 
                                                        : "bg-white border-transparent hover:border-gray-200 hover:shadow-sm"
                                                )}
                                            >
                                                {isEditing ? (
                                                    // MODO EDIÇÃO
                                                    <div className="flex items-center gap-2 w-full animate-in fade-in duration-200">
                                                        <input 
                                                            autoFocus
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(e.target.value)}
                                                            onBlur={() => saveEdit(categoria.id)}
                                                            onKeyDown={(e) => handleKeyDownEdit(e, categoria.id)}
                                                            className="flex-1 text-sm bg-transparent outline-none text-gray-800 font-medium placeholder:text-gray-300"
                                                            placeholder="Nome da categoria..."
                                                        />
                                                        {isSavingEdit ? (
                                                            <Loader2 className="w-4 h-4 text-gray-400 animate-spin shrink-0" />
                                                        ) : (
                                                            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider shrink-0 mr-1 hidden sm:inline">
                                                                Enter
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    // MODO VISUALIZAÇÃO
                                                    <>
                                                        <span 
                                                            onClick={() => startEditing(categoria)}
                                                            className="text-sm text-gray-700 font-medium cursor-pointer flex-1 truncate select-none hover:text-[#e30613] transition-colors py-1"
                                                            title="Clique para editar"
                                                        >
                                                            {categoria.nome}
                                                        </span>
                                                        
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setCategoriaToDelete(categoria.id); }}
                                                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                                                            title="Excluir"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="bg-gray-50 px-5 py-4 border-t border-gray-100 flex justify-end shrink-0">
                     <button
                        onClick={onClose}
                        className="w-full md:w-auto px-6 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                    >
                        Fechar
                    </button>
                </div>
            </div>

            {/* Modal de Confirmação */}
            {categoriaToDelete && (
                <div className="absolute inset-0 z-[70] bg-black/20 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 max-w-xs w-full animate-in zoom-in-95 slide-in-from-bottom-5">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                                <AlertCircle size={28} />
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-gray-900">Excluir Categoria?</h3>
                                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                                    Isso pode afetar fornecedores que utilizam esta categoria.
                                </p>
                            </div>
                            <div className="flex gap-3 w-full mt-2">
                                <button
                                    onClick={() => setCategoriaToDelete(null)}
                                    className="flex-1 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleDelete}
                                    disabled={isDeleting}
                                    className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                                >
                                    {isDeleting && <Loader2 size={16} className="animate-spin" />}
                                    Excluir
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}