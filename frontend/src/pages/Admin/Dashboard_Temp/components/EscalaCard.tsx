import React from 'react';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, User, Phone, ArrowRight, CalendarClock } from 'lucide-react';

interface EscalaCardProps {
  item: EscalaDoDiaItem;
  onClick: () => void;
}

export const EscalaCard: React.FC<EscalaCardProps> = ({ item, onClick }) => {
  const { promotora, evento_contexto, escala_planejada, financeiro_estimado, execucao_ponto } = item;

  // Refatorado: Formata strings "HH:mm:ss" ou ISO para "HH:mm"
  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '--:--';
    
    // Se vier ISO (ex: registro de ponto ou created_at), converte data completa
    if (timeStr.includes('T')) {
        return new Date(timeStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    
    // Se vier Time String do banco (ex: "08:00:00"), apenas corta os segundos
    return timeStr.substring(0, 5);
  };

  return (
    <Card 
      onClick={onClick}
      className="group cursor-pointer border border-gray-100 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-300 bg-white rounded-xl overflow-hidden"
    >
      {/* Header com linha de destaque sutil */}
      <div className="h-1 w-full bg-gray-100 group-hover:bg-[#e30613] transition-colors duration-300" />
      
      <CardHeader className="flex flex-row items-start justify-between p-5 pb-2 space-y-0">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-gray-50 border border-gray-100 overflow-hidden flex-shrink-0">
            {promotora.foto ? (
              <img src={promotora.foto} alt={promotora.nome} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-gray-400">
                <User size={18} />
              </div>
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 leading-tight">{promotora.nome}</h3>
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
              <Phone size={10} /> {promotora.telefone}
            </div>
          </div>
        </div>
        <Badge variant="outline" className="text-[10px] font-medium text-gray-500 border-gray-200 uppercase tracking-wide">
          {evento_contexto.tipo}
        </Badge>
      </CardHeader>

      <CardContent className="p-5 pt-2 grid gap-4">
        {/* Informações do Evento */}
        <div>
          <p className="text-xs font-bold text-[#e30613] uppercase tracking-wider mb-0.5">Evento</p>
          <p className="text-sm font-medium text-gray-800 truncate" title={evento_contexto.cliente}>
            {evento_contexto.cliente}
          </p>
          <p className="text-xs text-gray-400 font-mono">#{evento_contexto.codigo}</p>
        </div>

        {/* Linha do Tempo e Ponto */}
        <div className="flex justify-between items-end border-t border-gray-50 pt-3">
            <div>
                <div className="flex items-center gap-1 text-xs text-gray-400 mb-1">
                    <CalendarClock size={12} /> <span className="uppercase font-semibold">Agenda</span>
                </div>
                <div className="flex items-center text-sm font-medium text-gray-700 bg-gray-50 px-2 py-1 rounded-md">
                    {/* Exibe o horário planejado (Início -> Fim) */}
                    <span>{formatTime(escala_planejada.entrada_prevista || '')}</span>
                    <ArrowRight size={12} className="mx-1 text-gray-300" />
                    <span>{formatTime(escala_planejada.saida_prevista || '')}</span>
                </div>
            </div>

            {/* Indicador de Status do Ponto */}
            <div className="text-right">
                 <div className="flex items-center justify-end gap-1 text-xs text-gray-400 mb-1">
                    <MapPin size={12} /> <span className="uppercase font-semibold">Ponto</span>
                </div>
                {execucao_ponto.length > 0 ? (
                    <Badge className="bg-green-50 text-green-700 hover:bg-green-100 border-0 text-xs px-2">
                        {execucao_ponto.length} registro(s)
                    </Badge>
                ) : (
                    <span className="text-xs text-gray-400 italic">Pendente</span>
                )}
            </div>
        </div>
        
        {/* Rodapé Financeiro */}
        <div className="flex justify-between items-center pt-1">
            <span className="text-xs text-gray-400">Total Previsto</span>
            <div className="flex items-center gap-1 text-[#e30613] font-bold">
                <span className="text-sm">R$</span>
                <span className="text-lg">{financeiro_estimado.total_dia}</span>
            </div>
        </div>

      </CardContent>
    </Card>
  );
};