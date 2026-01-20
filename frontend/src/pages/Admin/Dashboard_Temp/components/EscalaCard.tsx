// components/Dashboard/EscalaCard.tsx
import React from 'react';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import { MapPin, Clock, Briefcase, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface EscalaCardProps {
  item: EscalaDoDiaItem;
  onClick: () => void;
}

export const EscalaCard: React.FC<EscalaCardProps> = ({ item, onClick }) => {
  const { promotora, evento_contexto, escala_planejada, execucao_ponto } = item;

  // Formata hora (remove segundos)
  const formatTime = (timeStr: string | null) => timeStr ? timeStr.substring(0, 5) : '--:--';

  // Lógica de Status (baseada na existência de pontos)
  const getStatus = () => {
    if (execucao_ponto.length > 0) return { label: 'Em Andamento', style: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    return { label: 'Pendente', style: 'bg-amber-100 text-amber-700 border-amber-200' };
  };

  const statusInfo = getStatus();

  return (
    <div 
      onClick={onClick}
      className="group relative p-4 bg-white border border-slate-100 rounded-2xl hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5 transition-all cursor-pointer overflow-hidden mb-3"
    >
      {/* Efeito de Hover na Borda Esquerda */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-transparent group-hover:bg-[#e30613] transition-all"></div>
      
      <div className="flex justify-between items-start mb-2 pl-2">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border border-slate-100">
             <AvatarImage src={promotora.foto || undefined} />
             <AvatarFallback className="bg-slate-100 text-slate-400"><User size={16}/></AvatarFallback>
          </Avatar>
          <div>
            <p className="font-bold text-slate-800 text-sm group-hover:text-[#e30613] transition-colors line-clamp-1">
                {promotora.nome}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-tight">
              <Clock size={10} /> 
              {formatTime(escala_planejada.entrada_prevista)} - {formatTime(escala_planejada.saida_prevista)}
            </div>
          </div>
        </div>

        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${statusInfo.style}`}>
          {statusInfo.label}
        </span>
      </div>
      
      <div className="flex flex-col gap-1 pl-14">
        <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5 line-clamp-1">
          <Briefcase size={12} className="text-[#e30613]" /> {evento_contexto.cliente}
        </p>
        <p className="text-[11px] text-slate-400 flex items-center gap-1.5 italic line-clamp-1" title={evento_contexto.local_evento || 'Local não definido'}>
          <MapPin size={11} /> {evento_contexto.local_evento || 'Local a definir'}
        </p>
      </div>
    </div>
  );
};