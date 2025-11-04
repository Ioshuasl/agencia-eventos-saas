// src/pages/Promotora/Evento/PromotoraEventoPage.tsx

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/Auth/useAuth';
import { toast } from 'react-toastify';

// --- Serviços de API ---
import { getEventoById } from '@/api/Evento/eventoService'; 
// Importa o TIPO DE RESPOSTA CORRETO que acabamos de definir
import { registrarPonto, type RegistroPontoResponse } from '@/api/Evento/registroPontoService';

// --- Componentes da UI ---
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  ArrowLeft, 
  Clock, 
  FileText, 
  DollarSign, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

// --- Tipos ---
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { EventoInterface } from '@/types/Evento/EventoInterface';
import type { PromotoraInterface } from '@/types/Promotora/PromotoraInterface';
import type { ClienteInterface } from '@/types/Cliente/ClienteInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';

// (Placeholders para os Modais)
// import { AjusteDiariaModal } from './components/AjusteDiariaModal';
// import { FormularioModal } from './components/FormularioModal';

// --- Interfaces Locais (O que esperamos da API 'findEventoById') ---
interface DiaTrabalho {
  id: number;
  data_trabalho: string;
  cache_dia: number;
  horario_entrada: string | null;
  horario_saida: string | null;
  horas_trabalhadas: number | null;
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

// ================== CORREÇÃO DE TIPO (ERRO 1 e 2) ==================
// Usamos Omit para remover as chaves conflitantes da 'EventoInterface' global
// antes de adicionar nossas definições locais mais detalhadas.
interface EventoCompleto extends Omit<EventoInterface, 'cliente' | 'tipo_evento' | 'detalhesPromotoras'> {
  // O erro indicava que 'cliente' podia ser undefined
  cliente?: ClienteInterface; 
  tipo_evento: TipoEventoComFormularios;
  detalhesPromotoras: PromotoraAlocacao[];
}
// ==================================================================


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

  const [selectedDiaria, setSelectedDiaria] = useState<DiaTrabalho | null>(null);
  const [isAjusteModalOpen, setIsAjusteModalOpen] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);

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
        
        // ================== CORREÇÃO DE TIPO (ERRO 2) ==================
        // Fazemos o 'cast' para nossa interface local 'EventoCompleto'
        setEvento(response.evento as EventoCompleto); 
        // ==============================================================
        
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
  const formularios = evento?.tipo_evento.formularios || [];

  const todayISO = getTodayISO();
  const diariaDeHoje = diarias.find(d => d.data_trabalho.startsWith(todayISO));

  // 3. --- FUNÇÕES DE AÇÃO ---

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
      
      // ================== CORREÇÃO DE TIPO (ERRO 3, 4, 5) ==================
      // A 'response' agora tem o tipo correto 'RegistroPontoResponse'
      // que importamos do serviço.
      const response: RegistroPontoResponse = await registrarPonto({
        evento_id: Number(eventoId),
        tipo_registro: tipo,
        localizacao: localizacao
      });

      // Agora 'response.mensagem' existe
      toast.success(response.mensagem || `Registro de ${tipo} realizado!`);
      
      setEvento((prev) => {
        if (!prev) return null;
        const novasDiarias = prev.detalhesPromotoras.map(p => {
          if (p.promotora_id === user?.id) {
            return {
              ...p,
              diarias: p.diarias.map(d => {
                // Agora 'response.status_diaria' existe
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
      // ====================================================================

    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao registrar ponto.");
    } finally {
      setIsRegisteringPonto(false);
    }
  };

  const handleOpenFormularios = (diaria: DiaTrabalho) => {
    setSelectedDiaria(diaria); 
    setIsFormModalOpen(true);
  };

  const handleOpenAjustes = (diaria: DiaTrabalho) => {
    setSelectedDiaria(diaria); 
    setIsAjusteModalOpen(true);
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
      {/* O cliente é opcional, então checamos antes de exibir */}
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
          <p className="text-md text-gray-600">
            {evento.tipo_evento.nome}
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

      {/* --- SEÇÃO TAREFA 2 e 3: DIÁRIAS (FORMULÁRIOS E GASTOS) --- */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Minhas Diárias de Trabalho</h2>
        {diarias.length > 0 ? (
          diarias.map((diaria) => (
            <div 
              key={diaria.id} 
              className={`bg-white p-4 rounded-lg shadow-md border ${diaria.id === diariaDeHoje?.id ? 'border-blue-500' : 'border-gray-200'}`}
            >
              <div className="flex flex-col sm:flex-row justify-between sm:items-center">
                <div>
                  <h3 className="text-lg font-semibold">
                    {formatDate(diaria.data_trabalho)}
                  </h3>
                  <p className="text-sm text-gray-600">
                    ID da Diária: {diaria.id}
                  </p>
                </div>
                
                <div className="flex gap-2 mt-4 sm:mt-0">
                  <Button
                    variant="outline"
                    onClick={() => handleOpenFormularios(diaria)}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Formulário(s)
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={() => handleOpenAjustes(diaria)}
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    Lançar Gastos
                  </Button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-gray-600">Nenhuma diária de trabalho encontrada para você neste evento.</p>
        )}
      </div>

      {/* --- MODAIS (PLACEHOLDERS) --- */}
      {isAjusteModalOpen && selectedDiaria && (
        <div className="fixed inset-0 bg-black/50 z-50 p-4">
            <div className="bg-white p-6 rounded-lg max-w-lg mx-auto mt-20">
              <h2 className="text-xl font-bold">Modal de Lançamento de Gastos</h2>
              <p>Dia ID: {selectedDiaria.id}</p>
              <Button variant="outline" onClick={() => setIsAjusteModalOpen(false)} className="mt-4">
                Fechar Modal (Placeholder)
              </Button>
            </div>
        </div>
      )}

      {isFormModalOpen && selectedDiaria && (
         <div className="fixed inset-0 bg-black/50 z-50 p-4">
            <div className="bg-white p-6 rounded-lg max-w-lg mx-auto mt-20">
              <h2 className="text-xl font-bold">Modal de Preenchimento de Formulário</h2>
              <p>Dia ID: {selectedDiaria.id}</p>
              <p>Aqui você renderizaria {formularios.length} formulário(s) dinamicamente.</p>
              <Button variant="outline" onClick={() => setIsFormModalOpen(false)} className="mt-4">
                Fechar Modal (Placeholder)
              </Button>
            </div>
        </div>
      )}

    </div>
  );
};

export default PromotoraEventoPage;