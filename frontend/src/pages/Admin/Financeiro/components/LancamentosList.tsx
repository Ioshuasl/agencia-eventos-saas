import { useState, useMemo } from 'react';
import { type LancamentoFinanceiroInterface } from "@/types/Financeiro/LancamentoFinanceiroInterface";
import { LancamentoTipoEnum } from "@/enum/LancamentoTipoEnum";
import { LancamentoStatusEnum } from "@/enum/LancamentoStatusEnum";
import {
  Edit2, Trash2, ArrowUpRight, ArrowDownRight,
  CheckCircle2, Clock, Calendar, AlertTriangle, 
  Hash, Users, Tag, ChevronDown, Check, Undo2
} from "lucide-react";
import { format, isSameDay } from 'date-fns';

interface LancamentosListProps {
  lancamentos: LancamentoFinanceiroInterface[];
  onEdit: (lancamento: number) => void;
  onDelete: (id: number) => void;
  onUpdateStatus: (id: number, status: LancamentoStatusEnum) => void;
}

const LancamentosList = ({ lancamentos, onEdit, onDelete, onUpdateStatus }: LancamentosListProps) => {
  const [showAtrasados, setShowAtrasados] = useState(false);

  const formatMoney = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const getEntidadeInfo = (lancamento: LancamentoFinanceiroInterface) => {
    if (lancamento.entidade_resumo) return lancamento.entidade_resumo;
    if (lancamento.cliente) return { nome: lancamento.cliente.nome_fantasia || lancamento.cliente.razao_social, tipo: 'Cliente' };
    if (lancamento.promotora) return { nome: lancamento.promotora.nome, tipo: 'Promotora' };
    if (lancamento.fornecedor) return { nome: lancamento.fornecedor.nome, tipo: 'Fornecedor' };
    return null;
  };

  const isVencendoHoje = (dataString: string | null) => {
    if (!dataString) return false;
    return isSameDay(new Date(dataString), new Date());
  };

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

  const ActionButtons = ({ item }: { item: LancamentoFinanceiroInterface }) => {
    const { id, status, tipo, is_atrasado } = item;
    const isAberto = status === LancamentoStatusEnum.Pendente || status === LancamentoStatusEnum.Atrasado || is_atrasado;

    return (
      <div className="flex items-center gap-1 sm:gap-2 mt-2 sm:mt-0">
         {isAberto ? (
            <button
                onClick={(e) => { e.stopPropagation(); onUpdateStatus(id, tipo === LancamentoTipoEnum.Receber ? LancamentoStatusEnum.Recebido : LancamentoStatusEnum.Pago); }}
                className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 rounded-lg transition-colors flex items-center gap-1"
                title={tipo === LancamentoTipoEnum.Receber ? "Marcar Recebido" : "Marcar Pago"}
            >
                <Check size={18} strokeWidth={3} />
            </button>
         ) : (
            <button
                onClick={(e) => { e.stopPropagation(); onUpdateStatus(id, LancamentoStatusEnum.Pendente); }}
                className="p-2 bg-amber-50 text-amber-600 hover:bg-amber-100 hover:text-amber-700 rounded-lg transition-colors flex items-center gap-1"
                title="Reabrir"
            >
                <Undo2 size={18} strokeWidth={2.5} />
            </button>
         )}

         <div className="w-px h-6 bg-slate-100 mx-1 hidden sm:block"></div>

         <button 
            onClick={(e) => { e.stopPropagation(); onEdit(id); }}
            className="p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg transition-colors"
            title="Editar"
         >
            <Edit2 size={18} />
         </button>

         <button 
            onClick={(e) => { e.stopPropagation(); onDelete(id); }}
            className="p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition-colors"
            title="Excluir"
         >
            <Trash2 size={18} />
         </button>
      </div>
    );
  };

  const LancamentoCard = ({ item, isOverdueContext = false }: { item: LancamentoFinanceiroInterface, isOverdueContext?: boolean }) => {
    const entidadeInfo = getEntidadeInfo(item);
    const dataVencimento = item.data_vencimento ? new Date(item.data_vencimento) : null;
    const venceHoje = isVencendoHoje(item.data_vencimento) && item.status === LancamentoStatusEnum.Pendente;
    const isIncome = item.tipo === LancamentoTipoEnum.Receber;
    const isPaid = item.status === LancamentoStatusEnum.Pago || item.status === LancamentoStatusEnum.Recebido;
    const visualOverdue = isOverdueContext || item.is_atrasado || item.status === LancamentoStatusEnum.Atrasado;
    const hasEvento = !!(item.evento || item.codigo_evento);

    return (
      <div 
        onClick={(e) => { e.stopPropagation(); onEdit(item.id); }}
        className={`
          relative flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 bg-white rounded-2xl border transition-all mb-3 cursor-pointer
          ${visualOverdue 
            ? 'border-rose-200 bg-rose-50/10' 
            : (venceHoje ? 'border-amber-200 bg-amber-50/20' : 'border-slate-100 hover:border-indigo-200 hover:shadow-sm')
          }
        `}
      >
        <div className="flex items-start gap-3 sm:gap-4 overflow-hidden w-full sm:w-auto pr-0 sm:pr-4">
          <div className={`p-2 sm:p-2.5 rounded-xl shrink-0 mt-1 sm:mt-0 ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            {isIncome ? <ArrowUpRight size={18} strokeWidth={2.5} /> : <ArrowDownRight size={18} strokeWidth={2.5} />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h4 className="font-bold text-slate-800 text-sm break-words leading-tight mr-1">
                {item.descricao}
              </h4>
              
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
              {isPaid && (
                <span className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[9px] font-black uppercase tracking-tighter">
                  <CheckCircle2 size={8} /> Pago
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-400">
              {entidadeInfo && (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 truncate max-w-[150px]">
                    <Users size={10} /> {entidadeInfo.nome}
                  </p>
                  <span className="hidden sm:block w-1 h-1 bg-slate-200 rounded-full shrink-0"></span>
                </>
              )}

              <p className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
                <Calendar size={10} /> {dataVencimento ? format(dataVencimento, 'dd/MM/yyyy') : '-'}
              </p>

              {hasEvento && (
                 <>
                   <span className="hidden sm:block w-1 h-1 bg-slate-200 rounded-full shrink-0"></span>
                   <p className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-slate-500 bg-slate-100 px-1 rounded shrink-0">
                     <Hash size={9} /> {item.evento?.codigo || item.codigo_evento}
                   </p>
                 </>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex flex-row items-center justify-between sm:justify-end gap-2 sm:gap-6 shrink-0 mt-3 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto">
          <div className="text-left sm:text-right">
            <p className={`font-bold text-sm ${isIncome ? 'text-emerald-600' : 'text-slate-800'}`}>
              {isIncome ? '+' : '-'} {formatMoney(Number(item.valor))}
            </p>
          </div>
          <ActionButtons item={item} />
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Últimos</h3>
          <p className="text-slate-400 text-sm hidden sm:block">Visualize e gerencie suas receitas e despesas.</p>
        </div>
      </div>
      
      {/* Container Scrollável: max-h-[600px] e overflow-y-auto */}
      <div className="max-h-[600px] overflow-y-auto space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {atrasados.length > 0 && (
            <div className="w-full bg-orange-50/50 rounded-2xl border border-orange-100 overflow-hidden shrink-0">
              <button 
                onClick={() => setShowAtrasados(!showAtrasados)}
                className="w-full px-4 sm:px-6 py-4 flex items-center justify-between hover:bg-orange-100/30 transition-colors text-left outline-none"
              >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 shrink-0 shadow-sm">
                      <AlertTriangle size={16} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-orange-900 text-sm">Atenção Necessária</span>
                      <span className="text-xs text-orange-700/80 font-medium">
                        {atrasados.length} atrasados ({formatMoney(atrasados.reduce((acc, curr) => acc + Number(curr.valor), 0))})
                      </span>
                    </div>
                  </div>
                  <div className={`text-orange-400 transition-transform duration-300 ${showAtrasados ? 'rotate-180' : ''}`}>
                    <ChevronDown size={20} />
                  </div>
              </button>
                
              {showAtrasados && (
                <div className="px-2 sm:px-4 pb-4 pt-0 animate-in slide-in-from-top-2 duration-300">
                  <div className="pt-2 flex flex-col gap-1">
                    {atrasados.map((lancamento) => (
                      <LancamentoCard key={lancamento.id} item={lancamento} isOverdueContext={true} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            {normais.length > 0 ? (
              <div className="space-y-1">
                {normais.map((lancamento) => <LancamentoCard key={lancamento.id} item={lancamento} />)}
              </div>
            ) : (
              normais.length === 0 && atrasados.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="p-3 bg-slate-100 rounded-full text-slate-300 mb-2"><Tag size={24} /></div>
                      <p className="text-slate-500 font-medium text-sm">Nada por aqui.</p>
                    </div>
                  </div>
              ) : (
                  <div className="text-center py-8">
                    <p className="text-slate-400 text-sm italic">Tudo em dia!</p>
                  </div>
              )
            )}
          </div>
      </div>
    </div>
  );
};

export default LancamentosList;