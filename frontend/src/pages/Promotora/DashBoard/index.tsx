import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { 
  getMeusEventos, 
  responderConvite,
} from '@/api/Promotora/promotoraService';
import { Button } from '@/components/ui/Button';
import { toast } from 'react-toastify';
import { Eye, LogOut, Check, X, Ban } from 'lucide-react';
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import { PromotoraStatusAlocacaoEnum } from '@/enum/PromotoraStatusAlocacaoEnum';

// Ajuste de tipagem com Omit
type EventoDashboard = Omit<EventoInterface, 'detalhesPromotoras'> & {
  detalhesPromotoras?: {
    id: number;
    status_alocacao: string;
    data_pagamento?: string | null;
  }[];
};

const formatDate = (dateString: string | null | undefined) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return 'Data inválida';
  }
};

const PromotoraDashboardPage = () => {
  const { logout } = useAuth();
  const [eventos, setEventos] = useState<EventoDashboard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    fetchEventos();
  }, []);

  const fetchEventos = async () => {
    try {
      setIsLoading(true);
      const data = await getMeusEventos();
      setEventos(data as unknown as EventoDashboard[]);
    } catch (error) {
      toast.error('Erro ao buscar seus eventos.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
  };

  const getStatusEvento = (evento: EventoDashboard): string => {
    const alocacao = evento.detalhesPromotoras?.[0];
    return alocacao?.status_alocacao || 'pendente'; 
  };

  const handleResponder = async (
    eventoId: number, 
    statusParaEnviar: PromotoraStatusAlocacaoEnum.CONFIRMED | PromotoraStatusAlocacaoEnum.NOT_CONFIRMED
  ) => {
    try {
      setProcessingId(eventoId);
      
      await responderConvite(eventoId, statusParaEnviar);
      
      const statusString = statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED ? 'confirmado' : 'nao_confirmado';

      toast.success(statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED 
        ? 'Presença confirmada!' 
        : 'Evento recusado.'
      );

      setEventos(prevEventos => prevEventos.map(ev => {
        if (ev.id === eventoId) {
          const novosDetalhes = ev.detalhesPromotoras ? [...ev.detalhesPromotoras] : [];
          
          if (novosDetalhes.length > 0) {
            novosDetalhes[0] = { ...novosDetalhes[0], status_alocacao: statusString };
          } else {
            novosDetalhes.push({ id: 0, status_alocacao: statusString });
          }

          return {
            ...ev,
            detalhesPromotoras: novosDetalhes
          };
        }
        return ev;
      }));

    } catch (error) {
      toast.error('Erro ao responder o convite.');
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const renderAcoes = (evento: EventoDashboard) => {
    const status = getStatusEvento(evento);
    const isProcessing = processingId === evento.id;

    const isConfirmado = status.toLowerCase().includes('confirmado') && !status.toLowerCase().includes('nao');
    const isRecusado = status.toLowerCase().includes('nao') || status.toLowerCase().includes('not');
    const isPendente = !isConfirmado && !isRecusado;

    if (isPendente) {
      return (
        <div className="flex gap-2 justify-end">
          <Button 
            size="sm" 
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={(e) => {
              e.preventDefault();
              handleResponder(evento.id, PromotoraStatusAlocacaoEnum.CONFIRMED);
            }}
            disabled={isProcessing}
          >
            <Check className="w-4 h-4 mr-1" /> Confirmar
          </Button>

          <Button 
            size="sm" 
            variant="destructive"
            onClick={(e) => {
              e.preventDefault();
              handleResponder(evento.id, PromotoraStatusAlocacaoEnum.NOT_CONFIRMED);
            }}
            disabled={isProcessing}
          >
             <X className="w-4 h-4 mr-1" /> Recusar
          </Button>
        </div>
      );
    }

    if (isConfirmado) {
      return (
        <div className="flex gap-2 justify-end items-center">
           <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mr-2">
            Confirmado
          </span>
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/promotora/eventos/${evento.id}`} title="Visualizar Detalhes">
              <Eye className="w-5 h-5 text-gray-500" />
            </Link>
          </Button>
        </div>
      );
    }

    if (isRecusado) {
      return (
        <div className="flex gap-2 justify-end items-center text-red-500">
          <Ban className="w-4 h-4 mr-1" />
          <span className="text-sm font-medium">Você recusou este evento</span>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <title>Meus Eventos</title>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Meus Eventos
          </h1>
          <p className="mt-1 text-md text-gray-600">
            Gerencie seus convites.
          </p>
        </div>

        <Button variant="ghost" size="icon" onClick={handleLogout} className="text-gray-500 hover:text-[#e30613] hover:bg-red-50">
          <LogOut className="w-5 h-5" />
        </Button>
      </div>

      <div>
        {isLoading && <div className="p-12 text-center text-gray-500">Carregando eventos...</div>}
        
        {!isLoading && eventos.length === 0 && (
          <div className="p-12 text-center text-gray-500">Nenhum convite encontrado.</div>
        )}

        {!isLoading && eventos.length > 0 && (
          <div>
            {/* MOBILE VIEW (Cards) */}
            <div className="space-y-4 sm:hidden">
              {eventos.map((evento) => {
                const status = getStatusEvento(evento);
                const isConfirmado = status.toLowerCase().includes('confirmado') && !status.toLowerCase().includes('nao');
                const isRecusado = status.toLowerCase().includes('nao') || status.toLowerCase().includes('not');
                
                const cardStyleClass = isRecusado 
                  ? "bg-red-50 border-red-200 opacity-75" 
                  : "bg-white border-gray-200";

                const CardContent = (
                  <div className={`shadow-lg rounded-lg p-4 border ${cardStyleClass}`}>
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        {/* --- ALTERAÇÃO AQUI (MOBILE) --- */}
                        <h3 className="text-lg font-semibold text-gray-900">
                          <span className="text-gray-700 font-bold mr-2">{evento.codigo}</span>
                          - {evento.cliente?.nome_fantasia || 'N/A'}
                        </h3>
                        {/* ------------------------------- */}
                        <p className="text-sm text-gray-600">{evento.tipo_evento?.nome || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="border-t border-gray-100 pt-4 grid grid-cols-2 gap-x-4 gap-y-2 mb-4">
                      <div className="text-sm">
                        <span className="text-gray-500">Data Início:</span>
                        <strong className="block text-gray-800">{formatDate(evento.data_inicio)}</strong>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-500">Data Fim:</span>
                        <strong className="block text-gray-800">{formatDate(evento.data_fim)}</strong>
                      </div>
                    </div>
                    <div className="border-t border-gray-100 pt-3">
                      {renderAcoes(evento)}
                    </div>
                  </div>
                );

                return isConfirmado ? (
                  <Link key={evento.id} to={`/promotora/eventos/${evento.id}`}>{CardContent}</Link>
                ) : (
                  <div key={evento.id}>{CardContent}</div>
                );
              })}
            </div>

            {/* DESKTOP VIEW (Tabela) */}
            <div className="hidden sm:block bg-white shadow-lg rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto divide-y divide-gray-200">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Status</th>
                      {/* Ajustei o cabeçalho para 'Evento / Cliente' para ficar mais claro */}
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Evento / Cliente</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Tipo</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Data</th>
                      <th className="relative px-6 py-3 text-right"><span className="sr-only">Ações</span></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {eventos.map((evento) => {
                       const status = getStatusEvento(evento);
                       const isRecusado = status.toLowerCase().includes('nao') || status.toLowerCase().includes('not');
                       const rowClass = isRecusado ? "bg-red-50 hover:bg-red-100" : "hover:bg-gray-50";

                       return (
                        <tr key={evento.id} className={`${rowClass} transition-all duration-200`}>
                           <td className="px-6 py-4 whitespace-nowrap">
                             {!isRecusado && !status.toLowerCase().includes('confirmado') && (
                               <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                 Pendente
                               </span>
                             )}
                             {status.toLowerCase().includes('confirmado') && !isRecusado && (
                               <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                 Confirmado
                               </span>
                             )}
                             {isRecusado && (
                               <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                 Recusado
                               </span>
                             )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {/* --- ALTERAÇÃO AQUI (DESKTOP) --- */}
                            <div className="flex flex-col">
                              <span className="text-gray-900 font-semibold">{evento.codigo}</span>
                              <span className="text-gray-500">{evento.cliente?.nome_fantasia || 'N/A'}</span>
                            </div>
                            {/* -------------------------------- */}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">{evento.tipo_evento?.nome || 'N/A'}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">{formatDate(evento.data_inicio)}</td>
                          <td className="px-6 py-4 text-sm text-right font-medium">
                            {renderAcoes(evento)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PromotoraDashboardPage;