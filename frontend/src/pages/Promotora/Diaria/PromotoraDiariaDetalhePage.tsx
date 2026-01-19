import { useState, useEffect, type ChangeEvent, useCallback } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Serviços
import { getAjustesByDia, deleteAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { registrarPonto, type RegistroPontoResponse, type RegistrarPontoPayload } from '@/api/RegistroPonto/registroPontoService';
import { getDiariaById, type DiaTrabalhoDetalhado } from '@/api/Promotora/promotoraService'; 
import { getFormulariosPorEvento } from '@/api/Formulario/formularioService'; 

// Ícones
import {
  ArrowLeft, MapPin, 
  Pause, Play, Camera, X, Loader2, DollarSign, FileText, CheckCircle2,
  AlertCircle, RefreshCw,
  Image as ImageIcon,
  Calendar,
  Timer
} from 'lucide-react';

// Componentes Refatorados (Nativos)


// Tipos e Enums
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';
import { MomentoEnum } from '@/enum/MomentoEnum';
import { cn } from '@/lib/utils';
import AjusteDiariaForm from './components/AjusteDiariaForm';
import FormularioObrigatorioModal from './components/FormularioObrigatorioModal';
import UploadFotosModal from './components/UploadFotosModal';

// --- Tipos Locais ---
type EventoInfo = {
  id: number;
  cliente_nome: string;
  evento_nome?: string;
  evento_codigo?: string;
};

type FormTriggerContext = 'entrada' | 'saida' | 'meio' | null;

// Helpers
const getTodayISO = () => {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().split('T')[0];
};

const formatTime = (timeStr: string | null | undefined) => {
  return timeStr ? String(timeStr).substring(0, 5) : '--:--';
};

const PromotoraDiariaDetalhePage = () => {
  const { diariaId } = useParams<{ diariaId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // State Data
  const stateData = location.state as {
    diaria?: DiaTrabalhoDetalhado;
    eventoInfo?: EventoInfo;
  } | undefined;

  const [diaria, setDiaria] = useState<DiaTrabalhoDetalhado | null>(stateData?.diaria || null);
  const [formularios, setFormularios] = useState<FormularioInterface[]>([]);
  const [eventoInfo, setEventoInfo] = useState<EventoInfo | null>(stateData?.eventoInfo || null);
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  
  const [isLoadingMain, setIsLoadingMain] = useState(!stateData?.diaria);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(true);

  // UI States
  const [isRegisteringPonto, setIsRegisteringPonto] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formTrigger, setFormTrigger] = useState<FormTriggerContext>(null);

  // Camera States
  const [isPontoFotoModalOpen, setIsPontoFotoModalOpen] = useState(false);
  const [fotoPonto, setFotoPonto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  // --- Data Loading ---
  const loadFullData = useCallback(async () => {
    if (!diariaId) return;
    try {
      setIsLoadingMain(true);

      let currentDiaria = diaria;
      let currentEventoId = eventoInfo?.id;

      if (!currentDiaria) {
        const diariaResponse = await getDiariaById(Number(diariaId));
        currentDiaria = diariaResponse;
        setDiaria(currentDiaria);
        
        if (!currentEventoId && currentDiaria.alocacao?.evento) {
           const ev = currentDiaria.alocacao.evento;
           setEventoInfo({
             id: ev.id,
             cliente_nome: ev.cliente?.nome_fantasia || 'Cliente',
             evento_codigo: ev.codigo
           });
           currentEventoId = ev.id;
        }
      }

      if (formularios.length === 0 && currentEventoId) {
         try {
           const forms = await getFormulariosPorEvento(currentEventoId);
           setFormularios(forms);
         } catch (e) {
           console.warn("Sem formulários extras.", e);
         }
      }

      setIsLoadingMain(false);
    } catch (error) {
      console.error("Erro fatal:", error);
      toast.error("Erro ao carregar detalhes.");
      navigate('/promotora/dashboard');
    }
  }, [diariaId, diaria, eventoInfo, formularios.length, navigate]);

  useEffect(() => { loadFullData(); }, [loadFullData]);

  const fetchAjustes = async () => {
    if (!diariaId) return;
    try {
      setIsLoadingAjustes(true);
      const data = await getAjustesByDia(Number(diariaId));
      setAjustes(data);
    } catch (err) { console.error(err); } finally { setIsLoadingAjustes(false); }
  };

  useEffect(() => { if (diariaId) fetchAjustes(); }, [diariaId]);

  // --- Logic ---
  const getLocation = (): Promise<string> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { resolve("N/A"); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(`${pos.coords.latitude},${pos.coords.longitude}`),
        () => resolve("Erro Geo"),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  const handleBotaoPontoClick = (tipo: TipoRegistroEnum) => {
    if (tipo === TipoRegistroEnum.InicioIntervalo && diaria?.permite_intervalo === false) {
      toast.warning("Intervalo não permitido.");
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
      setFotoPonto(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const executarRegistroPonto = async (tipo: TipoRegistroEnum, arquivoFoto?: File) => {
    if (!eventoInfo?.id) return;
    setIsRegisteringPonto(true);
    const toastId = toast.loading("Registrando ponto...");

    try {
      const localizacao = await getLocation();
      const payload: RegistrarPontoPayload = {
        evento_id: eventoInfo.id,
        tipo_registro: tipo,
        localizacao: localizacao,
        foto: arquivoFoto
      };

      const response: RegistroPontoResponse = await registrarPonto(payload);
      toast.update(toastId, { render: response.mensagem || "Sucesso!", type: "success", isLoading: false, autoClose: 3000 });

      setDiaria(prev => prev ? ({ ...prev, ...response.status_diaria } as any) : null);

      if (isPontoFotoModalOpen) {
        setIsPontoFotoModalOpen(false);
        setFotoPonto(null);
        setFotoPreview(null);
      }

      // Verifica Forms
      const momento = tipo === TipoRegistroEnum.Entrada ? MomentoEnum.ENTRADA : (tipo === TipoRegistroEnum.Saida ? MomentoEnum.SAIDA : null);
      if (momento) {
        const hasForm = formularios.some(f => f.campos.some(c => c.momento_preenchimento?.includes(momento)));
        if (hasForm) {
          setFormTrigger(momento === MomentoEnum.ENTRADA ? 'entrada' : 'saida');
          setTimeout(() => setIsFormModalOpen(true), 500);
        } else if (tipo === TipoRegistroEnum.Saida) {
          navigate('/promotora/dashboard');
        }
      }
    } catch (err: any) {
      toast.update(toastId, { render: err.response?.data?.message || "Erro ao registrar.", type: "error", isLoading: false, autoClose: 3000 });
    } finally {
      setIsRegisteringPonto(false);
    }
  };

  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    setDiaria(prev => {
        if(!prev) return null;
        const current = prev.respostas_formulario || [];
        const newIds = new Set(novasRespostas.map(r => r.campo_id));
        return { 
          ...prev, 
          respostas_formulario: [
            ...current.filter((r: any) => !newIds.has(r.campo_id)), 
            ...novasRespostas
          ] as any 
        };
    });
    setIsFormModalOpen(false);
    if (formTrigger === 'saida') {
        toast.success("Job finalizado!");
        navigate('/promotora/dashboard');
    }
    setFormTrigger(null);
  };

  const handleAjusteDelete = async (id: number) => {
    if(!confirm("Excluir este item?")) return;
    await deleteAjuste(id);
    fetchAjustes();
  };

  // --- VARS E ESTADOS DERIVADOS ---
  if (isLoadingMain || !diaria || !eventoInfo) return (
    <div className="h-screen flex flex-col items-center justify-center bg-gray-50 space-y-4">
        <Loader2 className="animate-spin text-[#e30613] w-12 h-12"/>
        <p className="text-gray-500 font-medium animate-pulse">Carregando job...</p>
    </div>
  );

  const isHoje = diaria.data_trabalho.startsWith(getTodayISO());
  const hasEntrada = !!diaria.horario_entrada;
  const hasSaida = !!diaria.horario_saida;
  const inInterval = !!diaria.horario_inicio_intervalo && !diaria.horario_fim_intervalo;

  const respostasIds = new Set(diaria.respostas_formulario?.map(r => r.campo_id) || []);
  const getRequired = (m: MomentoEnum) => new Set((formularios || []).flatMap(f => f.campos.filter(c => c.obrigatorio && c.momento_preenchimento?.includes(m)).map(c => c.id)));
  
  const formEntradaOk = [...getRequired(MomentoEnum.ENTRADA)].every(id => respostasIds.has(id));
  const diaConcluido = hasSaida && [...getRequired(MomentoEnum.SAIDA)].every(id => respostasIds.has(id));

  // Configuração do Botão Principal
  let mainBtn = null;
  if (!diaConcluido && isHoje) {
    if (!hasEntrada) mainBtn = { label: 'Iniciar Trabalho', icon: MapPin, color: 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200', fn: () => handleBotaoPontoClick(TipoRegistroEnum.Entrada) };
    else if (!hasSaida) {
      if (inInterval) mainBtn = { label: 'Voltar do Intervalo', icon: Play, color: 'bg-blue-600 hover:bg-blue-700 shadow-blue-200', fn: () => handleBotaoPontoClick(TipoRegistroEnum.FimIntervalo) };
      else if (formEntradaOk) mainBtn = { label: 'Finalizar Dia', icon: CheckCircle2, color: 'bg-[#e30613] hover:bg-[#c40510] shadow-red-200', fn: () => handleBotaoPontoClick(TipoRegistroEnum.Saida) };
      else mainBtn = { label: 'Preencher Check-in', icon: FileText, color: 'bg-amber-500 hover:bg-amber-600 shadow-amber-200', fn: () => { setFormTrigger('entrada'); setIsFormModalOpen(true); } };
    }
  }

  // Cor do Status Card
  const statusColor = diaConcluido ? 'border-l-gray-400' : (hasEntrada && !inInterval ? 'border-l-emerald-500' : (inInterval ? 'border-l-yellow-400' : 'border-l-gray-300'));

  return (
    <div className="min-h-screen bg-gray-50 pb-40 font-sans text-gray-900">
      
      {/* HEADER FIXO */}
      <div className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-[0_2px_10px_-5px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-3 min-w-0">
            <Link to="/promotora/dashboard" className="p-2 -ml-2 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
            </Link>
            <div className="min-w-0">
            <h1 className="text-base font-bold truncate text-gray-900 leading-tight">{eventoInfo.cliente_nome}</h1>
            <p className="text-xs text-gray-500 truncate flex items-center gap-1">
                {eventoInfo.evento_nome || 'Evento'} • {new Date(diaria.data_trabalho).toLocaleDateString('pt-BR')}
            </p>
            </div>
        </div>
        {diaConcluido && (
            <div className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-full flex items-center gap-1 border border-gray-200">
                <CheckCircle2 className="w-3 h-3"/> Concluído
            </div>
        )}
      </div>

      <div className="p-4 space-y-6 max-w-lg mx-auto">
        
        {/* HERO STATUS CARD */}
        {!diaConcluido ? (
          isHoje ? (
            <div className={cn("bg-white rounded-3xl shadow-sm border border-gray-100 p-6 relative overflow-hidden", statusColor, "border-l-[6px]")}>
              
              {/* Status Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {hasEntrada && !inInterval && <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
                    {inInterval && <div className="w-2 h-2 rounded-full bg-yellow-500" />}
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Status Atual</p>
                  </div>
                  <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
                    {hasEntrada ? (inInterval ? "Em Pausa" : "Em Trabalho") : "Aguardando Início"}
                  </h2>
                  {!formEntradaOk && hasEntrada && (
                    <button onClick={() => { setFormTrigger('entrada'); setIsFormModalOpen(true); }} className="text-xs text-[#e30613] flex items-center gap-1 mt-2 font-bold underline decoration-red-200 underline-offset-2">
                      <AlertCircle className="w-3 h-3" /> Completar Check-in
                    </button>
                  )}
                </div>
                {/* Horário Previsto */}
                <div className="bg-gray-50 px-3 py-2 rounded-xl text-right">
                    <p className="text-[10px] text-gray-400 uppercase font-bold mb-0.5">Escala</p>
                    <p className="text-sm font-bold text-gray-700">{formatTime(diaria.horario_inicio_previsto)} - {formatTime(diaria.horario_fim_previsto)}</p>
                </div>
              </div>

              {/* Timeline Horizontal */}
              <div className="relative pt-2 pb-1">
                 <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-100 -translate-y-1/2 rounded-full" />
                 <div className="flex justify-between relative z-10">
                    {/* Entrada */}
                    <div className="flex flex-col items-center">
                        <div className={cn("w-3 h-3 rounded-full border-2 bg-white mb-2 transition-colors", hasEntrada ? "border-emerald-500 bg-emerald-500" : "border-gray-300")} />
                        <span className={cn("text-xs font-bold", hasEntrada ? "text-emerald-700" : "text-gray-300")}>
                            {hasEntrada ? formatTime(diaria.horario_entrada) : '--:--'}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium">Entrada</span>
                    </div>
                    
                    {/* Intervalo (Se permitir) */}
                    {diaria.permite_intervalo && (
                        <div className="flex flex-col items-center">
                            <div className={cn("w-3 h-3 rounded-full border-2 bg-white mb-2 transition-colors", inInterval ? "border-yellow-500 bg-yellow-500" : "border-gray-300")} />
                            <span className="text-xs font-bold text-gray-300">
                                <Timer className={cn("w-3.5 h-3.5", inInterval && "text-yellow-500")} />
                            </span>
                        </div>
                    )}

                    {/* Saída */}
                    <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full border-2 border-gray-300 bg-white mb-2" />
                        <span className="text-xs font-bold text-gray-300">--:--</span>
                        <span className="text-[10px] text-gray-400 font-medium">Saída</span>
                    </div>
                 </div>
              </div>

              {/* Botão de Pausa (Secundário) */}
              {hasEntrada && !hasSaida && !inInterval && diaria.permite_intervalo && !diaria.horario_inicio_intervalo && formEntradaOk && (
                <button 
                  onClick={() => handleBotaoPontoClick(TipoRegistroEnum.InicioIntervalo)}
                  disabled={isRegisteringPonto}
                  className="mt-6 w-full h-11 bg-yellow-50 text-yellow-700 hover:bg-yellow-100 border border-yellow-200 rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <Pause className="w-4 h-4 fill-yellow-700" /> Iniciar Intervalo
                </button>
              )}
            </div>
          ) : (
            <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center shrink-0 text-amber-600">
                 <Calendar className="w-6 h-6" />
              </div>
              <div>
                  <h3 className="font-bold text-amber-900 text-lg">Dia Incorreto</h3>
                  <p className="text-sm text-amber-700/80 leading-snug mt-1">Este job está agendado para <strong>{new Date(diaria.data_trabalho).toLocaleDateString('pt-BR')}</strong>.</p>
              </div>
            </div>
          )
        ) : (
          <div className="bg-gray-100 p-6 rounded-3xl border border-gray-200 text-center opacity-80">
            <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm text-gray-400">
                <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-gray-600">Jornada Finalizada</h2>
            <div className="flex justify-center gap-4 mt-3 text-sm text-gray-500 font-mono">
                <span>E: {formatTime(diaria.horario_entrada)}</span>
                <span>S: {formatTime(diaria.horario_saida)}</span>
            </div>
          </div>
        )}

        {/* QUICK ACTIONS GRID */}
        <div className={cn("grid grid-cols-2 gap-4", (diaConcluido || (!hasEntrada && !isHoje)) && "opacity-70 pointer-events-none grayscale-[0.5]")}>
          
          <button 
            onClick={() => setIsUploadModalOpen(true)} 
            className="group bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex flex-col items-center justify-center gap-3 active:scale-[0.98] transition-all hover:border-purple-200 hover:shadow-purple-100"
          >
            <div className="bg-purple-50 p-3.5 rounded-2xl group-hover:bg-purple-100 transition-colors">
              <ImageIcon className="w-7 h-7 text-purple-600" />
            </div>
            <div className="text-center">
                <span className="block text-sm font-extrabold text-gray-800">Galeria</span>
                <span className="text-[10px] text-gray-400 font-medium">Ver ou enviar fotos</span>
            </div>
          </button>

          <button 
            onClick={() => { 
                if(formularios.length) { setFormTrigger('meio'); setIsFormModalOpen(true); } 
                else { toast.info("Sem formulários extras."); } 
            }} 
            className="group bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex flex-col items-center justify-center gap-3 active:scale-[0.98] transition-all hover:border-blue-200 hover:shadow-blue-100"
          >
            <div className="bg-blue-50 p-3.5 rounded-2xl group-hover:bg-blue-100 transition-colors">
              <FileText className="w-7 h-7 text-blue-600" />
            </div>
            <div className="text-center">
                <span className="block text-sm font-extrabold text-gray-800">Formulários</span>
                <span className="text-[10px] text-gray-400 font-medium">Extras e relatórios</span>
            </div>
          </button>
        </div>

        {/* FINANCEIRO SECTION */}
        <div className={cn("space-y-4", (diaConcluido || (!hasEntrada && !isHoje)) && "opacity-80 pointer-events-none")}>
          <div className="flex items-center justify-between px-2">
             <div className="flex items-center gap-2">
                <div className="bg-emerald-100 p-1.5 rounded-lg text-emerald-700">
                    <DollarSign className="w-4 h-4" />
                </div>
                <h3 className="text-base font-extrabold text-gray-900">Financeiro</h3>
             </div>
             {ajustes.length > 0 && <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md">{ajustes.length} lançamentos</span>}
          </div>

          <AjusteDiariaForm diaTrabalhoId={Number(diariaId)} onAjusteSubmit={fetchAjustes} />
          
          <div className="space-y-3">
            {isLoadingAjustes ? <div className="text-center py-4"><Loader2 className="w-5 h-5 animate-spin mx-auto text-gray-300"/></div> : 
              ajustes.map(aj => (
                <div key={aj.id} className="flex justify-between items-center p-4 bg-white border border-gray-100 rounded-2xl shadow-sm">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className={cn("w-1.5 h-10 rounded-full shrink-0", aj.tipo === AjusteDiariaTipoEnum.DESCONTO ? 'bg-rose-400' : 'bg-emerald-400')} />
                    <div className="min-w-0">
                      <p className="font-extrabold text-gray-900 text-base leading-none mb-1">R$ {Number(aj.valor).toFixed(2)}</p>
                      <p className="text-xs text-gray-500 truncate font-medium">{aj.descricao}</p>
                    </div>
                  </div>
                  <button onClick={() => handleAjusteDelete(aj.id)} className="text-gray-300 hover:text-rose-500 p-2 transition-colors">
                      <X className="w-5 h-5" />
                  </button>
                </div>
              ))
            }
            {ajustes.length === 0 && (
                <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-2xl">
                    <p className="text-xs text-gray-400 font-medium">Nenhum reembolso ou desconto lançado.</p>
                </div>
            )}
          </div>
        </div>
      </div>

      {/* STICKY FOOTER ACTION */}
      {mainBtn && !isRegisteringPonto && (
        <div className="fixed bottom-0 left-0 right-0 p-5 bg-white border-t border-gray-100 z-40 pb-safe shadow-[0_-8px_30px_rgba(0,0,0,0.04)]">
          <button 
            onClick={mainBtn.fn} 
            className={cn(
                "w-full h-16 text-lg font-bold text-white rounded-2xl flex items-center justify-center gap-3 active:scale-[0.97] transition-all shadow-lg", 
                mainBtn.color
            )}
          >
            <mainBtn.icon className="w-6 h-6" /> {mainBtn.label}
          </button>
        </div>
      )}

      {/* --- MODAL DE CÂMERA (Nativo Overlay) --- */}
      {isPontoFotoModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col animate-in fade-in duration-300">
          <button onClick={() => !isRegisteringPonto && setIsPontoFotoModalOpen(false)} className="absolute top-6 right-6 z-20 p-3 bg-black/40 backdrop-blur-md rounded-full text-white active:scale-90">
            <X className="w-6 h-6"/>
          </button>
          
          <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
            {fotoPreview ? (
              <div className="relative w-full flex flex-col items-center animate-in zoom-in-95">
                <img src={fotoPreview} alt="Preview" className="w-full rounded-3xl object-contain max-h-[60vh] bg-black shadow-2xl mb-8 border border-white/10" />
                <button onClick={() => { setFotoPonto(null); setFotoPreview(null); }} className="flex items-center gap-2 px-6 py-4 bg-white/10 backdrop-blur-md border border-white/20 text-white font-bold rounded-full shadow-lg active:scale-95 transition-transform">
                  <RefreshCw className="w-5 h-5" /> Tentar Novamente
                </button>
              </div>
            ) : (
              <div className="w-full max-w-sm flex flex-col items-center gap-6 animate-in slide-in-from-bottom-10">
                  <label className="w-full aspect-[3/4] bg-gray-900 rounded-[2rem] flex flex-col items-center justify-center border-2 border-dashed border-gray-700 active:border-emerald-500 active:bg-gray-800 transition-all cursor-pointer group relative overflow-hidden">
                    <div className="bg-gray-800 p-8 rounded-full mb-6 group-hover:scale-110 transition-transform shadow-2xl">
                        <Camera className="w-16 h-16 text-emerald-400" />
                    </div>
                    <span className="text-white font-bold text-2xl tracking-tight">Tirar Selfie</span>
                    <span className="text-gray-400 text-sm mt-2 font-medium">Toque aqui para abrir a câmera</span>
                    <input type="file" accept="image/*" capture="user" className="hidden" onChange={handleFotoPontoChange} />
                  </label>
                  <p className="text-gray-500 text-xs text-center max-w-[200px]">Sua localização será registrada automaticamente junto com a foto.</p>
              </div>
            )}
          </div>

          <div className="p-6 bg-black/90 border-t border-white/10 pb-8 backdrop-blur-lg">
            <button 
              onClick={() => executarRegistroPonto(TipoRegistroEnum.Entrada, fotoPonto!)}
              disabled={!fotoPonto || isRegisteringPonto}
              className="w-full h-16 bg-emerald-500 hover:bg-emerald-600 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold text-xl rounded-2xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-lg shadow-emerald-900/20"
            >
              {isRegisteringPonto ? <Loader2 className="animate-spin w-8 h-8"/> : "Confirmar Entrada"}
            </button>
          </div>
        </div>
      )}

      {/* --- MODAIS DE SUPORTE --- */}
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
          onSuccess={() => setIsUploadModalOpen(false)}
          eventoId={eventoInfo.id}
        />
      )}
    </div>
  );
};

export default PromotoraDiariaDetalhePage;