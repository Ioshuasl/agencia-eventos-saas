import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { 
  getMeusEventos, 
  responderConvite,
} from '@/api/Promotora/promotoraService';
import { Button } from '@/components/ui/Button';
import { toast } from 'react-toastify';
import { 
  Eye, 
  LogOut, 
  Check, 
  X, 
  MapPin, 
  Calendar, 
  RefreshCw, 
  User, 
  House 
} from 'lucide-react';
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import { PromotoraStatusAlocacaoEnum } from '@/enum/PromotoraStatusAlocacaoEnum';

// --- TIPAGEM ---
type EventoDashboard = Omit<EventoInterface, 'detalhesPromotoras'> & {
  detalhesPromotoras?: {
    id: number;
    status_alocacao: string;
    data_pagamento?: string | null;
  }[];
};

// --- HELPERS VISUAIS ---
const getMonthName = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).toUpperCase().replace('.', '');
  } catch { return 'MÊS'; }
};

const getDayNumber = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { day: 'numeric', timeZone: 'UTC' });
  } catch { return '--'; }
};

// --- SUB-COMPONENTES (UI) ---

// 1. Navegação Inferior (Bottom Navigation)
const BottomNav = () => {
  const location = useLocation();
  const { logout } = useAuth();
  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-16 flex z-50 sm:hidden pb-safe">
      <div className="flex-1 flex">
        <Link 
          to="/promotora/dashboard" 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            isActive('/promotora/dashboard') ? 'text-[#e30613]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <House className={`w-6 h-6 ${isActive('/promotora/dashboard') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">Início</span>
        </Link>

        <Link 
          to="/promotora/perfil" 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
            isActive('/promotora/perfil') ? 'text-[#e30613]' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <User className={`w-6 h-6 ${isActive('/promotora/perfil') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-medium">Perfil</span>
        </Link>
        
        <button 
          onClick={logout}
          className="flex-1 flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-[10px] font-medium">Sair</span>
        </button>
      </div>
    </nav>
  );
};

// 2. Skeleton Loading
const EventoSkeleton = () => (
  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 animate-pulse mb-4">
    <div className="flex gap-4">
      <div className="w-16 h-16 bg-gray-200 rounded-lg shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
      </div>
    </div>
    <div className="mt-4 flex gap-2">
      <div className="h-10 bg-gray-200 rounded flex-1" />
      <div className="h-10 bg-gray-200 rounded flex-1" />
    </div>
  </div>
);

// 3. Card Mobile Otimizado
const MobileEventCard = ({ 
  evento, 
  onResponder, 
  isProcessing 
}: { 
  evento: EventoDashboard; 
  onResponder: (id: number, status: any) => void;
  isProcessing: boolean;
}) => {
  const alocacao = evento.detalhesPromotoras?.[0];
  const statusRaw = alocacao?.status_alocacao || 'pendente';
  const status = statusRaw.toLowerCase();
  
  const isConfirmado = status.includes('confirmado') && !status.includes('nao');
  const isRecusado = status.includes('nao') || status.includes('not');
  const isPendente = !isConfirmado && !isRecusado;

  const statusConfig = {
    confirmed: { border: 'border-l-4 border-l-green-500', bg: 'bg-white' },
    refused: { border: 'border-l-4 border-l-red-300', bg: 'bg-gray-50 opacity-70' },
    pending: { border: 'border-l-4 border-l-yellow-400', bg: 'bg-white' }
  };

  const currentStyle = isConfirmado ? statusConfig.confirmed : isRecusado ? statusConfig.refused : statusConfig.pending;

  return (
    <div className={`rounded-xl shadow-sm p-4 mb-4 border border-gray-100 ${currentStyle.border} ${currentStyle.bg} relative overflow-hidden transition-all active:scale-[0.99]`}>
      
      <div className="flex gap-4 items-start">
        {/* Date Box */}
        <div className="flex flex-col items-center justify-center bg-gray-100 rounded-lg w-16 h-16 shrink-0 text-gray-700 shadow-inner">
          <span className="text-xl font-bold leading-none">{getDayNumber(evento.data_inicio || '')}</span>
          <span className="text-[10px] font-bold mt-1">{getMonthName(evento.data_inicio || '')}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start">
            <h3 className="text-base font-bold text-gray-900 truncate pr-2">
              {evento.cliente?.nome_fantasia || 'Cliente não ident.'}
            </h3>
            <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded h-fit">
              #{evento.codigo}
            </span>
          </div>
          <p className="text-sm text-gray-500 truncate mt-0.5 flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {evento.tipo_evento?.nome || 'Evento Geral'}
          </p>
          
          <div className="mt-2">
            {isConfirmado && <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full flex items-center w-fit"><Check className="w-3 h-3 mr-1"/> Confirmado</span>}
            {isRecusado && <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full flex items-center w-fit"><X className="w-3 h-3 mr-1"/> Recusado</span>}
            {isPendente && <span className="text-xs font-semibold text-yellow-700 bg-yellow-50 px-2 py-0.5 rounded-full flex items-center w-fit">Aguardando resposta</span>}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100 flex gap-3">
        {isPendente && (
          <>
            <Button 
              className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 border-0 h-10 font-medium"
              onClick={() => onResponder(evento.id, PromotoraStatusAlocacaoEnum.NOT_CONFIRMED)}
              disabled={isProcessing}
            >
              Recusar
            </Button>
            <Button 
              className="flex-1 bg-green-600 hover:bg-green-700 text-white h-10 shadow-md font-medium"
              onClick={() => onResponder(evento.id, PromotoraStatusAlocacaoEnum.CONFIRMED)}
              disabled={isProcessing}
            >
              Confirmar
            </Button>
          </>
        )}

        {isConfirmado && (
          <Button variant="outline" className="w-full text-blue-600 border-blue-100 hover:bg-blue-50 h-10" asChild>
            <Link to={`/promotora/eventos/${evento.id}`}>
              <Eye className="w-4 h-4 mr-2" /> Ver Detalhes do Job
            </Link>
          </Button>
        )}
        
        {isRecusado && (
           <p className="w-full text-center text-xs text-gray-400 py-2 italic">
             Você recusou este job.
           </p>
        )}
      </div>
    </div>
  );
};

// --- PÁGINA PRINCIPAL ---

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
      toast.error('Não foi possível atualizar a lista.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResponder = async (
    eventoId: number, 
    statusParaEnviar: PromotoraStatusAlocacaoEnum.CONFIRMED | PromotoraStatusAlocacaoEnum.NOT_CONFIRMED
  ) => {
    try {
      setProcessingId(eventoId);
      await responderConvite(eventoId, statusParaEnviar);
      
      const statusString = statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED ? 'confirmado' : 'nao_confirmado';
      toast.success(statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED ? 'Confirmado! Bom trabalho.' : 'Evento recusado.');

      // Optimistic Update
      setEventos(prev => prev.map(ev => {
        if (ev.id === eventoId) {
          const details = ev.detalhesPromotoras ? [...ev.detalhesPromotoras] : [];
          if (details.length > 0) details[0] = { ...details[0], status_alocacao: statusString };
          else details.push({ id: 0, status_alocacao: statusString });
          return { ...ev, detalhesPromotoras: details };
        }
        return ev;
      }));
    } catch (error) {
      toast.error('Erro ao responder. Tente novamente.');
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 sm:pb-8"> 
      <title>Dashboard</title>
      
      {/* Header Sticky (Mobile Clean) */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-4 py-3 flex justify-between items-center sm:static sm:bg-transparent sm:border-none sm:p-0 sm:mb-6 shadow-sm sm:shadow-none">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-3xl">Meu Painel</h1>
          <p className="text-xs text-gray-500 sm:text-md">Gerencie sua agenda</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={fetchEventos} className="text-gray-500 active:bg-gray-100" title="Atualizar Lista">
             <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>

          {/* Botões extras visíveis apenas no Desktop */}
          <div className="hidden sm:flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild className="text-gray-500 hover:text-[#e30613]">
              <Link to="/promotora/perfil" title="Meu Perfil"><User className="w-5 h-5" /></Link>
            </Button>
            <Button variant="ghost" size="icon" onClick={logout} className="text-gray-500 hover:text-[#e30613]" title="Sair">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-0 sm:px-6 lg:px-8 max-w-7xl mx-auto mt-2 sm:mt-0">
        
        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4">
            <EventoSkeleton />
            <EventoSkeleton />
            <EventoSkeleton />
          </div>
        )}
        
        {/* Empty State */}
        {!isLoading && eventos.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="bg-gray-100 p-4 rounded-full mb-4">
              <Calendar className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">Tudo limpo por aqui!</h3>
            <p className="text-gray-500 mt-1">Você não tem novos convites no momento.</p>
            <Button variant="outline" className="mt-6" onClick={fetchEventos}>Atualizar lista</Button>
          </div>
        )}

        {!isLoading && eventos.length > 0 && (
          <>
            {/* MOBILE VIEW */}
            <div className="sm:hidden">
              {eventos.map((evento) => (
                <MobileEventCard 
                  key={evento.id} 
                  evento={evento} 
                  onResponder={handleResponder}
                  isProcessing={processingId === evento.id}
                />
              ))}
            </div>

            {/* DESKTOP VIEW (Tabela) */}
            <div className="hidden sm:block bg-white shadow-lg rounded-lg overflow-hidden mt-6">
              <div className="overflow-x-auto">
                <table className="min-w-full table-auto divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Evento / Cliente</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Tipo</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Data</th>
                      <th className="relative px-6 py-3"><span className="sr-only">Ações</span></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {eventos.map((evento) => {
                       const alocacao = evento.detalhesPromotoras?.[0];
                       const status = alocacao?.status_alocacao || 'pendente';
                       const isRecusado = status.toLowerCase().includes('nao') || status.toLowerCase().includes('not');
                       const isConfirmado = status.toLowerCase().includes('confirmado') && !isRecusado;

                       return (
                        <tr key={evento.id} className="hover:bg-gray-50 transition-colors">
                           <td className="px-6 py-4 whitespace-nowrap">
                             {isConfirmado && <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Confirmado</span>}
                             {isRecusado && <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Recusado</span>}
                             {!isConfirmado && !isRecusado && <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Pendente</span>}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="text-gray-900 font-medium">{evento.cliente?.nome_fantasia || 'N/A'}</span>
                              <span className="text-gray-400 text-xs">#{evento.codigo}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">{evento.tipo_evento?.nome || 'N/A'}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                             {new Date(evento.data_inicio || '').toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-6 py-4 text-right text-sm font-medium">
                            {!isConfirmado && !isRecusado && (
                               <div className="flex justify-end gap-2">
                                 <Button size="sm" variant="destructive" onClick={() => handleResponder(evento.id, PromotoraStatusAlocacaoEnum.NOT_CONFIRMED)} disabled={processingId === evento.id}>Recusar</Button>
                                 <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => handleResponder(evento.id, PromotoraStatusAlocacaoEnum.CONFIRMED)} disabled={processingId === evento.id}>Confirmar</Button>
                               </div>
                            )}
                            {isConfirmado && (
                              <Button variant="ghost" size="sm" asChild>
                                <Link to={`/promotora/eventos/${evento.id}`}><Eye className="w-5 h-5 text-gray-400 hover:text-blue-600" /></Link>
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Menu Inferior (Visível apenas Mobile) */}
      <BottomNav />
      
    </div>
  );
};

export default PromotoraDashboardPage;