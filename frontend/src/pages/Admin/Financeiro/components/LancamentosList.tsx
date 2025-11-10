import { type LancamentoFinanceiroInterface } from "../../../../types/Financeiro/LancamentoFinanceiroInterface";
import { LancamentoTipoEnum } from "../../../../enum/LancamentoTipoEnum"; //

// Ícones
import { PencilIcon, TrashIcon, MoreVertical } from "lucide-react";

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
}

/**
 * Componente de Tabela para Lançamentos Financeiros (Versão Simplificada).
 * Exibe Tipo, Descrição, Categoria, Valor e Vencimento.
 */
const LancamentosList = ({ lancamentos, onEdit, onDelete }: LancamentosListProps) => {

  /**
   * Componente interno para o Badge de Tipo.
   */
  const TipoBadge = ({ tipo }: { tipo: LancamentoTipoEnum }) => {
    const isReceber = tipo === LancamentoTipoEnum.Receber; //
    
    // Estilo do Badge (baseado em Tailwind/CSS)
    // Você pode trocar por classes do Shadcn/ui (Badge) se preferir
    const style: React.CSSProperties = {
      padding: '2px 8px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 500,
      textTransform: 'capitalize',
      color: 'white',
      backgroundColor: isReceber ? '#22c55e' : '#ef4444', // Verde (receber) / Vermelho (pagar)
    };

    // O badge para 'outros' será vermelho por padrão (como 'pagar')
    // Ajuste a lógica se 'outros' precisar de outra cor (ex: cinza '#6b7280')
    
    return (
      <span style={style}>
        {tipo}
      </span>
    );
  };

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          
          {/* --- CABEÇALHO ATUALIZADO --- */}
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Tipo</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Descrição</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Categoria</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Valor</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Vencimento</th>
              <th className="relative px-6 py-3 text-right">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          
          <tbody className="bg-white divide-y divide-gray-200">
            {lancamentos.length > 0 ? (
              lancamentos.map((lancamento) => (
                <ContextMenu key={lancamento.id}>
                  <ContextMenuTrigger asChild>
                    <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu">
                      
                      {/* --- COLUNAS ATUALIZADAS --- */}
                      
                      <td className="px-6 py-4">
                        <TipoBadge tipo={lancamento.tipo} />
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {lancamento.descricao}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {lancamento.categoria_entidade}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        {formatarValor(lancamento.valor)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatarData(lancamento.data_vencimento)}
                      </td>
                      
                      {/* Ações (Mantido) */}
                      <td className="px-6 py-4 text-sm text-right font-medium">
                         <DropdownMenu>
                           <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                               <MoreVertical className="w-5 h-5" />
                             </Button>
                           </DropdownMenuTrigger>
                           <DropdownMenuContent align="end" className="w-48 bg-white border-gray-300">
                              <DropdownMenuItem 
                                className="cursor-pointer group"
                                onSelect={() => onEdit(lancamento)}
                              >
                                <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                <span>Editar</span>
                              </DropdownMenuItem>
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
                  <ContextMenuContent className="w-48 bg-white border-gray-300"> 
                    <ContextMenuItem 
                      className="cursor-pointer group"
                      onSelect={() => onEdit(lancamento)} 
                    >
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                      <span>Editar</span>
                    </ContextMenuItem>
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
              ))
            ) : (
              <tr> 
                {/* Colspan atualizado para 6 colunas */}
                <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-500"> 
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