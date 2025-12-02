import { useState, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Serviços
import { getAjustesByDia, deleteAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { registrarPonto, type RegistroPontoResponse, type RegistrarPontoPayload } from '@/api/RegistroPonto/registroPontoService';

// Componentes UI
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  ArrowLeft, DollarSign, Trash2, Clock, CheckCircle2, 
  AlertCircle, Lock, UploadCloud, PauseCircle, PlayCircle, 
  ClipboardList, CalendarClock 
} from 'lucide-react';
import UploadFotosModal from '@/pages/Admin/Eventos/components/Fotos/UploadFotosModal';

// Enums e Tipos
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { DiaTrabalhoPromotoraInterface } from '@/types/Evento/EventoPromotoraInterface';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';
import { MomentoEnum } from '@/enum/MomentoEnum';

// Sub-componentes
import FormularioObrigatorioModal from './components/FormularioObrigatorioModal';
import AjusteDiariaForm from './components/AjusteDiariaForm';

// --- Interfaces Locais Atualizadas ---

// Extende a interface base para incluir os campos específicos de execução e planejamento
type DiaTrabalho = DiaTrabalhoPromotoraInterface & {
  teve_intervalo?: boolean;
  horario_inicio_intervalo?: string | null;
  horario_fim_intervalo?: string | null;
  respostas_formulario?: RespostaFormularioInterface[]; 
  
  // Novos campos vindos do backend (Planejamento)
  permite_intervalo: boolean;
  tempo_intervalo_minutos: number | null;
  horario_inicio_previsto: string;
  horario_fim_previsto: string;
};

interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}

interface EventoInfo {
  id: number;
  cliente_nome: string;
  evento_nome: string; 
}

type FormTriggerContext = 'entrada' | 'saida' | 'meio' | null;

// --- Helpers ---

const getTodayISO = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
};

const formatTime = (timeStr: string | null | undefined) => {
  return timeStr ? timeStr.substring(0, 5) : '--:--';
};

// --- Componente Principal ---

const PromotoraDiariaDetalhePage = () => {
  const { diariaId } = useParams<{ diariaId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Recupera dados passados via Router State (evita fetch extra)
  const { diaria: diariaInicial, formularios, eventoInfo } = (location.state || {}) as {
    diaria: DiaTrabalho;
    formularios: FormularioComCampos[]; 
    eventoInfo: EventoInfo;
  };
  
  const [diaria, setDiaria] = useState<DiaTrabalho | null>(diariaInicial);
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(true);
  const [isRegisteringPonto, setIsRegisteringPonto] = useState(false); 
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formTrigger, setFormTrigger] = useState<FormTriggerContext>(null);
  
  // Validação inicial
  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Erro ao carregar dados da diária. Por favor, volte ao evento e tente novamente.");
      navigate(eventoInfo?.id ? `/promotora/eventos/${eventoInfo.id}` : '/promotora/dashboard');
    }
  }, [diaria, formularios, eventoInfo, navigate]);

  // Carrega Ajustes Financeiros
  const fetchAjustes = async () => {
    if (!diariaId) return;
    try {
      setIsLoadingAjustes(true);
      const data = await getAjustesByDia(Number(diariaId)); 
      setAjustes(data);
    } catch (err: any) {
      console.error("Erro ao buscar ajustes:", err);
    } finally {
      setIsLoadingAjustes(false);
    }
  };
  
  useEffect(() => {
    if (diariaId) {
      fetchAjustes();
    }
  }, [diariaId]);

  // Handler de Registro de Ponto
  const handleRegistrarPonto = async (tipo: TipoRegistroEnum) => {
    if (!eventoInfo?.id) return;

    // --- NOVA VALIDAÇÃO DE REGRA DE NEGÓCIO ---
    if (tipo === TipoRegistroEnum.InicioIntervalo && diaria?.permite_intervalo === false) {
        toast.error("Esta diária não permite intervalo.");
        return;
    }

    const getLocation = (): Promise<string> => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) resolve("Geolocalização não suportada");
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(`${pos.coords.latitude},${pos.coords.longitude}`),
          () => resolve("Não foi possível obter localização")
        );
      });
    };

    setIsRegisteringPonto(true);
    try {
      const localizacao = await getLocation();
      
      const payload: RegistrarPontoPayload = {
        evento_id: eventoInfo.id, 
        tipo_registro: tipo,
        localizacao: localizacao
      };
      
      const response: RegistroPontoResponse = await registrarPonto(payload);
      toast.success(response.mensagem || `Registro de ${tipo} realizado!`);
      
      // Atualiza o estado da diária com a resposta do backend
      // Importante: preserva os dados existentes que o endpoint de ponto pode não retornar (ex: permite_intervalo)
      setDiaria(prev => prev ? ({ ...prev, ...response.status_diaria } as DiaTrabalho) : null);

      // Abre formulário obrigatório se necessário
      if (tipo === TipoRegistroEnum.Entrada || tipo === TipoRegistroEnum.Saida) {
        setFormTrigger(tipo as 'entrada' | 'saida');
        setIsFormModalOpen(true); 
      }

    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao registrar ponto.");
    } finally {
      setIsRegisteringPonto(false);
    }
  };
  
  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    setDiaria(prevDiaria => {
      if (!prevDiaria) return null;
      const respostasAtuais = prevDiaria.respostas_formulario || [];
      const respostasAtuaisIds = new Set(respostasAtuais.map(r => r.campo_id));
      const respostasFiltradas = novasRespostas.filter(nr => !respostasAtuaisIds.has(nr.campo_id));

      return {
        ...prevDiaria,
        respostas_formulario: [...respostasAtuais, ...respostasFiltradas]
      };
    });
    
    setIsFormModalOpen(false);
    
    if (formTrigger === 'saida') {
      toast.success("Diária concluída! Bom descanso.");
      navigate('/promotora/dashboard'); 
    }
    setFormTrigger(null);
  };
  
  const handleAjusteDelete = async (ajusteId: number) => {
    if (!confirm("Tem certeza que deseja excluir este lançamento?")) return;
    try {
      await deleteAjuste(ajusteId); 
      toast.success("Lançamento excluído.");
      fetchAjustes(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao excluir lançamento.");
    }
  };

  const handleUploadSuccess = () => {
    setIsUploadModalOpen(false);
    toast.success("Fotos enviadas com sucesso!");
  };
  
  if (!diaria) {
    return <div className="p-8 text-center text-gray-500">Carregando diária...</div>; 
  }
  
  // --- LÓGICA DE ESTADO E BLOQUEIOS ---
  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  const pontoEntradaRegistrado = !!diaria.horario_entrada;
  const pontoSaidaRegistrado = !!diaria.horario_saida;
  const teveIntervalo = !!diaria.teve_intervalo;
  const pontoInicioIntervaloRegistrado = !!diaria.horario_inicio_intervalo;
  const pontoFimIntervaloRegistrado = !!diaria.horario_fim_intervalo;
  const intervaloPermitido = diaria.permite_intervalo; // Regra vinda do backend

  // Verificação de Formulários
  const respostasEnviadasIds = new Set(diaria.respostas_formulario?.map(r => r.campo_id) || []);
  const camposObrigatoriosEntrada = new Set<number>();
  const camposObrigatoriosSaida = new Set<number>();
  const camposObrigatoriosMeio = new Set<number>();

  (formularios || []).forEach(form => {
    (form.campos || []).forEach(campo => {
      if (campo.obrigatorio) {
        const momentos = campo.momento_preenchimento || [];
        if (momentos.includes(MomentoEnum.ENTRADA)) camposObrigatoriosEntrada.add(campo.id);
        if (momentos.includes(MomentoEnum.MEIO)) camposObrigatoriosMeio.add(campo.id);
        if (momentos.includes(MomentoEnum.SAIDA)) camposObrigatoriosSaida.add(campo.id);
      }
    });
  });

  const checkCompleto = (camposSet: Set<number>) => camposSet.size === 0 || [...camposSet].every(id => respostasEnviadasIds.has(id));
  const formEntradaCompleto = checkCompleto(camposObrigatoriosEntrada);
  const todosCamposObrigatorios = new Set([...camposObrigatoriosEntrada, ...camposObrigatoriosMeio, ...camposObrigatoriosSaida]);
  const formSaidaCompleto = checkCompleto(todosCamposObrigatorios);
  
  const diaConcluido = pontoSaidaRegistrado && formSaidaCompleto;
  const podeTrabalhar = pontoEntradaRegistrado && formEntradaCompleto; 
  const podeBaterSaida = podeTrabalhar && (!pontoInicioIntervaloRegistrado || pontoFimIntervaloRegistrado);

  return (
    <>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        
        {/* Cabeçalho */}
        <div className="mb-6 flex items-center gap-4">
          <Button variant="default" size="icon" asChild>
            <Link to={`/promotora/eventos/${eventoInfo.id}`}>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Diária: {new Date(diaria.data_trabalho + 'T00:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
            </h1>
            
            {/* --- VISUALIZAÇÃO DO HORÁRIO PLANEJADO --- */}
            <div className="flex items-center gap-2 mt-2 text-blue-700 bg-blue-50 px-3 py-1.5 rounded-md w-fit border border-blue-100 shadow-sm">
                <CalendarClock className="w-4 h-4" />
                <span className="font-semibold text-sm">
                    Horário Previsto: {formatTime(diaria.horario_inicio_previsto)} às {formatTime(diaria.horario_fim_previsto)}
                </span>
            </div>
          </div>
        </div>

        {/* --- CARD DE REGISTRO DE PONTO --- */}
        {!diaConcluido ? (
          isHoje ? (
            <div className="bg-white p-5 rounded-lg shadow-lg border border-gray-200 mb-6 animate-in fade-in slide-in-from-bottom-2">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-500"/> Registro de Ponto
              </h2>
              
              <div className="space-y-3">
                
                {/* 1. Registrar Entrada */}
                {!pontoEntradaRegistrado && (
                  <LoadingButton
                    onClick={() => handleRegistrarPonto(TipoRegistroEnum.Entrada)}
                    isLoading={isRegisteringPonto}
                    className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-lg"
                  >
                    <Clock className="w-5 h-5 mr-2" />
                    Registrar Entrada
                  </LoadingButton>
                )}

                {/* 2. Ações Durante o Dia */}
                {pontoEntradaRegistrado && !pontoSaidaRegistrado && (
                  <>
                    {/* Botões de Intervalo (Com verificação de permissão) */}
                    {!pontoInicioIntervaloRegistrado && (
                        intervaloPermitido ? (
                            <LoadingButton
                                onClick={() => handleRegistrarPonto(TipoRegistroEnum.InicioIntervalo)}
                                isLoading={isRegisteringPonto}
                                className="w-full bg-yellow-500 hover:bg-yellow-600 text-white h-11"
                                disabled={!podeTrabalhar || isRegisteringPonto} 
                            >
                                <PauseCircle className="w-5 h-5 mr-2" />
                                Iniciar Intervalo ({diaria.tempo_intervalo_minutos} min)
                            </LoadingButton>
                        ) : (
                            <div className="text-center p-3 bg-gray-50 border border-gray-100 rounded-md text-gray-500 text-sm italic">
                                Intervalo não previsto para esta diária.
                            </div>
                        )
                    )}
                    
                    {pontoInicioIntervaloRegistrado && !pontoFimIntervaloRegistrado && (
                      <LoadingButton
                        onClick={() => handleRegistrarPonto(TipoRegistroEnum.FimIntervalo)}
                        isLoading={isRegisteringPonto}
                        className="w-full bg-blue-500 hover:bg-blue-600 text-white h-11"
                        disabled={isRegisteringPonto}
                      >
                        <PlayCircle className="w-5 h-5 mr-2" />
                        Terminar Intervalo
                      </LoadingButton>
                    )}

                    {teveIntervalo && (
                        <div className="flex items-center justify-center p-2 text-green-700 bg-green-50 border border-green-100 rounded font-medium text-sm">
                            <CheckCircle2 className="w-4 h-4 mr-2"/> Intervalo realizado com sucesso
                        </div>
                    )}

                    {/* Separador */}
                    <div className="h-px bg-gray-100 my-2"></div>

                    {/* Botão de Saída */}
                    <LoadingButton
                      onClick={() => handleRegistrarPonto(TipoRegistroEnum.Saida)}
                      isLoading={isRegisteringPonto}
                      className="w-full bg-red-600 hover:bg-red-700 text-white h-12 text-lg"
                      disabled={!podeBaterSaida || isRegisteringPonto}
                    >
                      <Clock className="w-5 h-5 mr-2" />
                      Registrar Saída
                    </LoadingButton>

                    {/* Mensagens de Bloqueio/Feedback */}
                    {pontoEntradaRegistrado && !formEntradaCompleto && (
                      <div className="flex items-center justify-center gap-2 p-2 bg-yellow-50 text-yellow-800 text-sm rounded mt-2">
                         <AlertCircle size={16}/> Preencha o formulário de entrada obrigatório.
                      </div>
                    )}
                    
                    {pontoInicioIntervaloRegistrado && !pontoFimIntervaloRegistrado && (
                      <div className="text-sm text-blue-700 mt-2 text-center">
                        Retorne do intervalo para liberar a saída.
                      </div>
                    )}
                  </>
                )}
              </div> 
            </div>
          ) : (
             <div className="bg-white p-4 rounded-lg shadow-lg border border-yellow-300 mb-6 flex items-center gap-3 text-yellow-800 bg-yellow-50">
                <AlertCircle className="w-6 h-6 shrink-0" />
                <p className="font-semibold">Aguarde o dia correto para registrar o ponto.</p>
            </div>
          )
        ) : (
           <div className="bg-white p-4 rounded-lg shadow-lg border border-green-300 mb-6 flex items-center justify-center gap-2 text-green-700 bg-green-50">
              <CheckCircle2 className="w-6 h-6" />
              <p className="font-semibold text-lg">Diária concluída!</p>
           </div>
        )}

        {/* --- SEÇÃO DE FOTOS --- */}
        <div className="relative mb-6">
          {(!podeTrabalhar || diaConcluido) && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-lg border border-gray-200">
              <Lock className="w-8 h-8 text-gray-400 mb-2" />
              <p className="font-medium text-gray-600 text-center text-sm">
                {diaConcluido ? 'Diária finalizada.' : 'Disponível após entrada.'}
              </p>
            </div>
          )}
          
          <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 transition-opacity ${!podeTrabalhar || diaConcluido ? 'opacity-60' : ''}`}>
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <UploadCloud className="w-5 h-5 mr-2 text-purple-600" />
              Upload de Fotos
            </h2>
            <Button onClick={() => setIsUploadModalOpen(true)} className="w-full" variant="outline" disabled={!podeTrabalhar || diaConcluido}>
              Adicionar Fotos do Evento
            </Button>
          </div>
        </div>

        {/* --- SEÇÃO FORMULÁRIO INTERMEDIÁRIO --- */}
        <div className="relative mb-6">
          {(!podeTrabalhar || diaConcluido) && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-lg border border-gray-200">
               <Lock className="w-8 h-8 text-gray-400 mb-2" />
            </div>
          )}
          
          <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 transition-opacity ${!podeTrabalhar || diaConcluido ? 'opacity-60' : ''}`}>
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <ClipboardList className="w-5 h-5 mr-2 text-blue-600" />
              Formulário Intermediário
            </h2>
            <Button 
              onClick={() => {
                setFormTrigger('meio');
                setIsFormModalOpen(true);
              }} 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white" 
              disabled={!podeTrabalhar || diaConcluido}
            >
              Preencher Formulário Extra
            </Button>
          </div>
        </div>
        
        {/* --- SEÇÃO DE GASTOS --- */}
        <div className="relative">
          {(!podeTrabalhar || diaConcluido) && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-lg">
               <Lock className="w-8 h-8 text-gray-400 mb-2" />
            </div>
          )}
          
          <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 transition-opacity ${!podeTrabalhar || diaConcluido ? 'opacity-60' : ''}`}>
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <DollarSign className="w-5 h-5 mr-2 text-green-600" />
              Meus Lançamentos (Gastos / Descontos)
            </h2>
            
            <fieldset disabled={!podeTrabalhar || diaConcluido}>
              <AjusteDiariaForm 
                diaTrabalhoId={Number(diariaId)} 
                onAjusteSubmit={fetchAjustes} 
              />
            </fieldset>
            
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Histórico</h3>
              {isLoadingAjustes ? (
                <p className="text-gray-500 text-sm">Carregando...</p>
              ) : ajustes.length > 0 ? (
                <div className="space-y-2">
                  {ajustes.map(ajuste => (
                    <div key={ajuste.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-md border border-gray-100">
                      <div>
                        <span className={`font-bold ${ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'text-red-600' : 'text-green-600'}`}>
                          {ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? '- ' : '+ '}
                          R$ {Number(ajuste.valor).toFixed(2)}
                        </span>
                        <p className="text-sm text-gray-700">{ajuste.descricao}</p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => handleAjusteDelete(ajuste.id)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50"
                        disabled={!podeTrabalhar || diaConcluido} 
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">Nenhum lançamento registrado.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* --- MODAIS --- */}
      {formularios && (
        <FormularioObrigatorioModal
          isOpen={isFormModalOpen}
          trigger={formTrigger}
          diariaId={Number(diariaId)}
          formularios={formularios}
          onFormSubmitSuccess={handleFormSubmitSuccess}
          onClose={() => {
            setIsFormModalOpen(false);
            setFormTrigger(null);
          }}
        />
      )}

      {eventoInfo && (
        <UploadFotosModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={handleUploadSuccess}
          eventoId={eventoInfo.id}
        />
      )}
    </>
  );
};

export default PromotoraDiariaDetalhePage;