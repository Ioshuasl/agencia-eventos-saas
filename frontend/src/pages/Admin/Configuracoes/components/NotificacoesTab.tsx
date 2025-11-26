import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { 
  LayoutGrid, 
  List, 
  BellRing, 
  Wallet, 
  FileText, 
  Clock 
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

import { NOTIFICACAO_OPCOES } from '@/constants/notificacoes';
import { getUsuarios, updateDistribuicaoNotificacao } from '@/api/Usuario/usuarioService';
import { type UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { UserMultiSelect } from './UserMultiSelect';

// Função auxiliar para escolher ícones baseados na chave (Senior Touch: Contexto Visual)
const getIconForType = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento')) 
    return <Wallet className="w-5 h-5 text-emerald-600" />;
  if (key.includes('ponto') || key.includes('cronograma')) 
    return <Clock className="w-5 h-5 text-blue-600" />;
  if (key.includes('relatorio')) 
    return <FileText className="w-5 h-5 text-orange-600" />;
  return <BellRing className="w-5 h-5 text-gray-600" />;
};

// Função auxiliar para cores de fundo do ícone
const getBgForType = (key: string) => {
  if (key.includes('financeiro') || key.includes('contas') || key.includes('orcamento')) return 'bg-emerald-50';
  if (key.includes('ponto')) return 'bg-blue-50';
  if (key.includes('relatorio')) return 'bg-orange-50';
  return 'bg-gray-100';
};

const NotificacoesTab = () => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list'); // Default para list para ver a mudança
  const [usuarios, setUsuarios] = useState<UsuarioInterface[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsuarios = async () => {
      try {
        const data = await getUsuarios();
        setUsuarios(data);
      } catch (error) {
        toast.error("Erro ao carregar lista de usuários.");
      } finally {
        setIsLoadingData(false);
      }
    };
    fetchUsuarios();
  }, []);

  const handleUpdateUsers = async (tipoNotificacao: string, newSelectedIds: number[]) => {
    setSavingKey(tipoNotificacao);
    try {
      await updateDistribuicaoNotificacao(tipoNotificacao, newSelectedIds);
      
      setUsuarios(prevUsuarios => prevUsuarios.map(u => {
        const shouldReceive = newSelectedIds.includes(u.id);
        return {
          ...u,
          configuracao_notificacoes: {
            ...u.configuracao_notificacoes,
            [tipoNotificacao]: shouldReceive
          }
        };
      }));
      
      toast.success("Configuração salva!");
    } catch (error) {
      toast.error("Erro ao salvar alteração.");
    } finally {
      setSavingKey(null);
    }
  };

  const getSelectedIds = (tipo: string) => {
    return usuarios
      .filter(u => u.configuracao_notificacoes && u.configuracao_notificacoes[tipo] === true)
      .map(u => u.id);
  };

  if (isLoadingData) {
    return (
      <div className="flex items-center justify-center h-40">
        <p className="text-gray-500 animate-pulse">Carregando configurações...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Header da Seção */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-gray-200 shadow-sm gap-4">
        <div>
           <h3 className="text-lg font-bold text-gray-900 tracking-tight">Canais de Notificação</h3>
           <p className="text-sm text-gray-500 mt-1">
             Gerencie quem recebe alertas automáticos via WhatsApp.
           </p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setViewMode('grid')}
            className={`h-8 px-3 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <LayoutGrid className="w-4 h-4 mr-2" />
            Cards
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setViewMode('list')}
            className={`h-8 px-3 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-[#e30613] shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
          >
            <List className="w-4 h-4 mr-2" />
            Lista
          </Button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        // --- VIEW: GRID (MANTIDO SIMILAR, PEQUENOS AJUSTES) ---
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
            const count = getSelectedIds(key).length;
            return (
              <Card key={key} className="hover:shadow-lg transition-all duration-300 border-gray-200 group">
                <CardHeader className="pb-3 flex flex-row items-start justify-between space-y-0">
                  <div className={`p-2.5 rounded-xl ${getBgForType(key)} transition-colors`}>
                    {getIconForType(key)}
                  </div>
                  {count > 0 ? (
                    <Badge variant="secondary" className="bg-green-50 text-green-700 hover:bg-green-100">
                      Active
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-gray-400">Inativo</Badge>
                  )}
                </CardHeader>
                <CardContent>
                  <CardTitle className="text-base font-bold text-gray-800 leading-snug mb-1">
                    {label}
                  </CardTitle>
                  <CardDescription className="text-xs mb-4">
                    Destinatários configurados: {count}
                  </CardDescription>
                  
                  <UserMultiSelect 
                    allUsers={usuarios}
                    selectedUserIds={getSelectedIds(key)}
                    onUpdate={(ids) => handleUpdateUsers(key, ids)}
                    isLoading={savingKey === key}
                  />
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        // --- VIEW: TABLE (REFATORADA E MODERNA) ---
        <div className="border border-gray-200 rounded-xl shadow-sm bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/50 hover:bg-gray-50/50">
                <TableHead className="w-[50%] py-4 pl-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Canal & Detalhes
                </TableHead>
                <TableHead className="py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Status
                </TableHead>
                <TableHead className="py-4 pr-6 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Destinatários
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => {
                const selectedIds = getSelectedIds(key);
                const hasUsers = selectedIds.length > 0;
                
                return (
                  <TableRow key={key} className="group hover:bg-gray-50/60 transition-colors">
                    {/* Coluna 1: Ícone e Texto Rico */}
                    <TableCell className="py-5 pl-6">
                      <div className="flex items-center gap-4">
                        <div className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-xl ${getBgForType(key)}`}>
                          {getIconForType(key)}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-gray-900 group-hover:text-[#e30613] transition-colors">
                            {label}
                          </span>
                          <span className="text-xs text-gray-500">
                            Identificador: <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-600">{key}</code>
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Coluna 2: Status Badge */}
                    <TableCell>
                      <div className="flex items-center">
                        {hasUsers ? (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-none px-2.5 py-0.5 shadow-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-600 mr-2 animate-pulse"/>
                            Ativo
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-gray-400 border-gray-300">
                            Inativo
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* Coluna 3: Ação (Combobox) */}
                    <TableCell className="text-right pr-6">
                      <div className="max-w-[320px] ml-auto">
                        <UserMultiSelect 
                          allUsers={usuarios}
                          selectedUserIds={selectedIds}
                          onUpdate={(ids) => handleUpdateUsers(key, ids)}
                          isLoading={savingKey === key}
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