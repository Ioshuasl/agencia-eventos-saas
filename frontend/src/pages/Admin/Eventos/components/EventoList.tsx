import { Link } from 'react-router-dom';

// TODO: Ajuste os caminhos de importação
import { type EventoInterface } from "../../../../types/Evento/EventoInterface";
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';
import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
// Ícones para o menu
import { PencilIcon, TrashIcon, MoreVertical, CheckCircleIcon } from "lucide-react";
import { Button } from '../../../../components/ui/Button';
// Importamos Badge e VariantProps
import { Badge, badgeVariants } from '../../../../components/ui/badge';
import { type VariantProps } from 'class-variance-authority';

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
  // onApprove?: (id: number) => void; // Descomente se for aprovar direto da lista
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
    // Usa toLocaleDateString com UTC para evitar problemas de fuso no display
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

/**
 * Renderiza um Badge com cor e texto corretos para o status do evento.
 */
const EventoStatusBadge = ({ status }: { status: EventoStatusEnum }) => {
  let variant: VariantProps<typeof badgeVariants>["variant"] = "secondary";
  let text = status.toString();

  switch (status?.toLowerCase()) { // Converte para minúsculo para segurança
    case 'aprovado':
      variant = "default";
      text = "Aprovado";
      break;
    case 'orçamento':
      variant = "secondary";
      text = "Orçamento";
      break;
    case 'cancelado':
      variant = "destructive";
      text = "Cancelado";
      break;
    case 'concluido':
      variant = "outline";
      text = "Concluído";
      break;
    // Adicione outros casos se necessário
  }

  return (
    <Badge variant={variant} className="capitalize">
      {text}
    </Badge>
  );
};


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
              <th className="relative px-6 py-3 text-right">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {eventos.length > 0 ? (
              eventos.map((evento) => (
                // Linha envolvida pelo ContextMenuTrigger
                <ContextMenu key={evento.id}>
                  <ContextMenuTrigger asChild>
                    <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu">
                      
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

                      {/* Coluna de Ações com Botão Trigger (visível) */}
                      <td className="px-6 py-4 text-sm text-right font-medium">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100"> {/* Estilo quando aberto */}
                              <MoreVertical className="w-5 h-5" />
                              <span className="sr-only">Abrir menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          {/* Conteúdo do Dropdown (igual ao ContextMenu) */}
                          <DropdownMenuContent align="end" className="w-56 bg-white"> {/* 'align="end"' para abrir à esquerda */}
                            {/* Item Editar */}
                            <DropdownMenuItem asChild className="cursor-pointer group">
                              <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full">
                                <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                <span>Editar</span>
                              </Link>
                            </DropdownMenuItem>

                            {/* Item Aprovar (Condicional) */}
                            {evento.status === EventoStatusEnum.Orcamento && (
                              <DropdownMenuItem asChild className="cursor-pointer group text-green-600 focus:text-green-700 focus:bg-green-50">
                                <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full">
                                  <CheckCircleIcon className="mr-2 h-4 w-4" />
                                  <span>Aprovar Orçamento</span>
                                </Link>
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuSeparator />

                            {/* Item Excluir */}
                            <DropdownMenuItem
                              className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50"
                              onSelect={(e: any) => {
                                e.preventDefault(); // Previne fechar antes da confirmação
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

                  {/* Conteúdo do Menu de Contexto (aparece ao clicar com botão direito) */}
                  <ContextMenuContent className="w-56 bg-white border-gray-300"> {/* Aumentei um pouco a largura */}
                    {/* Item Editar */}
                    <ContextMenuItem asChild className="cursor-pointer group">
                      <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full text-sm text-gray-700 group-hover:text-gray-900 group-focus:bg-gray-100 group-focus:text-gray-900 rounded p-2">
                        <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                        <span>Editar</span>
                      </Link>
                    </ContextMenuItem>

                    {/* Item Aprovar (Condicional) */}
                    {evento.status === EventoStatusEnum.Orcamento && (
                      <ContextMenuItem asChild className="cursor-pointer group">
                        <Link to={`/eventos/${evento.id}/editar`} className="flex items-center w-full text-sm text-green-600 group-hover:text-green-700 group-focus:bg-green-50 group-focus:text-green-700 rounded p-2">
                          <CheckCircleIcon className="mr-2 h-4 w-4" />
                          <span>Aprovar Orçamento</span>
                        </Link>
                      </ContextMenuItem>
                    )}

                    <ContextMenuSeparator />

                    {/* Item Excluir */}
                    <ContextMenuItem
                      className="cursor-pointer group flex items-center w-full text-sm text-red-600 group-hover:text-red-700 group-focus:bg-red-50 group-focus:text-red-700 rounded p-2"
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