'use client';

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { 
  getMeusEventos, 
  responderConvite,
} from '@/api/Promotora/promotoraService';
import { toast } from 'react-toastify';
import { 
  Check, 
  X, 
  MapPin, 
  Calendar, 
  RefreshCw, 
  User,
  Clock,
  Briefcase,
  AlertCircle,
  ExternalLink,
  ArrowRight,
  LogOut
} from 'lucide-react';

// Tipos e Enums
import type { EventoInterface, DiariaPromotoraInterface } from '@/types/Evento/EventoInterface';
import { PromotoraStatusAlocacaoEnum } from '@/enum/PromotoraStatusAlocacaoEnum';
import { cn } from "@/lib/utils";

// Componentes
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- STYLES SYSTEM (Mobile First) ---
const styles = {
  container: "min-h-screen bg-gray-50/50 pb-32 sm:pb-10 font-sans text-gray-900 selection:bg-red-100",
  
  // Header
  header: "sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-100 px-5 py-4 flex justify-between items-center shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] transition-all",
  titleBox: "flex flex-col",
  title: "text-xl font-extrabold text-gray-900 tracking-tight",
  subtitle: "text-[11px] font-medium text-gray-400 uppercase tracking-wider",
  
  iconBtn: "p-2.5 rounded-full text-gray-500 hover:bg-gray-100 active:bg-gray-200 transition-colors relative active:scale-95",
  
  // Card Styles
  card: "bg-white rounded-3xl p-5 mb-4 border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden transition-all duration-300 active:scale-[0.99]",
  cardHeader: "flex gap-4 items-start",
  
  // Date Box
  dateBox: "flex flex-col items-center justify-center bg-gray-50 rounded-2xl w-16 h-16 shrink-0 border border-gray-100 shadow-inner",
  dateDay: "text-2xl font-black text-gray-800 leading-none tracking-tight",
  dateMonth: "text-[10px] font-bold text-[#e30613] uppercase mt-0.5",
  
  // Info Content
  infoBox: "flex-1 min-w-0 pt-0.5",
  clientName: "text-base font-bold text-gray-900 truncate pr-2 leading-tight",
  eventTypeBadge: "inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wide mt-1.5",
  locationText: "flex items-center gap-1 mt-2 text-xs text-gray-500 font-medium truncate",
  
  // Buttons Area
  actionsArea: "mt-5 pt-4 border-t border-gray-50 flex gap-3",
  actionBtn: "flex-1 h-11 rounded-xl font-bold text-sm flex items-center justify-center transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed shadow-sm",
  
  // Variações de Botão
  btnConfirm: "bg-[#e30613] text-white shadow-red-500/20 hover:bg-[#c40510]",
  btnRefuse: "bg-white border border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-100",
  
  // Botão "Acessar Diária"
  btnDirectAction: "w-full h-11 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 font-bold text-sm hover:bg-blue-100 flex items-center justify-center gap-2 transition-colors",
  
  // Status Badges
  badge: "absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 shadow-sm",
  badgeConfirmed: "bg-green-100 text-green-700 ring-1 ring-green-200",
  badgeRefused: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
  badgePending: "bg-amber-100 text-amber-700 ring-1 ring-amber-200 animate-pulse-slow",
};

// --- HELPERS LÓGICOS ---

/**
 * Encontra a diária mais relevante para o momento.
 * Regra: Hoje > Futuro Próximo > Último Passado
 */
const getDiariaRelevante = (diarias: DiariaPromotoraInterface[] | undefined) => {
  if (!diarias || diarias.length === 0) return null;

  // Ordena por data
  const sorted = [...diarias].sort((a, b) => new Date(a.data_trabalho).getTime() - new Date(b.data_trabalho).getTime());
  
  const hoje = new Date().toISOString().split('T')[0];
  
  // 1. Tenta achar hoje
  const hojeShift = sorted.find(d => d.data_trabalho.startsWith(hoje));
  if (hojeShift) return { diaria: hojeShift, label: 'Acessar Diária de Hoje' };

  // 2. Tenta achar a próxima futura
  const now = new Date();
  const proximoShift = sorted.find(d => new Date(d.data_trabalho) > now);
  if (proximoShift) return { diaria: proximoShift, label: `Próxima: ${new Date(proximoShift.data_trabalho).toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit'})}` };

  // 3. Retorna a última (para ver histórico/relatório)
  const ultimoShift = sorted[sorted.length - 1];
  return { diaria: ultimoShift, label: 'Ver Relatório Final' };
};

// --- HELPERS VISUAIS ---
const getMonthName = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase();
  } catch { return '---'; }
};

const getDayNumber = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { day: 'numeric' });
  } catch { return '--'; }
};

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
        <div className="mt-6 flex gap-3">
          <div className="h-10 bg-gray-100 rounded-xl flex-1" />
          <div className="h-10 bg-gray-100 rounded-xl flex-1" />
        </div>
      </div>
    ))}
  </div>
);

const EmptyState = ({ onRetry }: { onRetry: () => void }) => (
  <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-in fade-in zoom-in duration-500">
    <div className="bg-gray-100 p-6 rounded-full mb-6 shadow-inner">
      <Briefcase className="w-12 h-12 text-gray-300" />
    </div>
    <h3 className="text-xl font-bold text-gray-900 tracking-tight">Agenda Livre</h3>
    <p className="text-sm text-gray-500 mt-2 mb-8 max-w-[220px] leading-relaxed">
      Você não tem convites ou eventos agendados para os próximos dias.
    </p>
    <button 
      onClick={onRetry}
      className="px-8 py-3.5 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 active:bg-gray-50 active:scale-95 transition-all shadow-sm hover:shadow-md"
    >
      Verificar novamente
    </button>
  </div>
);

// --- PÁGINA PRINCIPAL ---

const PromotoraDashboardPage = () => {
  const { logout, user } = useAuth();
  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    fetchEventos();
  }, []);

  const fetchEventos = async () => {
    try {
      setIsLoading(true);
      const data = await getMeusEventos();
      setEventos(data);
    } catch (error) {
      toast.error('Não foi possível carregar a agenda.');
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
      
      const isConfirmed = statusParaEnviar === PromotoraStatusAlocacaoEnum.CONFIRMED;
      
      toast.success(isConfirmed ? 'Presença confirmada!' : 'Convite recusado.', {
        icon: isConfirmed ? <Check className="text-green-500"/> : <X className="text-red-500"/>
      });

      // Optimistic UI Update
      setEventos(prev => prev.map(ev => {
        if (ev.id === eventoId) {
          const details = ev.detalhesPromotoras ? [...ev.detalhesPromotoras] : [];
          if (details.length > 0) {
            details[0] = { ...details[0], status_alocacao: statusParaEnviar };
          }
          return { ...ev, detalhesPromotoras: details };
        }
        return ev;
      }));

    } catch (error) {
      toast.error('Erro ao responder. Tente novamente.');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusInfo = (status?: string) => {
    if (status === PromotoraStatusAlocacaoEnum.CONFIRMED) return { type: 'confirmed', label: 'Confirmado', icon: Check, style: styles.badgeConfirmed };
    if (status === PromotoraStatusAlocacaoEnum.NOT_CONFIRMED) return { type: 'refused', label: 'Recusado', icon: X, style: styles.badgeRefused };
    return { type: 'pending', label: 'Pendente', icon: Clock, style: styles.badgePending };
  };

  return (
    <div className={styles.container}>
      <title>Meus Jobs</title>
      
      {/* HEADER */}
      <header className={styles.header}>
        <div className={styles.titleBox}>
          <h1 className={styles.title}>Meus Jobs</h1>
          <p className={styles.subtitle}>Olá, {user?.nome?.split(' ')[0] || 'Promotora'}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button onClick={fetchEventos} className={styles.iconBtn} title="Atualizar">
             <RefreshCw className={cn("w-5 h-5", isLoading && "animate-spin")} />
          </button>

          <div className="hidden sm:flex items-center gap-1 border-l border-gray-200 pl-2 ml-2">
            <Link to="/promotora/perfil" className={styles.iconBtn} title="Perfil">
              <User className="w-5 h-5" />
            </Link>
            <button onClick={logout} className={cn(styles.iconBtn, "text-red-500 hover:bg-red-50")} title="Sair">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* LISTA DE EVENTOS */}
      <div className="p-4 max-w-2xl mx-auto pt-6">
        
        {isLoading && <DashboardSkeleton />}
        
        {!isLoading && eventos.length === 0 && <EmptyState onRetry={fetchEventos} />}

        {!isLoading && eventos.length > 0 && (
          <div className="space-y-5">
            {eventos.map((evento, idx) => {
               const alocacao = evento.detalhesPromotoras?.[0];
               const statusInfo = getStatusInfo(alocacao?.status_alocacao);
               const isProcessing = processingId === evento.id;
               
               // --- LÓGICA DE DIÁRIA INTELIGENTE ---
               // Descobre qual o dia mais importante para mostrar no botão
               const diariaInfo = getDiariaRelevante(alocacao?.diarias);
               const targetUrl = diariaInfo ? `/promotora/diaria/${diariaInfo.diaria.id}` : '#';

               return (
                <div 
                  key={evento.id} 
                  className={cn(
                    styles.card,
                    statusInfo.type === 'refused' && "opacity-60 bg-gray-50/50 shadow-none border-dashed",
                    "animate-in slide-in-from-bottom-4 duration-500 fill-mode-backwards"
                  )}
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  
                  {/* Status Badge */}
                  {statusInfo.type !== 'refused' && (
                    <div className={cn(styles.badge, statusInfo.style)}>
                      <statusInfo.icon className="w-3 h-3" />
                      {statusInfo.label}
                    </div>
                  )}

                  {/* Card Header */}
                  <div className={styles.cardHeader}>
                    <div className={styles.dateBox}>
                      <span className={styles.dateDay}>{getDayNumber(evento.data_inicio || '')}</span>
                      <span className={styles.dateMonth}>{getMonthName(evento.data_inicio || '')}</span>
                    </div>

                    <div className={styles.infoBox}>
                      <h3 className={styles.clientName}>
                        {evento.cliente?.nome_fantasia || 'Cliente Confidencial'}
                      </h3>
                      
                      <div className={styles.eventTypeBadge}>
                         {evento.tipo_evento?.nome || 'Evento'}
                      </div>
                      
                      <div className={styles.locationText}>
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{evento.local_evento || 'Local a definir'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Zone */}
                  <div className={styles.actionsArea}>
                    
                    {/* Caso 1: Pendente - Exibe botões de Aceite/Recusa */}
                    {statusInfo.type === 'pending' && (
                      <>
                        <button 
                          className={cn(styles.actionBtn, styles.btnRefuse)}
                          onClick={() => handleResponder(evento.id, PromotoraStatusAlocacaoEnum.NOT_CONFIRMED)}
                          disabled={isProcessing}
                        >
                          Recusar
                        </button>
                        <button 
                          className={cn(styles.actionBtn, styles.btnConfirm)}
                          onClick={() => handleResponder(evento.id, PromotoraStatusAlocacaoEnum.CONFIRMED)}
                          disabled={isProcessing}
                        >
                          {isProcessing ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <>Confirmar <Check className="w-4 h-4 ml-1.5" /></>
                          )}
                        </button>
                      </>
                    )}

                    {/* Caso 2: Confirmado - Link Direto para a Diária */}
                    {statusInfo.type === 'confirmed' && diariaInfo && (
                      <Link 
                        to={targetUrl} 
                        state={{ 
                          diaria: diariaInfo.diaria, // Passa dados da diária para evitar loading inicial
                          eventoInfo: { 
                            id: evento.id, 
                            cliente_nome: evento.cliente?.nome_fantasia,
                            evento_nome: evento.tipo_evento?.nome 
                          } 
                        }}
                        className={styles.btnDirectAction}
                      >
                        {diariaInfo.label} 
                        {diariaInfo.label.includes('Hoje') ? <ExternalLink className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                      </Link>
                    )}
                    
                    {/* Caso 3: Recusado */}
                    {statusInfo.type === 'refused' && (
                       <div className="w-full flex items-center justify-center gap-2 text-xs text-gray-400 italic py-2">
                         <AlertCircle className="w-3.5 h-3.5" />
                         Você recusou este convite.
                       </div>
                    )}
                  </div>
                </div>
               );
            })}
          </div>
        )}
      </div>

      <PromotoraBottomNav />
      
    </div>
  );
};

export default PromotoraDashboardPage;