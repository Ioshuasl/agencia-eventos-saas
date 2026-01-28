// src/components/Whatsapp/IntegracaoEvolutionApiTab.tsx

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { Plus, Smartphone, Signal, Pencil, Trash, QrCode, Search, Copy, Check, RefreshCw } from 'lucide-react';

import { getInstancias, deleteInstancia, getConnectionStatus } from '@/api/Whatsapp/instanciaWhatsappService';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';
import InstanciaFormModal from './InstanciaFormModal';
import ConnectInstanceModal from './ConnectInstanceModal';

import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import ConfirmModal from '@/components/ui/ConfirmModal';

// Componente Skeleton Interno
const TableSkeleton = () => (
  <div className="space-y-4">
    {[1, 2, 3].map((i) => (
      <div key={i} className="bg-white border border-gray-100 rounded-xl p-5 flex items-center justify-between animate-pulse">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
          <div className="space-y-2">
            <div className="h-4 w-32 bg-gray-200 rounded"></div>
            <div className="h-3 w-24 bg-gray-200 rounded"></div>
          </div>
        </div>
        <div className="hidden md:flex gap-2">
          <div className="h-6 w-20 bg-gray-200 rounded"></div>
          <div className="h-6 w-20 bg-gray-200 rounded"></div>
        </div>
        <div className="h-8 w-24 bg-gray-200 rounded"></div>
      </div>
    ))}
  </div>
);

const IntegracaoEvolutionApiTab = () => {
  const [instancias, setInstancias] = useState<InstanciaWhatsappInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Estado para controlar status individualmente
  const [connectionStates, setConnectionStates] = useState<Record<string, string>>({});
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modais
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingInstancia, setEditingInstancia] = useState<InstanciaWhatsappInterface | null>(null);
  
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingInstancia, setDeletingInstancia] = useState<InstanciaWhatsappInterface | null>(null);
  
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [connectingInstancia, setConnectingInstancia] = useState<InstanciaWhatsappInterface | null>(null);

  // Função para buscar status em tempo real
  const fetchStatuses = useCallback(async (listaInstancias: InstanciaWhatsappInterface[]) => {
    setIsLoadingStatus(true);
    const novosStatus: Record<string, string> = {};

    // Filtra apenas instâncias que estão marcadas como "Ativa" no banco
    const instanciasAtivas = listaInstancias.filter(i => i.ativa);

    try {
      const promises = instanciasAtivas.map(async (inst) => {
        try {
          const data = await getConnectionStatus(inst.nome_api);
          novosStatus[inst.nome_api] = data.instance?.state || 'unknown';
        } catch (error) {
          novosStatus[inst.nome_api] = 'error'; 
        }
      });

      await Promise.all(promises);
      setConnectionStates(prev => ({ ...prev, ...novosStatus }));
    } catch (err) {
      console.error("Erro ao buscar status em lote", err);
    } finally {
      setIsLoadingStatus(false);
    }
  }, []);

  const fetchInstancias = async () => {
    setIsLoading(true);
    try {
      const data = await getInstancias();
      setInstancias(data);
      fetchStatuses(data);
    } catch (error) {
      toast.error("Erro no carregamento", { description: "Não foi possível buscar as instâncias." });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchInstancias(); }, []);

  const filteredInstancias = instancias.filter(inst => 
    inst.nome_api.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (inst.numero_telefone && inst.numero_telefone.includes(searchTerm))
  );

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
      toast.success("Instância removida", {
        description: `A instância ${deletingInstancia.nome_api} foi excluída.`
      });
      fetchInstancias();
    } catch (error) {
      toast.error("Erro ao remover", {
        description: "Não foi possível excluir a instância. Verifique se ela está conectada."
      });
    } finally {
      setIsDeleteOpen(false);
      setDeletingInstancia(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copiado!", { duration: 1000 });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getBadgeStyle = (label: string) => {
    const lower = label.toLowerCase();
    if (lower.includes('financeiro') || lower.includes('venda')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (lower.includes('suporte') || lower.includes('sac')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (lower.includes('erro') || lower.includes('alerta')) return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-gray-50 text-gray-600 border-gray-200';
  };

  const renderStatus = (instancia: InstanciaWhatsappInterface) => {
    if (!instancia.ativa) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/10">
          <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
          Desativada
        </span>
      );
    }

    const state = connectionStates[instancia.nome_api];

    if (state === undefined && isLoadingStatus) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-600/20">
          <RefreshCw className="w-3 h-3 animate-spin" />
          Verificando...
        </span>
      );
    }

    switch (state) {
      case 'open':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20">
            <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse"></span>
            Conectado
          </span>
        );
      case 'close':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
            Desconectado
          </span>
        );
      case 'connecting':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-600/20">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
            Conectando...
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700 ring-1 ring-inset ring-yellow-600/20" title="Instância pode estar desligada na API">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-600"></span>
            Offline API
          </span>
        );
      default:
        return (
           <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-500/10">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
            Aguardando
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto">
      
      {/* Header com Busca */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Signal className="w-7 h-7 text-green-600" />
            Instâncias WhatsApp
          </h3>
          <p className="text-gray-500 mt-1">Gerencie suas conexões com a Evolution API.</p>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar por nome ou telefone..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#e30613]/10 focus:border-[#e30613] transition-all"
            />
          </div>

          <button
            onClick={() => { setEditingInstancia(null); setIsFormOpen(true); }}
            className="flex items-center justify-center h-10 px-5 bg-[#e30613] hover:bg-[#c40511] text-white text-sm font-medium rounded-lg shadow-sm hover:shadow-md transition-all active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova
          </button>
        </div>
      </div>

      {/* Lista Principal */}
      <div className="space-y-4">
        {isLoading ? (
          <TableSkeleton />
        ) : filteredInstancias.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200 border-dashed">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900">
              {searchTerm ? 'Nenhum resultado encontrado' : 'Nenhuma instância configurada'}
            </h4>
            <p className="text-gray-500 text-sm mt-1">
              {searchTerm ? `Não encontramos nada para "${searchTerm}"` : 'Crie sua primeira conexão para começar.'}
            </p>
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="mt-4 text-sm text-[#e30613] hover:underline">
                Limpar busca
              </button>
            )}
          </div>
        ) : (
          filteredInstancias.map(instancia => {
            // Recupera o status atual
            const status = connectionStates[instancia.nome_api];
            
            return (
              <div 
                key={instancia.id} 
                onClick={() => handleEdit(instancia)}
                className="group relative bg-white border border-gray-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all cursor-pointer"
              >
                {/* Info + Copy */}
                <div className="flex items-center gap-4 min-w-[220px]">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${instancia.ativa ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 group-hover:text-[#e30613] transition-colors line-clamp-1">
                      {instancia.nome_api}
                    </h4>
                    <div 
                      className="flex items-center gap-1.5 mt-0.5 text-gray-500 hover:text-gray-800 transition-colors group/copy"
                      onClick={(e) => { e.stopPropagation(); copyToClipboard(instancia.numero_telefone || '', `phone-${instancia.id}`); }}
                      title="Clique para copiar"
                    >
                      <p className="text-sm font-mono">{instancia.numero_telefone || 'Sem número'}</p>
                      {copiedId === `phone-${instancia.id}` ? (
                        <Check className="w-3 h-3 text-green-500" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-0 group-hover/copy:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex-1 flex flex-wrap gap-2">
                  {(instancia.funcoes_vinculadas || []).map((key, idx) => {
                    const label = NOTIFICACAO_OPCOES[key] || key;
                    return (
                      <span 
                        key={idx} 
                        className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border ${getBadgeStyle(label)}`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>

                {/* Status & Actions */}
                <div className="flex items-center justify-between w-full md:w-auto gap-6 mt-2 md:mt-0 pl-0 md:pl-6 md:border-l md:border-gray-100">
                  <div className="flex flex-col items-end min-w-[80px]">
                    <span className="text-[10px] uppercase font-bold text-gray-400 mb-1 flex items-center gap-1">
                      Status
                      <button 
                        onClick={(e) => { e.stopPropagation(); fetchStatuses(instancias); }}
                        className="hover:text-[#e30613] transition-colors"
                        title="Atualizar status"
                      >
                        <RefreshCw className={`w-3 h-3 ${isLoadingStatus ? 'animate-spin' : ''}`} />
                      </button>
                    </span>
                    
                    {renderStatus(instancia)}
                  </div>

                  <div className="flex items-center gap-1">
                    {/* EXIBIÇÃO CONDICIONAL DO BOTÃO QR CODE:
                       Se status for 'open' (conectado), não renderiza o botão.
                       Mostra em 'close', 'connecting' ou se ainda for undefined/error.
                    */}
                    {status !== 'open' && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleConnect(instancia); }} 
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                        title="Conectar"
                      >
                        <QrCode className="w-5 h-5" />
                      </button>
                    )}
                    
                    <button onClick={(e) => { e.stopPropagation(); handleEdit(instancia); }} className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" title="Editar">
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(instancia); }} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Excluir">
                      <Trash className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <InstanciaFormModal 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSuccess={fetchInstancias} 
        instanciaToEdit={editingInstancia} 
      />
      
      <ConnectInstanceModal 
        isOpen={isConnectOpen} 
        onClose={() => {
            setIsConnectOpen(false);
            fetchStatuses(instancias);
        }} 
        instancia={connectingInstancia} 
      />
      
      <ConfirmModal
        isOpen={isDeleteOpen}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Instância?"
        message={`Tem certeza que deseja excluir permanentemente a instância "${deletingInstancia?.nome_api}"? Isso interromperá todas as automações vinculadas.`}
        confirmLabel="Sim, excluir"
        cancelLabel="Cancelar"
        variant="danger"
      />

    </div>
  );
};

export default IntegracaoEvolutionApiTab;