'use client';

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { toast } from 'react-toastify';
import { getEventoById } from '@/api/Evento/eventoService'; 
import { ArrowLeft, ChevronRight, Clock, MapPin, Calendar, AlertCircle, Info } from 'lucide-react'; 
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import type { ClienteInterface } from '@/types/Cliente/ClienteInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { cn } from "@/lib/utils";

// Componentes
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- TIPAGEM LOCAL E AUXILIAR ---
interface DiaTrabalho {
  id: number;
  data_trabalho: string;
  horario_entrada: string | null;
  horario_saida: string | null;
  horario_inicio_intervalo: string | null; 
  horario_fim_intervalo: string | null;
  horario_inicio_previsto: string; 
  horario_fim_previsto: string;
}

interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}

interface TipoEventoComFormularios {
  id: number;
  nome: string;
  formularios: FormularioComCampos[];
}

interface PromotoraAlocacao {
  id: number;
  promotora_id: number;
  promotora: PromotoraInterface;
  diarias: DiaTrabalho[]; 
}

// Extensão da interface base para incluir dados populados
interface EventoCompleto extends Omit<EventoInterface, 'cliente' | 'detalhesPromotoras' | 'tipo_evento'> {
  cliente?: ClienteInterface;
  detalhesPromotoras: PromotoraAlocacao[];
  tipo_evento: TipoEventoComFormularios;
}

// --- STYLES SYSTEM (Mobile First Premium) ---
const styles = {
  container: "min-h-screen bg-gray-50/50 pb-28 font-sans text-gray-900 selection:bg-red-100",
  
  // Header Sticky com Blur
  header: "sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-gray-100 px-4 py-3 shadow-[0_4px_20px_-12px_rgba(0,0,0,0.1)] flex items-center gap-3 transition-all",
  backBtn: "p-2.5 -ml-2 rounded-full text-gray-600 hover:bg-gray-100 active:bg-gray-200 active:scale-95 transition-all",
  
  headerContent: "flex-1 min-w-0",
  headerTitle: "text-lg font-bold text-gray-900 truncate leading-tight tracking-tight",
  headerSubtitle: "text-[11px] font-bold text-gray-400 uppercase tracking-wider",

  // Card Resumo do Job
  summaryCard: "bg-white rounded-3xl p-5 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05)] border border-gray-100 mb-6 flex flex-col gap-4 relative overflow-hidden",
  summaryHeader: "flex items-start gap-4 z-10",
  clientIconBox: "bg-gradient-to-br from-blue-50 to-indigo-50 p-3 rounded-2xl text-blue-600 shrink-0 shadow-sm",
  
  // Lista de Diárias
  sectionTitle: "text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 px-2 mb-3",
  
  // Cartão de Diária (Item da Lista)
  diariaCard: "group flex bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden active:scale-[0.98] transition-all hover:shadow-md hover:border-gray-200 relative",
  
  // Coluna da Data (Estilo Calendário)
  dateCol: "bg-gray-50 w-[4.5rem] flex flex-col items-center justify-center border-r border-gray-100 p-2 shrink-0 group-hover:bg-blue-50/30 transition-colors",
  weekDay: "text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5",
  dayNum: "text-2xl font-black text-gray-800 leading-none",
  monthName: "text-[10px] font-bold text-[#e30613] uppercase mt-1 tracking-wide",

  // Coluna de Conteúdo
  contentCol: "flex-1 p-4 flex flex-col justify-center min-w-0",
  timeRow: "flex items-center text-gray-700 text-sm font-bold gap-1.5 mb-2",
  statusRow: "flex items-center justify-between mt-1",
  
  // Badges de Status
  badgeBase: "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border shadow-sm flex items-center gap-1.5",
  badgeSuccess: "bg-green-50 text-green-700 border-green-200",
  badgeActive: "bg-blue-50 text-blue-700 border-blue-200 animate-pulse",
  badgeWarning: "bg-amber-50 text-amber-700 border-amber-200",
  badgeDefault: "bg-gray-50 text-gray-500 border-gray-200",
};

// --- HELPERS DE DATA ---
const getMonthName = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase();
  } catch { return 'MÊS'; }
};

const getDayNumber = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { day: 'numeric' });
  } catch { return '--'; }
};

const getWeekDay = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase();
  } catch { return ''; }
};

const formatTime = (timeStr: string) => timeStr ? timeStr.substring(0, 5) : '--:--';

// --- SUB-COMPONENTES ---

const DiariaStatusBadge = ({ entrada, saida, inicioIntervalo, fimIntervalo }: { entrada: string | null; saida: string | null; inicioIntervalo: string | null; fimIntervalo: string | null }) => {
  if (entrada && saida) {
    return <span className={cn(styles.badgeBase, styles.badgeSuccess)}><span className="w-1.5 h-1.5 rounded-full bg-green-500"/>Concluída</span>;
  }
  if (entrada && !saida && inicioIntervalo && !fimIntervalo) {
    return <span className={cn(styles.badgeBase, styles.badgeWarning)}><span className="w-1.5 h-1.5 rounded-full bg-amber-500"/>Em Intervalo</span>;
  }
  if (entrada && !saida) {
    return <span className={cn(styles.badgeBase, styles.badgeActive)}><span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping"/>Trabalhando</span>;
  }
  return <span className={cn(styles.badgeBase, styles.badgeDefault)}>Pendente</span>;
};

const EventoSkeleton = () => (
  <div className="animate-pulse space-y-6 px-4 pt-6">
    <div className="h-32 bg-gray-200 rounded-3xl w-full"></div>
    <div className="space-y-4">
       <div className="h-6 w-32 bg-gray-200 rounded-full mb-2"></div>
       <div className="h-24 bg-gray-200 rounded-2xl"></div>
       <div className="h-24 bg-gray-200 rounded-2xl"></div>
       <div className="h-24 bg-gray-200 rounded-2xl"></div>
    </div>
  </div>
);

// --- PÁGINA PRINCIPAL ---

const PromotoraEventoPage = () => {
  const { eventoId } = useParams<{ eventoId: string }>();
  const { user } = useAuth(); 

  const [evento, setEvento] = useState<EventoCompleto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventoId) {
      setError("ID do evento não encontrado.");
      setIsLoading(false);
      return;
    }
    const fetchEventoData = async () => {
      try {
        setIsLoading(true);
        const response = await getEventoById(Number(eventoId)); 
        setEvento(response.evento as EventoCompleto); 
      } catch (err: any) {
        setError(err.response?.data?.message || "Erro ao carregar dados.");
        toast.error("Erro ao carregar dados do evento.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchEventoData();
  }, [eventoId]);

  const promotoraAlocacao = evento?.detalhesPromotoras.find(p => p.promotora_id === user?.id);
  // Ordenar diárias por data
  const diarias = promotoraAlocacao?.diarias.sort((a, b) => new Date(a.data_trabalho).getTime() - new Date(b.data_trabalho).getTime()) || [];
  const formularios = evento?.tipo_evento?.formularios || [];

  return (
    <div className={styles.container}>
      <title>{evento ? `Job: ${evento.cliente?.nome_fantasia}` : 'Detalhes do Job'}</title>
      
      {/* HEADER */}
      <div className={styles.header}>
        <Link to="/promotora/dashboard" className={styles.backBtn}>
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className={styles.headerContent}>
          <h1 className={styles.headerTitle}>
            {isLoading ? 'Carregando...' : (evento?.cliente?.nome_fantasia || 'Detalhes do Job')}
          </h1>
          {!isLoading && <p className={styles.headerSubtitle}>{evento?.tipo_evento?.nome}</p>}
        </div>
      </div>

      <div className="p-4 sm:p-6 max-w-2xl mx-auto pt-6">
        
        {isLoading && <EventoSkeleton />}

        {error && (
          <div className="p-8 text-center bg-white rounded-3xl shadow-sm border border-red-100 flex flex-col items-center animate-in zoom-in duration-300">
            <div className="bg-red-50 p-4 rounded-full mb-4">
               <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <p className="text-gray-800 font-bold mb-1">Ops, algo deu errado.</p>
            <p className="text-red-500 text-sm mb-6">{error}</p>
            <Link to="/promotora/dashboard" className="px-6 py-3 bg-gray-900 text-white rounded-xl text-sm font-bold active:scale-95 transition-transform">
                Voltar ao Início
            </Link>
          </div>
        )}

        {!isLoading && !error && (!evento || !promotoraAlocacao) && (
          <div className="p-10 text-center text-gray-400 bg-white rounded-3xl border border-dashed border-gray-200">
            Você não está escalada para este evento.
          </div>
        )}

        {!isLoading && !error && evento && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            
            {/* CARTÃO DE RESUMO (INFO DO JOB) */}
            <div className={styles.summaryCard}>
                {/* Background Decorativo */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-blue-50 to-transparent rounded-full opacity-50 blur-2xl pointer-events-none" />
                
                <div className={styles.summaryHeader}>
                    <div className={styles.clientIconBox}>
                        <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="font-bold text-gray-900 text-lg leading-tight">{evento.cliente?.nome_fantasia}</h2>
                        <div className="flex items-start gap-1.5 mt-2">
                           <Info className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                           <p className="text-xs text-gray-500 leading-relaxed">
                             Este é seu painel de escala. Toque no dia correspondente para realizar o <strong>check-in</strong> e acessar formulários.
                           </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* LISTA DE DIÁRIAS */}
            <div className="space-y-4">
                <h3 className={styles.sectionTitle}>
                   <Calendar className="w-3.5 h-3.5"/> Sua Escala
                </h3>
                
                {diarias.length > 0 ? (
                  <div className="space-y-3">
                    {diarias.map((diaria, idx) => (
                      <Link 
                        key={diaria.id}
                        to={`/promotora/diaria/${diaria.id}`}
                        state={{ 
                          diaria: diaria, 
                          formularios: formularios,
                          eventoInfo: { 
                            id: evento.id,
                            cliente_nome: evento.cliente?.nome_fantasia,
                            evento_nome: evento.tipo_evento?.nome
                          }
                        }}
                        className={styles.diariaCard}
                        style={{ animationDelay: `${idx * 100}ms` }}
                      >
                        {/* Coluna Esquerda: Calendário */}
                        <div className={styles.dateCol}>
                            <span className={styles.weekDay}>{getWeekDay(diaria.data_trabalho)}</span>
                            <span className={styles.dayNum}>{getDayNumber(diaria.data_trabalho)}</span>
                            <span className={styles.monthName}>{getMonthName(diaria.data_trabalho)}</span>
                        </div>

                        {/* Coluna Direita: Detalhes */}
                        <div className={styles.contentCol}>
                           <div className={styles.timeRow}>
                                 <Clock className="w-3.5 h-3.5 text-[#e30613]" />
                                 <span className="tracking-tight">{formatTime(diaria.horario_inicio_previsto)} - {formatTime(diaria.horario_fim_previsto)}</span>
                           </div>
                           
                           <div className={styles.statusRow}>
                              <DiariaStatusBadge 
                                entrada={diaria.horario_entrada} 
                                saida={diaria.horario_saida} 
                                inicioIntervalo={diaria.horario_inicio_intervalo}
                                fimIntervalo={diaria.horario_fim_intervalo}
                              />
                              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-[#e30613] group-hover:text-white transition-all">
                                <ChevronRight className="w-5 h-5" />
                              </div>
                           </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white p-8 rounded-3xl border border-dashed border-gray-200 text-center flex flex-col items-center justify-center">
                    <Calendar className="w-10 h-10 text-gray-200 mb-3" />
                    <p className="text-gray-400 font-medium text-sm">Nenhuma diária encontrada para este job.</p>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>

      <PromotoraBottomNav />
    </div>
  );
};

export default PromotoraEventoPage;