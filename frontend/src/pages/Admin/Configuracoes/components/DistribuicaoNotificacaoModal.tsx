import { useEffect, useState } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { Search, Check, User } from 'lucide-react';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { LoadingButton } from '@/components/ui/LoadingButton';

import { getUsuarios, updateDistribuicaoNotificacao } from '@/api/Usuario/usuarioService';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';

interface DistribuicaoNotificacaoModalProps {
    isOpen: boolean;
    onClose: () => void;
    tipoNotificacao: string | null; 
}

const DistribuicaoNotificacaoModal = ({ isOpen, onClose, tipoNotificacao }: DistribuicaoNotificacaoModalProps) => {
    const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen && tipoNotificacao) {
            const loadData = async () => {
                setIsLoading(true);
                try {
                    const data = await getUsuarios();
                    setUsuarios(data);

                    const preSelected = data
                        .filter(u => u.configuracao_notificacoes && u.configuracao_notificacoes[tipoNotificacao] === true)
                        .map(u => u.id);

                    setSelectedIds(preSelected);
                } catch (error) {
                    // 👇 [MUDANÇA] Sonner
                    toast.error("Erro no carregamento", {
                        description: "Não foi possível buscar a lista de usuários."
                    });
                } finally {
                    setIsLoading(false);
                }
            };
            loadData();
        } else {
            setSearchTerm('');
            setSelectedIds([]);
        }
    }, [isOpen, tipoNotificacao]);

    const toggleUser = (id: number) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(userId => userId !== id) : [...prev, id]
        );
    };

    const handleSave = async () => {
        if (!tipoNotificacao) return;
        setIsSaving(true);
        try {
            await updateDistribuicaoNotificacao(tipoNotificacao, selectedIds);
            
            // 👇 [MUDANÇA] Sonner
            toast.success("Distribuição atualizada", {
                description: "Configurações salvas com sucesso!"
            });
            onClose();
        } catch (error) {
            // 👇 [MUDANÇA] Sonner
            toast.error("Erro ao salvar", {
                description: "Ocorreu um problema ao atualizar as permissões."
            });
        } finally {
            setIsSaving(false);
        }
    };

    const filteredUsers = usuarios.filter(u =>
        u.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const labelNotificacao = tipoNotificacao ? NOTIFICACAO_OPCOES[tipoNotificacao] : '';

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px] bg-white flex flex-col h-[80vh]">
                <DialogHeader>
                    <DialogTitle>Destinatários</DialogTitle>
                    <DialogDescription>
                        Quem deve receber: <span className="font-semibold text-gray-800">{labelNotificacao}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="relative mb-2">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
                    <Input
                        placeholder="Buscar usuário..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)} label={null} />
                </div>

                <ScrollArea className="flex-1 pr-4 border rounded-md p-2">
                    {isLoading ? (
                        <p className="text-center text-sm text-gray-500 py-4">Carregando...</p>
                    ) : (
                        <div className="space-y-1">
                            {filteredUsers.length > 0 ? filteredUsers.map(user => {
                                const isSelected = selectedIds.includes(user.id);
                                return (
                                    <div
                                        key={user.id}
                                        className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-colors ${isSelected ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100 hover:bg-gray-50'}`}
                                        onClick={() => toggleUser(user.id)}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isSelected ? 'bg-[#e30613] text-white' : 'bg-gray-200 text-gray-500'}`}>
                                                {isSelected ? <Check className="w-4 h-4" /> : <User className="w-4 h-4" />}
                                            </div>
                                            <div>
                                                <p className={`text-sm font-medium ${isSelected ? 'text-[#e30613]' : 'text-gray-700'}`}>{user.nome}</p>
                                                <p className="text-xs text-gray-500">{user.numero_telefone || 'Sem telefone'}</p>
                                            </div>
                                        </div>
                                        <Checkbox checked={isSelected} className="data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]" />
                                    </div>
                                )
                            }) : (
                                <p className="text-center text-sm text-gray-400 py-4">Nenhum usuário encontrado.</p>
                            )}
                        </div>
                    )}
                </ScrollArea>

                <div className="flex justify-between items-center py-2 bg-gray-50 px-3 rounded-md mt-2">
                    <span className="text-sm text-gray-600">
                        Selecionados: <strong>{selectedIds.length}</strong>
                    </span>
                    <Badge variant="outline" className="bg-white">Total: {usuarios.length}</Badge>
                </div>

                <DialogFooter className="mt-2">
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancelar</Button>
                    <LoadingButton
                        onClick={handleSave}
                        isLoading={isSaving}
                        className="bg-[#e30613] hover:bg-[#e30613]/90 text-white"
                    >
                        Salvar Alterações
                    </LoadingButton>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default DistribuicaoNotificacaoModal;