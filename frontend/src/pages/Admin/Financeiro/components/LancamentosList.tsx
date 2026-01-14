import { useMemo } from 'react';
import { type LancamentoFinanceiroInterface } from "@/types/Financeiro/LancamentoFinanceiroInterface";
import { LancamentoTipoEnum } from "@/enum/LancamentoTipoEnum";
import { LancamentoStatusEnum } from "@/enum/LancamentoStatusEnum";
import {
  Edit2, Trash2, ArrowUpRight, ArrowDownRight,
  CheckCircle2, Clock, Calendar, AlertTriangle, Repeat, Hash, Users, Tag
} from "lucide-react";
import { format, isSameDay } from 'date-fns';

import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/components/ui/context-menu";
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

  // Separação de Dados
  const { atrasados, normais } = useMemo(() => {
    const _atrasados: LancamentoFinanceiroInterface[] = [];
    const _normais: LancamentoFinanceiroInterface[] = [];

    lancamentos.forEach(l => {
      const isAtrasado = l.is_atrasado || l.status === LancamentoStatusEnum.Atrasado;
      if (isAtrasado) _atrasados.push(l);
      else _normais.push(l);
    });

    _normais.sort((a, b) => {
      const aHoje = isVencendoHoje(a.data_vencimento);
      const bHoje = isVencendoHoje(b.data_vencimento);
      if (aHoje && !bHoje) return -1;
      if (!aHoje && bHoje) return 1;
      return 0;
    });

    return { atrasados: _atrasados, normais: _normais };
  }, [lancamentos]);


  // --- Subcomponente: Card do Lançamento ---
  const LancamentoCard = ({ item, isOverdueContext = false }: { item: LancamentoFinanceiroInterface, isOverdueContext?: boolean }) => {
    const entidadeInfo = getEntidadeInfo(item);
    const dataVencimento = item.data_vencimento ? new Date(item.data_vencimento) : null;
    const venceHoje = isVencendoHoje(item.data_vencimento) && item.status === LancamentoStatusEnum.Pendente;
    const isIncome = item.tipo === LancamentoTipoEnum.Receber;
    const isPaid = item.status === LancamentoStatusEnum.Pago || item.status === LancamentoStatusEnum.Recebido;
    
    // Define se é visualmente atrasado (seja pelo contexto do accordion ou flag do item)
    const visualOverdue = isOverdueContext || item.is_atrasado || item.status === LancamentoStatusEnum.Atrasado;

    return (
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div 
            className={`
              flex items-center justify-between p-4 bg-white rounded-2xl border transition-all group mb-3
              ${visualOverdue 
                ? 'border-rose-200 bg-rose-50/10 hover:border-rose-300' 
                : (venceHoje ? 'border-amber-200 bg-amber-50/20 hover:border-amber-300' : 'border-slate-100 hover:border-indigo-200 hover:shadow-sm')
              }
            `}
          >
            {/* Esquerda: Ícone + Infos */}
            <div className="flex items-center gap-4 overflow-hidden">
              {/* Ícone do Tipo */}
              <div className={`p-2.5 rounded-xl shrink-0 ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                {isIncome ? <ArrowUpRight size={20} strokeWidth={2.5} /> : <ArrowDownRight size={20} strokeWidth={2.5} />}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h4 className="font-bold text-slate-800 text-sm truncate group-hover:text-indigo-600 transition-colors">
                    {item.descricao}
                  </h4>
                  
                  {/* Badges Pequenas */}
                  {visualOverdue && (
                    <span className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 bg-rose-100 text-rose-600 rounded text-[9px] font-black uppercase tracking-tighter">
                      <AlertTriangle size={8} /> Atrasado
                    </span>
                  )}
                  {venceHoje && !visualOverdue && !isPaid && (
                    <span className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-[9px] font-black uppercase tracking-tighter">
                      <Clock size={8} /> Hoje
                    </span>
                  )}
                  {item.recorrencia_id && (
                    <div className="p-0.5 bg-indigo-50 text-indigo-600 rounded" title="Recorrente">
                      <Repeat size={10} />
                    </div>
                  )}
                </div>

                {/* Sub-infos (Entidade, Data, Evento) */}
                <div className="flex items-center gap-2 text-slate-400">
                  <p className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 truncate max-w-[120px]">
                    <Users size={10} /> {entidadeInfo.nome}
                  </p>
                  
                  <span className="w-1 h-1 bg-slate-200 rounded-full shrink-0"></span>
                  
                  <p className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
                    <Calendar size={10} /> {dataVencimento ? format(dataVencimento, 'dd/MM/yyyy') : '-'}
                  </p>

                  {(item.evento || item.codigo_evento) && (
                     <>
                       <span className="w-1 h-1 bg-slate-200 rounded-full shrink-0"></span>
                       <p className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-slate-500 bg-slate-100 px-1 rounded shrink-0">
                         <Hash size={9} /> {item.evento?.codigo || item.codigo_evento}
                       </p>
                     </>
                  )}
                </div>
              </div>
            </div>
            
            {/* Direita: Valor + Status + Ações */}
            <div className="flex items-center gap-6 shrink-0 ml-4">
              <div className="text-right">
                <p className={`font-bold text-sm ${isIncome ? 'text-emerald-600' : 'text-slate-800'}`}>
                  {isIncome ? '+' : '-'} {formatMoney(Number(item.valor))}
                </p>
                <span className={`text-[10px] font-bold uppercase tracking-wide
                  ${isPaid ? 'text-emerald-500' : (visualOverdue ? 'text-rose-600' : 'text-amber-600')}
                `}>
                  {isPaid ? 'Liquidado' : (visualOverdue ? 'Vencido' : 'Pendente')}
                </span>
              </div>
              
              {/* Botões de Ação (Aparecem no Hover) */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                <button 
                  onClick={() => onEdit(item.id)}
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  title="Editar"
                >
                  <Edit2 size={16} />
                </button>
                <button 
                  onClick={() => onDelete(item.id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Excluir"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        </ContextMenuTrigger>
        
        {/* Menu de Contexto (Botão Direito) */}
        <ContextMenuContent className="w-56">
          <ActionMenuItems lancamento={item} ItemComponent={ContextMenuItem} />
        </ContextMenuContent>
      </ContextMenu>
    );
  };

  // Menu de Ações (Compartilhado entre Dropdown e ContextMenu)
  const ActionMenuItems = ({ lancamento, ItemComponent }: { lancamento: LancamentoFinanceiroInterface, ItemComponent: any }) => {
    const { id, status, tipo, is_atrasado } = lancamento;
    const isAberto = status === LancamentoStatusEnum.Pendente || status === LancamentoStatusEnum.Atrasado || is_atrasado;

    return (
      <>
        <div className="px-2 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">Ações</div>
        <ItemComponent className="cursor-pointer group text-slate-700" onSelect={() => onEdit(id)}>
          <Edit2 className="mr-2 h-4 w-4 text-slate-400 group-hover:text-indigo-500" /> Editar
        </ItemComponent>
        
        <ContextMenuSeparator className="my-1 bg-slate-100" />
        
        {isAberto && (
          <>
            {tipo === LancamentoTipoEnum.Receber ? (
              <ItemComponent className="cursor-pointer text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Recebido)}>
                <CheckCircle2 className="mr-2 h-4 w-4" /> Marcar Recebido
              </ItemComponent>
            ) : (
              <ItemComponent className="cursor-pointer text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pago)}>
                <CheckCircle2 className="mr-2 h-4 w-4" /> Marcar Pago
              </ItemComponent>
            )}
             {status !== LancamentoStatusEnum.Atrasado && (
              <ItemComponent className="cursor-pointer text-orange-700 focus:text-orange-800 focus:bg-orange-50" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Atrasado)}>
                <AlertTriangle className="mr-2 h-4 w-4" /> Marcar Atrasado
              </ItemComponent>
            )}
          </>
        )}
        
        {!isAberto && (
          <ItemComponent className="cursor-pointer text-amber-700 focus:text-amber-800 focus:bg-amber-50" onSelect={() => onUpdateStatus(id, LancamentoStatusEnum.Pendente)}>
            <Clock className="mr-2 h-4 w-4" /> Reabrir (Pendente)
          </ItemComponent>
        )}
        
        <ContextMenuSeparator className="my-1 bg-slate-100" />
        
        <ItemComponent className="cursor-pointer text-rose-600 focus:text-rose-700 focus:bg-rose-50" onSelect={() => onDelete(id)}>
          <Trash2 className="mr-2 h-4 w-4" /> Excluir Lançamento
        </ItemComponent>
      </>
    );
  };

  return (
    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
      
      {/* Header Geral da Lista */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Movimentações</h3>
          <p className="text-slate-400 text-sm">Visualize e gerencie suas receitas e despesas.</p>
        </div>
        
        <div className="flex gap-2">
           {/* Aqui você pode adicionar filtros ou botão de exportar no futuro */}
        </div>
      </div>
      
      {/* 1. SEÇÃO DE ATRASADOS (Accordion Estilizado) */}
      {atrasados.length > 0 && (
        <Accordion type="single" collapsible className="w-full bg-orange-50/50 rounded-2xl border border-orange-100 overflow-hidden">
          <AccordionItem value="atrasados" className="border-0">
            <AccordionTrigger className="px-6 py-4 hover:no-underline group">
              <div className="flex items-center gap-3 w-full">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 transition-colors shadow-sm">
                   <AlertTriangle size={16} />
                </div>
                <div className="flex flex-col items-start">
                  <span className="font-bold text-orange-900 text-sm">Atenção Necessária</span>
                  <span className="text-xs text-orange-700/80 font-medium">
                    {atrasados.length} lançamentos atrasados totalizando {formatMoney(atrasados.reduce((acc, curr) => acc + Number(curr.valor), 0))}
                  </span>
                </div>
              </div>
            </AccordionTrigger>
            
            <AccordionContent className="px-4 pb-4 pt-0">
               <div className="pt-2 flex flex-col gap-1">
                 {atrasados.map((lancamento) => (
                   <LancamentoCard 
                     key={lancamento.id} 
                     item={lancamento} 
                     isOverdueContext={true} // Força visual de atrasado
                   />
                 ))}
               </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}

      {/* 2. LISTA PRINCIPAL (Normais) */}
      <div>
        {normais.length > 0 ? (
           <div className="space-y-1">
             {normais.map((lancamento) => (
                <LancamentoCard key={lancamento.id} item={lancamento} />
             ))}
           </div>
        ) : (
           // Estado Vazio (ou somente atrasados)
           normais.length === 0 && atrasados.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                <div className="flex flex-col items-center justify-center gap-2">
                  <div className="p-3 bg-slate-100 rounded-full text-slate-300 mb-2">
                    <Tag size={24} />
                  </div>
                  <p className="text-slate-500 font-medium text-sm">Nenhum lançamento encontrado.</p>
                  <p className="text-slate-400 text-xs">Ajuste os filtros ou crie um novo lançamento.</p>
                </div>
              </div>
           ) : (
              // Tem atrasados mas não normais
              <div className="text-center py-8">
                <p className="text-slate-400 text-sm italic">Todos os outros lançamentos estão em dia!</p>
              </div>
           )
        )}
      </div>
    </div>
  );
};

export default LancamentosList;