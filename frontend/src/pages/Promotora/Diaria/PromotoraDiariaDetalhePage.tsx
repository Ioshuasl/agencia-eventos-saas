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
  ArrowLeft, Clock, MapPin, UploadCloud,
  Pause, Play, Camera, X, Loader2, DollarSign, FileText, CheckCircle2,
  AlertCircle, RefreshCw // <--- Adicione este
} from 'lucide-react';
import { Dialog, DialogContent } from "@/components/ui/dialog";

// Sub-componentes
import UploadFotosModal from '@/pages/Admin/Eventos/components/Fotos/UploadFotosModal';
import FormularioObrigatorioModal from './components/FormularioObrigatorioModal';
import AjusteDiariaForm from './components/AjusteDiariaForm';

// Enums e Tipos
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { CampoFormularioInterface } from '@/types/Formulario/CampoFormularioInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { DiaTrabalhoPromotoraInterface } from '@/types/Evento/EventoPromotoraInterface';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';
import { MomentoEnum } from '@/enum/MomentoEnum';
import { cn } from '@/lib/utils';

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

  // Recupera dados passados pela navegação anterior para evitar novo fetch
  const { diaria: diariaInicial, formularios, eventoInfo } = (location.state || {}) as {
    diaria: DiaTrabalho;
    formularios: FormularioComCampos[];
    eventoInfo: EventoInfo;
  };

  // Estados de Dados
  const [diaria, setDiaria] = useState<DiaTrabalho | null>(diariaInicial);
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(true);

  // Estados de UI/Controle
  const [isRegisteringPonto, setIsRegisteringPonto] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formTrigger, setFormTrigger] = useState<FormTriggerContext>(null);

  // Estados da Câmera (Ponto)
  const [isPontoFotoModalOpen, setIsPontoFotoModalOpen] = useState(false);
  const [fotoPonto, setFotoPonto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  // --- Efeitos ---

  useEffect(() => {
    if (!diaria || !formularios || !eventoInfo) {
      toast.error("Dados da diária não encontrados. Retornando ao dashboard.");
      navigate('/promotora/dashboard');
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

  // --- Lógica de Ponto & Geolocalização ---

  const getLocation = (): Promise<string> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve("Geolocalização não suportada");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(`${pos.coords.latitude},${pos.coords.longitude}`),
        (err) => {
          console.error("Erro geo:", err);
          resolve("Não foi possível obter localização");
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  const handleBotaoPontoClick = (tipo: TipoRegistroEnum) => {
    if (tipo === TipoRegistroEnum.InicioIntervalo && diaria?.permite_intervalo === false) {
      toast.warning("Esta diária não prevê intervalo.");
      return;
    }

    // Se for Entrada, obriga a foto (abre modal)
    if (tipo === TipoRegistroEnum.Entrada) {
      setIsPontoFotoModalOpen(true);
      return;
    }

    // Outros tipos batem ponto direto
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
    // Feedback visual importante no mobile para gps lento
    const loadingToast = toast.loading("Obtendo sua localização...");

    try {
      const localizacao = await getLocation();

      const payload: RegistrarPontoPayload = {
        evento_id: eventoInfo.id,
        tipo_registro: tipo,
        localizacao: localizacao,
        foto: arquivoFoto
      };

      console.log("body que está sendo enviado para registrar o ponto", payload)

      const response: RegistroPontoResponse = await registrarPonto(payload);

      toast.dismiss(loadingToast);
      toast.success(response.mensagem || `Ponto registrado com sucesso!`);

      // Atualiza estado local da diária
      setDiaria(prev => prev ? ({ ...prev, ...response.status_diaria } as DiaTrabalho) : null);

      // Limpa modal de foto se estiver aberto
      if (isPontoFotoModalOpen) {
        setIsPontoFotoModalOpen(false);
        setFotoPonto(null);
        setFotoPreview(null);
      }

      // Verifica se precisa abrir formulário obrigatório
      if (tipo === TipoRegistroEnum.Entrada || tipo === TipoRegistroEnum.Saida) {
        setFormTrigger(tipo as 'entrada' | 'saida');
        // Pequeno delay para garantir que o modal abra suavemente após o toast
        setTimeout(() => setIsFormModalOpen(true), 500);
      }

    } catch (err: any) {
      toast.dismiss(loadingToast);
      const msg = err.response?.data?.message || "Erro ao registrar ponto.";
      toast.error(msg);
    } finally {
      setIsRegisteringPonto(false);
    }
  };

  // --- Handlers de Formulário e Ajustes ---

  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    // Atualiza estado local mesclando novas respostas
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

    // Se completou saída, volta pro dashboard
    if (formTrigger === 'saida') {
      toast.success("Diária finalizada! Bom descanso.");
      navigate('/promotora/dashboard');
    }
    setFormTrigger(null);
  };

  const handleAjusteDelete = async (ajusteId: number) => {
    if (!confirm("Excluir este lançamento financeiro?")) return;
    try {
      await deleteAjuste(ajusteId);
      toast.success("Lançamento excluído.");
      fetchAjustes();
    } catch (err: any) {
      toast.error("Erro ao excluir.");
    }
  };

  // --- Lógica de Estado da UI ---

  if (!diaria) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-red-600 w-8 h-8" /></div>;

  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  const hasEntrada = !!diaria.horario_entrada;
  const hasSaida = !!diaria.horario_saida;
  const inInterval = !!diaria.horario_inicio_intervalo && !diaria.horario_fim_intervalo;

  // Validação se formulários obrigatórios foram preenchidos
  const respostasIds = new Set(diaria.respostas_formulario?.map(r => r.campo_id) || []);
  const getRequiredIds = (m: MomentoEnum) => {
    return new Set((formularios || []).flatMap(f => f.campos.filter(c => c.obrigatorio && c.momento_preenchimento?.includes(m)).map(c => c.id)));
  };
  const checkComplete = (ids: Set<number>) => [...ids].every(id => respostasIds.has(id));
  const formEntradaOk = checkComplete(getRequiredIds(MomentoEnum.ENTRADA));
  const diaConcluido = hasSaida && checkComplete(getRequiredIds(MomentoEnum.SAIDA));

  // --- Decisão do Botão Principal (Sticky Footer) ---
  let mainAction = null;

  if (!diaConcluido && isHoje) {
    if (!hasEntrada) {
      mainAction = {
        label: 'Registrar Entrada',
        icon: MapPin,
        color: 'bg-green-600 hover:bg-green-700',
        fn: () => handleBotaoPontoClick(TipoRegistroEnum.Entrada)
      };
    } else if (!hasSaida) {
      if (inInterval) {
        mainAction = {
          label: 'Voltar do Intervalo',
          icon: Play,
          color: 'bg-blue-600 hover:bg-blue-700',
          fn: () => handleBotaoPontoClick(TipoRegistroEnum.FimIntervalo)
        };
      } else {
        // Só mostra botão de saída se não estiver no meio do formulário de entrada pendente
        if (formEntradaOk) {
          mainAction = {
            label: 'Registrar Saída',
            icon: Clock,
            color: 'bg-red-600 hover:bg-red-700',
            fn: () => handleBotaoPontoClick(TipoRegistroEnum.Saida)
          };
        }
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32"> {/* Espaço extra no fundo para o botão fixo */}

      {/* --- HEADER FIXO MOBILE --- */}
      <div className="sticky top-0 z-20 bg-white border-b px-4 py-3 flex items-center gap-3 shadow-sm safe-area-top">
        <Button variant="ghost" size="icon" asChild className="-ml-2 active:bg-gray-100">
          <Link to={`/promotora/eventos/${eventoInfo.id}`}><ArrowLeft className="w-6 h-6 text-gray-700" /></Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold truncate text-gray-900 leading-tight">{eventoInfo.evento_nome}</h1>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> {formatTime(diaria.horario_inicio_previsto)} - {formatTime(diaria.horario_fim_previsto)}
          </p>
        </div>
        {diaConcluido && <div className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Concluído</div>}
      </div>

      <div className="p-4 space-y-6 max-w-lg mx-auto">

        {/* --- HERO STATUS CARD --- */}
        {!diaConcluido ? (
          isHoje ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 relative overflow-hidden">
              {/* Barra Lateral Colorida Indicativa */}
              <div className={cn("absolute top-0 left-0 w-1.5 h-full",
                hasEntrada && !inInterval ? "bg-green-500 animate-pulse" :
                  inInterval ? "bg-yellow-400" : "bg-gray-300"
              )} />

              <div className="flex justify-between items-start pl-2">
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wide mb-1">Status Atual</p>
                  <h2 className="text-2xl font-bold text-gray-900 leading-tight">
                    {hasEntrada ? (inInterval ? "Em Pausa" : "Em Trabalho") : "Aguardando Início"}
                  </h2>
                  {!formEntradaOk && hasEntrada && (
                    <p className="text-xs text-red-500 flex items-center gap-1 mt-1 font-medium"><AlertCircle className="w-3 h-3" /> Formulário pendente</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-0.5">Entrada</p>
                  <p className="font-mono text-xl font-semibold text-gray-800">{formatTime(diaria.horario_entrada)}</p>
                </div>
              </div>

              {/* Botão de Pausa (Secundário) dentro do Card */}
              {hasEntrada && !hasSaida && !inInterval && diaria.permite_intervalo && !diaria.horario_inicio_intervalo && (
                <Button
                  onClick={() => handleBotaoPontoClick(TipoRegistroEnum.InicioIntervalo)}
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full border-yellow-500 text-yellow-700 hover:bg-yellow-50 h-10 font-semibold"
                  disabled={isRegisteringPonto}
                >
                  <Pause className="w-4 h-4 mr-2" /> Iniciar Pausa
                </Button>
              )}
            </div>
          ) : (
            <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200 flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-yellow-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-yellow-800">Dia Incorreto</h3>
                <p className="text-sm text-yellow-700 leading-tight mt-1">Aguarde o dia agendado para registrar o ponto nesta diária.</p>
              </div>
            </div>
          )
        ) : (
          <div className="bg-green-50 p-5 rounded-2xl border border-green-200 text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-green-800">Diária Finalizada</h2>
            <p className="text-green-700 text-sm mt-1">Todos os registros foram salvos com sucesso.</p>
          </div>
        )}

        {/* --- QUICK ACTIONS GRID --- */}
        {/* Desabilita se o dia estiver concluído ou se não puder trabalhar ainda */}
        <div className={cn("grid grid-cols-2 gap-3", (diaConcluido || (!hasEntrada && !isHoje)) && "opacity-60 pointer-events-none")}>
          <button onClick={() => setIsUploadModalOpen(true)} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform hover:bg-gray-50">
            <div className="bg-purple-100 p-3 rounded-full"><UploadCloud className="w-6 h-6 text-purple-600" /></div>
            <span className="text-sm font-bold text-gray-700">Enviar Fotos</span>
          </button>
          <button onClick={() => { setFormTrigger('meio'); setIsFormModalOpen(true); }} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform hover:bg-gray-50">
            <div className="bg-blue-100 p-3 rounded-full"><FileText className="w-6 h-6 text-blue-600" /></div>
            <span className="text-sm font-bold text-gray-700">Formulário Extra</span>
          </button>
        </div>

        {/* --- FINANCEIRO SECTION --- */}
        <div className={cn("space-y-4", (diaConcluido || (!hasEntrada && !isHoje)) && "opacity-80 pointer-events-none")}>
          <div className="flex items-center gap-2 px-1">
            <DollarSign className="w-5 h-5 text-gray-500" />
            <h3 className="text-lg font-bold text-gray-900">Financeiro</h3>
          </div>

          <AjusteDiariaForm diaTrabalhoId={Number(diariaId)} onAjusteSubmit={fetchAjustes} />

          {/* Lista de Ajustes */}
          <div className="space-y-2.5">
            {isLoadingAjustes ? (
              <div className="text-center py-6"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
            ) : (
              <>
                {ajustes.map(ajuste => (
                  <div key={ajuste.id} className="flex justify-between items-center p-3.5 bg-white border border-gray-100 rounded-xl shadow-sm">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className={cn("w-1.5 h-10 rounded-full shrink-0", ajuste.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'bg-red-400' : 'bg-green-400')} />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 text-lg leading-none mb-0.5">R$ {Number(ajuste.valor).toFixed(2)}</p>
                        <p className="text-xs text-gray-500 truncate">{ajuste.descricao}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleAjusteDelete(ajuste.id)} className="text-gray-400 hover:text-red-500 h-8 w-8">
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {ajustes.length === 0 && <p className="text-center text-sm text-gray-400 py-2 italic">Nenhum lançamento registrado.</p>}
              </>
            )}
          </div>
        </div>
      </div>

      {/* --- STICKY MAIN ACTION BUTTON (FOOTER) --- */}
      {mainAction && !isRegisteringPonto && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 z-50 safe-area-bottom shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
          <Button
            onClick={mainAction.fn}
            className={cn("w-full h-14 text-lg font-bold text-white shadow-lg rounded-xl flex items-center justify-center gap-3 transition-transform active:scale-[0.98]", mainAction.color)}
          >
            <mainAction.icon className="w-6 h-6" /> {mainAction.label}
          </Button>
        </div>
      )}

      {/* --- MODAL DE FOTO DE ENTRADA (FULLSCREEN) --- */}
      <Dialog open={isPontoFotoModalOpen} onOpenChange={(o) => !isRegisteringPonto && setIsPontoFotoModalOpen(o)}>
        <DialogContent className="w-full h-full sm:max-w-md sm:h-auto p-0 bg-black flex flex-col justify-center border-none">

          {/* Botão Fechar */}
          <div className="absolute top-4 right-4 z-20">
            <button onClick={() => setIsPontoFotoModalOpen(false)} className="p-2 bg-black/50 backdrop-blur-md rounded-full text-white active:scale-90 transition-transform">
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-4 relative">
            {fotoPreview ? (
              <div className="relative w-full flex items-center justify-center">
                {/* Imagem de Preview */}
                <img
                  src={fotoPreview}
                  alt="Preview"
                  className="w-full rounded-xl object-contain max-h-[60vh] shadow-2xl bg-black"
                />

                {/* Botão de Refazer Foto (Sobreposto na parte inferior da imagem) */}
                <button
                  type="button"
                  onClick={() => {
                    setFotoPonto(null);
                    setFotoPreview(null);
                  }}
                  className="absolute bottom-4 flex items-center gap-2 px-4 py-2 bg-white/90 backdrop-blur-sm text-gray-900 text-sm font-bold rounded-full shadow-lg hover:bg-white active:scale-95 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refazer Foto
                </button>
              </div>
            ) : (
              /* Estado Inicial: Botão para tirar foto */
              <label className="w-full aspect-[3/4] max-w-sm bg-gray-900 rounded-2xl flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-gray-700 active:border-white transition-colors group">
                <div className="bg-gray-800 p-6 rounded-full mb-4 group-active:scale-110 transition-transform">
                  <Camera className="w-12 h-12 text-white" />
                </div>
                <span className="text-white font-bold text-lg">Tirar Foto</span>
                <span className="text-gray-400 text-sm mt-1">Necessário para confirmar entrada</span>

                {/* Input nativo de câmera */}
                <input
                  type="file"
                  accept="image/*"
                  capture="user" // Usa câmera frontal
                  className="hidden"
                  onChange={handleFotoPontoChange}
                />
              </label>
            )}
          </div>

          {/* Footer do Modal */}
          <div className="p-6 pb-safe bg-black/80 backdrop-blur-sm border-t border-white/10">
            <LoadingButton
              onClick={() => executarRegistroPonto(TipoRegistroEnum.Entrada, fotoPonto!)}
              isLoading={isRegisteringPonto}
              disabled={!fotoPonto}
              className="w-full h-14 bg-green-600 hover:bg-green-500 text-white font-bold text-lg rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirmar Entrada
            </LoadingButton>
          </div>
        </DialogContent>
      </Dialog>

      {/* --- MODAIS SECUNDÁRIOS --- */}
      {formularios && (
        <FormularioObrigatorioModal
          isOpen={isFormModalOpen}
          trigger={formTrigger}
          diariaId={Number(diariaId)}
          formularios={formularios}
          onFormSubmitSuccess={handleFormSubmitSuccess}
          onClose={() => { setIsFormModalOpen(false); setFormTrigger(null); }}
        />
      )}

      {eventoInfo && (
        <UploadFotosModal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={() => { setIsUploadModalOpen(false); toast.success("Fotos enviadas!"); }}
          eventoId={eventoInfo.id}
        />
      )}
    </div>
  );
};

export default PromotoraDiariaDetalhePage;