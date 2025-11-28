import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { LayoutGrid, List, BellRing, Wallet, FileText, Clock, Smartphone, Loader2 } from 'lucide-react';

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

import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { getUsuarios, updateDistribuicaoNotificacao } from '@/api/Usuario/usuarioService';
import { getInstancias, updateInstancia } from '@/api/Whatsapp/instanciaWhatsappService';

import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';
import { UserMultiSelect } from './UserMultiSelect';

const getIconForType = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento')) 
    return <Wallet className="w-5 h-5 text-emerald-600" />;
  if (key.includes('ponto') || key.includes('cronograma')) 
    return <Clock className="w-5 h-5 text-blue-600" />;
  if (key.includes('relatorio')) 
    return <FileText className="w-5 h-5 text-orange-600" />;
  return <BellRing className="w-5 h-5 text-gray-600" />;
};

const getBgForType = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento')) return 'bg-emerald-50';
  if (key.includes('ponto')) return 'bg-blue-50';
  if (key.includes('relatorio')) return 'bg-orange-50';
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
      toast.error("Erro ao carregar dados.");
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
      toast.success("Destinatários atualizados!");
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
      toast.success("Instância de envio atualizada!");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao alterar instância de envio.");
    } finally {
      setSavingInstanceKey(null);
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
    return (
      <div className="flex items-center justify-center h-40">
        <p className="text-gray-500 animate-pulse">Carregando configurações...</p>
      </div>
    );
  }

  const InstanceSelect = ({ tipo }: { tipo: string }) => {
    const sendingInstance = getSendingInstance(tipo);
    const isLoading = savingInstanceKey === tipo;
    const value = sendingInstance ? String(sendingInstance.id) : "none";

    return (
      <div className="w-full"> {/* Garante que o container pegue a largura disponível */}
         <Select 
            value={value} 
            onValueChange={(val) => handleInstanceChange(tipo, val)}
            disabled={isLoading}
         >
           {/* SelectTrigger agora usa w-full para se expandir */}
           <SelectTrigger className={`h-8 text-xs w-full ${!sendingInstance ? 'border-red-200 bg-red-50 text-red-600' : 'bg-gray-50'}`}>
              <div className="flex items-center gap-2 overflow-hidden w-full">
                 {isLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                 ) : (
                    <Smartphone className="w-3 h-3 flex-shrink-0" />
                 )}
                 {/* SelectValue dentro de um truncate para garantir que não quebre layout, mas mostre o máximo possível */}
                 <span className="truncate w-full text-left block">
                    <SelectValue placeholder="Selecione..." />
                 </span>
              </div>
           </SelectTrigger>
           <SelectContent className="max-w-[300px]"> {/* Limita largura do dropdown aberto */}
             <SelectItem value="none" className="text-red-600 focus:text-red-700">
               ⛔ Nenhuma (Desativar)
             </SelectItem>
             {instancias.map(inst => (
               <SelectItem key={inst.id} value={String(inst.id)}>
                 {inst.nome_api} {inst.ativa ? '' : '(Inativa)'}
               </SelectItem>
             ))}
           </SelectContent>
         </Select>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm gap-4">
        <div>
           <h3 className="text-lg font-bold text-gray-900 tracking-tight">Gerenciamento de Notificações</h3>
           <p className="text-sm text-gray-500 mt-1">
             Configure quem recebe os alertas e qual WhatsApp fará o envio.
           </p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <Button variant="ghost" size="sm" onClick={() => setViewMode('grid')} className={`h-8 px-3 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>
            <LayoutGrid className="w-4 h-4 mr-2" /> Cards
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setViewMode('list')} className={`h-8 px-3 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}>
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
                <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                  <div className={`p-2.5 rounded-xl ${getBgForType(key)} transition-colors shrink-0`}>
                    {getIconForType(key)}
                  </div>
                  
                  {/* ALTERAÇÃO AQUI: flex-1 e min-w-0 para ocupar espaço e permitir texto longo */}
                  <div className="flex-1 ml-3 min-w-0">
                      <InstanceSelect tipo={key} />
                  </div>

                </CardHeader>
                <CardContent className="flex-1 flex flex-col pt-2">
                  <CardTitle className="text-base font-bold text-gray-800 leading-snug mb-1">
                    {label}
                  </CardTitle>
                  <CardDescription className="text-xs mb-4">
                    Destinatários selecionados: {count}
                  </CardDescription>
                  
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
        // LIST VIEW
        <div className="border border-gray-200 rounded-xl shadow-sm bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50">
                <TableHead className="w-[35%] pl-6">Tipo de Notificação</TableHead>
                <TableHead className="w-[30%]">Enviado Por (Instância)</TableHead>
                <TableHead className="text-right pr-6">Destinatários (Usuários)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
                const selectedIds = getSelectedIds(key);
                
                return (
                  <TableRow key={key} className="group hover:bg-gray-50/60 transition-colors">
                    <TableCell className="py-5 pl-6">
                      <div className="flex items-center gap-4">
                        <div className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl ${getBgForType(key)}`}>
                          {getIconForType(key)}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900">{label}</span>
                          <code className="text-[10px] text-gray-400 mt-0.5">{key}</code>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                       {/* ALTERAÇÃO AQUI: Aumentado max-width na tabela */}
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