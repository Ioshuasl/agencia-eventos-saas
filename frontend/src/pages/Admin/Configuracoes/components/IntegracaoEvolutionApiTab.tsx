import { useEffect, useState } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { Plus, Smartphone, Signal, MoreVertical, Pencil, Trash, QrCode, LayoutGrid, List } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { getInstancias, deleteInstancia } from '@/api/Whatsapp/instanciaWhatsappService';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';
import InstanciaFormModal from './InstanciaFormModal';
import ConnectInstanceModal from './ConnectInstanceModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';

const IntegracaoEvolutionApiTab = () => {
  const [instancias, setInstancias] = useState<InstanciaWhatsappInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modais de CRUD
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingInstancia, setEditingInstancia] = useState<InstanciaWhatsappInterface | null>(null);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingInstancia, setDeletingInstancia] = useState<InstanciaWhatsappInterface | null>(null);

  // Novo Modal de Conexão
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [connectingInstancia, setConnectingInstancia] = useState<InstanciaWhatsappInterface | null>(null);

  const fetchInstancias = async () => {
    setIsLoading(true);
    try {
      const data = await getInstancias();
      setInstancias(data);
    } catch (error) {
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro no carregamento", {
        description: "Não foi possível buscar as instâncias cadastradas."
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInstancias();
  }, []);

  const handleEdit = (instancia: InstanciaWhatsappInterface) => {
    setEditingInstancia(instancia);
    setIsFormOpen(true);
  };

  const handleDelete = (instancia: InstanciaWhatsappInterface) => {
    setDeletingInstancia(instancia);
    setIsDeleteOpen(true);
  };

  const handleConnect = (instancia: InstanciaWhatsappInterface) => {
    setConnectingInstancia(instancia);
    setIsConnectOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingInstancia) return;
    try {
      await deleteInstancia(deletingInstancia.id);
      // 👇 [MUDANÇA] Sonner
      toast.success("Instância removida", {
        description: `A instância ${deletingInstancia.nome_api} foi excluída com sucesso.`
      });
      fetchInstancias();
    } catch (error) {
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro ao remover", {
        description: "Não foi possível excluir a instância."
      });
    } finally {
      setIsDeleteOpen(false);
      setDeletingInstancia(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-xl border border-gray-200 shadow-sm gap-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Signal className="w-6 h-6 text-green-600" />
            Instâncias WhatsApp
          </h3>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            Gerencie suas instâncias da Evolution API.
          </p>
        </div>


        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode('grid')}
            className={`h-8 px-3 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <LayoutGrid className="w-4 h-4 mr-2" /> Grid
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setViewMode('list')}
            className={`h-8 px-3 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <List className="w-4 h-4 mr-2" /> Lista
          </Button>

          <Button
            onClick={() => { setEditingInstancia(null); setIsFormOpen(true); }}
            className="bg-[#e30613] hover:bg-[#e30613]/90 text-white shadow-md"
          >
            <Plus className="w-4 h-4 mr-2" />Nova Instância
          </Button>
        </div>
      </div>

      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {instancias.map(instancia => (
            <div key={instancia.id} className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 flex flex-col hover:shadow-md transition-all cursor-pointer" onClick={() => handleEdit(instancia)}>


              <div className="flex items-center justify-between">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${instancia.ativa ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                  <Smartphone className="w-6 h-6" />
                </div>


                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-gray-400 hover:text-gray-700"
                      // 👇 Impede que clicar nos "três pontinhos" abra o card
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="end" className='bg-white border-gray-300'>
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation(); // 👇 Impede propagação para o card pai
                        handleConnect(instancia);
                      }}
                      className="cursor-pointer"
                    >
                      <QrCode className="w-4 h-4 mr-2 text-blue-600" /> Conectar / QR Code
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation(); // 👇 Impede propagação
                        handleEdit(instancia);
                      }}
                      className="cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 mr-2" /> Editar
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation(); // 👇 Impede propagação
                        handleDelete(instancia);
                      }}
                      className="text-red-600 cursor-pointer"
                    >
                      <Trash className="w-4 h-4 mr-2" /> Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>


              <h3 className="font-semibold text-gray-900 mt-4">{instancia.nome_api}</h3>
              <p className="text-xs text-gray-500 font-mono">{instancia.numero_telefone || 'Sem número'}</p>


              <div className="flex flex-wrap gap-1 mt-3">
                {(instancia.funcoes_vinculadas || []).map((key, idx) => (
                  <Badge key={idx} variant="secondary" className="bg-gray-100 text-gray-600 text-xs">
                    {NOTIFICACAO_OPCOES[key] || key}
                  </Badge>
                ))}
              </div>


              <div className="mt-3">
                {instancia.ativa ? (
                  <Badge className="bg-green-100 text-green-700 border-0">Ativa</Badge>
                ) : (
                  <Badge variant="outline" className="text-gray-500 border-gray-300">Inativa</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lista */}
      {viewMode === 'list' && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-gray-50/50">
              <TableRow>
                <TableHead className="py-4 pl-6">Identificação</TableHead>
                <TableHead>Responsabilidades</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                    Carregando instâncias...
                  </TableCell>
                </TableRow>
              ) : instancias.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center text-gray-500">
                    Nenhuma instância configurada.
                  </TableCell>
                </TableRow>
              ) : (
                instancias.map((instancia) => (
                  <TableRow key={instancia.id} className="group hover:bg-gray-50/50 transition-colors cursor-pointer" onClick={() => handleEdit(instancia)}>
                    <TableCell className="py-4 pl-6">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${instancia.ativa ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{instancia.nome_api}</p>
                          <p className="text-xs text-gray-500 font-mono">{instancia.numero_telefone || 'Sem número'}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 max-w-md">
                        {instancia.funcoes_vinculadas && instancia.funcoes_vinculadas.length > 0 ? (
                          instancia.funcoes_vinculadas.map((funcKey, idx) => (
                            <Badge key={idx} variant="secondary" className="bg-gray-100 text-gray-600 hover:bg-gray-200 border-gray-200 font-normal">
                              {NOTIFICACAO_OPCOES[funcKey] || funcKey}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-gray-400 italic">Nenhuma função vinculada</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {instancia.ativa ? (
                        <Badge className="bg-green-100 text-green-700 hover:bg-green-200 shadow-none border-0">
                          Ativa
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-gray-500 border-gray-300">
                          Inativa
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-400 hover:text-gray-700"
                            // 👇 Impede que clicar nos "três pontinhos" abra o card
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent align="end" className='bg-white border-gray-300'>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation(); // 👇 Impede propagação para o card pai
                              handleConnect(instancia);
                            }}
                            className="cursor-pointer"
                          >
                            <QrCode className="w-4 h-4 mr-2 text-blue-600" /> Conectar / QR Code
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation(); // 👇 Impede propagação
                              handleEdit(instancia);
                            }}
                            className="cursor-pointer"
                          >
                            <Pencil className="w-4 h-4 mr-2" /> Editar
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation(); // 👇 Impede propagação
                              handleDelete(instancia);
                            }}
                            className="text-red-600 cursor-pointer"
                          >
                            <Trash className="w-4 h-4 mr-2" /> Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <InstanciaFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={fetchInstancias}
        instanciaToEdit={editingInstancia}
      />

      <ConnectInstanceModal
        isOpen={isConnectOpen}
        onClose={() => setIsConnectOpen(false)}
        instancia={connectingInstancia}
      />

      <ConfirmModal
        isOpen={isDeleteOpen}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={confirmDelete}
        message={`Tem certeza que deseja excluir a instância "${deletingInstancia?.nome_api}"? Isso pode interromper envios associados.`}
      />

    </div>
  );
};

export default IntegracaoEvolutionApiTab;