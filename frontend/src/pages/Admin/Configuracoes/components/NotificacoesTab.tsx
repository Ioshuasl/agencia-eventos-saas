import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BellRing, Wallet, FileText, Clock, Smartphone, Loader2, Camera, AlertTriangle, RadioReceiver } from 'lucide-react';

import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { getUsuarios, updateDistribuicaoNotificacao } from '@/api/Usuario/usuarioService';
import { getInstancias, updateInstancia } from '@/api/Whatsapp/instanciaWhatsappService';

import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface'; 
import { UserMultiSelect } from './UserMultiSelect';

// --- Utilitários Visuais ---
const getIconForType = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento') || key.includes('diaria')) 
    return <Wallet className="w-6 h-6" />;
  if (key.includes('atraso'))
    return <AlertTriangle className="w-6 h-6" />;
  if (key.includes('ponto') || key.includes('cronograma')) 
    return <Clock className="w-6 h-6" />;
  if (key.includes('escala_alterada'))
    return <Clock className="w-6 h-6" />;
  if (key.includes('relatorio')) 
    return <FileText className="w-6 h-6" />;
  if (key.includes('fotos'))
    return <Camera className="w-6 h-6" />;
  return <BellRing className="w-6 h-6" />;
};

// Cores temáticas para o ícone
const getThemeColor = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento')) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
  if (key.includes('atraso')) return 'text-red-600 bg-red-50 border-red-100';
  if (key.includes('ponto') || key.includes('escala')) return 'text-blue-600 bg-blue-50 border-blue-100';
  if (key.includes('relatorio')) return 'text-orange-600 bg-orange-50 border-orange-100';
  if (key.includes('fotos')) return 'text-pink-600 bg-pink-50 border-pink-100';
  return 'text-gray-600 bg-gray-50 border-gray-200';
};

// --- Switch Grande (Master Toggle) ---
const MasterSwitch = ({ checked, onChange, disabled }: { checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`
      group relative flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none 
      ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      ${checked ? 'bg-green-500' : 'bg-gray-200 hover:bg-gray-300'}
    `}
  >
    <span className="sr-only">Ativar notificação</span>
    <span
      className={`
        pointer-events-none block h-7 w-7 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
        ${checked ? 'translate-x-6' : 'translate-x-0'}
      `}
    />
  </button>
);

const NotificacoesTab = () => {
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [instancias, setInstancias] = useState<InstanciaWhatsappInterface[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  const [savingUsersKey, setSavingUsersKey] = useState<string | null>(null);
  const [savingInstanceKey, setSavingInstanceKey] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [usersData, instanciasData] = await Promise.all([
          getUsuarios(),
          getInstancias()
      ]);
      setUsuarios(usersData);
      setInstancias(instanciasData);
    } catch (error) {
      toast.error("Erro no carregamento", { description: "Falha ao buscar configurações." });
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleUpdateUsers = async (tipoNotificacao: string, newSelectedIds: number[]) => {
    setSavingUsersKey(tipoNotificacao);
    try {
      await updateDistribuicaoNotificacao(tipoNotificacao, newSelectedIds);
      setUsuarios(prev => prev.map(u => ({
        ...u,
        configuracao_notificacoes: {
          ...u.configuracao_notificacoes,
          [tipoNotificacao]: newSelectedIds.includes(u.id)
        }
      })));
      toast.success("Destinatários salvos!");
    } catch (error) {
      toast.error("Erro ao salvar destinatários.");
    } finally {
      setSavingUsersKey(null);
    }
  };

  const handleInstanceChange = async (tipoNotificacao: string, newInstanciaIdStr: string) => {
    const newInstanciaId = newInstanciaIdStr === "none" ? null : Number(newInstanciaIdStr);
    setSavingInstanceKey(tipoNotificacao);

    try {
      const currentOwner = instancias.find(i => i.funcoes_vinculadas?.includes(tipoNotificacao));
      if (currentOwner?.id === newInstanciaId) return;

      const promises = [];
      if (currentOwner) {
        const funcoesAtualizadas = currentOwner.funcoes_vinculadas.filter(f => f !== tipoNotificacao);
        promises.push(updateInstancia(currentOwner.id, { funcoes_vinculadas: funcoesAtualizadas }));
      }
      if (newInstanciaId) {
        const newOwner = instancias.find(i => i.id === newInstanciaId);
        if (newOwner) {
           const funcoesAtualizadas = [...(newOwner.funcoes_vinculadas || []), tipoNotificacao];
           promises.push(updateInstancia(newOwner.id, { funcoes_vinculadas: funcoesAtualizadas }));
        }
      }
      await Promise.all(promises);
      await loadAll();
      
      if (newInstanciaId === null) toast.info("Notificação desativada.");
      else toast.success("Instância de envio atualizada.");

    } catch (error) {
      toast.error("Erro ao alterar instância.");
    } finally {
      setSavingInstanceKey(null);
    }
  };

  const handleToggle = async (tipo: string, isEnabled: boolean) => {
    if (!isEnabled) {
      await handleInstanceChange(tipo, "none");
    } else {
      const firstActive = instancias.find(i => i.ativa);
      if (firstActive) {
        await handleInstanceChange(tipo, String(firstActive.id));
      } else {
        toast.warning("Sem instâncias ativas", { description: "Conecte um WhatsApp primeiro." });
      }
    }
  };

  const getSelectedIds = (tipo: string) => usuarios.filter(u => u.configuracao_notificacoes?.[tipo]).map(u => u.id);
  const getSendingInstance = (tipo: string) => instancias.find(i => i.funcoes_vinculadas?.includes(tipo));

  if (isLoadingData) {
    return <div className="flex justify-center h-40 items-center"><Loader2 className="w-8 h-8 animate-spin text-gray-400"/></div>;
  }

  // --- Subcomponente: Apenas o Dropdown de Instância ---
  const InstanceDropdown = ({ tipo, isEnabled }: { tipo: string; isEnabled: boolean }) => {
    const sendingInstance = getSendingInstance(tipo);
    const isLoading = savingInstanceKey === tipo;
    const value = sendingInstance ? String(sendingInstance.id) : "none";

    return (
      <div className="flex flex-col gap-1.5">
         <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Canal de Envio</span>
         <div className="relative w-full md:w-56 h-10">
             {isLoading && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
                    <Loader2 className="w-4 h-4 animate-spin text-[#e30613]" />
                </div>
             )}
             
             {!isEnabled ? (
                 <div className="w-full h-full bg-gray-50 border border-gray-200 border-dashed rounded-lg flex items-center px-3 gap-2 text-gray-400 select-none">
                    <RadioReceiver className="w-4 h-4 opacity-50" />
                    <span className="text-xs font-medium italic">Desligado</span>
                 </div>
             ) : (
                 <div className="relative w-full h-full group">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none text-green-600">
                        <Smartphone className="w-4 h-4" />
                    </div>
                    <select
                        value={value}
                        onChange={(e) => handleInstanceChange(tipo, e.target.value)}
                        disabled={isLoading}
                        className={`
                            w-full h-full pl-9 pr-8 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 
                            appearance-none focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500
                            transition-all cursor-pointer hover:border-gray-300 shadow-sm
                        `}
                    >
                        {instancias.map(inst => (
                            <option key={inst.id} value={String(inst.id)}>
                                {inst.nome_api} {inst.ativa ? '' : '(OFF)'}
                            </option>
                        ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                 </div>
             )}
         </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="border-b border-gray-200 pb-5">
         <h3 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <div className="bg-red-50 p-2 rounded-lg">
                <BellRing className="w-6 h-6 text-[#e30613]" />
            </div>
            Central de Notificações
         </h3>
         <p className="text-gray-500 mt-2 max-w-2xl text-sm">
            Gerencie o roteamento de alertas do sistema. Use os interruptores à esquerda para ativar ou desativar rapidamente.
         </p>
      </div>

      {/* Lista de Rows */}
      <div className="grid gap-4">
          {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
            const selectedIds = getSelectedIds(key);
            const isEnabled = !!getSendingInstance(key);
            const themeClass = getThemeColor(key);
            const isLoading = savingInstanceKey === key;
            
            return (
              <div 
                key={key} 
                className={`
                    relative bg-white border rounded-xl flex flex-col md:flex-row md:items-center transition-all duration-300
                    ${isEnabled ? 'border-gray-200 shadow-sm' : 'border-gray-100 bg-gray-50/40'}
                `}
              >
                
                {/* 1. Master Switch (Responsivo: Borda embaixo no mobile, na direita no desktop) */}
                <div className="flex-shrink-0 p-4 md:py-0 md:pr-4 md:pl-5 border-b md:border-b-0 md:border-r border-gray-100 flex items-center justify-between md:justify-center md:h-auto">
                    <span className="md:hidden text-xs font-bold text-gray-500 uppercase tracking-wider">Ativar Notificação</span>
                    <MasterSwitch 
                        checked={isEnabled} 
                        onChange={(checked) => handleToggle(key, checked)}
                        disabled={isLoading}
                    />
                </div>

                {/* Conteúdo Principal */}
                <div className={`flex flex-1 flex-col md:flex-row items-start md:items-center gap-6 p-5 md:pl-6 w-full ${!isEnabled ? 'opacity-40 grayscale pointer-events-none select-none' : ''} transition-all duration-300`}>
                    
                    {/* 2. Identificação */}
                    <div className="flex items-center gap-4 min-w-[240px] flex-1 w-full md:w-auto">
                        <div className={`
                            w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border shadow-sm
                            ${themeClass}
                        `}>
                            {getIconForType(key)}
                        </div>
                        <div>
                            <h4 className="text-base font-bold text-gray-800 leading-tight">{label}</h4>
                            <p className="text-xs text-gray-500 mt-1">
                                Disparos automáticos para este evento.
                            </p>
                        </div>
                    </div>

                    {/* Divisor Desktop */}
                    <div className="hidden md:block w-px h-12 bg-gray-100"></div>

                    {/* 3. Dropdown de Instância */}
                    <div className="w-full md:w-auto flex-shrink-0">
                        <InstanceDropdown tipo={key} isEnabled={isEnabled} />
                    </div>

                    {/* Divisor Desktop */}
                    <div className="hidden md:block w-px h-12 bg-gray-100"></div>

                    {/* 4. Destinatários */}
                    <div className="w-full md:flex-1 min-w-[280px] flex flex-col gap-1.5">
                        <div className="flex justify-between items-baseline">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Destinatários</span>
                            <span className="text-[10px] font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                                {selectedIds.length}
                            </span>
                        </div>
                        <UserMultiSelect 
                            allUsers={usuarios}
                            selectedUserIds={selectedIds}
                            onUpdate={(ids) => handleUpdateUsers(key, ids)}
                            isLoading={savingUsersKey === key}
                        />
                    </div>
                </div>

              </div>
            )
          })}
      </div>
    </div>
  );
};

export default NotificacoesTab;