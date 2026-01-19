import { useState, useEffect, type ChangeEvent, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Serviços e APIs
import { getAjustesByDia, deleteAjuste } from '@/api/AjusteDiaria/AjusteDiariaService';
import { registrarPonto, type RegistroPontoResponse, type RegistrarPontoPayload } from '@/api/RegistroPonto/registroPontoService';
import { getDiariaById, getFotosEvento, type DiaTrabalhoDetalhado, type FotoEventoResponse } from '@/api/Promotora/promotoraService'; 
import { getFormulariosPorEvento } from '@/api/Formulario/formularioService'; 

// Ícones
import {
  MapPin, Camera, Image as ImageIcon, Plus, 
  Trash2, Send, CheckCircle, Receipt, DollarSign, Loader2, Play,
  Info, X, ChevronRight, History, Pause,
  ChevronLeft,
  AlertTriangle
} from 'lucide-react';

// Componentes


// Tipos
import { AjusteDiariaTipoEnum } from '@/enum/AjusteDiariaTipoEnum';
import type { AjusteDiariaInterface } from '@/types/AjusteDiaria/AjusteDiariaInterface';
import type { FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { TipoRegistroEnum } from '@/enum/TipoRegistroEnum';
import type { RespostaFormularioInterface } from '@/types/Formulario/RespostaFormularioInterface';
import { MomentoEnum } from '@/enum/MomentoEnum';
import { cn } from '@/lib/utils';
import FormularioObrigatorioModal from './components/FormularioObrigatorioModal';
import UploadFotosModal from './components/UploadFotosModal';
import AjusteDiariaForm from './components/AjusteDiariaForm';


const formatTime = (isoString: string | null | undefined) => {
  if (!isoString) return '--:--';
  try {
    const date = new Date(isoString);
    // Verifica se a data é válida
    if (isNaN(date.getTime())) return '--:--';
    
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      // timeZone: 'America/Sao_Paulo' // Descomente se quiser forçar fuso Brasil
    });
  } catch (error) {
    return '--:--';
  }
};

const formatMoney = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const PromotoraDiariaDetalhePage = () => {
  const { diariaId } = useParams<{ diariaId: string }>();
  const navigate = useNavigate();
  
  // --- ESTADOS DE DADOS ---
  const [diaria, setDiaria] = useState<DiaTrabalhoDetalhado | null>(null);
  const [ajustes, setAjustes] = useState<AjusteDiariaInterface[]>([]);
  const [formularios, setFormularios] = useState<FormularioInterface[]>([]);
  const [fotosPreview, setFotosPreview] = useState<FotoEventoResponse[]>([]); // Estado para as fotos
  
  // --- ESTADOS DE UI/LOADING ---
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAjustes, setIsLoadingAjustes] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // --- ESTADOS DE CONTEXTO ---
  const [gpsLocation, setGpsLocation] = useState<string | null>(null);
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [fotoPonto, setFotoPonto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  // --- MODAIS ---
  const [showAjusteModal, setShowAjusteModal] = useState(false);
  const [showGaleriaModal, setShowGaleriaModal] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [formTrigger, setFormTrigger] = useState<'entrada' | 'saida' | 'meio' | null>(null);

  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // --- CARREGAMENTO ---

  const fetchAjustes = useCallback(async () => {
    if (!diariaId) return;
    try {
      setIsLoadingAjustes(true);
      const data = await getAjustesByDia(Number(diariaId));
      setAjustes(data);
    } catch (error) {
      console.error("Erro ajustes:", error);
    } finally {
      setIsLoadingAjustes(false);
    }
  }, [diariaId]);

  // Função para buscar fotos (chamada ao carregar e ao fechar modal de galeria)
  const fetchFotos = useCallback(async (eventoId: number) => {
    try {
        const fotos = await getFotosEvento(eventoId);
        setFotosPreview(fotos || []);
    } catch (error) {
        console.error("Erro ao carregar fotos:", error);
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!diariaId) return;
    try {
      const diariaData = await getDiariaById(Number(diariaId));
      setDiaria(diariaData);
      await fetchAjustes();

      if (diariaData.alocacao?.evento?.id) {
        const eventoId = diariaData.alocacao.evento.id;
        // Carrega formulários
        const formsData = await getFormulariosPorEvento(eventoId);
        setFormularios(formsData || []);
        // Carrega fotos para preview
        await fetchFotos(eventoId);
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar dados.");
    } finally {
      setIsLoading(false);
    }
  }, [diariaId, fetchAjustes, fetchFotos]);

  useEffect(() => { loadData(); }, [loadData]);

  // --- GPS AUTOMÁTICO ---
  const handleCaptureLocation = useCallback(() => {
    if (gpsLocation || isGpsLoading) return;
    setIsGpsLoading(true);
    
    if (!navigator.geolocation) {
      toast.error("Sem suporte a GPS.");
      setIsGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLocation(`${pos.coords.latitude},${pos.coords.longitude}`);
        setIsGpsLoading(false);
      },
      (err) => {
        console.error("Erro GPS:", err);
        setIsGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, [gpsLocation, isGpsLoading]);

  useEffect(() => {
    if (diaria && !diaria.horario_entrada && !gpsLocation) {
      handleCaptureLocation();
    }
  }, [diaria, gpsLocation, handleCaptureLocation]);

  // --- HANDLERS ---
  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFotoPonto(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleRegistroPonto = async (tipo: TipoRegistroEnum) => {
    if (!diaria?.alocacao?.evento?.id) return;

    if (tipo === TipoRegistroEnum.Entrada) {
      if (!fotoPonto) return toast.warning("Selfie obrigatória.");
      if (!gpsLocation) {
        handleCaptureLocation();
        return toast.warning("Aguardando localização...");
      }
    }

    setIsProcessing(true);
    const toastId = toast.loading("Processando...");

    try {
      let loc = gpsLocation;
      if (!loc) {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (p) => { loc = `${p.coords.latitude},${p.coords.longitude}`; resolve(); },
            () => resolve()
          );
        });
      }

      const payload: RegistrarPontoPayload = {
        evento_id: diaria.alocacao.evento.id,
        tipo_registro: tipo,
        localizacao: loc || "0,0",
        foto: fotoPonto || undefined
      };

      const response: RegistroPontoResponse = await registrarPonto(payload);
      setDiaria(prev => prev ? ({ ...prev, ...response.status_diaria } as any) : null);
      
      toast.update(toastId, { render: "Sucesso!", type: "success", isLoading: false, autoClose: 2000 });
      setFotoPonto(null);
      setGpsLocation(null); 
      
      const momento = tipo === TipoRegistroEnum.Entrada ? MomentoEnum.ENTRADA : (tipo === TipoRegistroEnum.Saida ? MomentoEnum.SAIDA : null);
      if (momento) {
        const hasForm = formularios.some(f => f.campos.some(c => c.momento_preenchimento?.includes(momento)));
        if (hasForm) {
          setTimeout(() => {
            setFormTrigger(momento === MomentoEnum.ENTRADA ? 'entrada' : 'saida');
            setShowFormModal(true);
          }, 800);
        } else if (tipo === TipoRegistroEnum.Saida) {
          navigate('/promotora/dashboard');
        }
      }

    } catch (err: any) {
      toast.update(toastId, { render: err.response?.data?.message || "Erro.", type: "error", isLoading: false, autoClose: 3000 });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFormSubmitSuccess = (novasRespostas: RespostaFormularioInterface[]) => {
    setDiaria(prev => {
      if(!prev) return null;
      const current = prev.respostas_formulario || [];
      const newIds = new Set(novasRespostas.map(r => r.campo_id));
      return { 
        ...prev, 
        respostas_formulario: [...current.filter((r: any) => !newIds.has(r.campo_id)), ...novasRespostas] as any 
      };
    });
    setShowFormModal(false);
    if (formTrigger === 'saida') {
        toast.success("Finalizado!");
        navigate('/promotora/dashboard');
    }
    setFormTrigger(null);
  };

  // 1. Abre o modal
  const handleRequestDelete = (id: number) => {
    setItemToDelete(id);
  };

  // 2. Confirma a exclusão
  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAjuste(itemToDelete);
      toast.success("Item removido.");
      await fetchAjustes();
      setItemToDelete(null); // Fecha modal
    } catch (error) {
      toast.error("Erro ao remover.");
    } finally {
      setIsDeleting(false);
    }
  };

  // --- RENDER ---

  if (isLoading || !diaria) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#e30613] animate-spin mb-4" />
        <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Carregando...</p>
      </div>
    );
  }

  const hasEntrada = !!diaria.horario_entrada;
  const hasSaida = !!diaria.horario_saida;
  const inInterval = !!diaria.horario_inicio_intervalo && !diaria.horario_fim_intervalo;
  
  const respostasIds = new Set(diaria.respostas_formulario?.map(r => r.campo_id) || []);
  const getRequired = (m: MomentoEnum) => new Set((formularios || []).flatMap(f => f.campos.filter(c => c.obrigatorio && c.momento_preenchimento?.includes(m)).map(c => c.id)));
  const formEntradaOk = [...getRequired(MomentoEnum.ENTRADA)].every(id => respostasIds.has(id));
  const diaConcluido = hasSaida && [...getRequired(MomentoEnum.SAIDA)].every(id => respostasIds.has(id));

  // CORES DA MARCA
  const RED_BG = "bg-[#e30613]";
  const RED_TEXT = "text-[#e30613]";
  //const RED_BORDER = "border-[#e30613]";
  const RED_SHADOW = "shadow-[#e30613]/20";

  let ViewContent;

  // VIEW 1: CHECK-IN (Entrada)
  if (!hasEntrada && !diaConcluido) {
    ViewContent = (
      <main className="flex-1 px-5 pt-8 pb-10 flex flex-col justify-center animate-in slide-in-from-bottom-8 duration-500">
        <div className="text-center mb-8">
          <h3 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Check-in</h3>
          <p className="text-gray-500 text-sm font-medium">Registre sua entrada no evento.</p>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-gray-200/50 border border-gray-100 flex flex-col items-center space-y-6">
          <label className={cn(
            "w-full aspect-square max-w-[240px] bg-gray-50 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden group active:bg-gray-100 transition-all cursor-pointer",
            fotoPonto ? "border-green-500 bg-green-50" : "border-gray-300"
          )}>
            {fotoPreview ? (
              <img src={fotoPreview} className="absolute inset-0 w-full h-full object-cover" alt="Selfie" />
            ) : (
              <>
                <div className="bg-red-50 p-4 rounded-2xl mb-3 group-hover:scale-110 transition-transform">
                  <Camera size={32} className={RED_TEXT} />
                </div>
                <span className={cn("text-xs font-bold text-center px-6", RED_TEXT)}>Tirar Selfie</span>
              </>
            )}
            <input type="file" accept="image/*" capture="user" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handlePhotoChange} />
          </label>

          <div className="w-full space-y-4">
            <button 
              onClick={handleCaptureLocation}
              disabled={isProcessing || isGpsLoading || !!gpsLocation}
              className={cn(
                "w-full h-14 flex items-center justify-center gap-3 rounded-xl font-bold text-sm transition-all border",
                gpsLocation 
                  ? "bg-green-50 text-green-700 border-green-200 cursor-default" 
                  : isGpsLoading 
                    ? "bg-gray-50 text-gray-500 border-gray-200 cursor-wait"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 active:scale-95"
              )}
            >
              {isGpsLoading ? <Loader2 size={20} className="animate-spin text-gray-400" /> : <MapPin size={20} className={gpsLocation ? "text-green-600" : "text-gray-400"} />}
              <span>{gpsLocation ? 'Localização Confirmada' : isGpsLoading ? 'Buscando localização...' : 'Tentar Localização'}</span>
            </button>
          </div>

          <button 
            disabled={!gpsLocation || !fotoPonto || isProcessing}
            onClick={() => handleRegistroPonto(TipoRegistroEnum.Entrada)}
            className={cn(
              "w-full text-white font-black py-5 rounded-2xl shadow-xl disabled:opacity-50 disabled:shadow-none active:scale-95 transition-all text-lg tracking-wide flex items-center justify-center gap-2",
              RED_BG, RED_SHADOW
            )}
          >
            {isProcessing ? <Loader2 className="animate-spin" /> : 'Registrar Entrada'}
          </button>
        </div>
      </main>
    );
  }
  
  // VIEW 2: DASHBOARD (Trabalhando)
  else if (!diaConcluido) {
    ViewContent = (
      <main className="flex-1 px-5 pt-6 pb-32 space-y-6 animate-in fade-in duration-500">
        
        {/* Top Status */}
        <div className="flex justify-between items-end">
          <div className='flex'>
            <button onClick={() => navigate('/promotora/dashboard')} className="p-2 -ml-2 text-gray-500 active:bg-gray-100 rounded-full transition-colors">
              <ChevronLeft size={24} />
            </button>
            <div>
              <h3 className="text-2xl font-black text-gray-900 leading-tight">Painel</h3>
              <p className="text-gray-400 text-xs font-medium mt-1">Gestão da diária</p>
            </div>
          </div>
          <div className="text-right">
             <span className={cn("text-2xl font-black tracking-tighter", RED_TEXT)}>{formatTime(diaria.horario_entrada)}</span>
             <p className="text-[10px] text-gray-400 font-bold uppercase">Entrada</p>
          </div>
        </div>

        {!formEntradaOk && (
          <div 
            onClick={() => { setFormTrigger('entrada'); setShowFormModal(true); }}
            className="bg-amber-50 border border-amber-100 p-4 rounded-2xl flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          >
             <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 text-amber-600 rounded-xl"><History size={20}/></div>
                <div>
                  <p className="text-sm font-bold text-amber-900">Check-in Pendente</p>
                  <p className="text-xs text-amber-700">Preencha o formulário.</p>
                </div>
             </div>
             <ChevronRight className="text-amber-300" />
          </div>
        )}

        {/* --- GALERIA GRID SECTION --- */}
        <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h4 className={cn("font-black text-sm uppercase tracking-wider flex items-center gap-2", RED_TEXT)}>
              <ImageIcon size={16}/> Galeria
            </h4>
            <button onClick={() => setShowGaleriaModal(true)} className="bg-red-50 text-[#e30613] p-2 rounded-xl active:scale-90 transition-transform">
              <Plus size={20} />
            </button>
          </div>
          
          <div className="grid grid-cols-3 gap-2">
             {/* Botão de Câmera (Sempre primeiro) */}
             <div onClick={() => setShowGaleriaModal(true)} className="aspect-square bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-300 cursor-pointer active:bg-gray-100 hover:border-[#e30613]/30 hover:text-[#e30613] transition-colors">
                <Camera size={20} />
                <span className="text-[10px] font-bold mt-1 uppercase">Add</span>
             </div>
             
             {/* Foto 1 (Se existir) */}
             {fotosPreview[0] && (
               <div onClick={() => setShowGaleriaModal(true)} className="aspect-square bg-gray-100 rounded-2xl overflow-hidden cursor-pointer relative shadow-sm">
                  <img src={fotosPreview[0].url_foto} alt="Foto 1" className="w-full h-full object-cover" />
               </div>
             )}

             {/* Foto 2 (Se existir, com contador se tiver mais) */}
             {fotosPreview[1] && (
               <div onClick={() => setShowGaleriaModal(true)} className="aspect-square bg-gray-100 rounded-2xl overflow-hidden cursor-pointer relative shadow-sm">
                  <img src={fotosPreview[1].url_foto} alt="Foto 2" className="w-full h-full object-cover" />
                  {fotosPreview.length > 2 && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <span className="text-white font-black text-sm">+{fotosPreview.length - 2}</span>
                    </div>
                  )}
               </div>
             )}
          </div>
        </section>

        {/* Financeiro Section */}
        <section className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-5">
            <h4 className="font-black text-gray-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <DollarSign size={16} className="text-emerald-500"/> Financeiro
            </h4>
            <button onClick={() => setShowAjusteModal(true)} className="bg-gray-100 text-gray-600 p-2 rounded-xl active:scale-90 transition-transform">
              <Plus size={20} />
            </button>
          </div>

          <div className="space-y-3">
            {isLoadingAjustes ? (
              <div className="py-4 text-center"><Loader2 className="animate-spin mx-auto text-gray-300"/></div>
            ) : ajustes.length > 0 ? (
              ajustes.map(aj => (
                <div key={aj.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className={cn("p-2.5 rounded-xl shrink-0", aj.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600')}>
                      {aj.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? <Receipt size={18} /> : <History size={18} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-gray-700 uppercase tracking-tight line-clamp-1">{aj.descricao}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">{aj.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? 'Reembolso' : 'Desconto'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pl-2">
                     <span className={cn("font-black text-sm whitespace-nowrap", aj.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? 'text-emerald-600' : 'text-rose-600')}>
                      {aj.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA ? '+' : '-'} {formatMoney(Number(aj.valor))}
                     </span>
                     <button onClick={() => handleRequestDelete(aj.id)} className="text-gray-300 hover:text-red-500 p-1 active:bg-red-50 rounded-full transition-colors">
                        <Trash2 size={16}/>
                     </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center border-2 border-dashed border-gray-100 rounded-2xl">
                <p className="text-[10px] font-bold text-gray-300 uppercase">Sem lançamentos</p>
              </div>
            )}
          </div>
        </section>

        {/* Formulário Extra */}
        <button 
          onClick={() => { 
              if(formularios.length) { setFormTrigger('meio'); setShowFormModal(true); } 
              else { toast.info("Sem formulários extras."); } 
          }}
          className="w-full bg-gray-900 p-6 rounded-[2rem] shadow-xl text-white flex items-center justify-between active:scale-[0.98] transition-all"
        >
          <div className="flex items-center">
            <div className="bg-white/10 p-3 rounded-2xl mr-4">
              <Send size={20} className="text-gray-300" />
            </div>
            <div className="text-left">
              <h4 className="font-black text-sm uppercase tracking-wider">Formulário Extra</h4>
              <p className="text-white/40 text-[10px] font-bold uppercase">Relatório parcial</p>
            </div>
          </div>
          <ChevronRight size={24} className="text-white/20" />
        </button>

        {/* Ações Fixas (Bottom) */}
        <div className="space-y-3 pt-4">
           {hasEntrada && !hasSaida && !inInterval && diaria.permite_intervalo && !diaria.horario_inicio_intervalo && formEntradaOk && (
              <button 
                onClick={() => handleRegistroPonto(TipoRegistroEnum.InicioIntervalo)}
                className="w-full h-14 bg-yellow-50 text-yellow-700 font-bold rounded-2xl border border-yellow-200 flex items-center justify-center gap-2 active:scale-95 transition-all text-sm uppercase tracking-widest"
              >
                <Pause size={18} className="fill-yellow-700" /> Iniciar Pausa
              </button>
           )}
           
           {inInterval && (
              <button 
                onClick={() => handleRegistroPonto(TipoRegistroEnum.FimIntervalo)}
                className={cn("w-full h-14 text-white font-bold rounded-2xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all text-lg uppercase tracking-widest", RED_BG, RED_SHADOW)}
              >
                <Play size={18} className="fill-white" /> Voltar ao Trabalho
              </button>
           )}

           {!inInterval && (
             <button 
               onClick={() => {
                  if(!formEntradaOk) return toast.warning("Check-in pendente.");
                  if(formularios.some(f => f.campos.some(c => c.momento_preenchimento?.includes(MomentoEnum.SAIDA)))) {
                      setFormTrigger('saida'); setShowFormModal(true);
                  } else {
                      handleRegistroPonto(TipoRegistroEnum.Saida);
                  }
               }}
               className={cn(
                  "w-full h-16 text-white font-black text-lg rounded-2xl shadow-lg mt-4 active:scale-95 transition-all uppercase tracking-widest",
                  formEntradaOk ? `${RED_BG} ${RED_SHADOW}` : "bg-gray-300 cursor-not-allowed shadow-none"
               )}
             >
               Finalizar Diária
             </button>
           )}
        </div>
      </main>
    );
  }

  // VIEW 3: COMPLETED
  else {
    ViewContent = (
      <main className="flex-1 flex flex-col items-center justify-center py-10 text-center animate-in zoom-in duration-500 px-6">
        <div className="relative mb-10">
          <div className="w-32 h-32 bg-green-100 text-green-600 rounded-full flex items-center justify-center shadow-lg shadow-green-50">
            <CheckCircle size={64} />
          </div>
        </div>
        <h3 className="text-3xl font-black text-gray-900 mb-4 tracking-tight">Trabalho Concluído!</h3>
        <p className="text-gray-500 mb-8 font-medium max-w-xs mx-auto">
          Obrigada, sua diária foi processada.
        </p>
        
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 w-full max-w-sm mb-10">
           <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
              <div className="text-left">
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Entrada</p>
                  <p className="text-xl font-black text-gray-800">{formatTime(diaria.horario_entrada)}</p>
              </div>
              <div className="h-8 w-px bg-gray-100"></div>
              <div className="text-right">
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Saída</p>
                  <p className="text-xl font-black text-gray-800">{formatTime(diaria.horario_saida)}</p>
              </div>
           </div>
           <div className="text-center">
              <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Total</p>
              <p className={cn("text-3xl font-black", RED_TEXT)}>{diaria.horas_trabalhadas || 0}h</p>
           </div>
        </div>

        <button 
          onClick={() => navigate('/promotora/dashboard')}
          className="w-full max-w-xs bg-gray-900 text-white font-bold py-4 rounded-2xl shadow-xl active:scale-95 transition-all uppercase tracking-widest"
        >
          Voltar ao Início
        </button>
      </main>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 pb-safe font-sans text-gray-900">
      
      {(!hasEntrada || diaConcluido) && (
        <header className="bg-white border-b border-gray-200 p-4 sticky top-0 z-30 flex items-center justify-between shadow-sm">
          <div className="flex items-center">
            <button onClick={() => navigate('/promotora/dashboard')} className="p-2 -ml-2 text-gray-500 active:bg-gray-100 rounded-full transition-colors">
              <ChevronLeft size={24} />
            </button>
            <div className="ml-2">
              <h2 className="font-bold text-gray-800 leading-tight text-sm line-clamp-1">
                {diaria.alocacao?.evento?.cliente?.nome_fantasia || 'Detalhes'}
              </h2>
              <p className="text-[10px] text-gray-400 font-medium">
                {new Date(diaria.data_trabalho).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>
          <div className="bg-red-50 text-[#e30613] p-2 rounded-xl">
            <Info size={18} />
          </div>
        </header>
      )}

      {ViewContent}

      {/* --- MODAIS --- */}
      
      {showFormModal && (
        <FormularioObrigatorioModal 
          isOpen={showFormModal}
          trigger={formTrigger}
          diariaId={Number(diariaId)}
          formularios={formularios}
          onFormSubmitSuccess={handleFormSubmitSuccess}
          onClose={() => { setShowFormModal(false); setFormTrigger(null); }}
        />
      )}

      {showGaleriaModal && diaria.alocacao?.evento?.id && (
        <UploadFotosModal
          isOpen={showGaleriaModal}
          onClose={() => setShowGaleriaModal(false)}
          onSuccess={() => {
             // Opcional: recarregar fotos ao fechar o modal
             if (diaria.alocacao?.evento?.id) fetchFotos(diaria.alocacao.evento.id);
          }}
          eventoId={diaria.alocacao.evento.id}
        />
      )}

      {showAjusteModal && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-in fade-in duration-300">
            <div className="bg-white w-full sm:max-w-md h-auto rounded-t-[2.5rem] sm:rounded-[2.5rem] p-0 animate-in slide-in-from-bottom duration-500 overflow-hidden shadow-2xl">
                <div className="p-6 pb-2 flex justify-between items-center bg-gray-50 border-b border-gray-100">
                    <h3 className="text-lg font-black text-gray-900 ml-2">Novo Lançamento</h3>
                    <button onClick={() => setShowAjusteModal(false)} className="p-2 bg-white rounded-full text-gray-500 hover:bg-gray-100 shadow-sm"><X size={20}/></button>
                </div>
                <div className="p-6">
                    <AjusteDiariaForm 
                        diaTrabalhoId={Number(diariaId)} 
                        onAjusteSubmit={() => { 
                          fetchAjustes(); 
                          setShowAjusteModal(false); 
                        }} 
                    />
                </div>
            </div>
        </div>
      )}

      {itemToDelete && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white w-full max-w-sm rounded-[2rem] p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex flex-col items-center text-center">
                 <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4 text-[#e30613]">
                    <AlertTriangle size={32} />
                 </div>
                 <h3 className="text-xl font-black text-gray-900 mb-2">Excluir item?</h3>
                 <p className="text-gray-500 text-sm mb-6">Essa ação removerá o lançamento financeiro permanentemente.</p>
                 
                 <div className="flex w-full gap-3">
                    <button 
                      onClick={() => setItemToDelete(null)}
                      className="flex-1 py-4 bg-gray-100 text-gray-700 font-bold rounded-xl active:scale-95 transition-all"
                    >
                      Cancelar
                    </button>
                    <button 
                      onClick={confirmDelete}
                      disabled={isDeleting}
                      className={cn("flex-1 py-4 text-white font-bold rounded-xl shadow-lg active:scale-95 transition-all flex justify-center items-center", RED_BG, RED_SHADOW)}
                    >
                      {isDeleting ? <Loader2 className="animate-spin" size={20}/> : "Excluir"}
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default PromotoraDiariaDetalhePage;