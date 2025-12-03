import React from 'react';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, ArrowRight } from 'lucide-react';

interface EscalaTableProps {
  items: EscalaDoDiaItem[];
  onRowClick: (item: EscalaDoDiaItem) => void;
}

export const EscalaTable: React.FC<EscalaTableProps> = ({ items, onRowClick }) => {
  const formatMoney = (val: string) => Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  
  // Função atualizada para suportar Time String e ISO Date
  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '--:--';
    if (timeStr.includes('T')) {
        return new Date(timeStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return timeStr.substring(0, 5);
  };

  return (
    <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader className="bg-gray-50/50">
          <TableRow className="hover:bg-transparent border-gray-100">
            <TableHead className="w-[300px] text-xs font-bold text-gray-400 uppercase tracking-wider pl-6">Promotora</TableHead>
            <TableHead className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cliente / Evento</TableHead>
            <TableHead className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tipo de Evento</TableHead>
            <TableHead className="text-center text-xs font-bold text-gray-400 uppercase tracking-wider">Horário Previsto</TableHead>
            <TableHead className="text-right text-xs font-bold text-gray-400 uppercase tracking-wider pr-6">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => (
            <TableRow 
                key={`${item.promotora.id}-${index}`} 
                className="cursor-pointer hover:bg-gray-50/80 border-gray-300 transition-colors group border-b"
                onClick={() => onRowClick(item)}
            >
              <TableCell className="pl-6 py-4">
                <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8 ring-2 ring-white group-hover:ring-gray-100 transition-all">
                        <AvatarImage src={item.promotora.foto || undefined} className="object-cover" />
                        <AvatarFallback className="bg-gray-100 text-gray-400 text-xs"><User size={14}/></AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-700 group-hover:text-[#e30613] transition-colors">{item.promotora.nome}</span>
                        <span className="text-xs text-gray-400">{item.promotora.telefone}</span>
                    </div>
                </div>
              </TableCell>

              <TableCell>
                <div className="flex flex-col max-w-[200px]">
                    <span className="text-sm font-medium text-gray-900 truncate">{item.evento_contexto.cliente}</span>
                    <span className="text-[10px] text-gray-400 font-mono">Código: {item.evento_contexto.codigo}</span>
                </div>
              </TableCell>

              <TableCell>
                <Badge variant="secondary" className="bg-gray-50 text-gray-600 hover:bg-gray-100 font-normal border-0">
                    {item.evento_contexto.tipo}
                </Badge>
              </TableCell>

              <TableCell className="text-center">
                 <div className="inline-flex items-center gap-2 text-xs font-medium text-gray-500 bg-white border border-gray-100 px-2 py-1 rounded-full shadow-sm">
                    <span>{formatTime(item.escala_planejada.entrada_prevista)}</span>
                    <ArrowRight size={10} className="text-gray-300" />
                    <span>{formatTime(item.escala_planejada.saida_prevista)}</span>
                 </div>
              </TableCell>

              <TableCell className="text-right pr-6 font-bold text-[#e30613]">
                {formatMoney(item.financeiro_estimado.total_dia)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};