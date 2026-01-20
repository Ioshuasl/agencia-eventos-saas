import { AlertCircle, DollarSign } from 'lucide-react';
import { type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import { FinanceiroItemCard } from './DomainCards';

interface FinanceiroSectionProps {
  atrasados: LancamentoFuturoItem[];
  hoje: LancamentoFuturoItem[];
}

export const FinanceiroSection = ({ atrasados, hoje }: FinanceiroSectionProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* CARD ATRASADOS */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-5 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl"><AlertCircle size={20} /></div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight">Atrasados</h2>
          </div>
          {atrasados.length > 0 && <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2 py-1 rounded-lg">{atrasados.length}</span>}
        </div>
        <div className="max-h-[300px] md:max-h-[400px] overflow-y-auto custom-scrollbar">
          {atrasados.length > 0 ? atrasados.map(item => <FinanceiroItemCard key={item.id} item={item} variant="overdue" />) : <p className="text-center py-8 text-slate-400 text-sm">Tudo em dia! 🎉</p>}
        </div>
      </div>

      {/* CARD HOJE */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-5 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl"><DollarSign size={20} /></div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight">Vence Hoje</h2>
          </div>
        </div>
        <div className="max-h-[300px] md:max-h-[400px] overflow-y-auto custom-scrollbar">
          {hoje.length > 0 ? hoje.map(item => <FinanceiroItemCard key={item.id} item={item} variant="today" />) : <p className="text-center py-8 text-slate-400 text-sm">Nada para hoje.</p>}
        </div>
      </div>

    </div>
  );
};