'use client';

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { 
  getMinhasDiarias, 
  responderConvite,
  type MinhaDiariaResponse 
} from '@/api/Promotora/promotoraService';
import { toast } from 'react-toastify';
import { 
  Check, 
  X, 
  MapPin, 
  RefreshCw, 
  User,
  Clock,
  LogOut,
  CalendarDays,
  Shirt,
  ExternalLink,
  AlertCircle,
  Filter, 
  Info,
  Briefcase
} from 'lucide-react';

import { PromotoraStatusAlocacaoEnum } from '@/enum/PromotoraStatusAlocacaoEnum';
import { cn } from "@/lib/utils";
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- STYLES SYSTEM ---
const styles = {
  container: "min-h-screen bg-gray-50/50 pb-32 sm:pb-10 font-sans text-gray-900 selection:bg-red-100",
  header: "sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-100 px-5 py-4 flex justify-between items-center shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] transition-all",
  titleBox: "flex flex-col",
  title: "text-xl font-extrabold text-gray-900 tracking-tight",
  subtitle: "text-[11px] font-medium text-gray-400 uppercase tracking-wider",
  iconBtn: "p-2.5 rounded-full text-gray-500 hover:bg-gray-100 active:bg-gray-200 transition-colors relative active:scale-95",
  iconBtnActive: "bg-red-50 text-red-600",
  
  filterContainer: "bg-white border-b border-gray-100 p-5 animate-in slide-in-from-top-2",
  filterLabel: "text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 ml-1",
  dateInput: "w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-red-500 focus:border-red-500 block p-3 font-medium outline-none transition-all",
  filterActions: "flex gap-3 mt-4",

  card: "bg-white rounded-3xl p-5 mb-4 border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden transition-all duration-300 active:scale-[0.99]",
  cardHeader: "flex gap-4 items-start",
  
  dateBox: "flex flex-col items-center justify-center bg-gray-50 rounded-2xl w-16 h-16 shrink-0 border border-gray-100 shadow-inner",
  dateDay: "text-2xl font-black text-gray-800 leading-none tracking-tight",
  dateMonth: "text-[10px] font-bold text-[#e30613] uppercase mt-0.5",
  
  infoBox: "flex-1 min-w-0 pt-0.5",
  clientName: "text-sm font-bold text-gray-900 line-clamp-2 pr-2 leading-snug min-h-[1.25rem]",
  timeBadge: "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold tracking-wide mt-1.5 border border-blue-100",
  locationText: "flex items-center gap-1 mt-2 text-xs text-gray-500 font-medium truncate",
  
  actionsArea: "mt-5 pt-4 border-t border-gray-50 flex gap-3",
  actionBtn: "flex-1 h-11 rounded-xl font-bold text-sm flex items-center justify-center transition-all active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed shadow-sm",
  
  btnConfirm: "bg-[#e30613] text-white shadow-red-500/20 hover:bg-[#c40510]",
  btnRefuse: "bg-white border border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-100",
  btnAccess: "w-full h-11 rounded-xl bg-gray-900 text-white font-bold text-sm hover:bg-black flex items-center justify-center gap-2 transition-colors",
  
  // Novo Estilo para botão de abrir modal
  btnRespond: "w-full h-11 rounded-xl bg-amber-400 text-amber-950 font-bold text-sm hover:bg-amber-500 flex items-center justify-center gap-2 transition-colors shadow-amber-500/20 shadow-md",

  badge: "absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 shadow-sm",
  badgeConfirmed: "bg-green-100 text-green-700 ring-1 ring-green-200",
  badgeRefused: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
  badgePending: "bg-amber-100 text-amber-800 ring-1 ring-amber-200 animate-pulse-slow",

  // Modal Styles
  modalOverlay: "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200",
  modalContent: "bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200",
  modalTitle: "text-lg font-extrabold text-gray-900 mb-2",
  modalText: "text-sm text-gray-500 leading-relaxed mb-6",
};

// --- HELPERS ---
const formatDateToISO = (date: Date) => date.toISOString().split('T')[0];
const getMonthName = (dateString: string) => { try { return new Date(`${dateString}T00:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '').toUpperCase(); } catch { return '---'; } };
const getDayNumber = (dateString: string) => { try { return new Date(`${dateString}T00:00:00`).toLocaleDateString('pt-BR', { day: 'numeric' }); } catch { return '--'; } };
const formatTime = (timeString: string) => timeString?.slice(0, 5) || '--:--';

// --- COMPONENTES ---

const DashboardSkeleton = () => (
  <div className="space-y-4 animate-pulse px-1">
    {[1, 2, 3].map(i => (
      <div key={i} className="bg-white rounded-3xl p-5 border border-gray-100 h-40 shadow-sm relative"><div className="flex gap-4"><div className="w-16 h-16 bg-gray-100 rounded-2xl shrink-0" /><div className="flex-1 space-y-3 pt-1"><div className="h-4 bg-gray-100 rounded w-3/4" /><div className="h-3 bg-gray-100 rounded w-1/2" /></div></div></div>
    ))}
  </div>
);

const EmptyState = ({ onRetry }: { onRetry: () => void }) => (
  <div className="flex flex-col items-center justify-center py-20 px-6 text-center animate-in fade-in zoom-in duration-500">
    <div className="bg-gray-100 p-6 rounded-full mb-6 shadow-inner"><CalendarDays className="w-12 h-12 text-gray-300" /></div>
    <h3 className="text-xl font-bold text-gray-900 tracking-tight">Agenda Vazia</h3>
    <p className="text-sm text-gray-500 mt-2 mb-8 max-w-[220px] leading-relaxed">Nenhuma diária encontrada para o período selecionado.</p>
    <button onClick={onRetry} className="px-8 py-3.5 bg-white border border-gray-200 rounded-2xl text-sm font-bold text-gray-700 active:scale-95 transition-all shadow-sm">Limpar Filtros</button>
  </div>
);

// --- PÁGINA PRINCIPAL ---

const PromotoraDashboardPage = () => {
  const { logout } = useAuth();
  
  const [diarias, setDiarias] = useState<MinhaDiariaResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Estado para controlar qual convite está sendo respondido (abre o modal)
  const [selectedInvite, setSelectedInvite] = useState<MinhaDiariaResponse | null>(null);
  const [processingId, setProcessingId] = useState<boolean>(false); // Loading do botão do modal

  // Estados do Filtro
  const [showFilters, setShowFilters] = useState(false);
  const [dateRange, setDateRange] = useState({
    start: formatDateToISO(new Date()),
    end: formatDateToISO(new Date(new Date().setDate(new Date().getDate() + 30)))
  });

  useEffect(() => { fetchDiarias(); }, []);

  const fetchDiarias = async (overrideDates?: { start: string, end: string }) => {
    try {
      setIsLoading(true);
      const start = overrideDates ? overrideDates.start : dateRange.start;
      const end = overrideDates ? overrideDates.end : dateRange.end;
      const data = await getMinhasDiarias(start, end);
      setDiarias(data);
    } catch (error) { toast.error('Não foi possível carregar a agenda.'); } finally { setIsLoading(false); }
  };

  const handleApplyFilter = () => {
    if (dateRange.start > dateRange.end) { toast.warning('A data inicial não pode ser maior que a final.'); return; }
    setShowFilters(false); fetchDiarias();
  };

  const handleResetFilter = () => {
    const defaultStart = formatDateToISO(new Date());
    const defaultEnd = formatDateToISO(new Date(new Date().setDate(new Date().getDate() + 30)));
    setDateRange({ start: defaultStart, end: defaultEnd });
    setShowFilters(false); fetchDiarias({ start: defaultStart, end: defaultEnd });
  };

  // Função chamada PELO MODAL
  const confirmResponse = async (
    status: PromotoraStatusAlocacaoEnum.CONFIRMED | PromotoraStatusAlocacaoEnum.NOT_CONFIRMED
  ) => {
    if (!selectedInvite) return;

    try {
      setProcessingId(true);
      const eventoId = selectedInvite.alocacao.evento.id;
      
      await responderConvite(eventoId, status);
      
      const isConfirmed = status === PromotoraStatusAlocacaoEnum.CONFIRMED;
      toast.success(isConfirmed ? 'Evento confirmado com sucesso!' : 'Convite recusado.');

      // Atualiza visualmente TODAS as diárias que pertencem ao mesmo evento
      setDiarias(prev => prev.map(diaria => {
        if (diaria.alocacao.evento.id === eventoId) {
          return {
            ...diaria,
            alocacao: { ...diaria.alocacao, status_alocacao: status }
          };
        }
        return diaria;
      }));

      // Fecha o modal
      setSelectedInvite(null);

    } catch (error) {
      toast.error('Erro ao processar sua resposta.');
    } finally {
      setProcessingId(false);
    }
  };

  const getStatusInfo = (status?: string) => {
    if (status === PromotoraStatusAlocacaoEnum.CONFIRMED) return { type: 'confirmed', label: 'Confirmado', icon: Check, style: styles.badgeConfirmed };
    if (status === PromotoraStatusAlocacaoEnum.NOT_CONFIRMED) return { type: 'refused', label: 'Recusado', icon: X, style: styles.badgeRefused };
    return { type: 'pending', label: 'Pendente', icon: Clock, style: styles.badgePending };
  };

  return (
    <div className={styles.container}>
      <title>Minha Agenda</title>
      
      {/* HEADER */}
      <header className={styles.header}>
        <div className={styles.titleBox}>
          <h1 className={styles.title}>Minha Agenda</h1>
          <p className={styles.subtitle}>{isLoading ? 'Carregando...' : `${diarias.length} Diárias listadas`}</p>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={() => setShowFilters(!showFilters)} className={cn(styles.iconBtn, showFilters && styles.iconBtnActive)}><Filter className="w-5 h-5" /></button>
          <button onClick={() => fetchDiarias()} className={styles.iconBtn}><RefreshCw className={cn("w-5 h-5", isLoading && "animate-spin")} /></button>
          <div className="hidden sm:flex items-center gap-1 border-l border-gray-200 pl-2 ml-2">
            <Link to="/promotora/perfil" className={styles.iconBtn}><User className="w-5 h-5" /></Link>
            <button onClick={logout} className={cn(styles.iconBtn, "text-red-500 hover:bg-red-50")}><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
      </header>

      {/* FILTRO */}
      {showFilters && (
        <div className={styles.filterContainer}>
          <div className="flex gap-4">
            <div className="flex-1"><label className={styles.filterLabel}>De</label><input type="date" className={styles.dateInput} value={dateRange.start} onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))} /></div>
            <div className="flex-1"><label className={styles.filterLabel}>Até</label><input type="date" className={styles.dateInput} value={dateRange.end} onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))} /></div>
          </div>
          <div className={styles.filterActions}>
             <button onClick={handleResetFilter} className="flex-1 h-10 rounded-xl bg-gray-100 text-gray-600 text-xs font-bold uppercase hover:bg-gray-200 transition-colors">Hoje + 30 Dias</button>
             <button onClick={handleApplyFilter} className="flex-1 h-10 rounded-xl bg-[#e30613] text-white text-xs font-bold uppercase hover:bg-[#c40510] shadow-md shadow-red-500/20 transition-colors">Aplicar</button>
          </div>
        </div>
      )}

      {/* LISTA */}
      <div className="p-4 max-w-2xl mx-auto pt-6">
        {isLoading && <DashboardSkeleton />}
        {!isLoading && diarias.length === 0 && <EmptyState onRetry={handleResetFilter} />}

        {!isLoading && diarias.length > 0 && (
          <div className="space-y-5">
            {diarias.map((diaria, idx) => {
               const { alocacao, data_trabalho, horario_inicio_previsto, horario_fim_previsto } = diaria;
               const { evento, status_alocacao } = alocacao;
               const statusInfo = getStatusInfo(status_alocacao);
               
               return (
                <div key={diaria.id} className={cn(styles.card, statusInfo.type === 'refused' && "opacity-60 bg-gray-50/50 shadow-none border-dashed", "animate-in slide-in-from-bottom-4 duration-500 fill-mode-backwards")} style={{ animationDelay: `${idx * 75}ms` }}>
                  {statusInfo.type !== 'refused' && (<div className={cn(styles.badge, statusInfo.style)}><statusInfo.icon className="w-3 h-3" />{statusInfo.label}</div>)}

                  <div className={styles.cardHeader}>
                    <div className={styles.dateBox}><span className={styles.dateDay}>{getDayNumber(data_trabalho)}</span><span className={styles.dateMonth}>{getMonthName(data_trabalho)}</span></div>
                    <div className={styles.infoBox}>
                      <h3 className={styles.clientName}>{evento.cliente?.nome_fantasia || 'Cliente Confidencial'}</h3>
                      <div className={styles.timeBadge}><Clock className="w-3 h-3" />{formatTime(horario_inicio_previsto)} às {formatTime(horario_fim_previsto)}</div>
                      <div className={styles.locationText}><MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" /><span className="truncate">{evento.local_evento}</span></div>
                      {alocacao.uniforme && (<div className="flex items-center gap-1 mt-1 text-[11px] text-gray-400"><Shirt className="w-3 h-3" /><span className="truncate">Uniforme: {alocacao.uniforme.nome}</span></div>)}
                    </div>
                  </div>

                  <div className={styles.actionsArea}>
                    {/* AQUI ESTÁ A MUDANÇA PRINCIPAL: BOTÃO PARA ABRIR MODAL */}
                    {statusInfo.type === 'pending' && (
                      <button 
                        onClick={() => setSelectedInvite(diaria)}
                        className={styles.btnRespond}
                      >
                         <Briefcase className="w-4 h-4" /> Responder Convite
                      </button>
                    )}

                    {statusInfo.type === 'confirmed' && (
                      <Link to={`/promotora/diaria/${diaria.id}`} state={{ diaria, eventoInfo: { id: evento.id, cliente_nome: evento.cliente?.nome_fantasia } }} className={styles.btnAccess}>Acessar Painel do Dia <ExternalLink className="w-4 h-4" /></Link>
                    )}
                    
                    {statusInfo.type === 'refused' && (<div className="w-full flex items-center justify-center gap-2 text-xs text-gray-400 italic py-2"><AlertCircle className="w-3.5 h-3.5" />Convite recusado.</div>)}
                  </div>
                </div>
               );
            })}
          </div>
        )}
      </div>

      {/* --- MODAL DE DECISÃO --- */}
      {selectedInvite && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className="flex items-center justify-center w-12 h-12 bg-amber-100 text-amber-600 rounded-full mb-4 mx-auto">
              <Briefcase className="w-6 h-6" />
            </div>
            
            <h3 className="text-xl font-bold text-center text-gray-900 mb-1">
              Novo Job Disponível
            </h3>
            <p className="text-center text-xs font-bold text-gray-400 uppercase tracking-wide mb-4">
              {selectedInvite.alocacao.evento.cliente?.nome_fantasia}
            </p>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6 space-y-3">
              <div className="flex items-start gap-3">
                 <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                 <p className="text-sm text-gray-600 leading-snug">
                   Este convite é para o evento <strong>{selectedInvite.alocacao.evento.codigo}</strong> em <strong>{selectedInvite.alocacao.evento.local_evento}</strong>.
                 </p>
              </div>
              <div className="flex items-start gap-3">
                 <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                 <p className="text-xs text-amber-700 font-medium leading-snug">
                   Atenção: Ao confirmar, você aceita <strong>todos os dias</strong> vinculados a este evento, e não apenas a data selecionada.
                 </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={() => confirmResponse(PromotoraStatusAlocacaoEnum.CONFIRMED)}
                disabled={processingId}
                className={cn(styles.actionBtn, styles.btnConfirm, "h-12 text-base shadow-lg shadow-red-500/20")}
              >
                {processingId ? <RefreshCw className="w-5 h-5 animate-spin" /> : "Confirmar Presença"}
              </button>
              
              <button 
                onClick={() => confirmResponse(PromotoraStatusAlocacaoEnum.NOT_CONFIRMED)}
                disabled={processingId}
                className={cn(styles.actionBtn, styles.btnRefuse, "h-12 border-0 bg-gray-100 hover:bg-gray-200 text-gray-600")}
              >
                Recusar Job
              </button>
              
              <button 
                onClick={() => setSelectedInvite(null)}
                disabled={processingId}
                className="text-xs font-bold text-gray-400 mt-2 hover:text-gray-600 py-2"
              >
                Decidir depois
              </button>
            </div>
          </div>
        </div>
      )}

      <PromotoraBottomNav />
    </div>
  );
};

export default PromotoraDashboardPage;