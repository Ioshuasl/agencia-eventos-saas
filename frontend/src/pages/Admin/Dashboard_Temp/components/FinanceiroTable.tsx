import React, { useMemo } from 'react';
import { type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Importar Tabs
import { ArrowUpCircle, ArrowDownCircle, CalendarClock, Hash, AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface FinanceiroTableProps {
  items: LancamentoFuturoItem[];
  onEdit: (lancamento: number) => void;
}

export const FinanceiroTable: React.FC<FinanceiroTableProps> = ({ items, onEdit }) => {
  const formatMoney = (val: string) => Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  
  const isVencendoHoje = (dataString: string) => isSameDay(new Date(dataString), new Date());

  // Separação dos dados
  const { atrasados, proximos } = useMemo(() => {
    const _atrasados: LancamentoFuturoItem[] = [];
    const _proximos: LancamentoFuturoItem[] = [];

    items.forEach(item => {
      const isAtrasado = item.is_atrasado || item.status === 'atrasado';
      if (isAtrasado) {
        _atrasados.push(item);
      } else {
        _proximos.push(item);
      }
    });

    // Ordenar Próximos: Hoje primeiro, depois data crescente
    _proximos.sort((a, b) => {
        const aHoje = isVencendoHoje(a.vencimento);
        const bHoje = isVencendoHoje(b.vencimento);
        if (aHoje && !bHoje) return -1;
        if (!aHoje && bHoje) return 1;
        return new Date(a.vencimento).getTime() - new Date(b.vencimento).getTime();
    });

    // Ordenar Atrasados: Data mais antiga primeiro (maior urgência)
    _atrasados.sort((a, b) => new Date(a.vencimento).getTime() - new Date(b.vencimento).getTime());

    return { atrasados: _atrasados, proximos: _proximos };
  }, [items]);

  const getStatusBadge = (status: string, isAtrasado?: boolean) => {
    if (status === 'atrasado' || isAtrasado) {
        return (
            <Badge className="bg-orange-100 text-orange-800 border-orange-200 font-bold hover:bg-orange-200 shadow-none flex items-center justify-center gap-1 w-fit mx-auto">
                <AlertTriangle size={10} /> Atrasado
            </Badge>
        );
    }
    switch(status) {
        case 'pago':
        case 'recebido': return <Badge className="bg-gray-100 text-gray-600 border-0 font-normal">Concluído</Badge>;
        case 'cancelado': return <Badge variant="destructive" className="opacity-80">Cancelado</Badge>;
        default: return <Badge variant="outline" className="text-yellow-600 border-yellow-200 bg-yellow-50 font-normal">Pendente</Badge>;
    }
  };

  const getTypeBadge = (tipo: string) => {
      const isReceber = tipo === 'receber';
      return (
          <Badge className={`${isReceber ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} border-0 uppercase text-[10px] tracking-wide font-bold px-2 py-0.5 shadow-none`}>
              {isReceber ? 'A Receber' : 'A Pagar'}
          </Badge>
      );
  };

  // Sub-componente para renderizar as linhas (evita duplicação de código nas abas)
  const TableRows = ({ data, emptyMessage }: { data: LancamentoFuturoItem[], emptyMessage: string }) => {
    if (data.length === 0) {
        return (
            <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-gray-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                        <CheckCircle2 className="h-6 w-6 text-gray-200" />
                        <span>{emptyMessage}</span>
                    </div>
                </TableCell>
            </TableRow>
        );
    }

    return (
        <>
        {data.map((item) => {
            const isAtrasado = item.is_atrasado || item.status === 'atrasado';
            const venceHoje = isVencendoHoje(item.vencimento) && !isAtrasado && item.status === 'pendente';
            
            let rowClass = "hover:bg-gray-50/80 border-gray-100";
            if (venceHoje) rowClass = "bg-amber-50/70 hover:bg-amber-100/80 border-l-4 border-l-amber-500";
            else if (isAtrasado) rowClass = "bg-orange-50/60 hover:bg-orange-100/80 border-l-4 border-l-orange-500";

            return (
                <TableRow key={item.id} className={`${rowClass} transition-colors cursor-pointer`} onClick={() => onEdit(item.id)}>
                    <TableCell className="pl-6 py-4">
                        <div className="flex flex-col gap-1">
                            {venceHoje && (
                                <Badge className="w-fit bg-amber-500 text-[10px] px-1.5 py-0 h-5 flex items-center gap-1 text-white shadow-none border-0">
                                    <AlertCircle size={10} /> HOJE
                                </Badge>
                            )}
                            <span className={`text-sm font-semibold flex items-center gap-2 ${venceHoje ? 'text-amber-700' : (isAtrasado ? 'text-orange-700' : 'text-gray-700')}`}>
                                {!venceHoje && <CalendarClock size={14} className="text-gray-400"/>}
                                {format(new Date(item.vencimento), 'dd/MM/yyyy')}
                            </span>
                            <span className="text-[10px] text-gray-400 capitalize">
                                {format(new Date(item.vencimento), 'EEEE', { locale: ptBR })}
                            </span>
                        </div>
                    </TableCell>

                    <TableCell>
                        <div className="flex flex-col max-w-[200px]">
                            <span className="text-sm font-medium text-gray-900 truncate" title={item.descricao}>{item.descricao}</span>
                            <span className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                                <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] uppercase font-bold tracking-wide text-gray-500 border border-gray-200">
                                    {item.entidade.tipo}
                                </span>
                                <span className="truncate max-w-[120px]">{item.entidade.nome}</span>
                            </span>
                        </div>
                    </TableCell>

                    <TableCell>{getTypeBadge(item.tipo)}</TableCell>

                    <TableCell>
                        {item.evento ? (
                            <div className="flex items-center gap-1 bg-gray-50 w-fit px-2 py-1 rounded border border-gray-100">
                                <Hash size={10} className="text-gray-400" /> 
                                <span className="text-xs font-mono text-gray-600">{item.evento}</span>
                            </div>
                        ) : <span className="text-gray-300 text-xs">-</span>}
                    </TableCell>

                    <TableCell className="text-center">
                        {getStatusBadge(item.status, item.is_atrasado)}
                    </TableCell>

                    <TableCell className="text-right pr-6">
                        <div className={`font-bold flex items-center justify-end gap-1 ${item.tipo === 'pagar' ? 'text-red-600' : 'text-emerald-600'}`}>
                            {item.tipo === 'pagar' ? <ArrowDownCircle size={14}/> : <ArrowUpCircle size={14}/>}
                            {formatMoney(item.valor)}
                        </div>
                    </TableCell>
                </TableRow>
            );
        })}
        </>
    );
  };

  // Header padrão da tabela
  const TableHeaderRow = () => (
    <TableHeader className="bg-gray-50/50">
      <TableRow className="hover:bg-transparent border-gray-100">
        <TableHead className="w-[120px] text-xs font-bold text-gray-400 uppercase pl-6">Vencimento</TableHead>
        <TableHead className="text-xs font-bold text-gray-400 uppercase">Descrição</TableHead>
        <TableHead className="text-xs font-bold text-gray-400 uppercase">Tipo</TableHead>
        <TableHead className="text-xs font-bold text-gray-400 uppercase">Evento</TableHead>
        <TableHead className="text-center text-xs font-bold text-gray-400 uppercase">Status</TableHead>
        <TableHead className="text-right text-xs font-bold text-gray-400 uppercase pr-6">Valor</TableHead>
      </TableRow>
    </TableHeader>
  );

  return (
    <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden min-h-[400px]">
        {/* Componente de Abas */}
        <Tabs defaultValue="proximos" className="w-full">
            <div className="border-b border-gray-100 px-6 py-3 bg-white flex items-center justify-between">
                <TabsList className="grid w-[300px] grid-cols-2">
                    <TabsTrigger value="proximos">Próximos</TabsTrigger>
                    <TabsTrigger value="atrasados" className="relative">
                        Atrasados
                        {atrasados.length > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm">
                                {atrasados.length}
                            </span>
                        )}
                    </TabsTrigger>
                </TabsList>
                
                {/* Resumo rápido no canto direito */}
                {atrasados.length > 0 && (
                    <div className="hidden sm:flex items-center gap-2 text-xs text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
                        <AlertTriangle size={12} />
                        <span>{atrasados.length} pendências requerem atenção</span>
                    </div>
                )}
            </div>

            {/* Conteúdo Aba: Próximos */}
            <TabsContent value="proximos" className="m-0">
                <Table>
                    <TableHeaderRow />
                    <TableBody>
                        <TableRows data={proximos} emptyMessage="Nenhum lançamento previsto para os próximos dias." />
                    </TableBody>
                </Table>
            </TabsContent>

            {/* Conteúdo Aba: Atrasados */}
            <TabsContent value="atrasados" className="m-0">
                <Table>
                    <TableHeaderRow />
                    <TableBody>
                        <TableRows data={atrasados} emptyMessage="Nenhuma pendência atrasada encontrada. Parabéns!" />
                    </TableBody>
                </Table>
            </TabsContent>
        </Tabs>
    </div>
  );
};