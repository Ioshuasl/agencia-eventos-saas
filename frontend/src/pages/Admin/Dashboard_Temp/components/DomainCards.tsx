import { ArrowUpRight, ArrowDownRight, UserCheck, MapPin } from 'lucide-react';
import { type EscalaDoDiaItem, type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import { SimpleAvatar } from './BaseComponents';
import { formatMoney, formatTime } from '@/utils/helper';


// --- CARD ESTATÍSTICA ---
export const StatCard = ({ icon: Icon, label, value, trend, color, subLabel }: any) => (
  <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-all h-full">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-2xl ${color} text-white shadow-sm`}>
        <Icon size={20} />
      </div>
      {trend && (
        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${trend.includes('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
          {trend}
        </span>
      )}
    </div>
    <div>
      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">{label}</p>
      <h3 className="text-2xl font-black text-slate-800 tracking-tight">{value}</h3>
      {subLabel && <p className="text-xs text-slate-400 font-medium mt-1">{subLabel}</p>}
    </div>
  </div>
);

// --- CARD ESCALA ---
export const EscalaCard = ({ item, onClick }: { item: EscalaDoDiaItem, onClick: () => void }) => {
  const hasPonto = item.execucao_ponto.length > 0;
  return (
    <div onClick={onClick} className="group relative p-4 bg-white border border-slate-100 rounded-2xl hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5 transition-all cursor-pointer overflow-hidden mb-3 active:scale-95 duration-200">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-transparent group-hover:bg-[#e30613] transition-all"></div>
      <div className="flex justify-between items-start mb-2 pl-2">
        <div className="flex items-center gap-3">
          <SimpleAvatar src={item.promotora.foto} fallbackIcon={UserCheck} />
          <div>
            <p className="font-bold text-slate-800 text-sm group-hover:text-[#e30613] transition-colors line-clamp-1">{item.promotora.nome}</p>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tight">
              <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                {formatTime(item.escala_planejada.entrada_prevista)} - {formatTime(item.escala_planejada.saida_prevista)}
              </span>
            </div>
          </div>
        </div>
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${hasPonto ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
          {hasPonto ? 'Ativo' : 'Pendente'}
        </span>
      </div>
      <div className="pl-14">
        <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5 line-clamp-1 truncate">
          <MapPin size={12} className="text-slate-400 shrink-0" /> {item.evento_contexto.cliente}
        </p>
      </div>
    </div>
  );
};

// --- CARD ITEM FINANCEIRO ---
export const FinanceiroItemCard = ({ item, variant }: { item: LancamentoFuturoItem, variant: 'overdue' | 'today' }) => {
  const isReceber = item.tipo === 'receber';
  const styles = {
    overdue: { bg: 'bg-[#FFFBFB]', border: 'border-rose-100', iconBg: isReceber ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600', textDate: 'text-rose-600' },
    today: { bg: 'bg-[#FFFDF9]', border: 'border-amber-100', iconBg: isReceber ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600', textDate: 'text-amber-600' },
  }[variant];

  return (
    <div className={`flex items-center justify-between p-3.5 ${styles.bg} border ${styles.border} rounded-2xl mb-2 transition-all hover:brightness-95 cursor-default`}>
      <div className="flex gap-3 items-center overflow-hidden">
        <div className={`p-2 rounded-xl shrink-0 ${styles.iconBg}`}>
          {isReceber ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-800 truncate">{item.descricao}</p>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide truncate">
            {item.entidade.nome} • <span className={styles.textDate}>{new Date(item.vencimento).toLocaleDateString('pt-BR')}</span>
          </p>
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className={`text-sm font-black whitespace-nowrap ${isReceber ? 'text-emerald-600' : (variant === 'overdue' ? 'text-rose-600' : 'text-slate-800')}`}>
          {isReceber ? '+' : '-'} {formatMoney(Number(item.valor))}
        </p>
      </div>
    </div>
  );
};