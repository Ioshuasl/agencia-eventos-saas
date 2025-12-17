import { useMemo } from 'react';
import { type LancamentoFinanceiroInterface } from "../../../../types/Financeiro/LancamentoFinanceiroInterface";
import { LancamentoTipoEnum } from "../../../../enum/LancamentoTipoEnum";
import { LancamentoStatusEnum } from "../../../../enum/LancamentoStatusEnum";
import {
  PencilIcon, TrashIcon, MoreVertical, ArrowUpCircle, ArrowDownCircle,
  CheckCircle2, Clock, CalendarClock, Hash, AlertCircle, AlertTriangle, Repeat
} from "lucide-react";
import { format, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Button } from '@/components/ui/Button';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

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
    if (lancamento.entidade_resumo) return lancamento.entidade_resumo;
    if (lancamento.cliente) return { nome: lancamento.cliente.nome_fantasia || lancamento.cliente.razao_social || 'Cliente', tipo: 'Cliente' };
    if (lancamento.promotora) return { nome: lancamento.promotora.nome, tipo: 'Promotora' };
    if (lancamento.fornecedor) return { nome: lancamento.fornecedor.nome, tipo: 'Fornecedor' };
    if (lancamento.categoria_financeira) return { nome: lancamento.categoria_financeira.nome, tipo: 'Categoria' };
    return { nome: 'Geral', tipo: 'Outros' };
  };

  const isVencendoHoje = (dataString: string | null) => {
    if (!dataString) return false;
    return isSameDay(new Date(dataString), new Date());
  };

  const getStatusBadge = (status: LancamentoStatusEnum, isAtrasado?: boolean) => {
    if (status === LancamentoStatusEnum.Atrasado || isAtrasado) {
      return (
        <Badge className="bg-orange-100 text-orange-800 border-orange-200 font-bold hover:bg-orange-200 shadow-none flex items-center justify-center gap-1 w-fit mx-auto">
          <AlertTriangle size={12} /> Atrasado
        </Badge>
      );
    }
    switch (status) {
      case LancamentoStatusEnum.Pago:
      case LancamentoStatusEnum.Recebido:
        return <Badge className="bg-gray-100 text-gray-600 hover:bg-gray-200 border-0 font-normal shadow-none">Concluído</Badge>;
      case LancamentoStatusEnum.Cancelado:
        return <Badge variant="destructive" className="opacity-80 shadow-none">Cancelado</Badge>;
      default:
        return <Badge variant="outline" className="text-yellow-700 border-yellow-300 bg-yellow-50 font-normal shadow-none">Pendente</Badge>;
    }
  };

  const getTypeBadge = (tipo: LancamentoTipoEnum) => {
    const isReceber = tipo === LancamentoTipoEnum.Receber;
    return (
      <Badge className={`${isReceber ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} border-0 uppercase text-[10px] tracking-wide font-bold px-2 py-0.5 shadow-none`}>
        {isReceber ? 'A Receber' : 'A Pagar'}
      </Badge>
    );
  };

  // --- Separação de Dados ---
  const { atrasados, normais } = useMemo(() => {
    const _atrasados: LancamentoFinanceiroInterface[] = [];
    const _normais: LancamentoFinanceiroInterface[] = [];

    lancamentos.forEach(l => {
      // Verifica se é atrasado (pela flag do backend ou status visual)
      const isAtrasado = l.is_atrasado || l.status === LancamentoStatusEnum.Atrasado;
      if (isAtrasado) {
        _atrasados.push(l);
      } else {
        _normais.push(l);
      }
    });

    // Ordena os normais (Vencendo hoje primeiro, depois data)
    _normais.sort((a, b) => {
      const aHoje = isVencendoHoje(a.data_vencimento);
      const bHoje = isVencendoHoje(b.data_vencimento);
      if (aHoje && !bHoje) return -1;
      if (!aHoje && bHoje) return 1;
      return 0;
    });

    return { atrasados: _atrasados, normais: _normais };
  }, [lancamentos]);


  // Componente de Linha (Extraído para evitar duplicação em duas tabelas)
  const LancamentoRow = ({ item, rowStyle = "" }: { item: LancamentoFinanceiroInterface, rowStyle?: string }) => {
    const entidadeInfo = getEntidadeInfo(item);
    const dataVencimento = item.data_vencimento ? new Date(item.data_vencimento) : null;
    const venceHoje = isVencendoHoje(item.data_vencimento) && item.status === LancamentoStatusEnum.Pendente;
    const isAtrasado = item.is_atrasado || item.status === LancamentoStatusEnum.Atrasado;

    // Estilos dinâmicos
    let finalClass = `transition-colors cursor-pointer border-gray-100 ${rowStyle} `;
    if (!rowStyle) { // Se não foi forçado um estilo (como no accordion), calcula o padrão
        if (venceHoje) finalClass += "bg-amber-50/70 hover:bg-amber-100/80 border-l-4 border-l-amber-500";
        else finalClass += "hover:bg-gray-50/80";
    }

    return (
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <TableRow className={finalClass} onClick={() => onEdit(item.id)}>
            <TableCell className="pl-6 py-4">
              {dataVencimento ? (
                <div className="flex flex-col gap-1">
                  {venceHoje && (
                    <Badge className="w-fit bg-amber-500 hover:bg-amber-600 text-[10px] px-1.5 py-0 h-5 flex items-center gap-1 shadow-none border-0 text-white">
                      <AlertCircle size={10} /> HOJE
                    </Badge>
                  )}
                  <span className={`text-sm font-semibold flex items-center gap-2 ${venceHoje ? 'text-amber-700' : (isAtrasado ? 'text-orange-700' : 'text-gray-700')}`}>
                    {!venceHoje && <CalendarClock size={14} className="text-gray-400" />}
                    {format(dataVencimento, 'dd/MM/yyyy')}
                  </span>
                  <span className="text-[10px] text-gray-400 capitalize">
                    {format(dataVencimento, 'EEEE', { locale: ptBR })}
                  </span>
                </div>
              ) : <span className="text-gray-300 text-xs">-</span>}
            </TableCell>

            <TableCell>
              <div className="flex flex-col max-w-[280px]">
                <span className="text-sm font-medium text-gray-900 truncate flex items-center gap-1">
                  {item.recorrencia_id && <Repeat size={12} className="text-blue-500 flex-shrink-0" />}
                  {item.descricao}
                </span>
                <span className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] uppercase font-bold text-gray-500 border border-gray-200">
                    {entidadeInfo.tipo}
                  </span>
                  <span className="truncate max-w-[180px] font-medium text-gray-700">{entidadeInfo.nome}</span>
                </span>
              </div>
            </TableCell>

            <TableCell>{getTypeBadge(item.tipo)}</TableCell>

            <TableCell>
              {(item.evento || item.codigo_evento) ? (
                <div className="flex items-center gap-1 bg-gray-50 w-fit px-2 py-1 rounded border border-gray-100">
                  <Hash size={10} className="text-gray-400" />
                  <span className="text-xs font-mono text-gray-600">{item.evento?.codigo || item.codigo_evento}</span>
                </div>
              ) : <span className="text-gray-300 text-xs">-</span>}
            </TableCell>

            <TableCell className="text-center">{getStatusBadge(item.status, item.is_atrasado)}</TableCell>

            <TableCell className="text-right">
              <div className={`font-bold flex items-center justify-end gap-1 ${item.tipo === LancamentoTipoEnum.Pagar ? 'text-red-600' : 'text-emerald-600'}`}>
                {item.tipo === LancamentoTipoEnum.Pagar ? <ArrowDownCircle size={14} /> : <ArrowUpCircle size={14} />}
                {formatMoney(Number(item.valor))}
              </div>
            </TableCell>

            <TableCell className="pr-6 text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-gray-600" onClick={(e) => e.stopPropagation()}>
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <ActionMenuItems lancamento={item} ItemComponent={DropdownMenuItem} />
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          <ActionMenuItems lancamento={item} ItemComponent={ContextMenuItem} />
        </ContextMenuContent>
      </ContextMenu>
    );
  };

  // Menu de Ações (Reutilizável)
  const ActionMenuItems = ({ lancamento, ItemComponent }: { lancamento: LancamentoFinanceiroInterface, ItemComponent: any }) => {
    const { id, status, tipo, is_atrasado } = lancamento;
    const isAberto = status === LancamentoStatusEnum.Pendente || status === LancamentoStatusEnum.Atrasado || is_atrasado;

    return (
      <>
        <ItemComponent className="cursor-pointer group" onSelect={() => onEdit(id)}>
          <PencilIcon className="mr-2 h-4 w-4 text-gray-500" /> Editar
        </ItemComponent>
        <ContextMenuSeparator className="my-1 bg-gray-100" />
        {isAberto && (
          <>
            {tipo === LancamentoTipoEnum.Receber ? (
              <ItemComponent className="cursor-pointer" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Recebido)}>
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" /> Marcar Recebido
              </ItemComponent>
            ) : (
              <ItemComponent className="cursor-pointer" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pago)}>
                <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" /> Marcar Pago
              </ItemComponent>
            )}
             {/* Ação manual de Atrasado */}
             {status !== LancamentoStatusEnum.Atrasado && (
              <ItemComponent className="cursor-pointer" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Atrasado)}>
                <AlertTriangle className="mr-2 h-4 w-4 text-orange-500" /> Marcar Atrasado
              </ItemComponent>
            )}
          </>
        )}
        {!isAberto && (
          <ItemComponent className="cursor-pointer" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pendente)}>
            <Clock className="mr-2 h-4 w-4 text-yellow-500" /> Reabrir
          </ItemComponent>
        )}
        <ContextMenuSeparator className="my-1 bg-gray-100" />
        <ItemComponent className="cursor-pointer text-red-600" onSelect={() => onDelete(id)}>
          <TrashIcon className="mr-2 h-4 w-4" /> Excluir
        </ItemComponent>
      </>
    );
  };

  // Header da Tabela (Reutilizável)
  const TableHeaderRow = () => (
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
  );

  return (
    <div className="space-y-4">
      
      {/* 1. SEÇÃO DE ATRASADOS (ACCORDION) */}
      {atrasados.length > 0 && (
        <Accordion type="single" collapsible className="w-full bg-white rounded-xl border border-orange-200 shadow-sm overflow-hidden">
          <AccordionItem value="atrasados" className="border-0">
            <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-orange-50/50 data-[state=open]:bg-orange-50 transition-colors group">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 group-data-[state=open]:bg-orange-200 group-data-[state=open]:text-orange-700 transition-colors">
                   <AlertTriangle size={16} />
                </div>
                <div className="flex flex-col items-start">
                  <span className="font-bold text-orange-900 text-sm">Atenção: {atrasados.length} Lançamentos Atrasados</span>
                  <span className="text-xs text-orange-600/80 font-medium">
                    Total: {formatMoney(atrasados.reduce((acc, curr) => acc + Number(curr.valor), 0))}
                  </span>
                </div>
              </div>
            </AccordionTrigger>
            
            <AccordionContent className="p-0 border-t border-orange-100">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeaderRow />
                  <TableBody>
                    {atrasados.map((lancamento) => (
                      // Forçamos o estilo laranja/roxo aqui para manter consistência dentro do accordion
                      <LancamentoRow 
                        key={lancamento.id} 
                        item={lancamento} 
                        rowStyle="bg-orange-50/30 hover:bg-orange-50/60 border-l-4 border-l-orange-500" 
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* 2. TABELA PRINCIPAL (NORMAIS) */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeaderRow />
          <TableBody>
            {normais.length > 0 ? (
              normais.map((lancamento) => (
                <LancamentoRow key={lancamento.id} item={lancamento} />
              ))
            ) : (
              // Se não tiver normais, mas tiver atrasados, mostra aviso diferente
              normais.length === 0 && atrasados.length > 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-gray-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CheckCircle2 className="h-6 w-6 text-green-400" />
                      <span>Tudo em dia para o período selecionado!</span>
                      <span className="text-xs text-gray-300">(Verifique os atrasados acima)</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-gray-400 text-sm">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <AlertCircle className="h-6 w-6 text-gray-300" />
                      <span>Nenhum lançamento encontrado.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default LancamentosList;