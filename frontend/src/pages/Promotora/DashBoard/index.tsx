'use client';

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { 
  getMeusEventos, 
  getMinhasDiarias,
  responderConvite,
} from '@/api/Promotora/promotoraService';
import { toast } from 'react-toastify';
import { 
  Check, 
  MapPin, 
  Clock, 
  Bell, 
  Briefcase,
  ExternalLink,
  ArrowRight,
  Loader2,
  LogOut,
} from 'lucide-react';

// Tipos e Enums
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { MinhaDiariaResponse } from '@/api/Promotora/promotoraService';
import { PromotoraStatusAlocacaoEnum } from '@/enum/PromotoraStatusAlocacaoEnum';
import { cn } from "@/lib/utils";

// Componentes
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- HELPERS ---
const getFormattedDate = (date: Date) => date.toISOString().split('T')[0];

const getDayNumber = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { day: 'numeric' });
  } catch { return '--'; }
};

const getMonthName = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase();
  } catch { return '---'; }
};

const formatTime = (timeStr: string) => timeStr ? String(timeStr).substring(0, 5) : '--:--';

// --- SUB-COMPONENTES ---

const DashboardSkeleton = () => (
  <div className="space-y-4 animate-pulse px-1">
    {[1, 2, 3].map(i => (
      <div key={i} className="bg-white rounded-3xl p-5 border border-gray-100 h-40 shadow-sm relative">
        <div className="flex gap-4">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="h-4 bg-gray-100 rounded w-3/4" />
            <div className="h-3 bg-gray-100 rounded w-1/2" />
            <div className="h-3 bg-gray-100 rounded w-1/3 mt-2" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

const EmptyState = ({ onRetry, type }: { onRetry: () => void, type: 'NOVOS' | 'AGENDA' }) => (
  <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-in fade-in zoom-in duration-500">
    <div className="bg-gray-100 p-6 rounded-full mb-6 shadow-inner">
      <Briefcase className="w-12 h-12 text-gray-300" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 tracking-tight">
      {type === 'NOVOS' ? 'Sem novos convites' : 'Agenda Livre'}
    </h3>
    <p className="text-sm text-gray-500 mt-2 mb-8 max-w-[220px] leading-relaxed">
      {type === 'NOVOS' 
        ? 'Você não tem solicitações pendentes no momento.' 
        : 'Nenhuma diária agendada para os próximos 30 dias.'}
    </p>
    <button 
      onClick={onRetry}
      className="px-8 py-3.5 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 active:bg-gray-50 active:scale-95 transition-all shadow-sm hover:shadow-md"
    >
      Atualizar
    </button>
  </div>
);

// --- PÁGINA PRINCIPAL ---

const PromotoraDashboardPage = () => {
  const { logout, user } = useAuth();
  
  const [novosEventos, setNovosEventos] = useState<EventoInterface[]>([]);
  const [agendaDiarias, setAgendaDiarias] = useState<MinhaDiariaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'NOVOS' | 'AGENDA'>('AGENDA');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // 1. Busca Convites (Pendentes)
      const eventosRaw = await getMeusEventos();
      const pendentes = eventosRaw.filter(ev => {
        const status = ev.detalhesPromotoras?.[0]?.status_alocacao;
        return status !== PromotoraStatusAlocacaoEnum.CONFIRMED && 
               status !== PromotoraStatusAlocacaoEnum.NOT_CONFIRMED;
      });
      setNovosEventos(pendentes);

      // 2. Busca Agenda (Confirmadas - 30 dias)
      const hoje = new Date();
      const futuro = new Date();
      futuro.setDate(hoje.getDate() + 30);
      
      const diarias = await getMinhasDiarias(getFormattedDate(hoje), getFormattedDate(futuro));
      const confirmadas = diarias
        .filter(d => d.alocacao?.status_alocacao === PromotoraStatusAlocacaoEnum.CONFIRMED)
        .sort((a, b) => new Date(a.data_trabalho).getTime() - new Date(b.data_trabalho).getTime());
      
      setAgendaDiarias(confirmadas);

    } catch (error) {
      console.error(error);
      toast.error('Erro ao atualizar dashboard.');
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
      toast.success(statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED ? 'Job aceito!' : 'Job recusado.');
      setNovosEventos(prev => prev.filter(e => e.id !== eventoId));
      if (statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED) {
        setActiveTab('AGENDA');
        setTimeout(loadDashboardData, 500); 
      }
    } catch (error) {
      toast.error('Erro ao responder.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 pb-24 font-sans text-gray-900">
      
      {/* HEADER */}
      <header className="bg-[#e30613] px-6 pt-10 pb-16 text-white rounded-b-[2.5rem] shadow-xl sticky top-0 z-20 transition-all">
        <div className="flex justify-between items-center mb-6">
          <Link to="/promotora/perfil" className="flex items-center space-x-3 active:scale-95 transition-transform group">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center border border-white/30 backdrop-blur-md shadow-inner group-hover:bg-white/30 transition-colors">
              <span className="text-xl font-bold">{user?.nome?.charAt(0)}</span>
            </div>
            <div>
              <p className="text-red-100 text-xs font-bold uppercase tracking-wider opacity-80">Portal Promotora</p>
              <h2 className="text-xl font-bold leading-tight">Olá, {user?.nome?.split(' ')[0]}</h2>
            </div>
          </Link>
          <div className="flex space-x-2">
            <button onClick={loadDashboardData} className="p-2.5 bg-white/10 rounded-2xl active:scale-95 transition-transform hover:bg-white/20 border border-white/10">
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Bell size={20} />}
            </button>
            <button onClick={logout} className="p-2.5 bg-white/10 rounded-2xl active:scale-95 transition-transform hover:bg-white/20 border border-white/10">
              <LogOut size={20} />
            </button>
          </div>
        </div>
        
        {/* Stats Box */}
        <div className="bg-white/10 backdrop-blur-lg p-4 rounded-3xl flex items-center justify-between border border-white/20 shadow-lg">
          <div className="text-center flex-1 border-r border-white/20 cursor-pointer active:opacity-70 transition-opacity" onClick={() => setActiveTab('NOVOS')}>
            <p className="text-[10px] uppercase font-bold text-red-100 mb-0.5 tracking-wider">Novos Convites</p>
            <p className="text-2xl font-black">{novosEventos.length}</p>
          </div>
          <div className="text-center flex-1 cursor-pointer active:opacity-70 transition-opacity" onClick={() => setActiveTab('AGENDA')}>
            <p className="text-[10px] uppercase font-bold text-red-100 mb-0.5 tracking-wider">Minha Agenda</p>
            <p className="text-2xl font-black">{agendaDiarias.length}</p>
          </div>
        </div>
      </header>

      {/* CONTEÚDO */}
      <main className="px-6 -mt-8 z-30">
        
        {/* Tabs */}
        <div className="flex p-1.5 bg-white shadow-xl shadow-gray-200/50 rounded-2xl mb-6 border border-gray-100">
          <button 
            onClick={() => setActiveTab('AGENDA')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-300 active:scale-[0.98]",
              activeTab === 'AGENDA' ? "bg-[#e30613] text-white shadow-lg shadow-red-200" : "text-gray-400 hover:text-gray-600"
            )}
          >
            Minha Agenda
          </button>
          <button 
            onClick={() => setActiveTab('NOVOS')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-300 active:scale-[0.98] relative",
              activeTab === 'NOVOS' ? "bg-[#e30613] text-white shadow-lg shadow-red-200" : "text-gray-400 hover:text-gray-600"
            )}
          >
            Novos Convites
            {novosEventos.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse border border-white" />}
          </button>
        </div>

        {/* Loading */}
        {isLoading && <DashboardSkeleton />}

        {/* --- LISTA: NOVOS CONVITES --- */}
        {!isLoading && activeTab === 'NOVOS' && (
          <div className="space-y-5 pb-4">
            {novosEventos.length === 0 ? (
              <EmptyState onRetry={loadDashboardData} type="NOVOS" />
            ) : (
              novosEventos.map((evento, idx) => (
                <div 
                  key={evento.id}
                  className="bg-white p-5 rounded-[1.75rem] border border-gray-100 border-l-4 border-l-yellow-400 shadow-sm relative overflow-hidden animate-in slide-in-from-bottom-4 fill-mode-backwards"
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 bg-yellow-100 text-yellow-700 ring-1 ring-yellow-200">
                    <Clock className="w-3 h-3" /> Pendente
                  </div>

                  <div className="flex gap-4 items-start mb-5">
                    <div className="flex flex-col items-center justify-center bg-gray-50 rounded-2xl w-16 h-16 shrink-0 border border-gray-100">
                      <span className="text-2xl font-black text-gray-800 leading-none">{getDayNumber(evento.data_inicio || '')}</span>
                      <span className="text-[10px] font-bold text-[#e30613] uppercase mt-0.5">{getMonthName(evento.data_inicio || '')}</span>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <h3 className="text-sm font-bold text-gray-900 line-clamp-2 leading-tight">{evento.cliente?.nome_fantasia}</h3>
                      <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wide mt-1.5">
                        {evento.tipo_evento?.nome || 'Job'}
                      </div>
                      <div className="flex items-center gap-1 mt-2 text-xs text-gray-500 font-medium truncate">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        {evento.local_evento || 'A definir'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex gap-3">
                    <button 
                      onClick={() => handleResponder(evento.id, PromotoraStatusAlocacaoEnum.NOT_CONFIRMED)}
                      disabled={processingId === evento.id}
                      className="flex-1 h-11 bg-white border border-gray-200 text-gray-500 font-bold text-sm rounded-xl hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      Recusar
                    </button>
                    <button 
                      onClick={() => handleResponder(evento.id, PromotoraStatusAlocacaoEnum.CONFIRMED)}
                      disabled={processingId === evento.id}
                      className="flex-1 h-11 bg-green-600 text-white font-bold text-sm rounded-xl shadow-lg hover:bg-green-700 active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      {processingId === evento.id ? <Loader2 className="animate-spin w-4 h-4"/> : <><Check size={16}/> Aceitar</>}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* --- LISTA: AGENDA --- */}
        {!isLoading && activeTab === 'AGENDA' && (
          <div className="space-y-5 pb-4">
            {agendaDiarias.length === 0 ? (
              <EmptyState onRetry={loadDashboardData} type="AGENDA" />
            ) : (
              agendaDiarias.map((diaria, idx) => {
                const hojeISO = new Date().toISOString().split('T')[0];
                const isHoje = diaria.data_trabalho.startsWith(hojeISO);
                const targetUrl = `/promotora/diaria/${diaria.id}`;

                return (
                  <div 
                    key={diaria.id}
                    className={cn(
                      "bg-white p-5 rounded-[1.75rem] border border-gray-100 border-l-4 shadow-sm relative overflow-hidden animate-in slide-in-from-bottom-4 fill-mode-backwards group",
                      isHoje ? "border-l-blue-500 ring-2 ring-blue-500/10" : "border-l-green-500"
                    )}
                    style={{ animationDelay: `${idx * 100}ms` }}
                  >
                    {/* Badge de Destaque */}
                    {isHoje && (
                      <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 bg-blue-100 text-blue-700 ring-1 ring-blue-200 animate-pulse">
                        <Clock className="w-3 h-3" /> É Hoje!
                      </div>
                    )}
                    {!isHoje && (
                      <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 bg-green-100 text-green-700 ring-1 ring-green-200">
                        <Check className="w-3 h-3" /> Agendado
                      </div>
                    )}

                    <div className="flex gap-4 items-start mb-5">
                      <div className="flex flex-col items-center justify-center bg-gray-50 rounded-2xl w-16 h-16 shrink-0 border border-gray-100">
                        <span className="text-2xl font-black text-gray-800 leading-none">{getDayNumber(diaria.data_trabalho)}</span>
                        <span className="text-[10px] font-bold text-[#e30613] uppercase mt-0.5">{getMonthName(diaria.data_trabalho)}</span>
                      </div>
                      <div className="flex-1 min-w-0 pt-0.5">
                        <h3 className="text-sm font-bold text-gray-900 line-clamp-2 leading-tight">
                          {diaria.alocacao?.evento?.cliente?.nome_fantasia || 'Cliente'}
                        </h3>
                        <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wide mt-1.5">
                          {diaria.alocacao?.evento?.tipo_evento?.nome || 'Job'}
                        </div>
                        
                        {/* --- NOVA LINHA DE HORÁRIO --- */}
                        <div className="flex items-center gap-1 mt-2 text-xs text-gray-500 font-medium truncate">
                          <Clock className="w-3.5 h-3.5 text-[#e30613] shrink-0" />
                          {formatTime(diaria.horario_inicio_previsto)} - {formatTime(diaria.horario_fim_previsto)}
                        </div>

                        {/* --- NOVA LINHA DE LOCAL (SOLICITADO) --- */}
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-500 font-medium truncate">
                           <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                           <span className="truncate">{diaria.alocacao?.evento?.local_evento || 'Local a definir'}</span>
                        </div>

                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100">
                      <Link 
                        to={targetUrl}
                        state={{ 
                          diaria: diaria, 
                          eventoInfo: { 
                            id: diaria.alocacao.evento.id, 
                            cliente_nome: diaria.alocacao.evento.cliente?.nome_fantasia 
                          } 
                        }}
                        className={cn(
                          "w-full h-11 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm",
                          isHoje 
                            ? "bg-[#e30613] text-white shadow-red-500/20 hover:bg-[#c40510]" 
                            : "bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-100"
                        )}
                      >
                        {isHoje ? "Iniciar Diária" : "Ver Detalhes"}
                        {isHoje ? <ExternalLink size={16} /> : <ArrowRight size={16} />}
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

      </main>

      <PromotoraBottomNav />
    </div>
  );
};

export default PromotoraDashboardPage;