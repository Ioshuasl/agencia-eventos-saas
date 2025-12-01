import React, { useMemo } from 'react';
import { type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowUpCircle, ArrowDownCircle, CalendarClock, Hash, AlertCircle } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface FinanceiroTableProps {
  items: LancamentoFuturoItem[];
  onEdit: (lancamento: number) => void;
}

export const FinanceiroTable: React.FC<FinanceiroTableProps> = ({ items, onEdit }) => {
  const formatMoney = (val: string) => Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  
  // Lógica para verificar se vence hoje E está pendente
  const isVencendoHoje = (dataString: string, status: string) => {
      const data = new Date(dataString); 
      const hoje = new Date();
      return isSameDay(data, hoje) && status === 'pendente';
  };

  // Ordenação: Itens que vencem HOJE aparecem primeiro
  const itemsOrdenados = useMemo(() => {
    return [...items].sort((a, b) => {
        const aHoje = isVencendoHoje(a.vencimento, a.status);
        const bHoje = isVencendoHoje(b.vencimento, b.status);

        if (aHoje && !bHoje) return -1;
        if (!aHoje && bHoje) return 1;
        return 0;
    });
  }, [items]);

  const getStatusBadge = (status: string) => {
    switch(status) {
        case 'pago':
        case 'recebido':
            return <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-200 border-0 font-normal">Concluído</Badge>;
        case 'cancelado':
            return <Badge variant="destructive" className="opacity-80">Cancelado</Badge>;
        default:
            return <Badge variant="outline" className="text-yellow-600 border-yellow-200 bg-yellow-50 font-normal">Pendente</Badge>;
    }
  };

  const getTypeBadge = (tipo: string) => {
      if (tipo === 'receber') {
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
            <TableHead className="text-right text-xs font-bold text-gray-400 uppercase tracking-wider pr-6">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itemsOrdenados.map((item) => {
            const venceHoje = isVencendoHoje(item.vencimento, item.status);
            
            // Estilo condicional da linha (Amarelo se vence hoje)
            const rowClass = venceHoje 
                ? "bg-amber-50/70 hover:bg-amber-100/80 border-l-4 border-l-amber-500" 
                : "hover:bg-gray-50/80 border-gray-100";

            return (
                <TableRow 
                    key={item.id} 
                    className={`${rowClass} transition-colors cursor-pointer`}
                    onClick={() => onEdit(item.id)}
                >
                {/* Data com Badge de Alerta */}
                <TableCell className="pl-6 py-4">
                    <div className="flex flex-col gap-1">
                        {venceHoje && (
                            <Badge className="w-fit bg-amber-500 hover:bg-amber-600 text-[10px] px-1.5 py-0 h-5 flex items-center gap-1">
                                <AlertCircle size={10} className="text-white" />
                                HOJE
                            </Badge>
                        )}
                        <span className={`text-sm font-semibold flex items-center gap-2 ${venceHoje ? 'text-amber-700' : 'text-gray-700'}`}>
                            {!venceHoje && <CalendarClock size={14} className="text-gray-400"/>}
                            {format(new Date(item.vencimento), 'dd/MM/yyyy')}
                        </span>
                        <span className="text-[10px] text-gray-400 capitalize">
                            {format(new Date(item.vencimento), 'EEEE', { locale: ptBR })}
                        </span>
                    </div>
                </TableCell>

                {/* Descrição */}
                <TableCell>
                    <div className="flex flex-col max-w-[280px]">
                        <span className="text-sm font-medium text-gray-900 truncate" title={item.descricao}>{item.descricao}</span>
                        <span className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                            <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] uppercase font-bold tracking-wide text-gray-500 border border-gray-200">
                                {item.entidade.tipo}
                            </span>
                            {item.entidade.nome}
                        </span>
                    </div>
                </TableCell>

                {/* Operação */}
                <TableCell>
                    {getTypeBadge(item.tipo)}
                </TableCell>

                {/* Evento */}
                <TableCell>
                    {item.evento ? (
                        <div className="flex items-center gap-1 bg-gray-50 w-fit px-2 py-1 rounded border border-gray-100">
                            <Hash size={10} className="text-gray-400" /> 
                            <span className="text-xs font-mono text-gray-600">{item.evento}</span>
                        </div>
                    ) : (
                        <span className="text-gray-300 text-xs">-</span>
                    )}
                </TableCell>

                {/* Status */}
                <TableCell className="text-center">
                    {getStatusBadge(item.status)}
                </TableCell>

                {/* Valor */}
                <TableCell className="text-right pr-6">
                    <div className={`font-bold flex items-center justify-end gap-1 ${item.tipo === 'pagar' ? 'text-red-600' : 'text-emerald-600'}`}>
                        {item.tipo === 'pagar' ? <ArrowDownCircle size={14}/> : <ArrowUpCircle size={14}/>}
                        {formatMoney(item.valor)}
                    </div>
                </TableCell>
                </TableRow>
            );
          })}
          
          {items.length === 0 && (
              <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-gray-400 text-sm">
                      Nenhum lançamento financeiro encontrado.
                  </TableCell>
              </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
};