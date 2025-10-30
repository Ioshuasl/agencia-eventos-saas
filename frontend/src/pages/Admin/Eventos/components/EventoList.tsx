import { Link } from 'react-router-dom';

// TODO: Ajuste os caminhos de importação
import { type EventoInterface } from "../../../../types/Evento/EventoInterface";
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
// Ícones para o menu
import { PencilIcon, TrashIcon, MoreVertical, CheckCircleIcon } from "lucide-react";
import { Button } from '../../../../components/ui/Button';
// Importamos Badge e VariantProps
import { Badge } from '../../../../components/ui/badge'; // ✅ Não precisamos mais do badgeVariants
// import { type VariantProps } from 'class-variance-authority'; // ❌ Removido

// Imports do Context Menu
// TODO: Ajuste os caminhos de importação
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type EventoComCliente = EventoInterface & {
  cliente?: ClienteInterface;
}

interface EventoListProps {
  eventos: EventoComCliente[];
  onDelete: (id: number) => void;
}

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
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`); // Adiciona Z para UTC
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

/**
 * Renderiza um Badge com cor e texto corretos para o status do evento.
 */
const EventoStatusBadge = ({ status }: { status: EventoStatusEnum }) => {
  let className = "";
  let text = status.toString();

  switch (status?.toLowerCase()) {
    case 'aprovado':
      className = "bg-green-100 text-green-800 border-green-200";
      text = "Aprovado";
      break;
    case 'orçamento':
      className = "bg-gray-100 text-gray-800 border-gray-200";
      text = "Orçamento";
      break;
    case 'cancelado':
      className = "bg-red-100 text-red-800 border-red-200";
      text = "Cancelado";
      break;
    case 'concluido':
      className = "bg-blue-100 text-blue-800 border-blue-200";
      text = "Concluído";
      break;
    default:
      className = "bg-gray-100 text-gray-800 border-gray-200";
  }

  return (
    <Badge variant="outline" className={`capitalize ${className}`}>
      {text}
    </Badge>
  );
};


const EventoList = ({ eventos, onDelete }: EventoListProps) => {
  return (
    // ✅ Fundo branco mantido
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Cliente</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Tipo de Evento</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Data</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Valor Total</th>
              <th className="relative px-6 py-3 text-right">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {eventos.length > 0 ? (
              eventos.map((evento) => (
                <ContextMenu key={evento.id}>
                  <ContextMenuTrigger asChild>
                    <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu">

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {evento.id}
                      </td>
                      
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {evento.cliente?.nome_fantasia || 'N/A'}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {evento.tipo_evento}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatDate(evento.data_inicio)} - {formatDate(evento.data_fim || '')}
                      </td>

                      <td className="px-6 py-4 text-sm">
                        <EventoStatusBadge status={evento.status} />
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formatCurrency(Number(evento.valor))}
                      </td>

                      <td className="px-6 py-4 text-sm text-right font-medium">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                              <MoreVertical className="w-5 h-5" />
                              <span className="sr-only">Abrir menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56 bg-white">
                            <DropdownMenuItem asChild className="cursor-pointer group focus:bg-[#e30613]/10 focus:text-[#e30613]">
                              <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full">
                                <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-[#e30613] group-focus:text-[#e30613]" />
                                <span className="text-gray-700 group-hover:text-[#e30613] group-focus:text-[#e30613]">Editar</span>
                              </Link>
                            </DropdownMenuItem>

                            {evento.status === EventoStatusEnum.Orcamento && (
                              <DropdownMenuItem asChild className="cursor-pointer group text-green-600 focus:text-green-700 focus:bg-green-50">
                                <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full">
                                  <CheckCircleIcon className="mr-2 h-4 w-4" />
                                  <span>Aprovar Orçamento</span>
                                </Link>
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                              className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50"
                              onSelect={(e: any) => {
                                e.preventDefault();
                                onDelete(evento.id);
                              }}
                            >
                              <TrashIcon className="mr-2 h-4 w-4" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  </ContextMenuTrigger>

                  <ContextMenuContent className="w-56 bg-white border-gray-300">
                    <ContextMenuItem asChild className="cursor-pointer group p-2 focus:bg-[#e30613]/10 focus:text-[#e30613]">
                      <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full text-sm">
                        <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-[#e30613] group-focus:text-[#e30613]" />
                        <span className="text-gray-700 group-hover:text-[#e30613] group-focus:text-[#e30613]">Editar</span>
                      </Link>
                    </ContextMenuItem>

                    {evento.status === EventoStatusEnum.Orcamento && (
                      <ContextMenuItem asChild className="cursor-pointer group p-2 text-green-600 focus:text-green-700 focus:bg-green-50">
                        <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full text-sm">
                          <CheckCircleIcon className="mr-2 h-4 w-4" />
                          <span>Aprovar Orçamento</span>
                        </Link>
                      </ContextMenuItem>
                    )}

                    <ContextMenuSeparator />

                    <ContextMenuItem
                      className="cursor-pointer group flex items-center w-full text-sm p-2 text-red-600 focus:text-red-700 focus:bg-red-50"
                      onSelect={(e) => {
                        e.preventDefault();
                        onDelete(evento.id);
                      }}
                    >
                      <TrashIcon className="mr-2 h-4 w-4" />
                      <span>Excluir</span>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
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