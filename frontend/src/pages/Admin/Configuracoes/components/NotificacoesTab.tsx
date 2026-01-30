import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { 
  BellRing, Wallet, FileText, Clock, Smartphone, Loader2, 
  Camera, AlertTriangle, RadioReceiver, Plus, ArrowRight, Download, MessageSquare, ChevronDown
} from 'lucide-react';

// Constantes de Mapeamento (Labels e Variantes de Menu)
// Nota: Mantemos NOTIFICATION_VARIANTS aqui pois define a estrutura de MENU, 
// enquanto as VARIÁVEIS de conteúdo virão do backend.
import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { NOTIFICATION_VARIANTS } from '@/constants/NotificationVariables'; 

import { getUsuarios, updateDistribuicaoNotificacao } from '@/api/Usuario/usuarioService';
import { getInstancias, updateInstancia } from '@/api/Whatsapp/instanciaWhatsappService';
import { getGrupos, updateGrupo } from '@/api/Whatsapp/grupoWhatsappService';
import { 
    getTemplate, 
    saveTemplate, 
    getNotificationVariables, // <--- Nova função da API
    type VariableDef          // <--- Tipo compartilhado
} from '@/api/Whatsapp/mensagemTemplateService';

import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface'; 
import { type GrupoWhatsappInterface } from '@/types/Whatsapp/GrupoWhatsappInterface';

import GrupoFormModal from './GrupoFormModal';
import ImportarGruposModal from './ImportarGruposModal';
import DestinatariosModal from './DestinatariosModal';
import TemplateBuilderModal from './TemplateBuilderModal';

// --- Utilitários Visuais ---
const getIconForType = (key: string) => {
  // Financeiro
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento') || key.includes('diaria')) return <Wallet className="w-6 h-6" />;
  // Críticos
  if (key.includes('atraso') || key.includes('atrasadas')) return <AlertTriangle className="w-6 h-6" />;
  // Operacional
  if (key.includes('ponto') || key.includes('cronograma') || key.includes('escala') || key.includes('lembrete')) return <Clock className="w-6 h-6" />;
  // Docs
  if (key.includes('relatorio')) return <FileText className="w-6 h-6" />;
  // Mídia
  if (key.includes('fotos')) return <Camera className="w-6 h-6" />;
  
  return <BellRing className="w-6 h-6" />;
};

const getThemeColor = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento')) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
  if (key.includes('atraso') || key.includes('atrasadas')) return 'text-red-600 bg-red-50 border-red-100';
  if (key.includes('ponto') || key.includes('escala') || key.includes('lembrete')) return 'text-blue-600 bg-blue-50 border-blue-100';
  if (key.includes('relatorio')) return 'text-orange-600 bg-orange-50 border-orange-100';
  if (key.includes('fotos')) return 'text-pink-600 bg-pink-50 border-pink-100';
  return 'text-gray-600 bg-gray-50 border-gray-200';
};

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
  const [grupos, setGrupos] = useState<GrupoWhatsappInterface[]>([]);
  
  // State para armazenar as variáveis vindas da API (Backend as Source of Truth)
  const [dynamicVariables, setDynamicVariables] = useState<Record<string, VariableDef[]>>({});
  
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [savingInstanceKey, setSavingInstanceKey] = useState<string | null>(null);

  // Estados dos Modais
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingDestinatariosKey, setEditingDestinatariosKey] = useState<string | null>(null);

  // Estado do Template Builder
  const [templateModalData, setTemplateModalData] = useState<{
    isOpen: boolean;
    tipo: string;
    variante: string;
    content: string;
    loading: boolean;
  }>({ isOpen: false, tipo: '', variante: '', content: '', loading: false });
  
  const [openVariantMenu, setOpenVariantMenu] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      // Agora buscamos também as variáveis dinamicamente
      const [usersData, instanciasData, gruposResponse, variablesData] = await Promise.all([
          getUsuarios(),
          getInstancias(),
          getGrupos(),
          getNotificationVariables() // <--- Chamada API
      ]);
      
      setUsuarios(usersData);
      setInstancias(instanciasData);
      setGrupos(gruposResponse.data || []);
      setDynamicVariables(variablesData); // <--- Salva no state
      
    } catch (error) {
      console.error(error);
      toast.error("Erro no carregamento", { description: "Falha ao buscar configurações e variáveis." });
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  // Salva e fecha o modal
  const handleSaveTemplate = async (newContent: string) => {
    try {
        await saveTemplate({
            tipo: templateModalData.tipo,
            variante: templateModalData.variante,
            conteudo: newContent,
            ativo: true
        });
        toast.success("Template atualizado com sucesso!");
        setTemplateModalData(prev => ({ ...prev, isOpen: false }));
    } catch (error) {
        toast.error("Erro ao salvar template");
    }
  };

  // Auto-save silencioso
  const handleAutoSave = async (newContent: string) => {
    try {
        await saveTemplate({
            tipo: templateModalData.tipo,
            variante: templateModalData.variante,
            conteudo: newContent,
            ativo: true
        });
        return true; 
    } catch (error) {
        console.error("Erro no auto-save", error);
        return false;
    }
  };

  const handleOpenTemplateEditor = async (tipo: string, variante: string = 'padrao') => {
    setOpenVariantMenu(null);
    
    setTemplateModalData({
        isOpen: true,
        tipo,
        variante,
        content: '',
        loading: true
    });

    try {
        const template = await getTemplate(tipo, variante);
        setTemplateModalData(prev => ({
            ...prev,
            content: template?.conteudo || '',
            loading: false
        }));
    } catch (error) {
        toast.error("Erro ao carregar template");
        setTemplateModalData(prev => ({ ...prev, isOpen: false }));
    }
  };

  const handleSaveDestinatarios = async (tipoNotificacao: string, userIds: number[], groupIds: number[]) => {
    try {
      const userPromise = updateDistribuicaoNotificacao(tipoNotificacao, userIds);
      const groupPromises = grupos.map(grupo => {
        const isSelected = groupIds.includes(grupo.id);
        const hasType = grupo.tipos_notificacao.includes(tipoNotificacao);
        if (isSelected && !hasType) {
          return updateGrupo(grupo.id, { tipos_notificacao: [...grupo.tipos_notificacao, tipoNotificacao] });
        } 
        else if (!isSelected && hasType) {
          return updateGrupo(grupo.id, { tipos_notificacao: grupo.tipos_notificacao.filter(t => t !== tipoNotificacao) });
        }
        return null;
      }).filter(Boolean);

      await Promise.all([userPromise, ...groupPromises]);
      await loadAll();
      toast.success("Destinatários atualizados com sucesso!");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar destinatários.");
      throw error;
    }
  };

  const handleInstanceChange = async (tipoNotificacao: string, newInstanciaIdStr: string) => {
    const newInstanciaId = newInstanciaIdStr === "none" ? null : Number(newInstanciaIdStr);
    setSavingInstanceKey(tipoNotificacao);
    try {
      const currentOwner = instancias.find(i => (i.funcoes_vinculadas as any)?.includes(tipoNotificacao));
      if (currentOwner?.id === newInstanciaId) return;

      const promises = [];
      if (currentOwner) {
        const funcoesAtualizadas = (currentOwner.funcoes_vinculadas as any).filter((f: string) => f !== tipoNotificacao);
        promises.push(updateInstancia(currentOwner.id, { funcoes_vinculadas: funcoesAtualizadas }));
      }
      if (newInstanciaId) {
        const newOwner = instancias.find(i => i.id === newInstanciaId);
        if (newOwner) {
           const funcoesAtualizadas = [...(newOwner.funcoes_vinculadas || []), tipoNotificacao];
           promises.push(updateInstancia(newOwner.id, { funcoes_vinculadas: funcoesAtualizadas as any }));
        }
      }
      await Promise.all(promises);
      await loadAll();
      if (newInstanciaId === null) toast.info("Canal desativado.");
      else toast.success("Canal de envio atualizado.");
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

  const getSelectedUserIds = (tipo: string) => usuarios.filter(u => u.configuracao_notificacoes?.[tipo]).map(u => u.id);
  const getSelectedGroupIds = (tipo: string) => grupos.filter(g => g.tipos_notificacao?.includes(tipo)).map(g => g.id);
  const getSendingInstance = (tipo: string) => instancias.find(i => (i.funcoes_vinculadas as any)?.includes(tipo));
  
  // Função atualizada para usar o state dinâmico
  const getCurrentVariables = () => {
      const tipo = templateModalData.tipo;
      return dynamicVariables[tipo] || dynamicVariables[tipo.toUpperCase()] || [];
  };

  if (isLoadingData) {
    return <div className="flex justify-center h-40 items-center"><Loader2 className="w-8 h-8 animate-spin text-gray-400"/></div>;
  }

  const InstanceDropdown = ({ tipo, isEnabled }: { tipo: string; isEnabled: boolean }) => {
    const sendingInstance = getSendingInstance(tipo);
    const isLoading = savingInstanceKey === tipo;
    const value = sendingInstance ? String(sendingInstance.id) : "none";

    return (
      <div className="flex flex-col gap-1.5 w-full">
         <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Canal de Envio</span>
         <div className="relative w-full h-10">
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
                 </div>
             )}
         </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="border-b border-gray-200 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
         <div>
            <h3 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
                <div className="bg-red-50 p-2 rounded-lg">
                    <BellRing className="w-6 h-6 text-[#e30613]" />
                </div>
                Central de Notificações
            </h3>
            <p className="text-gray-500 mt-2 max-w-2xl text-sm">Gerencie o roteamento de alertas do sistema e personalize as mensagens enviadas.</p>
         </div>
         <div className="flex gap-2">
             <button onClick={() => setIsImportModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 text-sm font-medium rounded-lg transition-colors shadow-sm active:scale-95"><Download className="w-4 h-4" /> Importar Grupos</button>
             <button onClick={() => setIsGroupModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-black text-white text-sm font-medium rounded-lg transition-colors shadow-sm active:scale-95"><Plus className="w-4 h-4" /> Novo Grupo</button>
         </div>
      </div>

      <div className="grid gap-4">
          {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
            const selectedUserIds = getSelectedUserIds(key);
            const selectedGroupIds = getSelectedGroupIds(key);
            const isEnabled = !!getSendingInstance(key);
            const themeClass = getThemeColor(key);
            const isLoading = savingInstanceKey === key;
            const totalDest = selectedUserIds.length + selectedGroupIds.length;
            
            // Variantes ainda usam a definição local para o MENU, 
            // mas o CONTEÚDO delas usará variáveis do backend
            const variantsList = NOTIFICATION_VARIANTS[key] || NOTIFICATION_VARIANTS[key.toUpperCase()];
            const hasVariants = !!variantsList;
            const isVariantMenuOpen = openVariantMenu === key;

            return (
              <div key={key} className={`relative bg-white border rounded-xl flex flex-col lg:flex-row lg:items-center transition-all duration-300 ${isEnabled ? 'border-gray-200 shadow-sm' : 'border-gray-100 bg-gray-50/40'}`}>
                <div className="flex-shrink-0 p-4 lg:py-0 lg:pr-4 lg:pl-5 border-b lg:border-b-0 lg:border-r border-gray-100 flex items-center justify-between lg:justify-center">
                    <span className="lg:hidden text-xs font-bold text-gray-500 uppercase tracking-wider">Ativar</span>
                    <MasterSwitch checked={isEnabled} onChange={(checked) => handleToggle(key, checked)} disabled={isLoading} />
                </div>
                <div className={`flex flex-1 flex-col lg:flex-row items-start lg:items-center gap-6 p-5 lg:pl-6 w-full ${!isEnabled ? 'opacity-40 grayscale pointer-events-none select-none' : ''} transition-all duration-300`}>
                    <div className="flex items-center gap-4 min-w-[220px] lg:flex-shrink-0 w-full lg:w-auto">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${themeClass}`}>{getIconForType(key)}</div>
                        <div><h4 className="text-sm font-bold text-gray-800 leading-tight">{label}</h4><p className="text-[10px] text-gray-500 mt-0.5">Automático</p></div>
                    </div>
                    <div className="hidden lg:block w-px h-10 bg-gray-100"></div>
                    <div className="w-full lg:w-48 lg:flex-shrink-0"><InstanceDropdown tipo={key} isEnabled={isEnabled} /></div>
                    <div className="hidden lg:block w-px h-10 bg-gray-100"></div>
                    <div className="w-full flex-1 flex flex-col md:flex-row justify-end gap-3">
                        <div className="relative">
                            <button onClick={() => hasVariants ? setOpenVariantMenu(isVariantMenuOpen ? null : key) : handleOpenTemplateEditor(key)} className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 rounded-lg transition-all active:scale-[0.98] w-full lg:w-auto justify-center" title="Editar Template">
                                <MessageSquare className="w-4 h-4" /> Configurar {hasVariants && <ChevronDown className="w-3 h-3 opacity-50" />}
                            </button>
                            {hasVariants && isVariantMenuOpen && variantsList && (
                                <>
                                <div className="fixed inset-0 z-10" onClick={() => setOpenVariantMenu(null)} />
                                <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    <div className="p-1">
                                        {variantsList.map(v => (
                                            <button key={v.value} onClick={() => handleOpenTemplateEditor(key, v.value)} className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center justify-between group">
                                                {v.label} <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-50 -translate-x-2 group-hover:translate-x-0 transition-all" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                </>
                            )}
                        </div>
                        <button onClick={() => setEditingDestinatariosKey(key)} className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all active:scale-[0.98] w-full lg:w-auto justify-center border ${totalDest > 0 ? 'bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300'}`}>
                            {totalDest > 0 ? `Destinatários (${totalDest})` : 'Selecionar Destinatários'} <ArrowRight className="w-3.5 h-3.5 opacity-50" />
                        </button>
                    </div>
                </div>
              </div>
            )
          })}
      </div>

      <GrupoFormModal isOpen={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} onSuccess={loadAll} instancias={instancias} usuarios={usuarios} />
      <ImportarGruposModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} onSuccess={loadAll} instancias={instancias} />
      
      {editingDestinatariosKey && (
        <DestinatariosModal
            isOpen={!!editingDestinatariosKey}
            onClose={() => setEditingDestinatariosKey(null)}
            title={NOTIFICACAO_OPCOES[editingDestinatariosKey as keyof typeof NOTIFICACAO_OPCOES]}
            allUsers={usuarios}
            allGroups={grupos}
            initialUserIds={getSelectedUserIds(editingDestinatariosKey)}
            initialGroupIds={getSelectedGroupIds(editingDestinatariosKey)}
            onSave={(userIds, groupIds) => handleSaveDestinatarios(editingDestinatariosKey, userIds, groupIds)}
        />
      )}

      {templateModalData.isOpen && (
          <TemplateBuilderModal
            key={`${templateModalData.tipo}-${templateModalData.variante}`}
            isOpen={templateModalData.isOpen}
            onClose={() => setTemplateModalData(prev => ({ ...prev, isOpen: false }))}
            onSave={handleSaveTemplate}
            onAutoSave={handleAutoSave}
            initialContent={templateModalData.content}
            templateName={`${NOTIFICACAO_OPCOES[templateModalData.tipo as keyof typeof NOTIFICACAO_OPCOES] || templateModalData.tipo} - ${templateModalData.variante}`}
            variables={getCurrentVariables()} // Passa as variáveis dinâmicas do state
          />
      )}

    </div>
  );
};

export default NotificacoesTab;