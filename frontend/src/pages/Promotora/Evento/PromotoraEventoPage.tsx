// src/pages/Promotora/Evento/PromotoraEventoPage.tsx

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { toast } from 'react-toastify';

// --- Serviços de API ---
import { getEventoById } from '@/api/Evento/eventoService'; 
// (Removido 'registrarPonto' daqui)

// --- Componentes da UI ---
import { Button } from '@/components/ui/Button';
// (Removido 'LoadingButton' e ícones de Ponto)
import { 
  ArrowLeft, 
  ChevronRight 
} from 'lucide-react';

// --- Tipos ---
// (Removido TipoRegistroEnum)
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import type { ClienteInterface } from '@/types/Cliente/ClienteInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { Badge } from '@/components/ui/badge';

// --- Interfaces Locais (Inalteradas) ---
interface DiaTrabalho {
  id: number;
  data_trabalho: string;
  horario_entrada: string | null;
  horario_saida: string | null;
  horario_inicio_intervalo: string | null; 
  horario_fim_intervalo: string | null;
}
// ------------------------------------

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
  diarias: DiaTrabalho[]; // <-- Agora usa a interface 'DiaTrabalho' atualizada
}
interface EventoCompleto extends Omit<EventoInterface, 'cliente' | 'detalhesPromotoras' | 'tipo_evento'> {
  cliente?: ClienteInterface;
  detalhesPromotoras: PromotoraAlocacao[];
  tipo_evento: TipoEventoComFormularios;
}

// --- Funções Helper ---
const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString.includes('T') ? dateString : `${dateString}T00:00:00Z`);
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: '2-digit' });
  } catch (e) {
    return 'Data inválida';
  }
};
// (Removido getTodayISO pois não é mais necessário aqui)

/**
 * Componente de Badge para o status da diária.
 */

interface DiariaStatusBadgeProps {
  entrada: string | null;
  saida: string | null;
  inicioIntervalo: string | null;
  fimIntervalo: string | null;
}

const DiariaStatusBadge = ({ entrada, saida, inicioIntervalo, fimIntervalo }: DiariaStatusBadgeProps) => {
  
  // 4. Diária Concluída (Prioridade 1)
  if (entrada && saida) {
    return (
      <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
        Diária Concluída
      </Badge>
    );
  }
  
  // 3. Em Intervalo (Prioridade 2)
  // (Esta checagem deve vir ANTES de 'Ponto Iniciado')
  if (entrada && !saida && inicioIntervalo && !fimIntervalo) {
    return (
      <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
        Em Intervalo
      </Badge>
    );
  }

  // 2. Ponto Iniciado (Prioridade 3)
  if (entrada && !saida) {
    return (
      <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200">
        Ponto Iniciado
      </Badge>
    );
  }

  // 1. Ponto Pendente (Padrão)
  return (
    <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-200">
      Ponto Pendente
    </Badge>
  );
};

// ===============================================
// --- COMPONENTE PRINCIPAL DA PÁGINA ---
// ===============================================

const PromotoraEventoPage = () => {
  const { eventoId } = useParams<{ eventoId: string }>();
  const { user } = useAuth(); 

  const [evento, setEvento] = useState<EventoCompleto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // (Removido 'isRegisteringPonto' state)
  // (Removida função 'handleRegistrarPonto')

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
  const formularios = evento?.tipo_evento?.formularios || [];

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
        <Button variant="default" size="icon" asChild>
          <Link to="/promotora/dashboard">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {evento.cliente?.nome_fantasia || 'Evento sem cliente'}
          </h1>
          <p className="text-md text-gray-600">
            {evento.tipo_evento?.nome || 'Evento'}
          </p>
        </div>
      </div>

      {/* --- SEÇÃO TAREFA 1: BATER PONTO (REMOVIDA DAQUI) --- */}

      {/* --- SEÇÃO TAREFA 2 e 3: LISTA DE DIÁRIAS --- */}
      <div className="space-y-4 mb-8">
          <h2 className="text-xl font-semibold">Minhas Diárias de Trabalho</h2>
          {diarias.length > 0 ? (
            <div className="bg-white rounded-lg shadow-md border border-gray-200 divide-y divide-gray-200">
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
                  className={`flex justify-between items-center p-4 transition-colors hover:bg-gray-50`}
                >
                  <div>
                    <h3 className="text-lg font-semibold">
                      {formatDate(diaria.data_trabalho)}
                    </h3>
                    <DiariaStatusBadge 
                      entrada={diaria.horario_entrada} 
                      saida={diaria.horario_saida} 
                      inicioIntervalo={diaria.horario_inicio_intervalo}
                      fimIntervalo={diaria.horario_fim_intervalo}
                    />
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