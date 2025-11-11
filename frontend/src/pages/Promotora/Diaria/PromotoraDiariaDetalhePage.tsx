// PromotoraDiariaDetalhePage.tsx

import { useState, useEffect } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
// ... (outros imports mantidos)
import { 
  getAjustesByDia, 
  deleteAjuste 
} from '@/api/AjusteDiaria/AjusteDiariaService';
import { 
  registrarPonto, 
  type RegistroPontoResponse,
  type RegistrarPontoPayload
} from '@/api/RegistroPonto/registroPontoService';
import { Button } from '@/components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { 
  ArrowLeft, DollarSign, Trash2,
  Clock, CheckCircle2, AlertCircle, Lock, UploadCloud,
  PauseCircle, PlayCircle, ClipboardList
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
// --- (1) IMPORTAR O ENUM CORRETO ---
import { MomentoEnum } from '@/enum/MomentoEnum'; // <-- ALTERADO


// --- Interfaces Locais (Atualizadas) ---
type DiaTrabalho = DiaTrabalhoPromotoraInterface & {
  teve_intervalo?: boolean;
  horario_inicio_intervalo?: string | null;
  horario_fim_intervalo?: string | null;
  respostas_formulario?: RespostaFormularioInterface[]; 
};
interface FormularioComCampos extends FormularioInterface {
  campos: CampoFormularioInterface[]; // Interface já atualizada
}
interface EventoInfo {
  id: number;
  cliente_nome: string;
  evento_nome: string; 
}
// --- (2) ATUALIZADO O TIPO DE TRIGGER ---
type FormTriggerContext = 'entrada' | 'saida' | 'meio' | null; // <-- ALTERADO

// ... (Função getTodayISO mantida) ...
const getTodayISO = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
};

const PromotoraDiariaDetalhePage = () => {
  // ... (States e Hooks mantidos) ...
  const { diariaId } = useParams<{ diariaId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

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
  
  // ... (Efeitos e Handlers mantidos) ...
  // (useEffect de verificação de 'diaria' mantido)
  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Erro ao carregar dados da diária. Por favor, volte ao evento e tente novamente.");
      navigate(eventoInfo?.id ? `/promotora/eventos/${eventoInfo.id}` : '/promotora/dashboard');
    }
  }, [diaria, formularios, eventoInfo, navigate]);

  // (fetchAjustes mantido)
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


  // (handleRegistrarPonto mantido - já estava correto)
  const handleRegistrarPonto = async (tipo: TipoRegistroEnum) => {
    // ... (lógica interna mantida)
    if (!eventoInfo || !eventoInfo.id) {
      toast.error("Erro: ID do Evento não encontrado.");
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
      setDiaria(response.status_diaria as DiaTrabalho);

      // (Lógica de trigger mantida)
      // (Adicionado 'meio' apenas por completude, embora não haja botão para ele)
      if (tipo === TipoRegistroEnum.Entrada || tipo === TipoRegistroEnum.Saida) {
        setFormTrigger(tipo as 'entrada' | 'saida'); // <-- Cast seguro
        setIsFormModalOpen(true); 
      }

    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao registrar ponto.");
    } finally {
      setIsRegisteringPonto(false);
    }
  };
  
  // (handleFormSubmitSuccess mantido)
  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    setDiaria(prevDiaria => {
      if (!prevDiaria) return null;
      const respostasAtuais = prevDiaria.respostas_formulario || [];
      // (Lógica de merge para evitar duplicatas, caso o usuário responda de novo)
      const respostasAtuaisIds = new Set(respostasAtuais.map(r => r.campo_id));
      const respostasFiltradas = novasRespostas.filter(nr => !respostasAtuaisIds.has(nr.campo_id));

      return {
        ...prevDiaria,
        respostas_formulario: [...respostasAtuais, ...respostasFiltradas]
      };
    });
    
    setIsFormModalOpen(false);
    
    if (formTrigger === 'saida') {
      toast.success("Diária concluída! Redirecionando...");
      navigate('/promotora/dashboard'); 
    }
    setFormTrigger(null);
  };
  
  // (handleAjusteDelete mantido)
  const handleAjusteDelete = async (ajusteId: number) => {
    // ...
    if (!confirm("Tem certeza que deseja excluir este lançamento?")) return;
    try {
      await deleteAjuste(ajusteId); 
      toast.success("Lançamento excluído.");
      fetchAjustes(); 
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Erro ao excluir lançamento.");
    }
  };

  // (handleUploadSuccess mantido)
  const handleUploadSuccess = () => {
    setIsUploadModalOpen(false);
    toast.success("Fotos enviadas com sucesso!");
  };
  
  
  if (!diaria) {
    return <div className="p-8 text-center">Carregando...</div>; 
  }
  
  // (Derivação de estado geral mantida)
  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  const pontoEntradaRegistrado = !!diaria.horario_entrada;
  const pontoSaidaRegistrado = !!diaria.horario_saida;
  const teveIntervalo = !!diaria.teve_intervalo;
  const pontoInicioIntervaloRegistrado = !!diaria.horario_inicio_intervalo;
  const pontoFimIntervaloRegistrado = !!diaria.horario_fim_intervalo;

  
  // --- (3) LÓGICA DE CÁLCULO DE FORMULÁRIO (TOTALMENTE REFATORADA) ---
  
  // 1. Pega os IDs de todos os campos já respondidos pela promotora.
  const respostasEnviadasIds = new Set(
    diaria.respostas_formulario?.map(r => r.campo_id) || []
  );

  // 2. Encontra todos os IDs de campos OBRIGATÓRIOS para cada momento.
  const camposObrigatoriosEntrada = new Set<number>();
  const camposObrigatoriosSaida = new Set<number>();
  // (Adicionado 'meio' para robustez futura, mesmo sem trigger atual)
  const camposObrigatoriosMeio = new Set<number>();

  (formularios || []).forEach(form => {
    (form.campos || []).forEach(campo => {
      if (campo.obrigatorio) {
        // Acessa o array 'momento_preenchimento'
        const momentos = campo.momento_preenchimento || [];

        if (momentos.includes(MomentoEnum.ENTRADA)) {
          camposObrigatoriosEntrada.add(campo.id);
        }
        if (momentos.includes(MomentoEnum.MEIO)) {
          camposObrigatoriosMeio.add(campo.id);
        }
        if (momentos.includes(MomentoEnum.SAIDA)) {
          camposObrigatoriosSaida.add(campo.id);
        }
      }
    });
  });

  // 3. Verifica se todos os campos de um momento estão no Set de respostas.
  const checkCompleto = (camposSet: Set<number>): boolean => {
    if (camposSet.size === 0) return true; // Se não há campos, está "completo".
    return [...camposSet].every(id => respostasEnviadasIds.has(id));
  };

  const formEntradaCompleto = checkCompleto(camposObrigatoriosEntrada);
  
  // O formulário de "Saída" só está completo se AMBOS (entrada E saida)
  // os campos obrigatórios estiverem respondidos.
  const todosCamposObrigatorios = new Set([
    ...camposObrigatoriosEntrada,
    ...camposObrigatoriosMeio, // Inclui 'meio' para garantir
    ...camposObrigatoriosSaida
  ]);
  const formSaidaCompleto = checkCompleto(todosCamposObrigatorios);
  
  // 4. Define o estado mestre de bloqueio (agora 100% correto)
  const diaConcluido = pontoSaidaRegistrado && formSaidaCompleto;
  const podeTrabalhar = pontoEntradaRegistrado && formEntradaCompleto; 
  const podeBaterSaida = podeTrabalhar && (!pontoInicioIntervaloRegistrado || pontoFimIntervaloRegistrado);
  
  // --- FIM DA REFATORAÇÃO DA LÓGICA ---

  
  return (
    <>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        {/* ... (Todo o restante do JSX é mantido) ... */}
        {/* (Cabeçalho da Página mantido) */}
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

        {/* --- SEÇÃO BATER PONTO (Mantido) --- */}
        {/* (Nenhuma mudança necessária aqui, 
             pois as variáveis 'podeTrabalhar', 'diaConcluido', etc.
             agora são calculadas corretamente) */}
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
                    {/* Botões de Intervalo */}
                    {!pontoInicioIntervaloRegistrado && (
                      <LoadingButton
                        onClick={() => handleRegistrarPonto(TipoRegistroEnum.InicioIntervalo)}
                        isLoading={isRegisteringPonto}
                        className="w-full bg-yellow-500 hover:bg-yellow-600 text-white"
                        disabled={!podeTrabalhar || isRegisteringPonto} 
                      >
                        <PauseCircle className="w-4 h-4 mr-2" />
                        Iniciar Intervalo
                      </LoadingButton>
                    )}
                    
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

                    {/* Checkbox visual (Mantido) */}
                    <div className="flex items-center justify-center p-2">
                      <input
                        type="checkbox"
                        id="teve_intervalo"
                        checked={teveIntervalo}
                        disabled 
                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <label htmlFor="teve_intervalo" className="ml-2 block text-sm text-gray-900">
                        Intervalo registrado
                      </label>
                    </div>

                    {/* Botão de Saída (Mantido) */}
                    <LoadingButton
                      onClick={() => handleRegistrarPonto(TipoRegistroEnum.Saida)}
                      isLoading={isRegisteringPonto}
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                      disabled={!podeBaterSaida || isRegisteringPonto}
                    >
                      <Clock className="w-4 h-4 mr-2" />
                      Registrar Saída
                    </LoadingButton>

                    {/* Feedbacks Visuais (Agora corretos) */}
                    {pontoEntradaRegistrado && !formEntradaCompleto && (
                      <p className="text-sm text-yellow-700 mt-2 text-center">
                        Preencha o formulário de entrada obrigatório para continuar.
                      </p>
                    )}
                    {/* ... (outros feedbacks mantidos) ... */}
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
            // ... (JSX 'Diária não é de hoje' mantido)
             <div className="bg-white p-4 rounded-lg shadow-lg border border-yellow-300 mb-6">
              <div className="flex items-center text-yellow-700">
                  <AlertCircle className="w-5 h-5 mr-2" />
                  <p className="font-semibold">Não é possível bater o ponto (diária não é de hoje).</p>
              </div>
            </div>
          )
        ) : (
           // ... (JSX 'Diária concluída' mantido)
           <div className="bg-white p-4 rounded-lg shadow-lg border border-green-300 mb-6">
             <div className="flex items-center justify-center text-green-700">
                <CheckCircle2 className="w-5 h-5 mr-2" />
                <p className="font-semibold">Diária concluída com sucesso!</p>
             </div>
           </div>
        )}

        {/* ... (Seção de Upload de Fotos mantida) ... */}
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

        {/* --- NOVO: SEÇÃO FORMULÁRIO INTERMEDIÁRIO --- */}
        <div className="relative mb-6">
          {/* Camada de Bloqueio */}
          {(!podeTrabalhar || diaConcluido) && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex flex-col items-center justify-center rounded-lg border border-gray-200">
              <Lock className="w-8 h-8 text-gray-500 mb-2" />
              <p className="font-semibold text-gray-700 text-center">
                {diaConcluido ? 'Diária concluída.' : 'Disponível após a entrada.'}
              </p>
            </div>
          )}
          
          <div className={`bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200 ${!podeTrabalhar || diaConcluido ? 'opacity-50' : ''}`}>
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
              Preencher Formulário do Meio
            </Button>
          </div>
        </div>
        
        {/* ... (Seção de Ajustes/Gastos mantida) ... */}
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

      {/* --- MODAIS (Mantidos) --- */}
      {/* (Nenhuma mudança necessária aqui) */}
      {formularios && (
        <FormularioObrigatorioModal
          isOpen={isFormModalOpen}
          trigger={formTrigger}
          diariaId={Number(diariaId)}
          formularios={formularios}
          onFormSubmitSuccess={handleFormSubmitSuccess}
          onClose={() => {
            setIsFormModalOpen(false);
            setFormTrigger(null); // Limpa o "gatilho"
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