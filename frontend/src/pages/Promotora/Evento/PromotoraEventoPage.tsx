import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { toast } from 'react-toastify';

// --- Serviços de API ---
import { getEventoById } from '@/api/Evento/eventoService'; 
import { registrarPonto, type RegistroPontoResponse } from '@/api/Evento/registroPontoService';

// --- Componentes da UI ---
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ChevronRight 
} from 'lucide-react';

// --- Tipos ---
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import type { ClienteInterface } from '@/types/Cliente/ClienteInterface';
// ================== ADICIONADO DE VOLTA ==================
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
// ========================================================

// --- Interfaces Locais (Corrigidas) ---
interface DiaTrabalho {
  id: number;
  data_trabalho: string;
  horario_entrada: string | null;
  horario_saida: string | null;
}

// ================== ADICIONADO DE VOLTA ==================
interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}

interface TipoEventoComFormularios {
  id: number;
  nome: string;
  formularios: FormularioComCampos[]; //
}
// ========================================================

interface PromotoraAlocacao {
  id: number;
  promotora_id: number;
  promotora: PromotoraInterface;
  diarias: DiaTrabalho[];
}

// ================== INTERFACE CORRIGIDA ==================
interface EventoCompleto extends Omit<EventoInterface, 'cliente' | 'detalhesPromotoras' | 'tipo_evento'> {
  cliente?: ClienteInterface;
  detalhesPromotoras: PromotoraAlocacao[];
  tipo_evento: TipoEventoComFormularios; // <-- Adicionado de volta
}
// ========================================================

// --- Funções Helper ---
const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: '2-digit' });
  } catch (e) {
    return 'Data inválida';
  }
};

const getTodayISO = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
};

// ===============================================
// --- COMPONENTE PRINCIPAL DA PÁGINA ---
// ===============================================

const PromotoraEventoPage = () => {
  const { eventoId } = useParams<{ eventoId: string }>();
  const { user } = useAuth(); 

  const [evento, setEvento] = useState<EventoCompleto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRegisteringPonto, setIsRegisteringPonto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. --- BUSCA DE DADOS ---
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
        setError(err.response?.data?.message || "Erro ao carregar dados do evento.");
        toast.error("Erro ao carregar dados do evento.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchEventoData();
  }, [eventoId]);

  // 2. --- LÓGICA DE DERIVAÇÃO DE ESTADO ---
  const promotoraAlocacao = evento?.detalhesPromotoras.find(
    p => p.promotora_id === user?.id
  );
  
  const diarias = promotoraAlocacao?.diarias || [];
  
  // ================== LINHA CORRIGIDA (ERRO da Imagem) ==================
  // Adiciona optional chaining '?' em 'tipo_evento'
  const formularios = evento?.tipo_evento?.formularios || [];
  // ====================================================================
  
  const todayISO = getTodayISO();
  const diariaDeHoje = diarias.find(d => d.data_trabalho.startsWith(todayISO));

  // 3. --- FUNÇÕES DE AÇÃO ---

  /**
   * TAREFA 1: REGISTRAR O PONTO
   */
  const handleRegistrarPonto = async (tipo: TipoRegistroEnum) => {
    if (!eventoId) return;

    const getLocation = (): Promise<string> => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve("Geolocalização não suportada");
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(`${pos.coords.latitude},${pos.coords.longitude}`),
          () => resolve("Não foi possível obter localização")
        );
      });
    };

    setIsRegisteringPonto(true);
    try {
      const localizacao = await getLocation();
      
      const response: RegistroPontoResponse = await registrarPonto({
        evento_id: Number(eventoId),
        tipo_registro: tipo,
        localizacao: localizacao
      });

      toast.success(response.mensagem || `Registro de ${tipo} realizado!`);
      
      setEvento((prev) => {
        if (!prev) return null;
        const novasDiarias = prev.detalhesPromotoras.map(p => {
          if (p.promotora_id === user?.id) {
            return {
              ...p,
              diarias: p.diarias.map(d => {
                if (d.id === response.status_diaria.id) {
                  return response.status_diaria; 
                }
                return d;
              })
            };
          }
          return p;
        });
        return { ...prev, detalhesPromotoras: novasDiarias };
      });

    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao registrar ponto.");
    } finally {
      setIsRegisteringPonto(false);
    }
  };


  // 4. --- RENDERIZAÇÃO ---
  if (isLoading) {
    return <div className="p-8 text-center">Carregando dados do evento...</div>
  }

  if (error) {
    return <div className="p-8 text-center text-red-600">{error}</div>
  }

  if (!evento || !promotoraAlocacao) {
    return (
      <div className="p-8 text-center text-red-600">
        Você não está alocada para este evento.
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <title>{`Evento: ${evento.cliente?.nome_fantasia || 'Evento'}`}</title>
      
      {/* --- CABEÇALHO DA PÁGINA --- */}
      <div className="mb-6 flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link to="/promotora/dashboard">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {evento.cliente?.nome_fantasia || 'Evento sem cliente'}
          </h1>
          {/* Agora 'tipo_evento' existe e podemos exibir o nome */}
          <p className="text-md text-gray-600">
            {evento.tipo_evento?.nome || 'Evento'}
          </p>
        </div>
      </div>

      {/* --- SEÇÃO TAREFA 1: BATER PONTO (SÓ APARECE SE FOR O DIA) --- */}
      {diariaDeHoje ? (
        <div className="bg-white p-4 rounded-lg shadow-lg border border-gray-200 mb-6">
          <h2 className="text-lg font-semibold mb-3">Ponto de Hoje ({formatDate(diariaDeHoje.data_trabalho)})</h2>
          
          {!diariaDeHoje.horario_entrada && (
            <LoadingButton
              onClick={() => handleRegistrarPonto(TipoRegistroEnum.Entrada)}
              isLoading={isRegisteringPonto}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              <Clock className="w-4 h-4 mr-2" />
              Registrar Entrada
            </LoadingButton>
          )}

          {diariaDeHoje.horario_entrada && !diariaDeHoje.horario_saida && (
            <LoadingButton
              onClick={() => handleRegistrarPonto(TipoRegistroEnum.Saida)}
              isLoading={isRegisteringPonto}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              <Clock className="w-4 h-4 mr-2" />
              Registrar Saída
            </LoadingButton>
          )}

          {diariaDeHoje.horario_entrada && diariaDeHoje.horario_saida && (
            <div className="flex items-center justify-center p-3 bg-gray-100 rounded-md text-gray-700">
              <CheckCircle2 className="w-5 h-5 mr-2 text-green-600" />
              Ponto de hoje concluído!
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-4 rounded-lg shadow-lg border border-yellow-300 mb-6">
           <div className="flex items-center text-yellow-700">
              <AlertCircle className="w-5 h-5 mr-2" />
              <p className="font-semibold">Você não está escalada para trabalhar neste evento hoje.</p>
           </div>
        </div>
      )}

      {/* --- SEÇÃO TAREFA 2 e 3: LISTA DE DIÁRIAS --- */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Minhas Diárias de Trabalho</h2>
        {diarias.length > 0 ? (
          <div className="bg-white rounded-lg shadow-md border border-gray-200 divide-y divide-gray-200">
            {diarias.map((diaria) => (
              <Link 
                key={diaria.id}
                to={`/promotora/diaria/${diaria.id}`}
                // Passa os dados necessários para a próxima página
                state={{ 
                  diaria: diaria, 
                  formularios: formularios, // Agora 'formularios' está definido
                  eventoInfo: { 
                    id: evento.id,
                    cliente_nome: evento.cliente?.nome_fantasia
                  }
                }}
                className={`flex justify-between items-center p-4 transition-colors hover:bg-gray-50 ${diaria.id === diariaDeHoje?.id ? 'bg-blue-50' : 'bg-white'}`}
              >
                <div>
                  <h3 className="text-lg font-semibold">
                    {formatDate(diaria.data_trabalho)}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {diaria.horario_entrada ? 'Ponto iniciado' : 'Ponto pendente'}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 text-blue-600">
                  <span className="text-sm font-medium">Detalhes</span>
                  <ChevronRight className="w-5 h-5" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">Nenhuma diária de trabalho encontrada para você neste evento.</p>
        )}
      </div>

    </div>
  );
};

export default PromotoraEventoPage;