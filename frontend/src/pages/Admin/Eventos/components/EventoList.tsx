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
  if (!dateString) return 'A definir';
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
  const cleanKey = statusKey === 'orcamento' ? 'orçamento' : statusKey;
  const className = styles[cleanKey] || styles['default'];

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
    <div className="flex flex-col gap-3">
      {eventos.map((evento) => (
        <div 
          key={evento.id} 
          onClick={() => handleEdit(evento.id)}
          className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 cursor-pointer"
        >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-y-3 md:gap-4 items-center">
              
              {/* 1. Código + Cliente + Tipo (5 Colunas) */}
              <div className="md:col-span-5 flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="shrink-0 inline-flex items-center justify-center bg-gray-100 text-gray-500 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded border border-gray-200">
                        #{evento.codigo}
                    </span>
                    <h3 className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                        {evento.cliente?.nome_fantasia || 'Cliente não identificado'}
                    </h3>
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-1.5 pl-0.5">
                      <span className="truncate">{evento.tipo_evento?.nome || 'Sem tipo definido'}</span>
                  </div>
              </div>

              {/* 2. Data (2 Colunas) */}
              <div className="md:col-span-2 flex flex-col justify-center md:items-start">
                   <div className="flex items-center justify-between md:justify-start w-full">
                      <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Data</span>
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="w-3.5 h-3.5 mr-2 text-gray-400" />
                        <span>{formatDate(evento.data_inicio)}</span>
                      </div>
                   </div>
              </div>

              {/* 3. Status (2 Colunas) */}
              <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                  <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Status</span>
                  <StatusBadge status={evento.status} />
              </div>

              {/* CORREÇÃO DO BUG:
                 4. Valor + Ações Agrupados (3 Colunas)
                 Combinamos as colunas finais para que o flexbox gerencie o espaço.
                 Isso impede que os botões "trepem" em cima do valor.
              */}
              <div className="md:col-span-3 flex flex-col md:flex-row md:items-center justify-between md:justify-end gap-y-3 md:gap-4">
                  
                  {/* Valor */}
                  <div className="w-full md:w-auto flex items-center justify-between md:justify-end">
                      <span className="md:hidden text-xs font-medium text-gray-500 uppercase">Valor</span>
                      <span className="text-sm font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(Number(evento.valor))}
                      </span>
                  </div>

                  {/* Botões de Ação */}
                  <div className="w-full md:w-auto flex items-center justify-end gap-1 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100">
                      {evento.status === EventoStatusEnum.Orcamento && (
                          <button 
                              onClick={(e) => handleApprove(evento.id, e)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                              title="Aprovar Orçamento"
                          >
                              <CheckCircleIcon size={16} />
                          </button>
                      )}
                      
                      <button 
                          onClick={(e) => { e.stopPropagation(); handleEdit(evento.id); }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Editar"
                      >
                          <PencilIcon size={16} />
                      </button>
                      
                      <button 
                          onClick={(e) => handleDelete(evento.id, e)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Excluir"
                      >
                          <TrashIcon size={16} />
                      </button>
                  </div>
              </div>

            </div>
        </div>
      ))}
    </div>
  );
};

export default EventoList;