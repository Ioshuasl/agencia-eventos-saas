import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { Search, Download, Loader2, Check, X, Users, RefreshCw } from 'lucide-react';
import { getRemoteGroups, importSelectedGroups, type RemoteGroup } from '@/api/Whatsapp/grupoWhatsappService';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';

interface ImportarGruposModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  instancias: InstanciaWhatsappInterface[];
}

const ImportarGruposModal = ({ isOpen, onClose, onSuccess, instancias }: ImportarGruposModalProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedInstancia, setSelectedInstancia] = useState<string>('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [remoteGroups, setRemoteGroups] = useState<RemoteGroup[]>([]);
  const [selectedJids, setSelectedJids] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Reinicia o modal ao fechar
  const handleClose = () => {
    setStep(1);
    setSelectedInstancia('');
    setRemoteGroups([]);
    setSelectedJids([]);
    setSearchTerm('');
    onClose();
  };

  // Passo 1 -> 2: Buscar Grupos
  const handleFetchGroups = async () => {
    if (!selectedInstancia) return;
    
    setIsLoading(true);
    try {
      // Busca o nome da API baseado no ID selecionado
      const inst = instancias.find(i => String(i.id) === selectedInstancia);
      if (!inst) throw new Error("Instância não encontrada");

      const data = await getRemoteGroups(inst.nome_api);
      setRemoteGroups(data);
      setStep(2);
    } catch (error) {
      toast.error("Erro ao buscar grupos", { description: "Verifique se a instância está conectada." });
    } finally {
      setIsLoading(false);
    }
  };

  // Passo 2: Importar Selecionados
  const handleImport = async () => {
    if (selectedJids.length === 0) return;

    setIsLoading(true);
    try {
      const payload = remoteGroups
        .filter(g => selectedJids.includes(g.jid))
        .map(g => ({ jid: g.jid, nome: g.subject }));

      const res = await importSelectedGroups(payload);
      
      toast.success("Importação concluída!", {
        description: `${res.novos_inseridos} novos grupos adicionados ao sistema.`
      });
      onSuccess();
      handleClose();
    } catch (error) {
      toast.error("Erro na importação.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelect = (jid: string) => {
    setSelectedJids(prev => 
      prev.includes(jid) ? prev.filter(id => id !== jid) : [...prev, jid]
    );
  };

  const toggleSelectAll = () => {
    if (selectedJids.length === filteredGroups.length) {
      setSelectedJids([]);
    } else {
      setSelectedJids(filteredGroups.map(g => g.jid));
    }
  };

  // Filtro Local Otimizado
  const filteredGroups = useMemo(() => {
    if (!searchTerm) return remoteGroups;
    const lower = searchTerm.toLowerCase();
    return remoteGroups.filter(g => g.subject.toLowerCase().includes(lower));
  }, [remoteGroups, searchTerm]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[600px] flex flex-col max-h-[85vh] overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <div className="bg-white p-1.5 rounded-lg border border-gray-200 shadow-sm">
                <Download className="w-5 h-5 text-blue-600" />
              </div>
              Importar Grupos
            </h3>
            <p className="text-sm text-gray-500 mt-1 pl-1">
              {step === 1 ? 'Selecione a origem dos grupos.' : `Selecione os grupos para importar.`}
            </p>
          </div>
          <button onClick={handleClose} className="p-2 hover:bg-white rounded-full text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          
          {step === 1 && (
            <div className="space-y-4 py-8">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 ml-1">Escolha a Instância Conectada</label>
                <select
                  value={selectedInstancia}
                  onChange={(e) => setSelectedInstancia(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all bg-white cursor-pointer"
                >
                  <option value="">Selecione...</option>
                  {instancias.filter(i => i.ativa).map(inst => (
                    <option key={inst.id} value={inst.id}>{inst.nome_api}</option>
                  ))}
                </select>
              </div>
              
              <div className="bg-blue-50 text-blue-700 p-4 rounded-xl text-xs leading-relaxed">
                ℹ️ Esta ação irá listar todos os grupos que a instância participa no WhatsApp. 
                <br/>Você poderá selecionar quais deseja trazer para o sistema na próxima etapa.
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 h-full flex flex-col">
              {/* Barra de Busca e Filtros */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder={`Buscar em ${remoteGroups.length} grupos...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-transparent rounded-lg text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all outline-none"
                  />
                </div>
                <button 
                  onClick={toggleSelectAll}
                  className="px-3 py-2 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  {selectedJids.length === filteredGroups.length ? 'Desmarcar Todos' : 'Marcar Todos'}
                </button>
              </div>

              {/* Lista Scrollável */}
              <div className="flex-1 overflow-y-auto border border-gray-100 rounded-xl bg-gray-50/30 p-2 space-y-1 min-h-[300px]">
                {filteredGroups.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm">
                    <Search className="w-8 h-8 mb-2 opacity-20" />
                    Nenhum grupo encontrado.
                  </div>
                ) : (
                  filteredGroups.map(group => {
                    const isSelected = selectedJids.includes(group.jid);
                    return (
                      <div 
                        key={group.jid}
                        onClick={() => toggleSelect(group.jid)}
                        className={`
                          flex items-center gap-3 p-3 rounded-lg cursor-pointer border transition-all select-none
                          ${isSelected ? 'bg-white border-blue-500 shadow-sm ring-1 ring-blue-500/10' : 'bg-white border-gray-200 hover:border-blue-300'}
                        `}
                      >
                        <div className={`
                          w-5 h-5 rounded border flex items-center justify-center transition-all shrink-0
                          ${isSelected ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'}
                        `}>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${isSelected ? 'text-blue-900' : 'text-gray-700'}`}>
                            {group.subject}
                          </p>
                          <p className="text-[10px] text-gray-400 truncate font-mono">{group.jid}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              
              <div className="text-right text-xs text-gray-500">
                {selectedJids.length} grupos selecionados
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
          >
            Cancelar
          </button>

          {step === 1 ? (
            <button
              onClick={handleFetchGroups}
              disabled={isLoading || !selectedInstancia}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-200 hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              {isLoading ? 'Buscando...' : 'Carregar Grupos'}
            </button>
          ) : (
            <button
              onClick={handleImport}
              disabled={isLoading || selectedJids.length === 0}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-xl shadow-md shadow-green-200 hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isLoading ? 'Importando...' : `Importar (${selectedJids.length})`}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};

export default ImportarGruposModal;