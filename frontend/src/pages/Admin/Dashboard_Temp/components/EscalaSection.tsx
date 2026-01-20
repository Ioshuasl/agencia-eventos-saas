import { Calendar as CalendarIcon, CalendarDays, Plus } from 'lucide-react';
import { format, addDays, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import { EscalaCard } from './EscalaCard';

interface EscalaSectionProps {
  escala: EscalaDoDiaItem[];
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  onOpenCalendar: () => void;
  onCardClick: (item: EscalaDoDiaItem) => void;
}

export const EscalaSection = ({ escala, selectedDate, onSelectDate, onOpenCalendar, onCardClick }: EscalaSectionProps) => {
  
  // Gera os 3 dias (Ontem, Hoje, Amanhã)
  const dateStrip = [-1, 0, 1].map(offset => addDays(new Date(), offset));

  return (
    <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-5 md:p-6 h-full">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl"><CalendarIcon size={20} /></div>
          <h2 className="text-lg font-black text-slate-800 tracking-tight">Escala</h2>
        </div>
        <button onClick={onOpenCalendar} className="p-2 hover:bg-blue-50 rounded-lg text-slate-400 transition-all hidden md:block" title="Abrir Calendário">
          <CalendarDays size={20} />
        </button>
      </div>

      {/* STRIP DE DATAS (3 Dias) */}
      <div className="flex items-center justify-between gap-2 mb-6 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
        {dateStrip.map((d) => {
          const isSelected = isSameDay(selectedDate, d);
          return (
            <button 
              key={d.toISOString()} 
              onClick={() => onSelectDate(d)}
              className={`flex-1 py-3 px-2 rounded-xl transition-all flex flex-col items-center ${isSelected ? 'bg-white shadow-md text-blue-600 ring-1 ring-blue-100' : 'text-slate-400 hover:bg-white/50'}`}
            >
              <span className="text-[10px] font-black uppercase mb-1 tracking-tighter">{format(d, 'EEE', { locale: ptBR })}</span>
              <span className="text-lg font-black leading-none">{format(d, 'dd')}</span>
            </button>
          )
        })}
      </div>

      {/* LISTAGEM */}
      <div className="space-y-1 max-h-[500px] overflow-y-auto custom-scrollbar pr-1">
        {escala.length > 0 ? (
          escala.map((item, idx) => <EscalaCard key={idx} item={item} onClick={() => onCardClick(item)} />)
        ) : (
          <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl">
            <p className="text-slate-400 font-medium text-sm">Nenhum staff.</p>
            <button className="mt-4 text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mx-auto"><Plus size={14} /> Alocar</button>
          </div>
        )}
      </div>
    </div>
  );
};