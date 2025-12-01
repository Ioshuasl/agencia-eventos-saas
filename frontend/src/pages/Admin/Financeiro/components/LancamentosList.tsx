import { useMemo } from 'react';
import { type LancamentoFinanceiroInterface } from "../../../../types/Financeiro/LancamentoFinanceiroInterface";
import { LancamentoTipoEnum } from "../../../../enum/LancamentoTipoEnum";
import { LancamentoStatusEnum } from "../../../../enum/LancamentoStatusEnum";
import { 
  PencilIcon, 
  TrashIcon, 
  MoreVertical,
  ArrowUpCircle, 
  ArrowDownCircle, 
  CheckCircle2, 
  Clock,
  CalendarClock,
  Hash,
  AlertCircle
} from "lucide-react";
import { format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Componentes da UI (shadcn/ui)
import { Button } from '../../../../components/ui/Button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// --- Props ---
interface LancamentosListProps {
  lancamentos: LancamentoFinanceiroInterface[];
  onEdit: (lancamento: number) => void;
  onDelete: (id: number) => void;
  onUpdateStatus: (id: number, status: LancamentoStatusEnum) => void;
}

const LancamentosList = ({ lancamentos, onEdit, onDelete, onUpdateStatus }: LancamentosListProps) => {

  // --- Helpers ---
  const formatMoney = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  
  const getEntidadeInfo = (lancamento: LancamentoFinanceiroInterface) => {
      if (lancamento.cliente) return { nome: lancamento.cliente.nome_fantasia || lancamento.cliente.razao_social, tipo: 'Cliente' };
      if (lancamento.promotora) return { nome: lancamento.promotora.nome, tipo: 'Promotora' };
      if (lancamento.fornecedor) return { nome: lancamento.fornecedor.nome, tipo: 'Fornecedor' };
      return { nome: 'Outros / Não informado', tipo: lancamento.categoria_entidade };
  };

  const isVencendoHoje = (dataString: string | null, status: LancamentoStatusEnum) => {
      if (!dataString) return false;
      const data = new Date(dataString); 
      const hoje = new Date();
      return isSameDay(data, hoje) && status === LancamentoStatusEnum.Pendente;
  };

  const lancamentosOrdenados = useMemo(() => {
      return [...lancamentos].sort((a, b) => {
          const aHoje = isVencendoHoje(a.data_vencimento, a.status);
          const bHoje = isVencendoHoje(b.data_vencimento, b.status);

          if (aHoje && !bHoje) return -1;
          if (!aHoje && bHoje) return 1;
          return 0;
      });
  }, [lancamentos]);

  const getStatusBadge = (status: LancamentoStatusEnum) => {
    switch(status) {
        case LancamentoStatusEnum.Pago:
        case LancamentoStatusEnum.Recebido:
            return <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-200 border-0 font-normal">Concluído</Badge>;
        case LancamentoStatusEnum.Cancelado:
            return <Badge variant="destructive" className="opacity-80">Cancelado</Badge>;
        default:
            return <Badge variant="outline" className="text-yellow-600 border-yellow-200 bg-yellow-50 font-normal">Pendente</Badge>;
    }
  };

  const getTypeBadge = (tipo: LancamentoTipoEnum) => {
      if (tipo === LancamentoTipoEnum.Receber) {
          return (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-0 uppercase text-[10px] tracking-wide font-bold px-2 py-0.5 shadow-none">
                  A Receber
              </Badge>
          );
      }
      return (
          <Badge className="bg-red-100 text-red-700 hover:bg-red-200 border-0 uppercase text-[10px] tracking-wide font-bold px-2 py-0.5 shadow-none">
              A Pagar
          </Badge>
      );
  };

  const ActionMenuItems = ({ lancamento, ItemComponent }: { lancamento: LancamentoFinanceiroInterface, ItemComponent: any }) => {
    const { id, status, tipo } = lancamento;
    return (
      <>
        {/* Adicionei stopPropagation aqui também por segurança nos itens */}
        <ItemComponent className="cursor-pointer group" onSelect={(e: Event) => { e.preventDefault(); onEdit(lancamento.id); }}>
            <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
            <span>Editar</span>
        </ItemComponent>

        <ContextMenuSeparator className="my-1 bg-gray-100" />

        {status === LancamentoStatusEnum.Pendente && (
          <>
            {tipo === LancamentoTipoEnum.Receber && (
              <ItemComponent className="cursor-pointer group" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Recebido)}>
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                <span>Marcar como Recebido</span>
              </ItemComponent>
            )}
            {(tipo === LancamentoTipoEnum.Pagar || tipo === LancamentoTipoEnum.Outros) && (
              <ItemComponent className="cursor-pointer group" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pago)}>
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
                <span>Marcar como Pago</span>
              </ItemComponent>
            )}
          </>
        )}

        {(status === LancamentoStatusEnum.Pago || status === LancamentoStatusEnum.Recebido) && (
          <ItemComponent className="cursor-pointer group" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pendente)}>
            <Clock className="mr-2 h-4 w-4 text-yellow-500" />
            <span>Marcar como Pendente</span>
          </ItemComponent>
        )}

        <ContextMenuSeparator className="my-1 bg-gray-100" />

        <ItemComponent 
            className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
            onSelect={(e: Event) => { e.preventDefault(); onDelete(id); }}
        >
            <TrashIcon className="mr-2 h-4 w-4" />
            <span>Excluir</span>
        </ItemComponent>
      </>
    );
  };

  return (
    <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader className="bg-gray-50/50">
          <TableRow className="hover:bg-transparent border-gray-100">
            <TableHead className="w-[140px] text-xs font-bold text-gray-400 uppercase tracking-wider pl-6">Vencimento</TableHead>
            <TableHead className="text-xs font-bold text-gray-400 uppercase tracking-wider">Descrição / Entidade</TableHead>
            <TableHead className="text-xs font-bold text-gray-400 uppercase tracking-wider">Operação</TableHead>
            <TableHead className="text-xs font-bold text-gray-400 uppercase tracking-wider">Evento</TableHead>
            <TableHead className="text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Status</TableHead>
            <TableHead className="text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Valor</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lancamentosOrdenados.length > 0 ? (
            lancamentosOrdenados.map((lancamento) => {
              const entidadeInfo = getEntidadeInfo(lancamento);
              const dataVencimento = lancamento.data_vencimento ? new Date(lancamento.data_vencimento) : null;
              const venceHoje = isVencendoHoje(lancamento.data_vencimento, lancamento.status);

              const rowClass = venceHoje 
                ? "bg-amber-50/70 hover:bg-amber-100/80 border-l-4 border-l-amber-500" 
                : "hover:bg-gray-50/80 border-gray-100";

              return (
                <ContextMenu key={lancamento.id}>
                  <ContextMenuTrigger asChild>
                    <TableRow 
                        className={`${rowClass} transition-colors cursor-pointer`} // cursor-pointer importante
                        onClick={() => onEdit(lancamento.id)} // Dispara o modal de visualização
                    >
                      
                      <TableCell className="pl-6 py-4">
                        {dataVencimento ? (
                            <div className="flex flex-col gap-1">
                                {venceHoje && (
                                  <Badge className="w-fit bg-amber-500 hover:bg-amber-600 text-[10px] px-1.5 py-0 h-5 flex items-center gap-1">
                                    <AlertCircle size={10} className="text-white" />
                                    HOJE
                                  </Badge>
                                )}
                                <span className={`text-sm font-semibold flex items-center gap-2 ${venceHoje ? 'text-amber-700' : 'text-gray-700'}`}>
                                    {!venceHoje && <CalendarClock size={14} className="text-gray-400"/>}
                                    {format(dataVencimento, 'dd/MM/yyyy')}
                                </span>
                                <span className="text-[10px] text-gray-400 capitalize">
                                    {format(dataVencimento, 'EEEE', { locale: ptBR })}
                                </span>
                            </div>
                        ) : (
                            <span className="text-gray-300 text-xs italic">Sem data</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col max-w-[280px]">
                            <span className="text-sm font-medium text-gray-900 truncate" title={lancamento.descricao}>
                                {lancamento.descricao}
                            </span>
                            <span className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                                <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] uppercase font-bold tracking-wide text-gray-500 border border-gray-200">
                                    {entidadeInfo.tipo}
                                </span>
                                <span className="truncate max-w-[180px]" title={entidadeInfo.nome || ''}>
                                    {entidadeInfo.nome}
                                </span>
                            </span>
                        </div>
                      </TableCell>

                      <TableCell>
                          {getTypeBadge(lancamento.tipo)}
                      </TableCell>

                      <TableCell>
                        {lancamento.evento || lancamento.codigo_evento ? (
                            <div className="flex items-center gap-1 bg-gray-50 w-fit px-2 py-1 rounded border border-gray-100">
                                <Hash size={10} className="text-gray-400" /> 
                                <span className="text-xs font-mono text-gray-600">
                                    {lancamento.evento?.codigo || lancamento.codigo_evento}
                                </span>
                            </div>
                        ) : (
                            <span className="text-gray-300 text-xs">-</span>
                        )}
                      </TableCell>

                      <TableCell className="text-center">
                         {getStatusBadge(lancamento.status)}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className={`font-bold flex items-center justify-end gap-1 ${lancamento.tipo === LancamentoTipoEnum.Pagar ? 'text-red-600' : 'text-emerald-600'}`}>
                            {lancamento.tipo === LancamentoTipoEnum.Pagar ? <ArrowDownCircle size={14}/> : <ArrowUpCircle size={14}/>}
                            {formatMoney(Number(lancamento.valor))}
                        </div>
                      </TableCell>

                      {/* Ações */}
                      <TableCell className="pr-6 text-right">
                        <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-gray-400 hover:text-gray-600 data-[state=open]:bg-gray-100"
                                    // --- CRUCIAL: Impede que o clique no botão dispare o onClick da linha ---
                                    onClick={(e) => e.stopPropagation()} 
                               >
                                 <MoreVertical className="w-4 h-4" />
                               </Button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end" className="w-56 bg-white border-gray-200 shadow-md">
                                <ActionMenuItems lancamento={lancamento} ItemComponent={DropdownMenuItem} />
                             </DropdownMenuContent>
                           </DropdownMenu>
                      </TableCell>

                    </TableRow>
                  </ContextMenuTrigger>

                  <ContextMenuContent className="w-56 bg-white border-gray-200 shadow-md">
                      <ActionMenuItems lancamento={lancamento} ItemComponent={ContextMenuItem} />
                  </ContextMenuContent>
                </ContextMenu>
              )
            })
          ) : (
             <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-gray-400 text-sm">
                      Nenhum lançamento encontrado.
                  </TableCell>
              </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default LancamentosList;