import { useEffect, useState } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { LayoutGrid, List, BellRing, Wallet, FileText, Clock, Smartphone, Loader2, Camera, AlertTriangle } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch"; 
import { Label } from "@/components/ui/label";

import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { getUsuarios, updateDistribuicaoNotificacao } from '@/api/Usuario/usuarioService';
import { getInstancias, updateInstancia } from '@/api/Whatsapp/instanciaWhatsappService';

import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface'; 
import { UserMultiSelect } from './UserMultiSelect';

// ... (Funções de ícones e bg mantidas iguais) ...
const getIconForType = (key: string) => {
  // Financeiro + Ajuste de Diária
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento') || key.includes('diaria')) 
    return <Wallet className="w-5 h-5 text-emerald-600" />;
  
  // Atraso de Ponto (cai aqui pois tem 'ponto' no nome) ou Ponto normal
  if (key.includes('atraso'))
    return <AlertTriangle className="w-5 h-5 text-red-600" />;

  if (key.includes('ponto') || key.includes('cronograma')) 
    return <Clock className="w-5 h-5 text-blue-600" />;

  if (key.includes('escala_alterada'))
    return <Clock className="w-5 h-5 text-purple-600" />;

  if (key.includes('relatorio')) 
    return <FileText className="w-5 h-5 text-orange-600" />;

  // 👇 Novo ícone para fotos
  if (key.includes('fotos'))
    return <Camera className="w-5 h-5 text-pink-600" />;
  
  return <BellRing className="w-5 h-5 text-gray-600" />;
};

const getBgForType = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento') || key.includes('diaria')) return 'bg-emerald-50';
  if (key.includes('atraso')) return 'bg-red-50'; // Fundo vermelho para alerta
  if (key.includes('ponto')) return 'bg-blue-50';
  if (key.includes('escala_alterada')) return 'bg-purple-50';
  if (key.includes('relatorio')) return 'bg-orange-50';
  if (key.includes('fotos')) return 'bg-pink-50'; // Fundo rosa para fotos
  return 'bg-gray-100';
};

const NotificacoesTab = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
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
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro no carregamento", {
        description: "Não foi possível buscar as configurações iniciais."
      });
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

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
      
      // 👇 [MUDANÇA] Sonner
      toast.success("Destinatários atualizados", {
        description: "A lista de recebimento foi salva com sucesso."
      });
    } catch (error) {
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro ao salvar", {
        description: "Não foi possível atualizar os destinatários."
      });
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
      
      if (newInstanciaId === null) {
        // 👇 [MUDANÇA] Sonner
        toast.info("Notificação desativada", {
            description: "Nenhuma instância enviará este tipo de alerta."
        });
      } else {
        // 👇 [MUDANÇA] Sonner
        toast.success("Instância atualizada", {
            description: "O canal de envio foi alterado com sucesso."
        });
      }

    } catch (error) {
      console.error(error);
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro ao alterar instância", {
        description: "Ocorreu um erro ao tentar mudar o canal de envio."
      });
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
        // 👇 [MUDANÇA] Sonner
        toast.warning("Atenção", {
            description: "Nenhuma instância ativa disponível para habilitar."
        });
      }
    }
  };

  const getSelectedIds = (tipo: string) => {
    return usuarios
      .filter(u => u.configuracao_notificacoes && u.configuracao_notificacoes[tipo] === true)
      .map(u => u.id);
  };

  const getSendingInstance = (tipo: string) => {
    return instancias.find(i => i.funcoes_vinculadas?.includes(tipo));
  };

  if (isLoadingData) {
    return <div className="flex justify-center h-40 items-center"><Loader2 className="animate-spin text-gray-400"/></div>;
  }

  const InstanceSelect = ({ tipo }: { tipo: string }) => {
    const sendingInstance = getSendingInstance(tipo);
    const isLoading = savingInstanceKey === tipo;
    const isEnabled = !!sendingInstance;
    const value = sendingInstance ? String(sendingInstance.id) : "none";

    return (
      <div className="flex flex-col gap-2 w-full">
         
         <div className="flex items-center space-x-2 mb-1">
            <Switch 
                id={`toggle-${tipo}`}
                checked={isEnabled}
                onCheckedChange={(checked) => handleToggle(tipo, checked)}
                disabled={isLoading}
                className="data-[state=checked]:bg-[#e30613]"
            />
            <Label htmlFor={`toggle-${tipo}`} className={`text-xs font-medium cursor-pointer ${isEnabled ? 'text-gray-700' : 'text-gray-400'}`}>
                {isEnabled ? 'Ativo' : 'Desativado'}
            </Label>
         </div>

         {(isEnabled || isLoading) && (
             <Select 
                value={value} 
                onValueChange={(val) => handleInstanceChange(tipo, val)}
                disabled={isLoading}
             >
               <SelectTrigger className="h-8 text-xs w-full bg-gray-50">
                  <div className="flex items-center gap-2 overflow-hidden w-full">
                     {isLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                     ) : (
                        <Smartphone className="w-3 h-3 flex-shrink-0 text-gray-500" />
                     )}
                     <span className="truncate w-full text-left block">
                        <SelectValue placeholder="Selecione..." />
                     </span>
                  </div>
               </SelectTrigger>
               <SelectContent className="max-w-[300px]">
                 {instancias.map(inst => (
                   <SelectItem key={inst.id} value={String(inst.id)}>
                     {inst.nome_api} {inst.ativa ? '' : '(Inativa)'}
                   </SelectItem>
                 ))}
               </SelectContent>
             </Select>
         )}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm gap-4">
        <div>
           <h3 className="text-lg font-bold text-gray-900 tracking-tight">Gerenciamento de Notificações</h3>
           <p className="text-sm text-gray-500 mt-1">Configure quem recebe e qual instância envia.</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <Button variant="ghost" size="sm" onClick={() => setViewMode('grid')} className={`h-8 px-3 rounded-md ${viewMode === 'grid' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500'}`}>
            <LayoutGrid className="w-4 h-4 mr-2" /> Cards
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setViewMode('list')} className={`h-8 px-3 rounded-md ${viewMode === 'list' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500'}`}>
            <List className="w-4 h-4 mr-2" /> Lista
          </Button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
            const count = getSelectedIds(key).length;
            return (
              <Card key={key} className="hover:shadow-lg transition-all duration-300 border-gray-200 flex flex-col">
                <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                  <div className={`p-2.5 rounded-xl ${getBgForType(key)} transition-colors shrink-0`}>
                    {getIconForType(key)}
                  </div>
                  <div className="flex-1 ml-3 min-w-0">
                      <InstanceSelect tipo={key} />
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col pt-2">
                  <CardTitle className="text-base font-bold text-gray-800 leading-snug mb-1">{label}</CardTitle>
                  <CardDescription className="text-xs mb-4">Destinatários: {count}</CardDescription>
                  <div className="mt-auto">
                    <UserMultiSelect 
                        allUsers={usuarios}
                        selectedUserIds={getSelectedIds(key)}
                        onUpdate={(ids) => handleUpdateUsers(key, ids)}
                        isLoading={savingUsersKey === key}
                    />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl shadow-sm bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50">
                <TableHead className="w-[35%] pl-6">Notificação</TableHead>
                <TableHead className="w-[30%]">Status / Instância</TableHead>
                <TableHead className="text-right pr-6">Destinatários</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
                const selectedIds = getSelectedIds(key);
                return (
                  <TableRow key={key} className="hover:bg-gray-50/60">
                    <TableCell className="py-5 pl-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 flex items-center justify-center rounded-xl ${getBgForType(key)}`}>
                          {getIconForType(key)}
                        </div>
                        <div>
                          <span className="font-semibold text-gray-900">{label}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                       <div className="w-full max-w-[300px]">
                          <InstanceSelect tipo={key} />
                       </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="max-w-[320px] ml-auto">
                        <UserMultiSelect 
                          allUsers={usuarios}
                          selectedUserIds={selectedIds}
                          onUpdate={(ids) => handleUpdateUsers(key, ids)}
                          isLoading={savingUsersKey === key}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default NotificacoesTab;