import { useState, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { 
  getAjustesByDia, 
  deleteAjuste 
} from '@/api/AjusteDiaria/AjusteDiariaService';
// --- (1) IMPORTAÇÃO ATUALIZADA ---
// Importa o serviço 'registrarPonto' e os novos tipos
import { 
  registrarPonto, 
  type RegistroPontoResponse,
  type RegistrarPontoPayload // Este é o nosso novo tipo de payload
} from '@/api/RegistroPonto/registroPontoService';
// ---------------------------------
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  ArrowLeft, DollarSign, Trash2,
  Clock, CheckCircle2, AlertCircle, Lock, UploadCloud,
  PauseCircle, PlayCircle // <-- (2) ÍCONES ADICIONADOS
} from 'lucide-react';
import UploadFotosModal from '@/pages/Admin/Eventos/components/Fotos/UploadFotosModal';

import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { DiaTrabalhoPromotoraInterface } from '@/types/Evento/EventoPromotoraInterface';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';
import FormularioObrigatorioModal from './components/FormularioObrigatorioModal';
import AjusteDiariaForm from './components/AjusteDiariaForm';


// --- (3) INTERFACE LOCAL ATUALIZADA ---
// Assume que 'DiaTrabalhoPromotoraInterface' foi atualizada em 'types'
// para incluir os novos campos do backend
type DiaTrabalho = DiaTrabalhoPromotoraInterface & {
  teve_intervalo?: boolean;
  horario_inicio_intervalo?: string | null;
  horario_fim_intervalo?: string | null;
};
// -------------------------------------

interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[];
}
interface EventoInfo {
  id: number;
  cliente_nome: string;
  evento_nome: string; 
}
type FormTriggerContext = 'entrada' | 'saida' | null;

// --- Helper para checar data ---
const getTodayISO = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
};

const PromotoraDiariaDetalhePage = () => {
  const { diariaId } = useParams<{ diariaId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const { diaria: diariaInicial, formularios, eventoInfo } = (location.state || {}) as {
    diaria: DiaTrabalho;
    formularios: FormularioComCampos[];
    eventoInfo: EventoInfo;
  };
  
  // 2. --- ESTADOS DA PÁGINA (lógica mantida) ---
  const [diaria, setDiaria] = useState<DiaTrabalho | null>(diariaInicial);
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(true);
  const [isRegisteringPonto, setIsRegisteringPonto] = useState(false); 
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formTrigger, setFormTrigger] = useState<FormTriggerContext>(null);
  
  // 3. --- EFEITOS (lógica mantida) ---
  
  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Erro ao carregar dados da diária. Por favor, volte ao evento e tente novamente.");
      navigate(eventoInfo?.id ? `/promotora/eventos/${eventoInfo.id}` : '/promotora/dashboard');
    }
  }, [diaria, formularios, eventoInfo, navigate]);

  const fetchAjustes = async () => {
    if (!diariaId) return;
    try {
      setIsLoadingAjustes(true);
      const data = await getAjustesByDia(Number(diariaId)); 
      setAjustes(data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao buscar lançamentos.");
    } finally {
      setIsLoadingAjustes(false);
    }
  };
  
  useEffect(() => {
    if (diariaId) {
      fetchAjustes();
    }
  }, [diariaId]);


  // 4. --- HANDLERS (Funções de Ação) ---
  
  /**
   * TAREFA 1: Bater Ponto (Entrada, Saída, Intervalo)
   * [REFATORADO]
   */
  const handleRegistrarPonto = async (tipo: TipoRegistroEnum) => {
    // --- (4) LÓGICA DE REGISTRO CORRIGIDA ---
    // Agora precisamos do ID do Evento, que está em 'eventoInfo'
    if (!eventoInfo || !eventoInfo.id) {
      toast.error("Erro: ID do Evento não encontrado.");
      return;
    }
    // ------------------------------------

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
      
      // --- (5) MONTAGEM DO PAYLOAD CORRIGIDO ---
      // Constrói o payload que o backend espera [cite: RegistroPontoController.ts]
      const payload: RegistrarPontoPayload = {
        evento_id: eventoInfo.id, // <-- CORRIGIDO
        tipo_registro: tipo,
        localizacao: localizacao
      };
      // ------------------------------------

      // --- (6) CHAMADA AO SERVIÇO CORRIGIDO ---
      // Chama o serviço com o payload, não mais com o diariaId na URL [cite: registroPontoService.ts]
      const response: RegistroPontoResponse = await registrarPonto(payload);
      // ------------------------------------

      toast.success(response.mensagem || `Registro de ${tipo} realizado!`);
      
      // Atualiza a diária local com a resposta do backend
      setDiaria(response.status_diaria as DiaTrabalho);

      // --- DISPARA O FLUXO SEQUENCIAL ---
      // Não dispara o modal de formulário para registros de intervalo
      if (tipo === TipoRegistroEnum.Entrada || tipo === TipoRegistroEnum.Saida) {
        setFormTrigger(tipo); 
        setIsFormModalOpen(true); 
      }

    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao registrar ponto.");
      console.log('resposta do endpoint de registrar ponto',err.response?.data?.message)
    } finally {
      setIsRegisteringPonto(false);
    }
  };
  
  /**
   * TAREFA 2 e 4: Sucesso do Formulário Obrigatório
   */
  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    // ... (lógica mantida) ...
    setDiaria(prevDiaria => {
      if (!prevDiaria) return null;
      const respostasAtuais = prevDiaria.respostas_formulario || [];
      return {
        ...prevDiaria,
        respostas_formulario: [...respostasAtuais, ...novasRespostas]
      };
    });
    
    setIsFormModalOpen(false);
    
    if (formTrigger === 'saida') {
      toast.success("Diária concluída! Redirecionando...");
      navigate('/promotora/dashboard'); 
    }

    setFormTrigger(null);
  };
  
  /**
   * TAREFA 3: Deletar Ajuste
   */
  const handleAjusteDelete = async (ajusteId: number) => {
    // ... (lógica mantida) ...
    if (!confirm("Tem certeza que deseja excluir este lançamento?")) return;
    try {
      await deleteAjuste(ajusteId); 
      toast.success("Lançamento excluído.");
      fetchAjustes();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao excluir lançamento.");
    }
  };

  /**
   * TAREFA 4: Upload de Fotos (Sucesso)
   */
  const handleUploadSuccess = () => {
    // ... (lógica mantida) ...
    setIsUploadModalOpen(false);
    toast.success("Fotos enviadas com sucesso!");
  };
  
  // 5. --- RENDERIZAÇÃO ---
  
  if (!diaria) {
    return <div className="p-8 text-center">Carregando...</div>; 
  }
  
  // --- (7) DERIVAÇÃO DE ESTADO (REFATORADO) ---
  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  
  const pontoEntradaRegistrado = !!diaria.horario_entrada;
  const pontoSaidaRegistrado = !!diaria.horario_saida;
  const pontoInicioIntervaloRegistrado = !!diaria.horario_inicio_intervalo;
  const pontoFimIntervaloRegistrado = !!diaria.horario_fim_intervalo;
  
  const totalCamposObrigatorios = formularios.reduce((acc, form) => {
    return acc + form.campos.length;
  }, 0);

  const totalRespostasEnviadas = diaria.respostas_formulario?.length || 0;
  
  const formEntradaCompleto = totalRespostasEnviadas >= totalCamposObrigatorios;
  const formSaidaCompleto = totalRespostasEnviadas >= (totalCamposObrigatorios * 2);
  
  // --- LÓGICA DE ESTADO MESTRE (REFATORADO) ---
  const diaConcluido = pontoSaidaRegistrado && formSaidaCompleto;
  
  // Pode trabalhar = Bateu entrada E preencheu form de entrada
  const podeTrabalhar = pontoEntradaRegistrado && formEntradaCompleto; 
  
  // Pode bater saída = (podeTrabalhar) E (não iniciou intervalo OU terminou o intervalo)
  // O backend [cite: RegistroPontoController.ts] já valida isso, mas a UI também deve
  const podeBaterSaida = podeTrabalhar && (!pontoInicioIntervaloRegistrado || pontoFimIntervaloRegistrado);
  // -------------------------------------------
  
  return (
    <>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <title>{`Diária: ${diaria.data_trabalho}`}</title>
        
        {/* --- CABEÇALHO DA PÁGINA (mantido) --- */}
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
            <p className="text-md text-gray-600">
              {eventoInfo.cliente_nome} - {eventoInfo.evento_nome}
            </p>
          </div>
        </div>

        {/* --- (8) SEÇÃO BATER PONTO (REFATORADO) --- */}
        {!diaConcluido ? (
          isHoje ? (
            <div className="bg-white p-4 rounded-lg shadow-lg border border-gray-200 mb-6">
              <h2 className="text-lg font-semibold mb-3">Ponto de Hoje</h2>
              <div className="space-y-3">
                
                {/* Estado 1: Registrar Entrada */}
                {!pontoEntradaRegistrado && (
                  <LoadingButton
                    onClick={() => handleRegistrarPonto(TipoRegistroEnum.Entrada)}
                    isLoading={isRegisteringPonto}
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Clock className="w-4 h-4 mr-2" />
                    Registrar Entrada
                  </LoadingButton>
                )}

                {/* Estado 2: Durante o trabalho (pode pausar ou sair) */}
                {pontoEntradaRegistrado && !pontoSaidaRegistrado && (
                  <>
                    {/* --- BOTÕES DE INTERVALO (ADICIONADOS) --- */}
                    
                    {/* 2a: Iniciar Intervalo */}
                    {!pontoInicioIntervaloRegistrado && (
                      <LoadingButton
                        onClick={() => handleRegistrarPonto(TipoRegistroEnum.InicioIntervalo)}
                        isLoading={isRegisteringPonto}
                        className="w-full bg-yellow-500 hover:bg-yellow-600 text-white"
                        // Só pode pausar se o form de entrada estiver OK
                        disabled={!podeTrabalhar || isRegisteringPonto} 
                      >
                        <PauseCircle className="w-4 h-4 mr-2" />
                        Iniciar Intervalo
                      </LoadingButton>
                    )}
                    
                    {/* 2b: Terminar Intervalo */}
                    {pontoInicioIntervaloRegistrado && !pontoFimIntervaloRegistrado && (
                      <LoadingButton
                        onClick={() => handleRegistrarPonto(TipoRegistroEnum.FimIntervalo)}
                        isLoading={isRegisteringPonto}
                        className="w-full bg-blue-500 hover:bg-blue-600 text-white"
                        disabled={isRegisteringPonto}
                      >
                        <PlayCircle className="w-4 h-4 mr-2" />
                        Terminar Intervalo
                      </LoadingButton>
                    )}

                    {/* --- BOTÃO DE SAÍDA (LÓGICA ATUALIZADA) --- */}
                    
                    {/* 2c: Registrar Saída */}
                    <LoadingButton
                      onClick={() => handleRegistrarPonto(TipoRegistroEnum.Saida)}
                      isLoading={isRegisteringPonto}
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                      // Botão de Saída SÓ é liberado se:
                      // 1. Form de entrada está completo
                      // 2. Não há intervalo pendente
                      disabled={!podeBaterSaida || isRegisteringPonto}
                    >
                      <Clock className="w-4 h-4 mr-2" />
                      Registrar Saída
                    </LoadingButton>

                    {/* --- Feedbacks Visuais --- */}
                    {!podeTrabalhar && (
                      <p className="text-sm text-yellow-700 mt-2 text-center">
                        Preencha o formulário de entrada obrigatório para continuar.
                      </p>
                    )}
                    {pontoInicioIntervaloRegistrado && !pontoFimIntervaloRegistrado && (
                      <p className="text-sm text-blue-700 mt-2 text-center">
                        Intervalo em andamento. Registre o fim do intervalo para continuar.
                      </p>
                    )}
                    {podeTrabalhar && !podeBaterSaida && pontoInicioIntervaloRegistrado && (
                       <p className="text-sm text-red-700 mt-2 text-center">
                        Você deve registrar o "Terminar Intervalo" antes de registrar a Saída.
                       </p>
                    )}
                  </>
                )}
              </div> 
            </div>
          ) : (
            <div className="bg-white p-4 rounded-lg shadow-lg border border-yellow-300 mb-6">
              <div className="flex items-center text-yellow-700">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  <p className="font-semibold">Não é possível bater o ponto (diária não é de hoje).</p>
              </div>
            </div>
          )
        ) : (
           <div className="bg-white p-4 rounded-lg shadow-lg border border-green-300 mb-6">
             <div className="flex items-center justify-center text-green-700">
                <CheckCircle2 className="w-5 h-5 mr-2" />
                <p className="font-semibold">Diária concluída com sucesso!</p>
             </div>
           </div>
        )}

        {/* --- SEÇÃO TAREFA 4: UPLOAD DE FOTOS (COM REGRA DE NEGÓCIO) --- */}
        <div className="relative mb-6">
          {/* Camada de Bloqueio */}
          {(!podeTrabalhar || diaConcluido) && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-lg border border-gray-200">
              <Lock className="w-8 h-8 text-gray-500 mb-2" />
              <p className="font-semibold text-gray-700 text-center">
                {diaConcluido ? 'Diária concluída.' : 'Registre a Entrada e preencha o formulário para adicionar fotos.'}
              </p>
            </div>
          )}
          
          <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 ${!podeTrabalhar || diaConcluido ? 'opacity-50' : ''}`}>
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <UploadCloud className="w-5 h-5 mr-2 text-purple-600" />
              Upload de Fotos
            </h2>
            <Button onClick={() => setIsUploadModalOpen(true)} className="w-full" disabled={!podeTrabalhar || diaConcluido}>
              Adicionar Fotos
            </Button>
          </div>
        </div>
        
        {/* --- SEÇÃO TAREFA 3: AJUSTES/GASTOS (COM REGRA DE NEGÓCIO) --- */}
        <div className="relative">
          {/* Camada de Bloqueio */}
          {(!podeTrabalhar || diaConcluido) && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-lg">
              <Lock className="w-8 h-8 text-gray-500 mb-2" />
              <p className="font-semibold text-gray-700 text-center">
                {diaConcluido ? 'Diária concluída.' : 'Registre a Entrada e preencha o formulário para lançar gastos.'}
              </p>
            </div>
          )}
          
          <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 ${!podeTrabalhar || diaConcluido ? 'opacity-50' : ''}`}>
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
              <h3 className="text-lg font-semibold mb-2">Lançamentos Salvos</h3>
              {isLoadingAjustes ? (
                <p className="text-gray-600">Carregando lançamentos...</p>
              ) : ajustes.length > 0 ? (
                <div className="space-y-2">
                  {ajustes.map(ajuste => (
                    <div key={ajuste.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-md">
                      <div>
                        <span className={`font-semibold ${ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'text-red-600' : 'text-green-600'}`}>
                          {ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? '- ' : '+ '}
                          R$ {Number(ajuste.valor).toFixed(2)}
                        </span>
                        <p className="text-sm text-gray-700">{ajuste.descricao}</p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => handleAjusteDelete(ajuste.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        disabled={!podeTrabalhar || diaConcluido} 
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">Nenhum lançamento para esta diária.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* --- MODAIS (Lógica mantida) --- */}
      {formularios && (
        <FormularioObrigatorioModal
          isOpen={isFormModalOpen}
          trigger={formTrigger}
          diariaId={Number(diariaId)}
          formularios={formularios}
          onFormSubmitSuccess={handleFormSubmitSuccess}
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