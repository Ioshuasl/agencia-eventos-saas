import { useNavigate } from 'react-router-dom';
import { type EventoInterface } from "../../../../types/Evento/EventoInterface";
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { PencilIcon, TrashIcon, CheckCircleIcon, Calendar } from "lucide-react";

type EventoComCliente = EventoInterface & {
  cliente?: ClienteInterface;
}

interface EventoListProps {
  eventos: EventoComCliente[];
  onDelete: (id: number) => void;
}

// --- Helpers ---
const formatCurrency = (value: number | null | undefined) => {
  if (value === null || value === undefined) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatDate = (dateString: string | null) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Inválida';
  }
};

const StatusBadge = ({ status }: { status: EventoStatusEnum }) => {
  const styles: Record<string, string> = {
    'aprovado': "bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20",
    'orçamento': "bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20",
    'cancelado': "bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/20",
    'concluido': "bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/20",
    'default': "bg-gray-50 text-gray-600 border-gray-200 ring-gray-500/10"
  };

  const statusKey = status?.toLowerCase() || 'default';
  const className = styles[statusKey] || styles['default'];

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ring-1 ring-inset ${className} capitalize`}>
      {status || 'N/A'}
    </span>
  );
};

const EventoList = ({ eventos, onDelete }: EventoListProps) => { 
  const navigate = useNavigate();

  const handleEdit = (id: number) => {
    navigate(`/eventos/${id}/editar`);
  };

  const handleApprove = (id: number, e: React.MouseEvent) => {
      e.stopPropagation();
      // Lógica de aprovação ou redirecionamento
      handleEdit(id); 
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
      e.stopPropagation();
      onDelete(id);
  }

  if (eventos.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-xl border border-dashed border-gray-300 text-center">
            <div className="bg-gray-50 p-3 rounded-full mb-3">
                <Calendar className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">Nenhum evento encontrado</h3>
            <p className="mt-1 text-sm text-gray-500">Tente ajustar os filtros ou crie um novo evento.</p>
        </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* HEADER DO GRID (Apenas Desktop)
        Simula o cabeçalho de tabela para manter o alinhamento visual 
      */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
         <div className="col-span-1 text-center">Cód.</div>
         <div className="col-span-3">Cliente / Tipo</div>
         <div className="col-span-2">Data</div>
         <div className="col-span-2">Status</div>
         <div className="col-span-2 text-right">Valor Total</div>
         <div className="col-span-2 text-right">Ações</div>
      </div>

      {/* LISTA DE CARDS */}
      <div className="flex flex-col gap-3">
        {eventos.map((evento) => (
          <div 
            key={evento.id} 
            onClick={() => handleEdit(evento.id)}
            className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-200 cursor-pointer"
          >
             {/* Grid Container */}
             <div className="grid grid-cols-1 md:grid-cols-12 gap-y-3 md:gap-4 items-center">
                
                {/* 1. Código */}
                <div className="md:col-span-1 flex items-center justify-between md:justify-center">
                    <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Código</span>
                    <div className="flex items-center justify-center bg-gray-50 text-gray-500 font-mono text-xs font-medium px-2 py-1 rounded border border-gray-100 min-w-[3rem]">
                        <span className="md:hidden mr-1">#</span>{evento.codigo}
                    </div>
                </div>

                {/* 2. Cliente e Tipo (Agrupados para economizar espaço) */}
                <div className="md:col-span-3 flex flex-col justify-center">
                    <h3 className="font-semibold text-gray-900 group-hover:text-[#e30613] transition-colors truncate text-base">
                      {evento.cliente?.nome_fantasia || 'Cliente não identificado'}
                    </h3>
                    <div className="text-sm text-gray-500 flex items-center gap-1.5 mt-0.5">
                       <span className="truncate">{evento.tipo_evento?.nome || 'Sem tipo definido'}</span>
                    </div>
                </div>

                {/* 3. Data */}
                <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                    <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Data</span>
                    <div className="flex items-center text-sm text-gray-600 bg-gray-50/50 md:bg-transparent px-2 md:px-0 py-1 rounded">
                      <Calendar className="w-3.5 h-3.5 mr-2 text-gray-400" />
                      <span className="whitespace-nowrap">
                        {evento.data_inicio ? formatDate(evento.data_inicio) : 'A definir'}
                      </span>
                    </div>
                </div>

                {/* 4. Status */}
                <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                    <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Status</span>
                    <StatusBadge status={evento.status} />
                </div>

                 {/* 5. Valor */}
                 <div className="md:col-span-2 flex items-center justify-between md:justify-end">
                    <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Valor Total</span>
                    <span className="text-sm font-semibold text-gray-900 tabular-nums">
                        {formatCurrency(Number(evento.valor))}
                    </span>
                 </div>

                 {/* 6. Ações */}
                 <div className="md:col-span-2 flex items-center justify-end gap-2 mt-3 md:mt-0 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100">
                    
                    {evento.status === EventoStatusEnum.Orcamento && (
                        <button 
                            onClick={(e) => handleApprove(evento.id, e)}
                            className="p-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1"
                            title="Aprovar Orçamento"
                        >
                            <CheckCircleIcon size={18} />
                        </button>
                    )}
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleEdit(evento.id); }}
                        className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                        title="Editar"
                    >
                        <PencilIcon size={18} />
                    </button>
                    
                    <button 
                        onClick={(e) => handleDelete(evento.id, e)}
                        className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
                        title="Excluir"
                    >
                        <TrashIcon size={18} />
                    </button>
                 </div>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventoList;