'use client';

import { useEffect, useState, useMemo, useRef, type ChangeEvent } from 'react';
import { useForm, useFieldArray, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import {
  Trash2,
  Check,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Camera,
  Search,
  Plus,
  MapPin,
  User,
  Image as ImageIcon,
  Shield,
  Briefcase,
  Loader2,
  AlertCircle,
  HelpCircle,
  Info,
  Sparkles
} from 'lucide-react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';

// --- IMPORTS INTERNOS ---
import { promotoraSchema, type PromotoraFormData } from '@/schemas/PromotoraSchema';
import { type ExperienciaInterface } from '@/types/Experiencia/ExperienciaInterface';
import { TipoChavePixEnum } from '@/enum/TipoChavePixEnum';
import { TipoFotoEnum } from '@/enum/TipoFotoEnum';
import { SituacaoPromotoraEnum } from '@/enum/SituacaoPromotoraEnum';

// Serviços
import {
  autoCadastroPromotora,
  updatePromotora,
  getPromotoraById,
  uploadFotoPromotora,
  selfUploadGaleria,
  selfDeleteFotoGaleria
} from '@/api/Promotora/promotoraService';
import { getExperiencias } from '@/api/Experiencia/experienciaService';
import { loginService } from '@/api/Auth/AuthService';
import { buscarCEP } from '@/functions/buscarCep';
import { ufsBrasil } from '@/constants/ufsBrasil';

// Hooks e Utils
import { useAuth } from '@/hooks/Auth/useAuth';
import { cn } from "@/lib/utils";

// Componentes UI Externos
import { MaskedInput } from '@/components/ui/MaskedInput';
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- STYLES SYSTEM ---
const styles = {
  sectionCard: "bg-white rounded-3xl shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] border border-gray-100/80 overflow-hidden mb-5 transition-all duration-300 scroll-mt-20",
  sectionHeader: "w-full flex items-center justify-between p-5 bg-white active:bg-gray-50/50 transition-colors touch-manipulation",
  sectionTitle: "text-base font-bold text-gray-800 ml-3 tracking-tight",
  sectionContent: "p-5 pt-2 border-t border-gray-50 space-y-6 bg-white animate-in slide-in-from-top-2 duration-300",
  inputWrapper: "space-y-2 relative group",
  label: "flex items-center gap-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider ml-1 group-focus-within:text-[#e30613] transition-colors",
  input: "w-full h-14 px-4 rounded-2xl bg-gray-50/50 border border-gray-100 text-gray-900 placeholder:text-gray-400 text-[16px] transition-all focus:bg-white focus:border-[#e30613] focus:ring-4 focus:ring-red-500/10 outline-none disabled:opacity-60 disabled:bg-gray-100 data-[invalid=true]:border-red-300 data-[invalid=true]:bg-red-50/30 data-[invalid=true]:animate-shake",
  select: "w-full h-14 px-4 rounded-2xl bg-gray-50/50 border border-gray-100 text-gray-900 text-[16px] appearance-none focus:bg-white focus:border-[#e30613] outline-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23999%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px_12px] bg-[right_1rem_center] bg-no-repeat pr-10",
  errorText: "flex items-center gap-1 text-[11px] text-red-500 font-semibold mt-1.5 ml-1 animate-in slide-in-from-left-1",
  helperText: "text-[11px] text-gray-400 font-medium ml-1 leading-tight flex items-start gap-1 mt-1.5",
  checkboxCard: "flex items-center gap-3 p-4 rounded-2xl border border-gray-100 bg-gray-50/50 active:bg-red-50 active:border-red-200 transition-all cursor-pointer relative overflow-hidden select-none",
};

// --- COMPONENTES AUXILIARES ---

const ProgressBar = ({ percent }: { percent: number }) => {
  let message = "Vamos começar!";
  if (percent > 10) message = "Bom começo!";
  if (percent > 40) message = "Continue assim...";
  if (percent > 70) message = "Quase lá!";
  if (percent === 100) message = "Perfeito!";

  return (
    <div className="fixed top-14 left-0 right-0 z-20 bg-white/90 backdrop-blur pb-2 border-b border-gray-100">
      <div className="flex justify-between items-center px-4 mb-1">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{message}</span>
        <span className="text-xs font-bold text-[#e30613]">{percent}%</span>
      </div>
      <div className="h-1 bg-gray-100 mx-4 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-[#e30613] to-red-400 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(227,6,19,0.3)]" 
          style={{ width: `${percent}%` }} 
        />
      </div>
    </div>
  );
};

const FormSkeleton = () => (
  <div className="p-4 pt-8 space-y-6 animate-pulse max-w-lg mx-auto">
    <div className="flex flex-col items-center gap-4">
      <div className="w-32 h-32 rounded-full bg-gray-200" />
      <div className="h-4 w-40 bg-gray-200 rounded" />
    </div>
    {[1, 2, 3].map(i => (
      <div key={i} className="h-20 bg-gray-200 rounded-3xl" />
    ))}
  </div>
);

const SmartAccordion = ({ title, icon: Icon, children, isValid, hasError, isOpen, onToggle, id }: any) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && ref.current) {
      setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  }, [isOpen]);

  return (
    <div ref={ref} id={id} className={cn(styles.sectionCard, hasError && "border-red-200 ring-2 ring-red-50")}>
      <button type="button" onClick={onToggle} className={styles.sectionHeader}>
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 shadow-sm",
            isValid ? "bg-green-100 text-green-600 scale-100" : hasError ? "bg-red-100 text-red-600" : "bg-gray-50 text-gray-400"
          )}>
            {isValid ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
          </div>
          <span className={cn(styles.sectionTitle, isValid && "text-green-700")}>{title}</span>
        </div>
        {isOpen ? <ChevronUp className="w-5 h-5 text-gray-300" /> : <ChevronDown className="w-5 h-5 text-gray-300" />}
      </button>

      <div className={cn("transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]", isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden")}>
        <div className={styles.sectionContent}>
          {children}
        </div>
      </div>
    </div>
  );
};

const PhotoGrid = ({ title, subtitle, existingPhotos, newFiles, onAdd, onRemoveNew, onDeleteExisting, minPhotos = 3 }: any) => {
  const total = existingPhotos.length + newFiles.length;
  const isComplete = total >= minPhotos;
  const isEmpty = total === 0;

  return (
    <div className="mb-8 last:mb-0">
      <div className="flex justify-between items-end mb-3 px-1">
        <div>
          <h4 className="text-sm font-bold text-gray-800">{title}</h4>
          <p className="text-[11px] text-gray-400 font-medium">{subtitle}</p>
        </div>
        <span className={cn("text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors", isComplete ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-500 border-gray-200")}>
          {total}/{minPhotos} {isComplete ? 'OK' : 'fotos'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <label className={cn(
            "aspect-[3/4] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all group overflow-hidden relative",
            isEmpty ? "border-[#e30613]/30 bg-red-50/10 animate-pulse-slow" : "border-gray-200 bg-gray-50"
          )}>
          <div className={cn("w-10 h-10 rounded-full shadow-sm flex items-center justify-center mb-2 transition-transform group-active:scale-90", isEmpty ? "bg-[#e30613] text-white" : "bg-white text-gray-400")}>
            <Plus className="w-6 h-6" />
          </div>
          <span className={cn("text-[10px] font-bold uppercase tracking-wider", isEmpty ? "text-[#e30613]" : "text-gray-400")}>Adicionar</span>
          <input type="file" multiple accept="image/*" className="hidden" onChange={onAdd} />
        </label>

        {existingPhotos.map((foto: any) => (
          <div key={foto.id} className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 shadow-sm group animate-in zoom-in-50 duration-300">
            <img src={foto.url} className="w-full h-full object-cover" alt="Galeria" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"/>
            <button type="button" onClick={() => onDeleteExisting(foto.id)} className="absolute top-1 right-1 bg-white/90 w-7 h-7 rounded-full flex items-center justify-center text-red-600 shadow-md active:scale-90"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {newFiles.map((file: File, idx: number) => (
          <div key={`new-${idx}`} className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 shadow-sm border-2 border-green-400 animate-in zoom-in-50 duration-300">
            <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" alt="Preview" />
            <button type="button" onClick={() => onRemoveNew(idx)} className="absolute top-1 right-1 bg-white/90 w-7 h-7 rounded-full flex items-center justify-center text-red-600 shadow-md active:scale-90"><Trash2 className="w-4 h-4" /></button>
            <div className="absolute bottom-0 w-full bg-green-500 text-white text-[9px] font-bold text-center py-0.5 uppercase tracking-wide">Nova</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- COMPONENTE PRINCIPAL ---
const PromotoraAutoCadastroPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, user } = useAuth();
  const isEditing = location.pathname.includes('/perfil');

  // Controle de Seções
  const [activeSection, setActiveSection] = useState<string>('pessoal');
  const sectionRefs = {
    pessoal: 'section-pessoal',
    fotos: 'section-fotos',
    endereco: 'section-endereco',
    acesso: 'section-acesso',
    experiencias: 'section-experiencias'
  };

  // Estados
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [expSearchTerm, setExpSearchTerm] = useState("");
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);

  // Mídia
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [filesRosto, setFilesRosto] = useState<File[]>([]);
  const [filesCorpo, setFilesCorpo] = useState<File[]>([]);
  const [existingFotosRosto, setExistingFotosRosto] = useState<{ id: number, url: string, tipo: string }[]>([]);
  const [existingFotosCorpo, setExistingFotosCorpo] = useState<{ id: number, url: string, tipo: string }[]>([]);

  const { 
    register, 
    handleSubmit, 
    formState: { errors, isSubmitting }, 
    control, 
    watch, 
    setValue, 
    reset,
    trigger 
  } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur', 
    defaultValues: {
      situacao: SituacaoPromotoraEnum.INATIVO,
      possui_carro: false, possui_moto: false,
      perfis: [], experiencias: [],
      endereco: { estado: undefined },
      altura: undefined as any, manequim: undefined as any
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: "experiencias" });
  
  // Watchers
  const wNome = watch('nome');
  const wCpf = watch('cpf');
  const wTel = watch('telefone');
  const wDataNasc = watch('data_nascimento');
  const wCep = watch('endereco.cep');
  const wLogradouro = watch('endereco.logradouro');
  const wNum = watch('endereco.numero');
  const wUser = watch('username');
  const wPass = watch('senha');
  const wPix = watch('chave_pix');
  const tipoChavePix = watch('tipo_chave_pix');

  // Validator Visual
  const validationStatus = useMemo(() => {
    const nomeValido = (wNome || '').length > 3;
    const cpfValido = (wCpf || '').length >= 11;
    const telValido = (wTel || '').length >= 10;
    const pessoalValid = !!(nomeValido && cpfValido && telValido && wDataNasc);
    const pessoalError = !!(errors.nome || errors.cpf || errors.telefone || errors.data_nascimento);
    
    const totalRosto = existingFotosRosto.length + filesRosto.length;
    const totalCorpo = existingFotosCorpo.length + filesCorpo.length;
    const fotosValid = (!!fotoPreview) && (totalRosto >= 3) && (totalCorpo >= 3);
    
    const cepValido = (wCep || '').length >= 8;
    const enderecoValid = !!(cepValido && wLogradouro && wNum);
    const enderecoError = !!(errors.endereco?.cep || errors.endereco?.numero);

    const passValido = isEditing ? true : ((wPass || '').length >= 6); 
    const userValido = (wUser || '').length >= 3;
    const acessoValid = !!(userValido && passValido && wPix);
    const acessoError = !!(errors.username || errors.senha || errors.chave_pix);

    let points = 0;
    if (fotoPreview) points += 10;
    if (pessoalValid) points += 25;
    if (fotosValid) points += 25;
    if (enderecoValid) points += 20;
    if (acessoValid) points += 20;

    return {
      pessoal: { valid: pessoalValid, error: pessoalError },
      fotos: { valid: fotosValid, error: false },
      endereco: { valid: enderecoValid, error: enderecoError },
      acesso: { valid: acessoValid, error: acessoError },
      progress: points
    };
  }, [wNome, wCpf, wTel, wDataNasc, wCep, wLogradouro, wNum, wUser, wPass, wPix, isEditing, fotoPreview, existingFotosRosto, filesRosto, existingFotosCorpo, filesCorpo, errors]);

  // Efeitos
  useEffect(() => { getExperiencias().then(setAvailableExperiencias).catch(console.error); }, []);
  
  useEffect(() => {
    if (isEditing && user?.id) {
      const loadData = async () => {
        setIsLoadingData(true);
        try {
          const data = await getPromotoraById(Number(user.id));
          const perfisIds = data.perfis ? data.perfis.map((p: any) => p.id) : [];

          reset({ 
            ...data, 
            senha: '', 
            perfis: perfisIds,
            endereco: { ...data.endereco, estado: data.endereco.estado as any }, 
            experiencias: data.experiencias?.map(e => ({ experiencia_id: e.id, tempo_em_meses: null })) || [] 
          });

          if (data.foto_url) setFotoPreview(data.foto_url);
          if (data.fotos_galeria) {
            setExistingFotosRosto(data.fotos_galeria.filter((f: any) => f.tipo === 'ROSTO'));
            setExistingFotosCorpo(data.fotos_galeria.filter((f: any) => f.tipo === 'CORPO'));
          }
        } catch { toast.error("Erro ao carregar dados."); } finally { setIsLoadingData(false); }
      };
      loadData();
    }
  }, [isEditing, user, reset]);

  useEffect(() => {
    if (!isEditing && searchParams.get('invite') === 'vip_access') {
      setValue('situacao', SituacaoPromotoraEnum.ATIVO);
    }
  }, [searchParams, setValue, isEditing]);

  useEffect(() => {
    if (tipoChavePix === TipoChavePixEnum.CPF) setValue('chave_pix', (wCpf || '').replace(/[^\d]/g, ''));
    else if (tipoChavePix === TipoChavePixEnum.Telefone) setValue('chave_pix', (wTel || '').replace(/[^\d]/g, ''));
  }, [tipoChavePix, wCpf, wTel, setValue]);

  // --- HANDLER DE CEP BLINDADO (Anti-Crash) ---
  const handleCep = async (cep: string) => {
    if (cep.length < 8) return;
    setIsConsultingCep(true);
    try {
      const data = await buscarCEP(cep);
      setValue('endereco.logradouro', data.street);
      setValue('endereco.bairro', data.neighborhood);
      setValue('endereco.cidade', data.city);
      setValue('endereco.estado', data.state as any);
      trigger('endereco');
    } catch (e: any) { 
        // Captura o erro para não quebrar a árvore de renderização do React
        console.warn("Erro no CEP:", e);
        toast.error(e.message || "CEP não encontrado. Preencha manualmente.");
    } finally { 
        setIsConsultingCep(false); 
    }
  };

  const handleGaleria = (e: ChangeEvent<HTMLInputElement>, tipo: TipoFotoEnum) => {
    const files = Array.from(e.target.files || []).filter(f => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 10 * 1024 * 1024);
    if (tipo === TipoFotoEnum.ROSTO) setFilesRosto(prev => [...prev, ...files]);
    else setFilesCorpo(prev => [...prev, ...files]);
    e.target.value = '';
  };

  const onError = () => {
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      toast.error("Verifique os campos destacados em vermelho.");
      if (['nome','cpf','telefone','data_nascimento','altura','manequim'].includes(firstError)) setActiveSection('pessoal');
      else if (['endereco'].includes(firstError)) setActiveSection('endereco');
      else if (['username','senha','chave_pix'].includes(firstError)) setActiveSection('acesso');
    }
  };

  const onSubmit: SubmitHandler<any> = async (data) => {
    if (!fotoPreview) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return toast.warning("Faltou a foto de perfil!");
    }
    if (!validationStatus.fotos.valid) {
        setActiveSection('fotos');
        return toast.warning("Verifique a seção de fotos.");
    }
    
    try {
      const payload: any = { ...data };
      if (isEditing) {
         if (!user?.id) return;
         if(!payload.senha) delete payload.senha;
         await updatePromotora(Number(user.id), payload);
         toast.success("Perfil atualizado!");
      } else {
         await autoCadastroPromotora(payload);
         toast.success("Bem-vinda! Cadastro realizado.");
         if (payload.senha) {
            const creds = await loginService({ login: payload.username, senha: payload.senha }, 'promotora');
            login(creds, 'promotora');
         } else { navigate('/promotora/login'); return; }
      }
      
      const uploads = [];
      if (fotoFile) uploads.push(uploadFotoPromotora(fotoFile));
      if (filesRosto.length) uploads.push(selfUploadGaleria(filesRosto, TipoFotoEnum.ROSTO));
      if (filesCorpo.length) uploads.push(selfUploadGaleria(filesCorpo, TipoFotoEnum.CORPO));
      await Promise.allSettled(uploads);
      
      if(!isEditing) navigate('/promotora/dashboard');
    } catch (e: any) { toast.error(e.response?.data?.message || "Erro ao salvar."); }
  };

  if (isLoadingData) return <FormSkeleton />;

  return (
    // Aumentado pb-48 para garantir espaço extra no mobile
    <div className="min-h-screen bg-gray-50/50 pb-48 font-sans text-gray-900 selection:bg-red-100">
      
      {/* HEADER FIXO */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-100/50 shadow-sm transition-all duration-300">
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to={isEditing ? "/promotora/dashboard" : "/promotora/login"} className="w-10 h-10 -ml-2 flex items-center justify-center rounded-full active:bg-gray-100 text-gray-600 transition-colors">
              <ChevronLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="font-bold text-gray-900 text-lg leading-none tracking-tight">{isEditing ? 'Editar Perfil' : 'Criar Conta'}</h1>
              <p className="text-[10px] text-gray-400 font-medium tracking-wide mt-0.5">Seu sucesso começa aqui</p>
            </div>
          </div>
        </div>
        <ProgressBar percent={validationStatus.progress} />
      </header>

      <form onSubmit={handleSubmit(onSubmit, onError)} className="p-4 pt-20 max-w-lg mx-auto animate-in slide-in-from-bottom-4 duration-700">
        
        {/* HERO: FOTO DE PERFIL */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative group cursor-pointer" onClick={() => document.getElementById('foto-perfil')?.click()}>
            <div className={cn(
              "w-36 h-36 rounded-full p-1.5 shadow-2xl transition-all duration-500",
              fotoPreview ? "bg-gradient-to-tr from-green-400 to-emerald-300 rotate-0" : "bg-gradient-to-tr from-gray-200 to-white rotate-12 group-hover:rotate-0"
            )}>
              <div className="w-full h-full rounded-full overflow-hidden bg-gray-100 relative border-4 border-white">
                {fotoPreview ? (
                  <img src={fotoPreview} alt="Perfil" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-14 h-14 text-gray-300 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                )}
              </div>
            </div>
            <div className={cn(
              "absolute bottom-0 right-0 p-3 rounded-full shadow-lg border-4 border-white transition-all duration-300",
              fotoPreview ? "bg-[#e30613] text-white" : "bg-gray-900 text-white animate-bounce"
            )}>
              <Camera className="w-5 h-5" />
            </div>
            <input id="foto-perfil" type="file" className="hidden" accept="image/*" onChange={(e) => {
                 const file = e.target.files?.[0];
                 if(file) { setFotoFile(file); setFotoPreview(URL.createObjectURL(file)); }
              }} />
          </div>
          <p className="mt-4 text-xs font-semibold text-gray-400 uppercase tracking-widest">
            {fotoPreview ? 'Foto de Perfil Definida' : 'Toque para adicionar foto'}
          </p>
        </div>

        {/* 1. DADOS PESSOAIS */}
        <SmartAccordion id={sectionRefs.pessoal} title="Dados Pessoais" icon={User} isValid={validationStatus.pessoal.valid} hasError={validationStatus.pessoal.error} isOpen={activeSection === 'pessoal'} onToggle={() => setActiveSection(activeSection === 'pessoal' ? '' : 'pessoal')}>
          <div className={styles.inputWrapper}>
            <label className={styles.label}>Nome Completo</label>
            <input {...register('nome')} className={styles.input} placeholder="Seu nome completo" data-invalid={!!errors.nome} />
            {errors.nome && <span className={styles.errorText}><AlertCircle className="w-3 h-3"/> {errors.nome.message}</span>}
          </div>

          <div className={styles.inputWrapper}>
            <label className={styles.label}>CPF</label>
            <Controller name="cpf" control={control} render={({ field }) => (
              <MaskedInput mask="000.000.000-00" unmask value={field.value} onAccept={field.onChange} className={styles.input} inputMode="numeric" placeholder="000.000.000-00" data-invalid={!!errors.cpf} />
            )} />
            {errors.cpf && <span className={styles.errorText}><AlertCircle className="w-3 h-3"/> {errors.cpf.message}</span>}
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className={styles.inputWrapper}>
               <label className={styles.label}>Nascimento</label>
               <input type="date" {...register('data_nascimento')} className={styles.input} data-invalid={!!errors.data_nascimento} />
             </div>
             <div className={styles.inputWrapper}>
               <label className={styles.label}>WhatsApp</label>
               <Controller name="telefone" control={control} render={({ field }) => (
                  <MaskedInput mask="(00) 00000-0000" unmask value={field.value} onAccept={field.onChange} className={styles.input} inputMode="tel" placeholder="(00)..." data-invalid={!!errors.telefone} />
               )} />
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className={styles.inputWrapper}>
               <label className={styles.label}>Altura (cm)</label>
               <input type="number" {...register('altura')} className={styles.input} placeholder="165" inputMode="numeric" />
             </div>
             <div className={styles.inputWrapper}>
               <label className={styles.label}>Manequim</label>
               <input type="number" {...register('manequim')} className={styles.input} placeholder="38" inputMode="numeric" />
             </div>
          </div>
          
          <div className={styles.inputWrapper}>
            <label className={styles.label}>Instagram</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold group-focus-within:text-[#e30613] transition-colors">@</span>
              <input {...register('instagram')} className={cn(styles.input, "pl-8")} placeholder="seu_perfil" autoCapitalize="none" />
            </div>
            <p className={styles.helperText}><Info className="w-3 h-3"/> Importante para aprovação.</p>
          </div>
          
          <button type="button" onClick={() => setActiveSection('fotos')} className="w-full mt-4 py-3.5 bg-gray-50 text-gray-600 font-bold rounded-2xl text-sm hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2">
            Próximo <ChevronDown className="w-4 h-4" />
          </button>
        </SmartAccordion>

        {/* 2. BOOK DE FOTOS */}
        <SmartAccordion id={sectionRefs.fotos} title="Seu Book" icon={ImageIcon} isValid={validationStatus.fotos.valid} hasError={validationStatus.fotos.error} isOpen={activeSection === 'fotos'} onToggle={() => setActiveSection(activeSection === 'fotos' ? '' : 'fotos')}>
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 p-4 rounded-2xl mb-6 flex gap-3 items-start shadow-sm">
             <div className="bg-white p-2 rounded-full shadow-sm text-blue-500"><Sparkles className="w-4 h-4" /></div>
             <p className="text-xs text-blue-800 leading-relaxed mt-1">
               <strong>Dica Pro:</strong> Fotos naturais e com boa luz aumentam em 3x suas chances de contratação!
             </p>
          </div>

          <PhotoGrid
            title="Fotos de Rosto"
            subtitle="Mínimo 3 fotos (Sorria!)"
            existingPhotos={existingFotosRosto}
            newFiles={filesRosto}
            onAdd={(e: any) => handleGaleria(e, TipoFotoEnum.ROSTO)}
            onRemoveNew={(i: number) => setFilesRosto(p => p.filter((_, idx) => idx !== i))}
            onDeleteExisting={(id: number) => selfDeleteFotoGaleria(id).then(() => setExistingFotosRosto(p => p.filter(f => f.id !== id)))}
            minPhotos={3}
          />
          
          <div className="h-px bg-gray-100 my-6" />
          
          <PhotoGrid
            title="Fotos de Corpo"
            subtitle="Mínimo 3 fotos (Corpo inteiro)"
            existingPhotos={existingFotosCorpo}
            newFiles={filesCorpo}
            onAdd={(e: any) => handleGaleria(e, TipoFotoEnum.CORPO)}
            onRemoveNew={(i: number) => setFilesCorpo(p => p.filter((_, idx) => idx !== i))}
            onDeleteExisting={(id: number) => selfDeleteFotoGaleria(id).then(() => setExistingFotosCorpo(p => p.filter(f => f.id !== id)))}
            minPhotos={3}
          />
          <button type="button" onClick={() => setActiveSection('endereco')} className="w-full mt-4 py-3.5 bg-gray-50 text-gray-600 font-bold rounded-2xl text-sm hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2">Próximo <ChevronDown className="w-4 h-4" /></button>
        </SmartAccordion>

        {/* 3. ENDEREÇO */}
        <SmartAccordion id={sectionRefs.endereco} title="Localização" icon={MapPin} isValid={validationStatus.endereco.valid} hasError={validationStatus.endereco.error} isOpen={activeSection === 'endereco'} onToggle={() => setActiveSection(activeSection === 'endereco' ? '' : 'endereco')}>
          <div className={styles.inputWrapper}>
             <label className={styles.label}>CEP</label>
             <div className="relative">
               <Controller name="endereco.cep" control={control} render={({ field }) => (
                 <MaskedInput 
                   mask="00000-000" unmask value={field.value || ''} 
                   onAccept={(v) => { field.onChange(v); if (String(v).length === 8) handleCep(String(v)); }} 
                   className={styles.input} inputMode="numeric" placeholder="00000-000"
                   data-invalid={!!errors.endereco?.cep}
                 />
               )} />
               {isConsultingCep && <Loader2 className="absolute right-4 top-4 w-5 h-5 animate-spin text-[#e30613]" />}
             </div>
          </div>
          <div className="grid grid-cols-[2fr_1fr] gap-4">
             <div className={styles.inputWrapper}>
                <label className={styles.label}>Endereço</label>
                <input {...register('endereco.logradouro')} className={styles.input} readOnly />
             </div>
             <div className={styles.inputWrapper}>
                <label className={styles.label}>Nº</label>
                <input {...register('endereco.numero')} className={styles.input} inputMode="numeric" data-invalid={!!errors.endereco?.numero} />
             </div>
          </div>
          <div className="grid grid-cols-[1.5fr_1fr] gap-4">
             <div className={styles.inputWrapper}>
                <label className={styles.label}>Cidade</label>
                <input {...register('endereco.cidade')} className={styles.input} readOnly />
             </div>
             <div className={styles.inputWrapper}>
                <label className={styles.label}>UF</label>
                <select {...register('endereco.estado')} className={styles.select}>
                    <option value="">UF</option>
                    {ufsBrasil.map((uf) => <option key={uf.sigla} value={uf.sigla}>{uf.sigla}</option>)}
                </select>
             </div>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-2">
              <label className={styles.checkboxCard}>
                 <Controller control={control} name="possui_carro" render={({ field }) => (
                     <input type="checkbox" checked={field.value} onChange={field.onChange} className="w-5 h-5 accent-[#e30613] rounded-full" />
                 )} />
                 <span className="text-xs font-bold text-gray-600 uppercase">Tenho Carro</span>
              </label>
              <label className={styles.checkboxCard}>
                 <Controller control={control} name="possui_moto" render={({ field }) => (
                     <input type="checkbox" checked={field.value} onChange={field.onChange} className="w-5 h-5 accent-[#e30613] rounded-full" />
                 )} />
                 <span className="text-xs font-bold text-gray-600 uppercase">Tenho Moto</span>
              </label>
          </div>
          <button type="button" onClick={() => setActiveSection('acesso')} className="w-full mt-4 py-3.5 bg-gray-50 text-gray-600 font-bold rounded-2xl text-sm hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2">Próximo <ChevronDown className="w-4 h-4" /></button>
        </SmartAccordion>

        {/* 4. ACESSO & PIX */}
        <SmartAccordion id={sectionRefs.acesso} title="Acesso & Pagamento" icon={Shield} isValid={validationStatus.acesso.valid} hasError={validationStatus.acesso.error} isOpen={activeSection === 'acesso'} onToggle={() => setActiveSection(activeSection === 'acesso' ? '' : 'acesso')}>
           <div className={styles.inputWrapper}>
              <label className={styles.label}>Usuário (Login)</label>
              <input {...register('username')} className={styles.input} autoCapitalize="none" placeholder="Crie um usuário único" data-invalid={!!errors.username} />
              {errors.username && <span className={styles.errorText}><AlertCircle className="w-3 h-3"/> {errors.username.message}</span>}
           </div>
           <div className={styles.inputWrapper}>
              <label className={styles.label}>{isEditing ? 'Nova Senha (Opcional)' : 'Criar Senha'}</label>
              <input type="password" {...register('senha')} className={styles.input} placeholder="Mínimo 6 caracteres" data-invalid={!!errors.senha} />
              {errors.senha && <span className={styles.errorText}><AlertCircle className="w-3 h-3"/> {errors.senha.message}</span>}
           </div>
           
           <div className="h-px bg-gray-100 my-2" />
           
           <div className={styles.inputWrapper}>
             <label className={styles.label}>Tipo Chave Pix</label>
             <Controller name="tipo_chave_pix" control={control} render={({ field }) => (
                <select {...field} className={styles.select}>
                   <option value="">Selecione...</option>
                   <option value={TipoChavePixEnum.CPF}>CPF</option>
                   <option value={TipoChavePixEnum.Telefone}>Telefone</option>
                   <option value={TipoChavePixEnum.Email}>E-mail</option>
                   <option value={TipoChavePixEnum.Aleatoria}>Chave Aleatória</option>
                </select>
             )} />
           </div>
           <div className={styles.inputWrapper}>
             <label className={styles.label}>Chave Pix</label>
             <input {...register('chave_pix')} className={styles.input} placeholder="Para receber seus cachês" data-invalid={!!errors.chave_pix} />
             <p className={styles.helperText}><HelpCircle className="w-3 h-3"/> A conta deve estar no seu CPF.</p>
           </div>
           <button type="button" onClick={() => setActiveSection('experiencias')} className="w-full mt-4 py-3.5 bg-gray-50 text-gray-600 font-bold rounded-2xl text-sm hover:bg-gray-100 active:scale-[0.98] transition-all flex items-center justify-center gap-2">Próximo <ChevronDown className="w-4 h-4" /></button>
        </SmartAccordion>

        {/* 5. EXPERIÊNCIAS */}
        <SmartAccordion id={sectionRefs.experiencias} title="Experiências (Opcional)" icon={Briefcase} isValid={fields.length > 0} isOpen={activeSection === 'experiencias'} onToggle={() => setActiveSection(activeSection === 'experiencias' ? '' : 'experiencias')}>
           <div className="bg-gray-50 border border-gray-100 rounded-2xl p-6 text-center">
             <p className="text-sm text-gray-500 mb-5 font-medium">Já trabalhou em eventos antes? Conte pra gente!</p>
             <button
               type="button"
               onClick={() => setIsExpModalOpen(true)}
               className="w-full py-4 border-2 border-dashed border-[#e30613]/30 text-[#e30613] rounded-2xl font-bold text-sm bg-white hover:bg-red-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-sm"
             >
                <Plus className="w-5 h-5" />
                Adicionar Experiência
             </button>
           </div>

           {fields.length > 0 && (
             <div className="mt-4 flex flex-wrap gap-2 animate-in fade-in zoom-in duration-300">
               {fields.map((field, idx) => (
                  <span key={field.id} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white text-gray-700 text-sm font-bold border border-gray-200 shadow-sm">
                     {availableExperiencias.find(e => e.id === field.experiencia_id)?.descricao}
                     <button onClick={() => remove(idx)} className="w-6 h-6 rounded-full flex items-center justify-center bg-gray-100 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                     </button>
                  </span>
               ))}
             </div>
           )}
        </SmartAccordion>

      </form>

      {/* FOOTER ACTIONS (Posicionamento dinâmico para não ficar atrás do menu) */}
      <div className={cn(
        "fixed left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t border-gray-200 flex gap-4 z-40 shadow-[0_-4px_30px_rgba(0,0,0,0.08)] safe-area-bottom",
        isEditing ? "bottom-16" : "bottom-0"
      )}>
         {!isEditing && (
           <button onClick={() => navigate('/promotora/login')} disabled={isSubmitting} className="flex-1 h-14 rounded-2xl border-2 border-gray-100 font-bold text-gray-500 active:bg-gray-50 bg-white transition-colors">
             Cancelar
           </button>
         )}
         <button 
           onClick={handleSubmit(onSubmit, onError)} 
           disabled={isSubmitting} 
           className={cn(
             "flex-[2] h-14 rounded-2xl text-white font-bold text-lg shadow-xl shadow-red-500/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]",
             validationStatus.progress < 70 ? "bg-gray-300 shadow-none cursor-not-allowed" : "bg-[#e30613] hover:bg-[#c40510]"
           )}
         >
           {isSubmitting ? <Loader2 className="animate-spin w-6 h-6" /> : isEditing ? "Salvar Perfil" : "Finalizar"}
         </button>
      </div>
      
      {isEditing && <PromotoraBottomNav />}

      {/* MODAL FULL SCREEN (Experiências) */}
      {isExpModalOpen && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col animate-in slide-in-from-bottom duration-300">
           <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3 shadow-sm bg-white safe-area-top">
              <button onClick={() => setIsExpModalOpen(false)} className="w-10 h-10 -ml-2 rounded-full active:bg-gray-100 flex items-center justify-center transition-colors">
                 <ChevronLeft className="w-6 h-6 text-gray-800" />
              </button>
              <div className="flex-1 relative group">
                 <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-[#e30613] transition-colors" />
                 <input 
                   autoFocus placeholder="Buscar experiência..." className="w-full h-12 bg-gray-100 rounded-2xl pl-10 pr-4 text-base focus:outline-none focus:ring-2 focus:ring-[#e30613] focus:bg-white transition-all"
                   value={expSearchTerm} onChange={(e) => setExpSearchTerm(e.target.value)}
                 />
              </div>
           </div>
           <div className="flex-1 overflow-y-auto p-2 bg-gray-50/50">
              {availableExperiencias.filter(e => e.descricao.toLowerCase().includes(expSearchTerm.toLowerCase())).length > 0 ? (
                  availableExperiencias.filter(e => e.descricao.toLowerCase().includes(expSearchTerm.toLowerCase())).map(exp => {
                      const isSelected = fields.some(f => f.experiencia_id === exp.id);
                      return (
                         <button key={exp.id} onClick={() => {
                            const idx = fields.findIndex(f => f.experiencia_id === exp.id);
                            if(idx >= 0) remove(idx); else append({ experiencia_id: exp.id, tempo_em_meses: null });
                         }} className={cn("w-full text-left p-4 mb-2 rounded-2xl border transition-all flex items-center justify-between shadow-sm active:scale-[0.99]", isSelected ? "bg-red-50 border-red-200 shadow-red-100/50" : "bg-white border-gray-100")}>
                            <span className={cn("font-bold text-sm", isSelected ? "text-[#e30613]" : "text-gray-700")}>{exp.descricao}</span>
                            {isSelected && <div className="bg-[#e30613] text-white rounded-full p-1"><Check className="w-3 h-3" /></div>}
                         </button>
                      )
                   })
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                    <div className="bg-gray-100 p-4 rounded-full mb-4"><Briefcase className="w-8 h-8 text-gray-300" /></div>
                    <p className="text-gray-500 font-medium">Nenhuma experiência encontrada.</p>
                </div>
              )}
           </div>
           <div className="p-4 border-t border-gray-100 safe-area-bottom bg-white">
              <button onClick={() => setIsExpModalOpen(false)} className="w-full h-14 bg-[#e30613] text-white font-bold rounded-2xl shadow-xl shadow-red-500/20 active:scale-[0.98] transition-transform">Confirmar Seleção ({fields.length})</button>
           </div>
        </div>
      )}
    </div>
  );
};

export default PromotoraAutoCadastroPage;