import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Loader2,
  MapPin,
  User,
  Star,
  Download,
  Plus,
  Trash2,
  ChevronDown,
  Image as ImageIcon,
  Camera,
  Calendar,
  ExternalLink,
  CheckCircle2,
  Maximize2 // Ícone opcional para indicar zoom
} from 'lucide-react';

// Tipos, Interfaces e Schemas
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';
import { type PromotoraInterface, type PromotoraFotoInterface } from '../../../../types/Promotora/PromotoraInterface';
import { type ExperienciaInterface } from '../../../../types/Experiencia/ExperienciaInterface';
import { type PerfilPromotoraInterface } from '../../../../types/Promotora/PerfilPromotoraInterface';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';
import { promotoraSchema, type PromotoraFormData } from '../../../../schemas/PromotoraSchema';

// Enums e Constantes
import { TipoChavePixEnum } from '../../../../enum/TipoChavePixEnum';
import { TipoFotoEnum } from '../../../../enum/TipoFotoEnum';
import { SituacaoPromotoraEnum } from '../../../../enum/SituacaoPromotoraEnum';
import { ufsBrasil } from '../../../../constants/ufsBrasil';

// Serviços
import {
  createPromotora,
  updatePromotora,
  getPromotoraById,
  adminUploadFotoPromotora,
  adminUploadGaleria,
  adminDeleteFotoGaleria,
  adminDownloadFotoPerfil,
  adminDownloadFotoGaleria,
  adminDownloadGaleriaZip
} from '../../../../api/Promotora/promotoraService';
import { getExperiencias } from '../../../../api/Experiencia/experienciaService';
import { getPerfisPromotora } from '../../../../api/Promotora/PerfilPromotoraService';
import { buscarCEP } from '@/functions/buscarCep';

// Componentes Auxiliares
import { cn } from "@/lib/utils";
import ExperienciaQuickAddModal from '../../Experiencias/components/ExperienciaQuickAddModal';
import GerenciarPerfisModal from './GerenciarPerfisModal';
import { MultiSelect } from '@/components/ui/MultiSelect';

// Interfaces Internas
interface ApiExperienciaAssociada {
  id: number;
  descricao: string;
  PromotoraExperiencia: { tempo_em_meses: number | null; }
}

type FullPromotoraData = PromotoraInterface & {
  endereco: any;
  experiencias: ApiExperienciaAssociada[];
  avaliacoes?: AvaliacaoInterface[];
  eventos?: EventoAssociadoInterface[];
  fotos_galeria?: PromotoraFotoInterface[];
  perfis?: PerfilPromotoraInterface[];
}

interface PromotoraFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  promotoraToEdit: PromotoraInterface | null;
}

// Máscaras
const maskCPF = (v: string) => v.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1');
const maskPhone = (v: string) => v.replace(/\D/g, '').replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1');
const maskCEP = (v: string) => v.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{3})\d+?$/, '$1');

const PromotoraFormModal = ({ isOpen, onClose, onSuccess, promotoraToEdit }: PromotoraFormModalProps) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'dados' | 'galeria'>('dados');
  
  // Listas de Opções
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [availablePerfis, setAvailablePerfis] = useState<PerfilPromotoraInterface[]>([]);
  
  // Dados de Visualização
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoInterface[]>([]);
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  
  // Galeria
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [galeriaRosto, setGaleriaRosto] = useState<PromotoraFotoInterface[]>([]);
  const [galeriaCorpo, setGaleriaCorpo] = useState<PromotoraFotoInterface[]>([]);
  
  // --- NOVO STATE PARA VISUALIZAÇÃO DE IMAGEM ---
  const [viewingImage, setViewingImage] = useState<string | null>(null);

  // Loadings
  const [apiError, setApiError] = useState<string | null>(null);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [isUploadingFoto, setIsUploadingFoto] = useState(false);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Modais Auxiliares
  const [isGerenciarPerfisOpen, setIsGerenciarPerfisOpen] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  
  const isEditing = !!promotoraToEdit;
  
  // Estilos
  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all disabled:bg-gray-100 disabled:text-gray-500 placeholder:text-gray-400";
  const labelClass = "block text-[11px] md:text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide truncate";
  const selectWrapperClass = "relative w-full";
  const selectArrowClass = "absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control, watch, setValue, getValues } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur',
    defaultValues: { possui_carro: false, possui_moto: false, perfis: [], experiencias: [] }
  });

  const { fields: expFields, append: appendExp, replace: replaceExp } = useFieldArray({
    control,
    name: "experiencias"
  });

  const tipoChavePix = watch('tipo_chave_pix');
  const cpfValue = watch('cpf');
  const telefoneValue = watch('telefone');
  const selectedPerfis = watch('perfis') || [];
  const selectedExpIds = expFields.map(f => f.experiencia_id);

  // --- EFEITOS ---
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const refreshPerfis = async () => {
    try {
      const data = await getPerfisPromotora();
      setAvailablePerfis(data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (isOpen) {
      Promise.all([getExperiencias(), refreshPerfis()])
        .then(([expData]) => setAvailableExperiencias(expData))
        .catch(() => toast.error('Erro ao carregar listas.'));
    }
  }, [isOpen]);

  useEffect(() => {
    if (tipoChavePix === TipoChavePixEnum.CPF) {
      setValue('chave_pix', (cpfValue || '').replace(/[^\d]/g, ''), { shouldValidate: true });
    } else if (tipoChavePix === TipoChavePixEnum.Telefone) {
      setValue('chave_pix', (telefoneValue || '').replace(/[^\d]/g, ''), { shouldValidate: true });
    }
  }, [tipoChavePix, cpfValue, telefoneValue, setValue]);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => reset(), 300);
      setActiveTab('dados');
      setViewingImage(null); // Resetar visualizador
      return;
    }

    if (isEditing && promotoraToEdit) {
      const fetchDetails = async () => {
        setIsFetchingDetails(true);
        try {
          const fullData = await getPromotoraById(promotoraToEdit.id) as FullPromotoraData;
          setAvaliacoes(fullData.avaliacoes || []);
          setEventos(fullData.eventos || []);
          setGaleriaRosto(fullData.fotos_galeria?.filter(f => f.tipo === TipoFotoEnum.ROSTO) || []);
          setGaleriaCorpo(fullData.fotos_galeria?.filter(f => f.tipo === TipoFotoEnum.CORPO) || []);
          setFotoPreview(fullData.foto_url || null);

          const experiencesForForm = fullData.experiencias.map((exp) => ({
            experiencia_id: exp.id,
            tempo_em_meses: null
          }));

          reset({
            ...fullData,
            data_nascimento: fullData.data_nascimento ? format(new Date(fullData.data_nascimento), 'yyyy-MM-dd') : '',
            experiencias: experiencesForForm,
            perfis: fullData.perfis?.map(p => p.id) || [],
            senha: '', 
            endereco: { ...fullData.endereco }
          });
        } catch {
          toast.error("Erro ao carregar dados.");
          onClose();
        } finally {
          setIsFetchingDetails(false);
        }
      };
      fetchDetails();
    } else {
       setFotoFile(null);
       setFotoPreview(null);
       setGaleriaRosto([]);
       setGaleriaCorpo([]);
       reset({
          situacao: SituacaoPromotoraEnum.ATIVO,
          nome: '', cpf: '', telefone: '',
          endereco: { estado: '' as any }
       });
    }
  }, [isOpen, isEditing, promotoraToEdit, reset, onClose]);

  // --- HANDLERS ---
  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error("Formato inválido.");
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleConsultaCep = async (cep: string) => {
    if (cep.replace(/\D/g, '').length !== 8) return;
    setIsConsultingCep(true);
    try {
      const data = await buscarCEP(cep);
      setValue('endereco.logradouro', data.street);
      setValue('endereco.bairro', data.neighborhood);
      setValue('endereco.cidade', data.city);
      setValue('endereco.estado', data.state as any);
      toast.success("Endereço encontrado!");
    } catch { toast.error("CEP não encontrado."); }
    finally { setIsConsultingCep(false); }
  };

  const handlePerfisChange = (newIds: number[]) => {
    setValue('perfis', newIds, { shouldValidate: true, shouldDirty: true });
  };

  const handleExperienciasChange = (newIds: number[]) => {
    const newExperienciasObj = newIds.map(id => ({
      experiencia_id: id,
      tempo_em_meses: null
    }));
    replaceExp(newExperienciasObj);
  };

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    try {
      let idPromotora = promotoraToEdit?.id;
      if (isEditing && idPromotora) {
        if (!data.senha) delete data.senha;
        await updatePromotora(idPromotora, data);
        toast.success('Atualizado com sucesso.');
      } else {
        const nova = await createPromotora(data);
        idPromotora = nova.id;
        toast.success('Promotora criada com sucesso.');
      }
      if (fotoFile && idPromotora) {
         setIsUploadingFoto(true);
         await adminUploadFotoPromotora(idPromotora, fotoFile);
      }
      onSuccess();
    } catch (error: any) {
      setApiError(error.response?.data?.message || 'Erro ao salvar.');
    } finally {
      setIsUploadingFoto(false);
    }
  };

  const handleGaleriaUpload = async (e: ChangeEvent<HTMLInputElement>, tipo: TipoFotoEnum) => {
    if (!promotoraToEdit) return;
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setIsUploadingFoto(true);
    try {
      const result = await adminUploadGaleria(promotoraToEdit.id, files, tipo);
      if (result.success) {
        toast.success("Fotos enviadas!");
        tipo === TipoFotoEnum.ROSTO ? setGaleriaRosto(result.fotos) : setGaleriaCorpo(result.fotos);
      }
    } catch { toast.error("Erro no upload."); }
    finally { setIsUploadingFoto(false); e.target.value = ''; }
  };

  const handleDeleteFoto = async (id: number, tipo: TipoFotoEnum) => {
    if (!promotoraToEdit) return;
    try {
      await adminDeleteFotoGaleria(promotoraToEdit.id, id);
      toast.success("Foto removida.");
      const filterFn = (f: PromotoraFotoInterface) => f.id !== id;
      tipo === TipoFotoEnum.ROSTO ? setGaleriaRosto(prev => prev.filter(filterFn)) : setGaleriaCorpo(prev => prev.filter(filterFn));
    } catch { toast.error("Erro ao remover."); }
  };

  const handleDownload = async (action: () => Promise<any>) => {
    setIsDownloading(true);
    try { await action(); toast.success("Download iniciado."); }
    catch { toast.error("Erro no download."); }
    finally { setIsDownloading(false); }
  };

  const isProcessing = isSubmitting || isFetchingDetails || isUploadingFoto || isDownloading;

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
        
        <div className="relative bg-white w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-5xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
          
          {isProcessing && (
            <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
              <p className="text-gray-600 font-medium">Processando...</p>
            </div>
          )}

          {/* HEADER */}
          <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-50 border border-gray-100 text-[#e30613] rounded-xl flex items-center justify-center shrink-0">
                <User size={20} />
              </div>
              <div>
                <h2 className="text-lg md:text-xl font-bold text-gray-800 leading-tight">
                  {isEditing ? 'Editar Promotora' : 'Nova Promotora'}
                </h2>
                <p className="text-xs text-gray-500 hidden sm:block">Gerencie cadastro, fotos e perfil.</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X size={24} />
            </button>
          </div>

          <div className="flex border-b border-gray-200 bg-gray-50/50 px-6 shrink-0">
            <button type="button" onClick={() => setActiveTab('dados')} className={cn("px-4 py-3 text-sm font-medium border-b-2 transition-colors", activeTab === 'dados' ? "border-[#e30613] text-[#e30613]" : "border-transparent text-gray-500 hover:text-gray-700")}>Dados Cadastrais</button>
            <button type="button" onClick={() => setActiveTab('galeria')} disabled={!isEditing} className={cn("px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2", activeTab === 'galeria' ? "border-[#e30613] text-[#e30613]" : "border-transparent text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed")}>Galeria de Fotos {!isEditing && <span className="text-[10px] bg-gray-200 px-1.5 rounded text-gray-500">Salve 1º</span>}</button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-8 bg-gray-50/30">

              {activeTab === 'dados' && (
                <>
                  <section className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-6 items-center md:items-start">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-24 h-24 rounded-full border-2 border-gray-100 shadow-inner overflow-hidden relative group">
                            {fotoPreview ? <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-50 flex items-center justify-center text-gray-300"><User size={40} /></div>}
                            <label className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white">
                              <Camera size={24} />
                              <input type="file" className="hidden" accept="image/*" onChange={handleFotoChange} />
                            </label>
                        </div>
                        {isEditing && fotoPreview && !fotoFile && (
                            <button type="button" onClick={() => handleDownload(() => adminDownloadFotoPerfil(promotoraToEdit!.id, getValues('nome')))} className="text-xs text-blue-600 hover:underline flex items-center gap-1"><Download size={12}/> Baixar Foto</button>
                        )}
                      </div>
                      <div className="flex-1 w-full space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="w-full">
                                <label className={labelClass}>Situação</label>
                                <div className={selectWrapperClass}>
                                    <select {...register('situacao')} className={cn(inputClass, "appearance-none cursor-pointer")}>
                                        <option value={SituacaoPromotoraEnum.ATIVO}>Ativo</option>
                                        <option value={SituacaoPromotoraEnum.INATIVO}>Inativo</option>
                                    </select>
                                    <ChevronDown className={selectArrowClass} />
                                </div>
                            </div>
                            <div className="w-full"><label className={labelClass}>Nome Completo *</label><input {...register('nome')} className={inputClass} />{errors.nome && <span className="text-red-500 text-xs">{errors.nome.message}</span>}</div>
                          </div>
                      </div>
                  </section>

                  <section>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200"><User size={16} className="text-[#e30613]" /> Dados Pessoais</h3>
                      <div className="grid grid-cols-12 gap-3 md:gap-5">
                        <div className="col-span-12 md:col-span-3">
                            <label className={labelClass}>CPF *</label>
                            <Controller name="cpf" control={control} render={({ field }) => (
                              <input {...field} value={field.value || ''} onChange={(e) => field.onChange(maskCPF(e.target.value))} className={inputClass} maxLength={14} />
                            )} />
                            {errors.cpf && <p className="text-red-500 text-xs mt-1">{errors.cpf.message}</p>}
                        </div>
                        <div className="col-span-12 md:col-span-3"><label className={labelClass}>Nascimento *</label><input type="date" {...register('data_nascimento')} className={inputClass} />{errors.data_nascimento && <p className="text-red-500 text-xs mt-1">{errors.data_nascimento.message}</p>}</div>
                        <div className="col-span-6 md:col-span-3"><label className={labelClass}>Altura (cm)</label><input type="number" placeholder="ex: 165" {...register('altura')} className={inputClass} /></div>
                        <div className="col-span-6 md:col-span-3"><label className={labelClass}>Manequim</label><input type="number" placeholder="ex: 38" {...register('manequim')} className={inputClass} /></div>
                        <div className="col-span-12 md:col-span-4">
                            <label className={labelClass}>Telefone *</label>
                            <Controller name="telefone" control={control} render={({ field }) => (
                              <input {...field} value={field.value || ''} onChange={(e) => field.onChange(maskPhone(e.target.value))} className={inputClass} maxLength={15} />
                            )} />
                        </div>
                        <div className="col-span-12 md:col-span-4"><label className={labelClass}>Instagram</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">@</span><input {...register('instagram')} className={cn(inputClass, "pl-7")} /></div></div>
                      </div>
                  </section>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <section className="bg-white p-4 border border-gray-200 rounded-lg shadow-sm">
                          <MultiSelect
                            label="Perfis de Atuação"
                            placeholder="Selecione os perfis..."
                            options={availablePerfis.map(p => ({ id: p.id, label: p.nome }))}
                            selectedIds={selectedPerfis}
                            onChange={handlePerfisChange}
                            onManageClick={() => setIsGerenciarPerfisOpen(true)}
                            manageLabel="Gerenciar Perfis"
                          />
                      </section>

                      <section className="bg-white p-4 border border-gray-200 rounded-lg shadow-sm">
                          <MultiSelect
                            label="Experiências Específicas"
                            placeholder="Selecione as experiências..."
                            options={availableExperiencias.map(e => ({ id: e.id, label: e.descricao }))}
                            selectedIds={selectedExpIds}
                            onChange={handleExperienciasChange}
                            onManageClick={() => setIsQuickAddModalOpen(true)}
                            manageLabel="Nova Experiência"
                          />
                      </section>
                  </div>

                  <section>
                      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4 pb-2 border-b border-gray-200"><MapPin size={16} className="text-[#e30613]" /> Endereço & Acesso</h3>
                      <div className="grid grid-cols-12 gap-3 md:gap-5">
                        <div className="col-span-4 md:col-span-3">
                            <label className={labelClass}>CEP</label>
                            <div className="relative">
                              <Controller name="endereco.cep" control={control} render={({ field }) => (
                                  <input {...field} value={field.value || ''} onChange={(e) => { const v = maskCEP(e.target.value); field.onChange(v); if(v.replace(/\D/g, '').length === 8) handleConsultaCep(v); }} className={cn(inputClass, "pr-8")} maxLength={9} />
                              )} />
                              {isConsultingCep && <Loader2 size={14} className="animate-spin absolute right-2 top-3 text-gray-400"/>}
                            </div>
                        </div>
                        <div className="col-span-8 md:col-span-6"><label className={labelClass}>Logradouro</label><input {...register('endereco.logradouro')} className={inputClass} /></div>
                        <div className="col-span-4 md:col-span-3"><label className={labelClass}>Número</label><input {...register('endereco.numero')} className={inputClass} /></div>
                        <div className="col-span-8 md:col-span-4"><label className={labelClass}>Bairro</label><input {...register('endereco.bairro')} className={inputClass} /></div>
                        <div className="col-span-8 md:col-span-4"><label className={labelClass}>Cidade</label><input {...register('endereco.cidade')} className={inputClass} /></div>
                        <div className="col-span-4 md:col-span-4">
                            <label className={labelClass}>UF</label>
                            <div className={selectWrapperClass}>
                                  <select {...register('endereco.estado')} className={cn(inputClass, "appearance-none cursor-pointer")}>
                                      <option value="">...</option>
                                      {ufsBrasil.map(uf => <option key={uf.sigla} value={uf.sigla}>{uf.sigla}</option>)}
                                  </select>
                                  <ChevronDown className={selectArrowClass} />
                            </div>
                        </div>
                        <div className="col-span-12 border-t border-gray-100 my-2"></div>
                        <div className="col-span-12 md:col-span-6"><label className={labelClass}>Usuário (Login) *</label><input {...register('username')} className={inputClass} /></div>
                        <div className="col-span-12 md:col-span-6"><label className={labelClass}>{isEditing ? 'Nova Senha' : 'Senha *'}</label><input type="password" {...register('senha')} className={inputClass} /></div>
                      </div>
                  </section>

                  {isEditing && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <section>
                            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4"><Star size={16} className="text-[#e30613]" /> Histórico</h3>
                            {avaliacoes.length > 0 ? (
                              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-60 overflow-y-auto space-y-3">
                                  {avaliacoes.map(av => (
                                      <div key={av.id} className="bg-white p-3 rounded border border-gray-100 text-xs">
                                          <div className="flex justify-between text-gray-400 mb-1">
                                            <div className="flex text-yellow-500">{[...Array(5)].map((_, i) => <Star key={i} size={10} fill={i < av.nota ? "currentColor" : "none"}/>)}</div>
                                            <span>{format(new Date(av.data_avaliacao), 'dd/MM/yyyy')}</span>
                                          </div>
                                          <p className="text-gray-700 italic">"{av.comentario || 'Sem comentário'}"</p>
                                      </div>
                                  ))}
                              </div>
                            ) : <div className="text-sm text-gray-400 italic bg-gray-50 p-4 rounded border border-dashed border-gray-200">Sem avaliações.</div>}
                        </section>
                        <section>
                            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 uppercase tracking-wide mb-4"><Calendar size={16} className="text-[#e30613]" /> Eventos</h3>
                            {eventos.length > 0 ? (
                              <div className="space-y-2">
                                  {eventos.map(ev => (
                                      <div key={ev.id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded text-sm hover:border-red-200 transition-colors">
                                          <div className="flex flex-col"><span className="font-bold text-gray-700">#{ev.codigo}</span><span className="text-xs text-gray-500">R$ {ev.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span></div>
                                          <button type="button" onClick={() => navigate(`/eventos/${ev.id}/editar`)} className="text-[#e30613] hover:bg-red-50 p-1.5 rounded"><ExternalLink size={16} /></button>
                                      </div>
                                  ))}
                              </div>
                            ) : <div className="text-sm text-gray-400 italic bg-gray-50 p-4 rounded border border-dashed border-gray-200">Nenhum evento.</div>}
                        </section>
                      </div>
                  )}
                </>
              )}

              {activeTab === 'galeria' && (
                  <div className="space-y-8 h-full">
                      <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                          <div className="text-blue-800 text-sm"><span className="font-bold block">Central de Downloads</span>Baixe todas as fotos em um único arquivo.</div>
                          <button type="button" onClick={() => handleDownload(() => adminDownloadGaleriaZip(promotoraToEdit!.id, getValues('nome')))} disabled={!galeriaRosto.length && !galeriaCorpo.length} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow-sm text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"><Download size={16} /> Baixar Galeria (.zip)</button>
                      </div>

                      <div className="space-y-4">
                          <div className="flex justify-between items-end border-b border-gray-200 pb-2">
                              <div><h3 className="text-sm font-bold text-gray-800 uppercase flex items-center gap-2"><ImageIcon size={16} className="text-[#e30613]"/> Fotos de Rosto</h3></div>
                              <div className="flex gap-2">
                                  <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-colors"><Plus size={14} /> Adicionar<input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleGaleriaUpload(e, TipoFotoEnum.ROSTO)} /></label>
                                  {galeriaRosto.length > 0 && <button type="button" onClick={() => handleDownload(() => adminDownloadGaleriaZip(promotoraToEdit!.id, getValues('nome'), TipoFotoEnum.ROSTO))} className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-colors"><Download size={14} /> ZIP</button>}
                              </div>
                          </div>
                          {galeriaRosto.length === 0 ? <div className="h-24 bg-gray-50 border border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 text-xs">Sem fotos de rosto.</div> : (
                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                                  {galeriaRosto.map(foto => (
                                      <div key={foto.id} className="group relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden border border-gray-200 shadow-sm cursor-zoom-in" onClick={() => setViewingImage(foto.url)}>
                                          <img src={foto.url} alt="Galeria" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 p-1 rounded-full"><Maximize2 size={12} className="text-white"/></div>
                                          
                                          {/* Controles (Stop Propagation para não abrir o modal ao clicar neles) */}
                                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                              <button type="button" onClick={(e) => { e.stopPropagation(); handleDownload(() => adminDownloadFotoGaleria(foto.id)); }} className="bg-white/90 p-1.5 rounded-full text-blue-600 hover:text-blue-800 shadow-sm"><Download size={12}/></button>
                                              <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteFoto(foto.id, TipoFotoEnum.ROSTO); }} className="bg-white/90 p-1.5 rounded-full text-red-600 hover:text-red-800 shadow-sm"><Trash2 size={12}/></button>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          )}
                      </div>
                      
                      <div className="space-y-4">
                          <div className="flex justify-between items-end border-b border-gray-200 pb-2">
                              <div><h3 className="text-sm font-bold text-gray-800 uppercase flex items-center gap-2"><ImageIcon size={16} className="text-[#e30613]"/> Fotos de Corpo</h3></div>
                              <div className="flex gap-2">
                                  <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-colors"><Plus size={14} /> Adicionar<input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleGaleriaUpload(e, TipoFotoEnum.CORPO)} /></label>
                                  {galeriaCorpo.length > 0 && <button type="button" onClick={() => handleDownload(() => adminDownloadGaleriaZip(promotoraToEdit!.id, getValues('nome'), TipoFotoEnum.CORPO))} className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-2 transition-colors"><Download size={14} /> ZIP</button>}
                              </div>
                          </div>
                          {galeriaCorpo.length === 0 ? <div className="h-24 bg-gray-50 border border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 text-xs">Sem fotos de corpo.</div> : (
                              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                                  {galeriaCorpo.map(foto => (
                                      <div key={foto.id} className="group relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden border border-gray-200 shadow-sm cursor-zoom-in" onClick={() => setViewingImage(foto.url)}>
                                          <img src={foto.url} alt="Galeria" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 p-1 rounded-full"><Maximize2 size={12} className="text-white"/></div>

                                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                              <button type="button" onClick={(e) => { e.stopPropagation(); handleDownload(() => adminDownloadFotoGaleria(foto.id)); }} className="bg-white/90 p-1.5 rounded-full text-blue-600 hover:text-blue-800 shadow-sm"><Download size={12}/></button>
                                              <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteFoto(foto.id, TipoFotoEnum.CORPO); }} className="bg-white/90 p-1.5 rounded-full text-red-600 hover:text-red-800 shadow-sm"><Trash2 size={12}/></button>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          )}
                      </div>
                  </div>
              )}
              
              {apiError && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">{apiError}</div>}
            </div>

            <div className="p-4 md:p-6 bg-white border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
              <button type="button" onClick={onClose} disabled={isProcessing} className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors">Cancelar</button>
              <button type="submit" disabled={isProcessing} className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg bg-[#e30613] text-white font-medium hover:bg-[#c90511] shadow-lg shadow-red-100 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95">{isProcessing ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}<span className="sm:hidden">Salvar</span><span className="hidden sm:inline">Salvar Dados</span></button>
            </div>
          </form>
        </div>

        <ExperienciaQuickAddModal
          isOpen={isQuickAddModalOpen}
          onClose={() => setIsQuickAddModalOpen(false)}
          onSuccess={(novaExp) => {
              setAvailableExperiencias(prev => [...prev, novaExp]);
              appendExp({ experiencia_id: novaExp.id, tempo_em_meses: null });
              setIsQuickAddModalOpen(false);
          }}
        />
        <GerenciarPerfisModal isOpen={isGerenciarPerfisOpen} onClose={() => setIsGerenciarPerfisOpen(false)} onChange={refreshPerfis} />
      </div>

      {/* --- VISUALIZADOR DE IMAGEM (LIGHTBOX) --- */}
      {viewingImage && (
        <div 
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setViewingImage(null)}
        >
          {/* Botão Fechar */}
          <button 
            type="button"
            className="absolute top-4 right-4 p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-colors z-[70]"
            onClick={() => setViewingImage(null)}
          >
            <X size={32} />
          </button>

          {/* Imagem */}
          <img 
            src={viewingImage} 
            alt="Visualização Ampliada" 
            className="max-w-full max-h-[90vh] w-auto h-auto object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()} // Evita fechar ao clicar na imagem
          />
        </div>
      )}
    </>
  );
};

export default PromotoraFormModal;