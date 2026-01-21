import { useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import {
    Loader2,
    Plus,
    Trash2,
    X,
    AlertCircle,
    Search
} from 'lucide-react';

// Interfaces e Serviços
import type { PerfilPromotoraInterface } from '../../../../types/Promotora/PerfilPromotoraInterface';
import {
    getPerfisPromotora,
    createPerfilPromotora,
    updatePerfilPromotora,
    deletePerfilPromotora
} from '../../../../api/Promotora/PerfilPromotoraService';
import { perfilPromotoraSchema } from '../../../../schemas/PerfilPromotoraSchema';
import { cn } from "@/lib/utils";

interface GerenciarPerfisModalProps {
    isOpen: boolean;
    onClose: () => void;
    onChange: () => void;
}

export default function GerenciarPerfisModal({ isOpen, onClose, onChange }: GerenciarPerfisModalProps) {
    const [perfis, setPerfis] = useState<PerfilPromotoraInterface[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Estado para NOVO perfil
    const [newProfileName, setNewProfileName] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    // Estados para EDIÇÃO INLINE
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValue, setEditValue] = useState('');
    const [isSavingEdit, setIsSavingEdit] = useState(false);

    // Estado de Deleção
    const [perfilToDelete, setPerfilToDelete] = useState<number | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Busca
    const [searchTerm, setSearchTerm] = useState('');

    const listRef = useRef<HTMLDivElement>(null);

    // --- CARREGAMENTO ---
    const fetchPerfis = async () => {
        setIsLoading(true);
        try {
            const data = await getPerfisPromotora();
            setPerfis(data.sort((a, b) => a.nome.localeCompare(b.nome)));
        } catch (error) {
            toast.error("Erro ao carregar perfis.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchPerfis();
            setNewProfileName('');
            setEditingId(null);
            setSearchTerm('');
            // Trava o scroll do body no mobile
            document.body.style.overflow = 'hidden';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    // --- CRIAÇÃO AUTOMÁTICA (Auto-Save) ---
    const handleCreate = async () => {
        if (isCreating) return; 
        if (!newProfileName.trim()) return;

        const validation = perfilPromotoraSchema.safeParse({ nome: newProfileName });
        if (!validation.success) {
            toast.error("O nome deve ter pelo menos 3 caracteres.");
            return;
        }

        setIsCreating(true);
        try {
            await createPerfilPromotora({ nome: newProfileName });
            toast.success("Perfil criado!");
            setNewProfileName('');
            await fetchPerfis();
            onChange();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Erro ao criar perfil.");
        } finally {
            setIsCreating(false);
        }
    };

    // --- EDIÇÃO INLINE ---
    const startEditing = (perfil: PerfilPromotoraInterface) => {
        setEditingId(perfil.id);
        setEditValue(perfil.nome);
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditValue('');
    };

    const saveEdit = async (id: number) => {
        if (isSavingEdit) return;
        
        const original = perfis.find(p => p.id === id);
        if (!editValue.trim() || editValue === original?.nome) {
            cancelEditing();
            return;
        }

        const validation = perfilPromotoraSchema.safeParse({ nome: editValue });
        if (!validation.success) {
            toast.error("O nome deve ter pelo menos 3 caracteres.");
            return;
        }

        setIsSavingEdit(true);
        try {
            await updatePerfilPromotora(id, { nome: editValue });
            toast.success("Perfil atualizado!");
            setPerfis(prev => prev.map(p => p.id === id ? { ...p, nome: editValue } : p));
            onChange();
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
        if (!perfilToDelete) return;
        setIsDeleting(true);
        try {
            await deletePerfilPromotora(perfilToDelete);
            toast.success("Perfil excluído.");
            await fetchPerfis();
            onChange();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Erro ao excluir perfil.");
        } finally {
            setIsDeleting(false);
            setPerfilToDelete(null);
        }
    };

    const filteredPerfis = perfis.filter(p => 
        p.nome.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!isOpen) return null;

    return (
        // Alteração 1: items-end (mobile) vs items-center (desktop) e padding condicional
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
            
            {/* Alteração 2: h-[100dvh] no mobile vs h-[600px] no desktop, rounded condicional */}
            <div className="bg-white w-full h-[100dvh] md:h-[600px] md:max-h-[90vh] md:max-w-md md:rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in-95 md:slide-in-from-bottom-5 duration-200">
                
                {/* Header */}
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
                    <div>
                        <h2 className="text-lg font-bold text-gray-800 leading-tight">Gerenciar Perfis</h2>
                        <p className="text-xs text-gray-500 mt-0.5">Clique no nome para editar.</p>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 p-1.5 rounded-full transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                <div className="p-5 flex flex-col gap-4 flex-1 overflow-hidden">
                    
                    {/* Área de Criação Fixa no Topo */}
                    <div className="flex flex-col gap-2 shrink-0">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            Adicionar Novo
                        </label>
                        <div className="flex gap-2">
                            <input
                                value={newProfileName}
                                onChange={(e) => setNewProfileName(e.target.value)}
                                onBlur={handleCreate}
                                placeholder="Digite o nome do perfil..."
                                className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder:text-gray-400"
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                            />
                            <button
                                onClick={handleCreate}
                                disabled={isCreating || !newProfileName.trim()}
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
                                Cadastrados ({filteredPerfis.length})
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
                            ) : filteredPerfis.length === 0 ? (
                                <div className="text-center py-10 text-sm text-gray-400 italic flex flex-col items-center gap-2">
                                    <span>Nenhum perfil encontrado.</span>
                                </div>
                            ) : (
                                <ul className="space-y-1 pb-2">
                                    {filteredPerfis.map(perfil => {
                                        const isEditing = editingId === perfil.id;

                                        return (
                                            <li 
                                                key={perfil.id} 
                                                className={cn(
                                                    "group flex items-center justify-between p-2 rounded-md border transition-all",
                                                    isEditing 
                                                        ? "bg-white border-[#e30613] shadow-sm ring-1 ring-[#e30613]/10" 
                                                        : "bg-white border-transparent hover:border-gray-200 hover:shadow-sm"
                                                )}
                                            >
                                                {isEditing ? (
                                                    <div className="flex items-center gap-2 w-full animate-in fade-in duration-200">
                                                        <input 
                                                            autoFocus
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(e.target.value)}
                                                            onBlur={() => saveEdit(perfil.id)}
                                                            onKeyDown={(e) => handleKeyDownEdit(e, perfil.id)}
                                                            className="flex-1 text-sm bg-transparent outline-none text-gray-800 font-medium placeholder:text-gray-300"
                                                            placeholder="Nome do perfil..."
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
                                                    <>
                                                        <span 
                                                            onClick={() => startEditing(perfil)}
                                                            className="text-sm text-gray-700 font-medium cursor-pointer flex-1 truncate select-none hover:text-[#e30613] transition-colors py-1"
                                                            title="Clique para editar"
                                                        >
                                                            {perfil.nome}
                                                        </span>
                                                        
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setPerfilToDelete(perfil.id); }}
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

                {/* Footer Fixo */}
                <div className="bg-gray-50 px-5 py-4 border-t border-gray-100 flex justify-end shrink-0">
                     <button
                        onClick={onClose}
                        className="w-full md:w-auto px-6 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                    >
                        Fechar
                    </button>
                </div>
            </div>

            {/* Modal de Confirmação (Centralizado no Mobile também) */}
            {perfilToDelete && (
                <div className="absolute inset-0 z-[70] bg-black/20 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-6 max-w-xs w-full animate-in zoom-in-95 slide-in-from-bottom-5">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                                <AlertCircle size={28} />
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-gray-900">Excluir Perfil?</h3>
                                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                                    Isso removerá este perfil de todas as promotoras vinculadas.
                                </p>
                            </div>
                            <div className="flex gap-3 w-full mt-2">
                                <button
                                    onClick={() => setPerfilToDelete(null)}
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