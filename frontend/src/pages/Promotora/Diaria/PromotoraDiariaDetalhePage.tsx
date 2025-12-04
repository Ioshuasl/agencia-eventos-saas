import { useState, useEffect, type ChangeEvent } from 'react';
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
  AlertCircle, UploadCloud, PauseCircle, PlayCircle, 
  ClipboardList, CalendarClock, Camera, X, Loader2 // <--- Loader2 importado aqui
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "@/components/ui/dialog";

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

// --- Tipos Locais ---

type DiaTrabalho = DiaTrabalhoPromotoraInterface & {
  teve_intervalo?: boolean;
  horario_inicio_intervalo?: string | null;
  horario_fim_intervalo?: string | null;
  respostas_formulario?: RespostaFormularioInterface[]; 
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
  
  const [isPontoFotoModalOpen, setIsPontoFotoModalOpen] = useState(false);
  const [fotoPonto, setFotoPonto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  // --- Efeitos ---

  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Dados da diária não encontrados. Redirecionando...");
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
      console.error("Erro ao carregar ajustes", err);
    } finally {
      setIsLoadingAjustes(false);
    }
  };
  
  useEffect(() => {
    if (diariaId) fetchAjustes();
  }, [diariaId]);

  // --- Lógica de Ponto ---

  const getLocation = (): Promise<string> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) resolve("Geolocalização não suportada");
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(`${pos.coords.latitude},${pos.coords.longitude}`),
        () => resolve("Não foi possível obter localização")
      );
    });
  };

  const handleBotaoPontoClick = (tipo: TipoRegistroEnum) => {
    if (tipo === TipoRegistroEnum.InicioIntervalo && diaria?.permite_intervalo === false) {
        toast.warning("Esta diária não prevê intervalo. Siga a orientação da coordenação.");
        return;
    }

    if (tipo === TipoRegistroEnum.Entrada) {
        setIsPontoFotoModalOpen(true);
        return;
    }

    executarRegistroPonto(tipo);
  };

  const handleFotoPontoChange = (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 5 * 1024 * 1024) {
              toast.error("A foto deve ter no máximo 5MB.");
              return;
          }
          setFotoPonto(file);
          setFotoPreview(URL.createObjectURL(file));
      }
  };

  const executarRegistroPonto = async (tipo: TipoRegistroEnum, arquivoFoto?: File) => {
    if (!eventoInfo?.id) return;

    setIsRegisteringPonto(true);
    try {
      const localizacao = await getLocation();
      
      const payload: RegistrarPontoPayload = {
        evento_id: eventoInfo.id, 
        tipo_registro: tipo,
        localizacao: localizacao,
        foto: arquivoFoto
      };
      
      const response: RegistroPontoResponse = await registrarPonto(payload);
      toast.success(response.mensagem || `Registro de ${tipo} realizado!`);
      
      setDiaria(prev => prev ? ({ ...prev, ...response.status_diaria } as DiaTrabalho) : null);

      if (isPontoFotoModalOpen) {
          setIsPontoFotoModalOpen(false);
          setFotoPonto(null);
          setFotoPreview(null);
      }

      if (tipo === TipoRegistroEnum.Entrada || tipo === TipoRegistroEnum.Saida) {
        setFormTrigger(tipo as 'entrada' | 'saida');
        setIsFormModalOpen(true); 
      }

    } catch (err: any) {
      const msg = err.response?.data?.message || "Erro ao registrar ponto.";
      toast.error(msg);
    } finally {
      setIsRegisteringPonto(false);
    }
  };

  // --- Outros Handlers ---

  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    setDiaria(prevDiaria => {
      if (!prevDiaria) return null;
      const respostasAtuais = prevDiaria.respostas_formulario || [];
      const idsNovos = new Set(novasRespostas.map(r => r.campo_id));
      const respostasAntigasMantidas = respostasAtuais.filter(r => !idsNovos.has(r.campo_id));
      
      return {
        ...prevDiaria,
        respostas_formulario: [...respostasAntigasMantidas, ...novasRespostas]
      };
    });
    
    setIsFormModalOpen(false);
    
    if (formTrigger === 'saida') {
      toast.success("Diária concluída com sucesso! Bom descanso.");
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
      toast.error("Erro ao excluir lançamento.");
    }
  };

  // --- Renderização ---

  if (!diaria) return <div className="p-8 text-center text-gray-500">Carregando diária...</div>;
  
  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  const pontoEntradaRegistrado = !!diaria.horario_entrada;
  const pontoSaidaRegistrado = !!diaria.horario_saida;
  const pontoInicioIntervaloRegistrado = !!diaria.horario_inicio_intervalo;
  const pontoFimIntervaloRegistrado = !!diaria.horario_fim_intervalo;
  const intervaloPermitido = diaria.permite_intervalo;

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

  const checkCompleto = (set: Set<number>) => set.size === 0 || [...set].every(id => respostasEnviadasIds.has(id));
  const formEntradaCompleto = checkCompleto(camposObrigatoriosEntrada);
  const formSaidaCompleto = checkCompleto(new Set([...camposObrigatoriosEntrada, ...camposObrigatoriosMeio, ...camposObrigatoriosSaida]));
  
  const diaConcluido = pontoSaidaRegistrado && formSaidaCompleto;
  const podeTrabalhar = pontoEntradaRegistrado && formEntradaCompleto; 
  const podeBaterSaida = podeTrabalhar && (!pontoInicioIntervaloRegistrado || pontoFimIntervaloRegistrado);

  return (
    <>
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-6 flex items-center gap-4">
          <Button variant="default" size="icon" asChild>
            <Link to={`/promotora/eventos/${eventoInfo.id}`}><ArrowLeft className="w-4 h-4" /></Link>
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Diária: {new Date(diaria.data_trabalho + 'T00:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
            </h1>
            <div className="flex items-center gap-2 mt-2 text-blue-700 bg-blue-50 px-3 py-1.5 rounded-md w-fit border border-blue-100 shadow-sm">
                <CalendarClock className="w-4 h-4" />
                <span className="font-semibold text-sm">Previsto: {formatTime(diaria.horario_inicio_previsto)} às {formatTime(diaria.horario_fim_previsto)}</span>
            </div>
          </div>
        </div>

        {!diaConcluido ? (
          isHoje ? (
            <div className="bg-white p-5 rounded-lg shadow-lg border border-gray-200 mb-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-500"/> Registro de Ponto
              </h2>
              
              <div className="space-y-3">
                {!pontoEntradaRegistrado && (
                  <Button onClick={() => handleBotaoPontoClick(TipoRegistroEnum.Entrada)} className="w-full bg-green-600 hover:bg-green-700 text-white h-12 text-lg">
                    <Clock className="w-5 h-5 mr-2" /> Registrar Entrada
                  </Button>
                )}

                {pontoEntradaRegistrado && !pontoSaidaRegistrado && (
                  <>
                    {!pontoInicioIntervaloRegistrado && (
                        intervaloPermitido ? (
                            <LoadingButton
                                onClick={() => handleBotaoPontoClick(TipoRegistroEnum.InicioIntervalo)}
                                isLoading={isRegisteringPonto}
                                className="w-full bg-yellow-500 hover:bg-yellow-600 text-white h-11"
                                disabled={!podeTrabalhar || isRegisteringPonto} 
                            >
                                <PauseCircle className="w-5 h-5 mr-2" /> Iniciar Intervalo ({diaria.tempo_intervalo_minutos} min)
                            </LoadingButton>
                        ) : (
                            <div className="text-center p-3 bg-gray-50 border border-gray-100 rounded-md text-gray-500 text-sm italic">
                                Intervalo não previsto para hoje.
                            </div>
                        )
                    )}
                    
                    {pontoInicioIntervaloRegistrado && !pontoFimIntervaloRegistrado && (
                      <LoadingButton onClick={() => handleBotaoPontoClick(TipoRegistroEnum.FimIntervalo)} isLoading={isRegisteringPonto} className="w-full bg-blue-500 hover:bg-blue-600 text-white h-11">
                        <PlayCircle className="w-5 h-5 mr-2" /> Terminar Intervalo
                      </LoadingButton>
                    )}

                    <div className="h-px bg-gray-100 my-2"></div>

                    <LoadingButton onClick={() => handleBotaoPontoClick(TipoRegistroEnum.Saida)} isLoading={isRegisteringPonto} className="w-full bg-red-600 hover:bg-red-700 text-white h-12 text-lg" disabled={!podeBaterSaida || isRegisteringPonto}>
                      <Clock className="w-5 h-5 mr-2" /> Registrar Saída
                    </LoadingButton>

                    {pontoEntradaRegistrado && !formEntradaCompleto && (
                      <div className="flex items-center justify-center gap-2 p-2 bg-yellow-50 text-yellow-800 text-sm rounded mt-2 border border-yellow-200">
                         <AlertCircle size={16}/> Preencha o formulário de entrada obrigatório.
                      </div>
                    )}
                  </>
                )}
              </div> 
            </div>
          ) : (
             <div className="bg-white p-4 rounded-lg shadow-lg border border-yellow-300 mb-6 flex items-center gap-3 text-yellow-800 bg-yellow-50">
                <AlertCircle className="w-6 h-6 shrink-0" /> <p className="font-semibold">Aguarde o dia correto para registrar o ponto.</p>
            </div>
          )
        ) : (
           <div className="bg-white p-4 rounded-lg shadow-lg border border-green-300 mb-6 flex items-center justify-center gap-2 text-green-700 bg-green-50">
              <CheckCircle2 className="w-6 h-6" /> <p className="font-semibold text-lg">Diária concluída!</p>
           </div>
        )}

        {/* --- Cards Auxiliares --- */}
        <div className={`relative mb-6 ${!podeTrabalhar || diaConcluido ? 'opacity-60 pointer-events-none' : ''}`}>
          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 flex items-center"><UploadCloud className="w-5 h-5 mr-2 text-purple-600" /> Upload de Fotos</h2>
            <Button onClick={() => setIsUploadModalOpen(true)} className="w-full" variant="outline">Adicionar Fotos do Evento</Button>
          </div>
        </div>

        <div className={`relative mb-6 ${!podeTrabalhar || diaConcluido ? 'opacity-60 pointer-events-none' : ''}`}>
          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 flex items-center"><ClipboardList className="w-5 h-5 mr-2 text-blue-600" /> Formulário Intermediário</h2>
            <Button onClick={() => { setFormTrigger('meio'); setIsFormModalOpen(true); }} className="w-full bg-blue-600 hover:bg-blue-700 text-white">Preencher Formulário Extra</Button>
          </div>
        </div>
        
        <div className={`relative ${!podeTrabalhar || diaConcluido ? 'opacity-60 pointer-events-none' : ''}`}>
          <div className="bg-white p-4 sm:p-6 rounded-lg shadow-lg border border-gray-200">
            <h2 className="text-xl font-semibold mb-4 flex items-center"><DollarSign className="w-5 h-5 mr-2 text-green-600" /> Lançamentos</h2>
            
            <AjusteDiariaForm diaTrabalhoId={Number(diariaId)} onAjusteSubmit={fetchAjustes} />
            
            <div className="mt-6 space-y-2">
                {/* --- CORREÇÃO AQUI: Uso da variável isLoadingAjustes --- */}
                {isLoadingAjustes ? (
                    <div className="flex justify-center items-center py-4">
                        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                        <span className="ml-2 text-gray-500 text-sm">Carregando lançamentos...</span>
                    </div>
                ) : (
                    <>
                        {ajustes.map(ajuste => (
                            <div key={ajuste.id} className="flex justify-between items-center p-3 bg-gray-50 border rounded-md">
                                <div>
                                    <span className={`font-bold ${ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'text-red-600' : 'text-green-600'}`}>
                                        {ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? '- ' : '+ '}
                                        R$ {Number(ajuste.valor).toFixed(2)}
                                    </span>
                                    <p className="text-sm text-gray-700">{ajuste.descricao}</p>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleAjusteDelete(ajuste.id)} className="text-red-400 hover:text-red-600">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        ))}
                        {ajustes.length === 0 && <p className="text-sm text-gray-400 italic text-center">Nenhum lançamento.</p>}
                    </>
                )}
            </div>
          </div>
        </div>
      </div>

      {/* --- Modais --- */}
      <Dialog open={isPontoFotoModalOpen} onOpenChange={(open) => { if(!open && !isRegisteringPonto) setIsPontoFotoModalOpen(false); }}>
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Confirmação de Entrada</DialogTitle>
                <DialogDescription>Para registrar sua entrada, tire uma foto sua no local.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
                {fotoPreview ? (
                    <div className="relative w-full aspect-[4/3] bg-gray-100 rounded-lg overflow-hidden border shadow-sm">
                        <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
                        <button onClick={() => { setFotoPonto(null); setFotoPreview(null); }} className="absolute top-2 right-2 bg-white rounded-full p-1 shadow hover:bg-red-50 text-red-600"><X size={20} /></button>
                    </div>
                ) : (
                    <div className="w-full aspect-[4/3] bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-500 hover:bg-gray-100 relative cursor-pointer">
                        <Camera size={48} className="mb-2 opacity-50" />
                        <span className="text-sm font-medium">Toque para adicionar foto</span>
                        <input type="file" accept="image/*" capture="user" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFotoPontoChange} />
                    </div>
                )}
            </div>
            <DialogFooter className="sm:justify-between gap-2 flex-col-reverse sm:flex-row">
                <Button variant="ghost" onClick={() => setIsPontoFotoModalOpen(false)} disabled={isRegisteringPonto}>Cancelar</Button>
                <LoadingButton onClick={() => executarRegistroPonto(TipoRegistroEnum.Entrada, fotoPonto!)} isLoading={isRegisteringPonto} disabled={!fotoPonto} className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto">Confirmar Entrada</LoadingButton>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      {formularios && <FormularioObrigatorioModal isOpen={isFormModalOpen} trigger={formTrigger} diariaId={Number(diariaId)} formularios={formularios} onFormSubmitSuccess={handleFormSubmitSuccess} onClose={() => { setIsFormModalOpen(false); setFormTrigger(null); }} />}
      {eventoInfo && <UploadFotosModal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)} onSuccess={() => { setIsUploadModalOpen(false); toast.success("Fotos enviadas!"); }} eventoId={eventoInfo.id} />}
    </>
  );
};

export default PromotoraDiariaDetalhePage;