// components/Dashboard/FinanceiroItemCard.tsx
import React from 'react';
import { type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface FinanceiroItemCardProps {
  item: LancamentoFuturoItem;
  variant: 'overdue' | 'today' | 'default';
  onClick: () => void;
}

export const FinanceiroItemCard: React.FC<FinanceiroItemCardProps> = ({ item, variant, onClick }) => {
  const isReceber = item.tipo === 'receber';
  const formatMoney = (val: string) => Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Definição de Cores por Variante
  const styles = {
    overdue: { bg: 'bg-[#FFFBFB]', border: 'border-rose-50 hover:border-rose-200', iconBg: isReceber ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500', textDue: 'text-rose-600' },
    today: { bg: 'bg-[#FFFDF9]', border: 'border-amber-50 hover:border-amber-200', iconBg: isReceber ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500', textDue: 'text-amber-600' },
    default: { bg: 'bg-white', border: 'border-slate-50 hover:border-slate-200', iconBg: 'bg-slate-50 text-slate-500', textDue: 'text-slate-400' }
  };

  const currentStyle = styles[variant];

  return (
    <div 
        onClick={onClick}
        className={`flex items-center justify-between p-4 ${currentStyle.bg} border ${currentStyle.border} rounded-2xl group transition-all cursor-pointer mb-2`}
    >
      <div className="flex gap-3 items-center overflow-hidden">
        <div className={`p-2 rounded-lg shrink-0 ${currentStyle.iconBg}`}>
          {isReceber ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-800 line-clamp-1 group-hover:text-[#e30613] transition-colors">
            {item.descricao}
          </p>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight truncate">
            {item.entidade.nome} • <span className={currentStyle.textDue}>Vencimento: {new Date(item.vencimento).toLocaleDateString('pt-BR')}</span>
          </p>
        </div>
      </div>
      <div className="text-right pl-2 shrink-0">
        <p className={`text-sm font-black whitespace-nowrap ${isReceber ? 'text-emerald-600' : (variant === 'overdue' ? 'text-rose-600' : 'text-slate-800')}`}>
          {isReceber ? '+ ' : '- '} {formatMoney(item.valor)}
        </p>
      </div>
    </div>
  );
};