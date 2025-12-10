import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
    Loader2,
    PlusIcon,
    PencilIcon,
    TrashIcon,
    XIcon,
    SaveIcon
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

// UI Components
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import ConfirmModal from '@/components/ui/ConfirmModal';

interface GerenciarPerfisModalProps {
    isOpen: boolean;
    onClose: () => void;
    onChange: () => void; // Callback para avisar o pai que houve mudança
}

export default function GerenciarPerfisModal({ isOpen, onClose, onChange }: GerenciarPerfisModalProps) {
    const [perfis, setPerfis] = useState<PerfilPromotoraInterface[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Estados do Formulário Interno
    const [inputValue, setInputValue] = useState('');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Estados de Deleção
    const [perfilToDelete, setPerfilToDelete] = useState<number | null>(null);

    const fetchPerfis = async () => {
        setIsLoading(true);
        try {
            const data = await getPerfisPromotora();
            setPerfis(data.sort((a, b) => a.nome.localeCompare(b.nome))); // Ordena alfabeticamente
        } catch (error) {
            toast.error("Erro ao carregar perfis.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchPerfis();
            resetForm();
        }
    }, [isOpen]);

    const resetForm = () => {
        setInputValue('');
        setEditingId(null);
        setErrorMsg(null);
    };

    const handleSave = async () => {
        setErrorMsg(null);

        // Validação Zod
        const validation = perfilPromotoraSchema.safeParse({ nome: inputValue });
        if (!validation.success) {
            setErrorMsg(validation.error.message);
            return;
        }

        setIsSaving(true);
        try {
            if (editingId) {
                // Atualizar
                await updatePerfilPromotora(editingId, { nome: inputValue });
                toast.success("Perfil atualizado!");
            } else {
                // Criar
                await createPerfilPromotora({ nome: inputValue });
                toast.success("Perfil criado!");
            }

            await fetchPerfis(); // Recarrega a lista
            onChange(); // Avisa o pai
            resetForm();

        } catch (error: any) {
            // Tratamento de erro (ex: nome duplicado)
            const msg = error.response?.data?.message || "Erro ao salvar perfil.";
            setErrorMsg(msg);
            toast.error(msg);
        } finally {
            setIsSaving(false);
        }
    };

    const handleEdit = (perfil: PerfilPromotoraInterface) => {
        setEditingId(perfil.id);
        setInputValue(perfil.nome);
        setErrorMsg(null);
    };

    const handleDelete = async () => {
        if (!perfilToDelete) return;
        try {
            await deletePerfilPromotora(perfilToDelete);
            toast.success("Perfil excluído.");
            await fetchPerfis();
            onChange();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Erro ao excluir perfil.");
        } finally {
            setPerfilToDelete(null);
        }
    };

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-md bg-white p-0 overflow-hidden flex flex-col max-h-[80vh]">
                    <DialogHeader className="p-6 pb-2 border-b bg-gray-50">
                        <DialogTitle>Gerenciar Perfis</DialogTitle>
                        <DialogDescription>Adicione, edite ou remova tipos de perfil.</DialogDescription>
                    </DialogHeader>

                    <div className="p-4 space-y-4 flex-1 overflow-hidden flex flex-col">

                        {/* Área de Input (Cadastro/Edição) */}
                        <div className="flex flex-col gap-2">
                            <div className="flex gap-2 items-end">
                                <div className="flex-1">
                                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1 block">
                                        {editingId ? "Editando Perfil" : "Novo Perfil"}
                                    </label>
                                    <Input
                                        value={inputValue}
                                        onChange={(e) => setInputValue(e.target.value)}
                                        placeholder="Ex: Recepcionista Bilíngue"
                                        className={cn(errorMsg && "border-red-500 focus-visible:ring-red-500")}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSave()} label={null} />
                                </div>
                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90 w-10 px-0")}
                                >
                                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingId ? <SaveIcon className="w-4 h-4" /> : <PlusIcon className="w-5 h-5" />)}
                                </Button>

                                {editingId && (
                                    <Button variant="ghost" onClick={resetForm} className="text-gray-500">
                                        <XIcon className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                            {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
                        </div>

                        {/* Lista de Perfis */}
                        <div className="flex-1 overflow-y-auto border rounded-md bg-gray-50 p-2">
                            {isLoading ? (
                                <div className="flex justify-center py-4"><Loader2 className="animate-spin text-gray-400" /></div>
                            ) : (
                                <ul className="space-y-1">
                                    {perfis.length === 0 ? (
                                        <li className="text-sm text-center text-gray-400 py-4 italic">Nenhum perfil cadastrado.</li>
                                    ) : (
                                        perfis.map(perfil => (
                                            <li key={perfil.id} className="group flex items-center justify-between p-2 rounded hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200 transition-all text-sm">
                                                <span className="font-medium text-gray-700">{perfil.nome}</span>
                                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                        onClick={() => handleEdit(perfil)}
                                                    >
                                                        <PencilIcon className="w-3.5 h-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        onClick={() => setPerfilToDelete(perfil.id)}
                                                    >
                                                        <TrashIcon className="w-3.5 h-3.5" />
                                                    </Button>
                                                </div>
                                            </li>
                                        ))
                                    )}
                                </ul>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Modal de Confirmação de Exclusão */}
            <ConfirmModal
                isOpen={!!perfilToDelete}
                onConfirm={handleDelete}
                onCancel={() => setPerfilToDelete(null)}
                message="Tem certeza que deseja excluir este perfil? Ele será removido de todas as promotoras vinculadas."
            />
        </>
    );
}