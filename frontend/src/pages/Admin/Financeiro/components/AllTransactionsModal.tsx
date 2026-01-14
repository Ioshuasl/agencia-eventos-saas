import React, { useState, useMemo } from 'react';
import { 
    X, Calendar, Tag, ArrowUpRight, ArrowDownRight, 
    AlertTriangle, CheckCircle2, Search 
} from 'lucide-react';
import { type LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';
import { format, parseISO, isBefore, startOfDay } from 'date-fns';

interface AllTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: LancamentoFinanceiroInterface[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}

export const AllTransactionsModal: React.FC<AllTransactionsModalProps> = ({ 
    isOpen, onClose, transactions, onEdit 
}) => {
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    search: '',
    type: 'ALL',
    status: 'ALL' // ALL, OVERDUE, PENDING, PAID
  });

  // Helper para verificar atraso
  const isOverdue = (item: LancamentoFinanceiroInterface) => {
    if (item.status === LancamentoStatusEnum.Pago || item.status === LancamentoStatusEnum.Recebido || !item.data_vencimento) return false;
    const dueDate = parseISO(item.data_vencimento);
    return isBefore(dueDate, startOfDay(new Date()));
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Filtro Texto (Busca)
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchDesc = t.descricao.toLowerCase().includes(searchLower);
        const matchEntidade = (t.entidade_resumo?.nome || '').toLowerCase().includes(searchLower);
        if (!matchDesc && !matchEntidade) return false;
      }

      // Filtro de Tipo
      if (filters.type !== 'ALL' && t.tipo !== filters.type) return false;
      
      // Filtro de Status
      const overdue = isOverdue(t);
      const isPaid = t.status === LancamentoStatusEnum.Pago || t.status === LancamentoStatusEnum.Recebido;
      
      if (filters.status === 'OVERDUE' && !overdue) return false;
      if (filters.status === 'PENDING' && (isPaid || overdue)) return false;
      if (filters.status === 'PAID' && !isPaid) return false;

      // Filtro de Data
      if (t.data_vencimento) {
          const tDate = parseISO(t.data_vencimento);
          if (filters.startDate) {
            const start = parseISO(filters.startDate);
            if (isBefore(tDate, start)) return false;
          }
          if (filters.endDate) {
            const end = parseISO(filters.endDate);
            if (isBefore(end, tDate)) return false;
          }
      }

      return true;
    });
  }, [transactions, filters]);

  const totals = useMemo(() => {
    return filteredTransactions.reduce((acc, t) => {
      const val = Number(t.valor);
      if (t.tipo === LancamentoTipoEnum.Receber) acc.income += val;
      else acc.expense += val;
      return acc;
    }, { income: 0, expense: 0 });
  }, [filteredTransactions]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
      <div className="bg-white w-full max-w-6xl h-[90vh] rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
          <div>
            <h3 className="text-2xl font-bold text-slate-800">Relatório Detalhado</h3>
            <p className="text-sm text-slate-500">Visualize todas as transações com filtros avançados.</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>

        {/* Filters Bar */}
        <div className="px-8 py-4 bg-slate-50/50 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4 shrink-0">
          {/* Busca */}
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
               <Search size={10} /> Buscar
            </label>
            <input 
              type="text" 
              placeholder="Descrição ou Entidade..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" 
            />
          </div>

          {/* Datas */}
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Calendar size={10} /> Início
            </label>
            <input 
              type="date" 
              value={filters.startDate}
              onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" 
            />
          </div>
          <div className="md:col-span-2 space-y-1.5">
             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Calendar size={10} /> Fim
            </label>
            <input 
              type="date" 
              value={filters.endDate}
              onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" 
            />
          </div>

          {/* Status e Tipo */}
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Tag size={10} /> Status
            </label>
            <select 
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Todos</option>
              <option value="PAID">Liquidados</option>
              <option value="PENDING">Pendentes</option>
              <option value="OVERDUE">Vencidos</option>
            </select>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fluxo</label>
            <div className="flex bg-white p-1 rounded-xl border border-slate-200 h-[34px]">
              <button 
                onClick={() => setFilters(prev => ({ ...prev, type: filters.type === LancamentoTipoEnum.Receber ? 'ALL' : LancamentoTipoEnum.Receber }))}
                className={`flex-1 rounded-lg text-[10px] font-bold uppercase transition-all ${filters.type === LancamentoTipoEnum.Receber ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-50'}`}
              >
                Receitas
              </button>
              <button 
                onClick={() => setFilters(prev => ({ ...prev, type: filters.type === LancamentoTipoEnum.Pagar ? 'ALL' : LancamentoTipoEnum.Pagar }))}
                className={`flex-1 rounded-lg text-[10px] font-bold uppercase transition-all ${filters.type === LancamentoTipoEnum.Pagar ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-50'}`}
              >
                Despesas
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-white">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-white z-10 shadow-sm">
              <tr>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest pl-2">Lançamento</th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoria / Entidade</th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Vencimento</th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Valor</th>
                <th className="pb-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center pr-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredTransactions.map(t => {
                const overdue = isOverdue(t);
                const isPaid = t.status === LancamentoStatusEnum.Pago || t.status === LancamentoStatusEnum.Recebido;
                const isIncome = t.tipo === LancamentoTipoEnum.Receber;

                return (
                  <tr 
                    key={t.id} 
                    className="group hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => onEdit(t.id)}
                  >
                    <td className="py-3 pl-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                          {isIncome ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{t.descricao}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">
                             Cód: {t.id}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-600">
                                {t.categoria_financeira?.nome || 'Geral'}
                            </span>
                            <span className="text-[10px] text-slate-400">
                                {t.entidade_resumo?.nome || '-'}
                            </span>
                        </div>
                    </td>
                    <td className="py-3 text-xs font-bold text-slate-600">
                      {t.data_vencimento ? format(parseISO(t.data_vencimento), 'dd/MM/yyyy') : '-'}
                    </td>
                    <td className="py-3 text-right">
                      <p className={`font-black text-sm ${isIncome ? 'text-emerald-600' : 'text-slate-800'}`}>
                        {isIncome ? '+' : '-'} {Number(t.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </p>
                    </td>
                    <td className="py-3 text-center pr-2">
                      <div className="flex items-center justify-center">
                        {isPaid ? (
                          <span className="flex items-center gap-1 text-[9px] font-black text-emerald-600 uppercase bg-emerald-50 px-2 py-1 rounded-full">
                            <CheckCircle2 size={10} /> Liquidado
                          </span>
                        ) : overdue ? (
                          <span className="flex items-center gap-1 text-[9px] font-black text-rose-600 uppercase bg-rose-50 px-2 py-1 rounded-full">
                            <AlertTriangle size={10} /> Vencido
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[9px] font-black text-amber-600 uppercase bg-amber-50 px-2 py-1 rounded-full">
                            Pendente
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-slate-400 italic text-sm">
                    Nenhuma transação encontrada para os filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer with Summaries */}
        <div className="px-10 py-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex gap-8">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Receitas</p>
              <p className="text-lg font-black text-emerald-600">{totals.income.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
            </div>
            <div className="w-px h-10 bg-slate-200"></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Despesas</p>
              <p className="text-lg font-black text-slate-800">{totals.expense.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
            </div>
            <div className="w-px h-10 bg-slate-200"></div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Saldo Seleção</p>
              <p className={`text-lg font-black ${totals.income - totals.expense >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                {(totals.income - totals.expense).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
          >
            Fechar Relatório
          </button>
        </div>
      </div>
    </div>
  );
};