import { type LancamentoFinanceiroInterface } from "../../../../types/Financeiro/LancamentoFinanceiroInterface";
import { LancamentoTipoEnum } from "../../../../enum/LancamentoTipoEnum";
import { LancamentoStatusEnum } from "../../../../enum/LancamentoStatusEnum";
import { 
  PencilIcon, 
  TrashIcon, 
  MoreVertical,
  ArrowUpCircle,  // Ícone para Receber
  ArrowDownCircle, // Ícone para Pagar
  CheckCircle2, // Ícone para Pago/Recebido
  XCircle,        // Ícone para Cancelado
  Clock           // Ícone para Pendente
} from "lucide-react";

// Componentes da UI (shadcn/ui)
import { Button } from '../../../../components/ui/Button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// --- Funções Auxiliares de Formatação ---

const formatarValor = (valor: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);
};

const formatarData = (dataString: string | null | undefined) => {
  if (!dataString) return 'N/A';
  return new Date(dataString).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

// --- Props ---
interface LancamentosListProps {
  lancamentos: LancamentoFinanceiroInterface[];
  onEdit: (lancamento: LancamentoFinanceiroInterface) => void;
  onDelete: (id: number) => void;
  /** Função para lidar com a mudança de status vinda do menu */
  onUpdateStatus: (id: number, status: LancamentoStatusEnum) => void;
}

/**
 * Componente de Tabela para Lançamentos Financeiros com Ações Dinâmicas.
 */
const LancamentosList = ({ lancamentos, onEdit, onDelete, onUpdateStatus }: LancamentosListProps) => {

  /**
   * Componente interno para o Badge de Tipo.
   */
  const TipoBadge = ({ tipo }: { tipo: LancamentoTipoEnum }) => {
    const isReceber = tipo === LancamentoTipoEnum.Receber;
    
    const style: React.CSSProperties = {
      padding: '2px 8px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 500,
      textTransform: 'capitalize',
      color: 'white',
      backgroundColor: isReceber ? '#22c55e' : '#ef4444', // Verde (receber) / Vermelho (pagar/outros)
    };
    
    return <span style={style}>{tipo}</span>;
  };

  /**
   * Componente interno para o Badge de Status.
   */
  const StatusBadge = ({ status }: { status: LancamentoStatusEnum }) => {
    let corDeFundo = '#6b7280'; // Cinza (padrão / cancelado)

    if (status === LancamentoStatusEnum.Pendente) {
      corDeFundo = '#f59e0b'; // Amarelo/Laranja
    } else if (status === LancamentoStatusEnum.Pago || status === LancamentoStatusEnum.Recebido) {
      corDeFundo = '#22c55e'; // Verde
    }
    
    const style: React.CSSProperties = {
      padding: '2px 8px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 500,
      textTransform: 'capitalize',
      color: 'white',
      backgroundColor: corDeFundo,
    };
    
    return <span style={style}>{status}</span>;
  };

  /**
   * Componente de Lógica do Menu
   * Renderiza os itens de status condicionalmente.
   */
  const StatusMenuItems = ({ lancamento, ItemComponent }: { lancamento: LancamentoFinanceiroInterface, ItemComponent: any }) => {
    const { id, status, tipo } = lancamento;

    return (
      <>
        {/* Lógica para PENDENTE -> PAGO/RECEBIDO */}
        {status === LancamentoStatusEnum.Pendente && (
          <>
            {tipo === LancamentoTipoEnum.Receber && (
              <ItemComponent
                className="cursor-pointer group"
                onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Recebido)}
              >
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                <span>Marcar como Recebido</span>
              </ItemComponent>
            )}
            
            {(tipo === LancamentoTipoEnum.Pagar || tipo === LancamentoTipoEnum.Outros) && (
              <ItemComponent
                className="cursor-pointer group"
                onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pago)}
              >
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                <span>Marcar como Pago</span>
              </ItemComponent>
            )}
          </>
        )}

        {/* Lógica para PAGO/RECEBIDO -> PENDENTE */}
        {(status === LancamentoStatusEnum.Pago || status === LancamentoStatusEnum.Recebido) && (
          <ItemComponent
            className="cursor-pointer group"
            onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pendente)}
          >
            <Clock className="mr-2 h-4 w-4 text-yellow-500" />
            <span>Marcar como Pendente</span>
          </ItemComponent>
        )}

        {/* Lógica para CANCELAR (não pode cancelar se já foi liquidado) */}
        {status !== LancamentoStatusEnum.Pago && 
         status !== LancamentoStatusEnum.Recebido && 
         status !== LancamentoStatusEnum.Cancelado && (
          <ItemComponent
            className="cursor-pointer group text-gray-600 focus:text-gray-700 focus:bg-gray-100"
            onSelect={(e: Event) => { e.preventDefault(); onUpdateStatus(id, LancamentoStatusEnum.Cancelado); }}
          >
            <XCircle className="mr-2 h-4 w-4" />
            <span>Cancelar Lançamento</span>
          </ItemComponent>
        )}
      </>
    );
  };

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Tipo</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Descrição</th>
              <th className="px-6 py-3 text-left text-sm font-bold text-gray-600 uppercase tracking-wider">Categoria</th>
              <th className="px-6 py-3 text-left text-sm font-bold text-gray-600 uppercase tracking-wider">Valor</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Vencimento</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Status</th>
              <th className="relative px-6 py-3 text-right">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          
          <tbody className="bg-white divide-y divide-gray-200">
            {lancamentos.length > 0 ? (
              lancamentos.map((lancamento) => {
                const isReceber = lancamento.tipo === LancamentoTipoEnum.Receber;
                
                return (
                  <ContextMenu key={lancamento.id}>
                    <ContextMenuTrigger asChild>
                      <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu">
                        
                        {/* Tipo */}
                        <td className="px-6 py-4">
                          <TipoBadge tipo={lancamento.tipo} />
                        </td>
                        
                        {/* Descrição */}
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {lancamento.descricao}
                        </td>
                        
                        {/* Categoria (em negrito) */}
                        <td className="px-6 py-4 text-sm font-bold text-gray-700">
                          {lancamento.categoria_entidade}
                        </td>
                        
                        {/* Valor (em negrito, com cor e ícone) */}
                        <td className={`px-6 py-4 text-sm font-bold ${isReceber ? 'text-green-600' : 'text-red-600'}`}>
                          <div className="flex items-center gap-1">
                            {isReceber ? <ArrowUpCircle size={14} /> : <ArrowDownCircle size={14} />}
                            <span>{formatarValor(lancamento.valor)}</span>
                          </div>
                        </td>
                        
                        {/* Vencimento */}
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {formatarData(lancamento.data_vencimento)}
                        </td>
                        
                        {/* Status */}
                        <td className="px-6 py-4">
                          <StatusBadge status={lancamento.status} />
                        </td>
                        
                        {/* Ações */}
                        <td className="px-6 py-4 text-sm text-right font-medium">
                           <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                                 <MoreVertical className="w-5 h-5" />
                               </Button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end" className="w-56 bg-white border-gray-300">
                                <DropdownMenuItem 
                                  className="cursor-pointer group"
                                  onSelect={() => onEdit(lancamento)}
                                >
                                  <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                                
                                <DropdownMenuSeparator />
                                
                                {/* Itens de Status Dinâmicos */}
                                <StatusMenuItems lancamento={lancamento} ItemComponent={DropdownMenuItem} />
                                
                                <DropdownMenuSeparator />
                                
                                <DropdownMenuItem 
                                  className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                                  onSelect={(e) => { e.preventDefault(); onDelete(lancamento.id); }}
                                >
                                  <TrashIcon className="mr-2 h-4 w-4" />
                                  <span>Excluir</span>
                                </DropdownMenuItem>
                             </DropdownMenuContent>
                           </DropdownMenu>
                        </td>
                      </tr>
                    </ContextMenuTrigger>
                    
                    {/* Menu de Contexto (clique direito) */}
                    <ContextMenuContent className="w-56 bg-white border-gray-300"> 
                      <ContextMenuItem 
                        className="cursor-pointer group"
                        onSelect={() => onEdit(lancamento)} 
                      >
                        <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                        <span>Editar</span>
                      </ContextMenuItem>
                      
                      <ContextMenuSeparator />
                      
                      {/* Itens de Status Dinâmicos */}
                      <StatusMenuItems lancamento={lancamento} ItemComponent={ContextMenuItem} />
                      
                      <ContextMenuSeparator />
                      
                      <ContextMenuItem 
                        className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                        onSelect={(e) => { e.preventDefault(); onDelete(lancamento.id); }}
                      >
                        <TrashIcon className="mr-2 h-4 w-4" />
                        <span>Excluir</span>
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                )
              })
            ) : (
              <tr> 
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500"> 
                  Nenhum lançamento encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LancamentosList;