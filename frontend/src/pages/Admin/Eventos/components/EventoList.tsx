import { Link } from 'react-router-dom'; 
import { type EventoInterface } from "../../../../types/Evento/EventoInterface"; //
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface'; 
import { PencilIcon, TrashIcon } from "lucide-react";
import { Button } from '../../../../components/ui/Button'; 
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';

// --- 1. CORREÇÃO DAS IMPORTAÇÕES ---
// TODO: Ajuste o caminho do Badge
import { Badge, badgeVariants } from '../../../../components/ui/badge'; 
// Importamos o tipo 'VariantProps'
import { type VariantProps } from 'class-variance-authority';
// ------------------------------------

type EventoComCliente = EventoInterface & {
  cliente?: ClienteInterface;
}

interface EventoListProps {
  eventos: EventoComCliente[];
  onDelete: (id: number) => void;
}

// ... (Funções formatCurrency e formatDate permanecem as mesmas) ...

/**
 * Formata um valor numérico para a moeda BRL.
 */
const formatCurrency = (value: number | null | undefined) => {
  if (value === null || value === undefined) {
    return 'R$ 0,00';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

/**
 * Formata uma string de data (ISO 8601) para o formato local.
 */
const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00`);
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' }); 
  } catch (e) {
    return 'Data inválida';
  }
};


// --- 2. CORREÇÃO DO COMPONENTE DE BADGE ---
/**
 * Renderiza um Badge com cor e texto corretos para o status do evento,
 * usando as variantes disponíveis no seu 'badge.tsx'.
 */
const EventoStatusBadge = ({ status }: { status: EventoStatusEnum }) => {
  // Usamos o 'VariantProps' importado com o 'badgeVariants' importado
  let variant: VariantProps<typeof badgeVariants>["variant"] = "secondary";
  let text = status.toString();

  // Mapeamos os status para as variantes que VOCÊ TEM:
  // default, secondary, destructive, outline
  switch (status) {
    case 'aprovado': 
    case EventoStatusEnum.Aprovado:
      variant = "default"; // (Será a cor 'primary', geralmente azul ou preto)
      text = "Aprovado";
      break;
    case 'orçamento':
    case EventoStatusEnum.Orcamento:
      variant = "secondary"; // (Será a cor 'secondary', geralmente cinza)
      text = "Orçamento";
      break;
    case 'concluido':
    case EventoStatusEnum.Finalizado:
      variant = "outline"; // (Será a cor 'outline', com borda)
      text = "Concluído";
      break;
  }

  return (
    <Badge variant={variant} className="capitalize">
      {text}
    </Badge>
  );
};
// --------------------------------------------------


const EventoList = ({ eventos, onDelete }: EventoListProps) => {
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>

              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Cliente</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Tipo de Evento</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Data</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Valor Total</th>
              <th className="relative px-6 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {eventos.length > 0 ? (
              eventos.map((evento) => (
                <tr key={evento.id} className="hover:bg-gray-50 transition-all duration-200">
                  
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {evento.cliente?.razao_social || 'N/A'}
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {evento.tipo_evento}
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {formatDate(evento.data)}
                  </td>
                  
                  {/* O Badge agora usa o componente corrigido */}
                  <td className="px-6 py-4 text-sm">
                    <EventoStatusBadge status={evento.status} />
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {formatCurrency(evento.valor)}
                  </td>
                  
                  <td className="px-6 py-4 text-sm text-right font-medium space-x-2">
                    <Link to={`/eventos/${evento.id}/editar`}>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-gray-500 hover:text-gray-600"
                        aria-label={`Editar evento ${evento.id}`}
                      >
                        <PencilIcon className="w-5 h-5" />
                      </Button>
                    </Link>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(evento.id)}
                      className="text-red-600 hover:text-red-800"
                      aria-label={`Excluir evento ${evento.id}`}
                    >
                      <TrashIcon className="w-5 h-5" />
                    </Button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                  Nenhum evento encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EventoList;