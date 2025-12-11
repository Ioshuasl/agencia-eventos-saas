import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { toast } from 'react-toastify';
import { getEventoById } from '@/api/Evento/eventoService'; 
import { Button } from '@/components/ui/Button';
import { ArrowLeft, ChevronRight, Clock, MapPin, Calendar } from 'lucide-react'; 
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import type { ClienteInterface } from '@/types/Cliente/ClienteInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { Badge } from '@/components/ui/badge';
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- Interfaces Locais ---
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
interface EventoCompleto extends Omit<EventoInterface, 'cliente' | 'detalhesPromotoras' | 'tipo_evento'> {
  cliente?: ClienteInterface;
  detalhesPromotoras: PromotoraAlocacao[];
  tipo_evento: TipoEventoComFormularios;
}

// --- Helpers Visuais (Consistentes com Dashboard) ---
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

const getWeekDay = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    // Ex: "Segunda-feira" -> "Segunda"
    return date.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }).split('-')[0];
  } catch { return ''; }
};

const formatTime = (timeStr: string) => timeStr ? timeStr.substring(0, 5) : '--:--';

// --- Componentes UI ---

const DiariaStatusBadge = ({ entrada, saida, inicioIntervalo, fimIntervalo }: { entrada: string | null; saida: string | null; inicioIntervalo: string | null; fimIntervalo: string | null }) => {
  if (entrada && saida) {
    return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200 shadow-sm">Concluída</Badge>;
  }
  if (entrada && !saida && inicioIntervalo && !fimIntervalo) {
    return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200 shadow-sm animate-pulse">Em Intervalo</Badge>;
  }
  if (entrada && !saida) {
    return <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200 shadow-sm animate-pulse">Em Andamento</Badge>;
  }
  return <Badge variant="outline" className="bg-gray-100 text-gray-600 border-gray-200">Pendente</Badge>;
};

const EventoSkeleton = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-20 bg-gray-200 rounded-lg w-full mb-6"></div>
    <div className="space-y-3">
       <div className="h-24 bg-gray-200 rounded-xl"></div>
       <div className="h-24 bg-gray-200 rounded-xl"></div>
       <div className="h-24 bg-gray-200 rounded-xl"></div>
    </div>
  </div>
);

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
  const diarias = promotoraAlocacao?.diarias || [];
  const formularios = evento?.tipo_evento?.formularios || [];

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <title>{evento ? `Job: ${evento.cliente?.nome_fantasia}` : 'Detalhes do Job'}</title>
      
      {/* Header Sticky Mobile */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-gray-100 px-4 py-3 shadow-sm flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="-ml-2 active:bg-gray-100">
          <Link to="/promotora/dashboard"><ArrowLeft className="w-6 h-6 text-gray-700" /></Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-gray-900 truncate">
            {isLoading ? 'Carregando...' : (evento?.cliente?.nome_fantasia || 'Detalhes do Evento')}
          </h1>
          {!isLoading && <p className="text-xs text-gray-500 truncate">{evento?.tipo_evento?.nome}</p>}
        </div>
      </div>

      <div className="p-4 sm:p-6 max-w-4xl mx-auto">
        
        {isLoading && <EventoSkeleton />}

        {error && (
          <div className="p-8 text-center bg-white rounded-xl shadow-sm border border-red-100">
            <p className="text-red-600 mb-4">{error}</p>
            <Button asChild variant="outline"><Link to="/promotora/dashboard">Voltar para Dashboard</Link></Button>
          </div>
        )}

        {!isLoading && !error && (!evento || !promotoraAlocacao) && (
          <div className="p-8 text-center text-gray-500">Você não está alocada para este evento.</div>
        )}

        {!isLoading && !error && evento && (
          <>
            {/* Cabeçalho do Evento (Resumo) */}
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
                <div className="flex items-start gap-3">
                    <div className="bg-blue-50 p-2 rounded-lg">
                        <MapPin className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                        <h2 className="font-semibold text-gray-900">{evento.cliente?.nome_fantasia}</h2>
                        <p className="text-sm text-gray-500 mt-1">
                          Este é seu painel de diárias. Selecione o dia abaixo para realizar o check-in ou preencher formulários.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2 px-1">
                   <Calendar className="w-4 h-4"/> Diárias Agendadas
                </h3>
                
                {diarias.length > 0 ? (
                  <div className="space-y-3">
                    {diarias.map((diaria) => (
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
                        className="group flex bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden active:scale-[0.99] transition-all hover:shadow-md hover:border-blue-200"
                      >
                        {/* Date Box Esquerda */}
                        <div className="bg-gray-50 w-20 flex flex-col items-center justify-center border-r border-gray-100 p-2 shrink-0 group-hover:bg-blue-50 transition-colors">
                            <span className="text-xs font-semibold text-gray-400 uppercase mb-1">{getWeekDay(diaria.data_trabalho)}</span>
                            <span className="text-2xl font-bold text-gray-800 leading-none">{getDayNumber(diaria.data_trabalho)}</span>
                            <span className="text-[10px] font-bold text-gray-500 uppercase mt-1">{getMonthName(diaria.data_trabalho)}</span>
                        </div>

                        {/* Conteúdo */}
                        <div className="flex-1 p-3 flex flex-col justify-center min-w-0">
                           <div className="flex justify-between items-start mb-1">
                              <div className="flex items-center text-gray-700 text-sm font-medium gap-1.5">
                                 <Clock className="w-4 h-4 text-[#e30613]" />
                                 {formatTime(diaria.horario_inicio_previsto)} às {formatTime(diaria.horario_fim_previsto)}
                              </div>
                           </div>
                           
                           <div className="flex items-center justify-between mt-2">
                              <DiariaStatusBadge 
                                entrada={diaria.horario_entrada} 
                                saida={diaria.horario_saida} 
                                inicioIntervalo={diaria.horario_inicio_intervalo}
                                fimIntervalo={diaria.horario_fim_intervalo}
                              />
                              <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                           </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white p-6 rounded-xl border border-dashed border-gray-300 text-center">
                    <p className="text-gray-500">Nenhuma diária encontrada para este job.</p>
                  </div>
                )}
            </div>
          </>
        )}
      </div>

      <PromotoraBottomNav />
    </div>
  );
};

export default PromotoraEventoPage;