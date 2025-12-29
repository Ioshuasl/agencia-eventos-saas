'use client';

import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import {
  TrashIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  ChevronLeftIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Image as ImageIcon,
  Loader2,
  XIcon,
  Camera
} from 'lucide-react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';

// Schemas e Tipos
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

// Componentes UI
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/Input';
import { MaskedInput } from '@/components/ui/MaskedInput';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import ExperienciaQuickAddModal from '@/pages/Admin/Experiencias/components/ExperienciaQuickAddModal';
import { PromotoraBottomNav } from '../components/PromotoraBottomNav';

// --- SUB-COMPONENTES AUXILIARES ---

// 1. Accordion para Mobile (Seção Expansível)
const MobileSection = ({ 
  title, 
  icon: Icon, 
  children, 
  defaultOpen = false,
  hasError = false
}: { 
  title: string; 
  icon?: any; 
  children: ReactNode; 
  defaultOpen?: boolean;
  hasError?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={cn(
      "bg-white rounded-xl shadow-sm border overflow-hidden transition-all duration-300 mb-3",
      hasError ? "border-red-400 ring-1 ring-red-100" : "border-gray-100"
    )}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-white active:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          {Icon && <Icon className={cn("w-5 h-5", hasError ? "text-red-500" : "text-[#e30613]")} />}
          <span className={cn("font-semibold text-gray-800", hasError && "text-red-600")}>{title}</span>
        </div>
        {isOpen ? <ChevronUpIcon className="w-5 h-5 text-gray-400" /> : <ChevronDownIcon className="w-5 h-5 text-gray-400" />}
      </button>
      
      <div className={cn("transition-all duration-300 ease-in-out", isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden")}>
        <div className="p-4 pt-0 border-t border-gray-50">
          {children}
        </div>
      </div>
    </div>
  );
};

// 2. Widget de Fotos Otimizado
const PhotoWidget = ({
  title,
  existingPhotos,
  newFiles,
  onAdd,
  onRemoveNew,
  onDeleteExisting,
  minPhotos = 3,
  isSubmitting
}: {
  title: string;
  tipo: TipoFotoEnum;
  existingPhotos: { id: number; url: string }[];
  newFiles: File[];
  onAdd: (e: ChangeEvent<HTMLInputElement>) => void;
  onRemoveNew: (index: number) => void;
  onDeleteExisting: (id: number) => void;
  minPhotos?: number;
  isSubmitting: boolean;
}) => {
  const total = existingPhotos.length + newFiles.length;
  const isMissing = total < minPhotos;

  return (
    <div className="mt-4 first:mt-0">
      <div className="flex justify-between items-center mb-3">
        <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          {title} 
          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border", isMissing ? "bg-red-50 text-red-600 border-red-100" : "bg-green-50 text-green-600 border-green-100")}>
            {total}/{minPhotos}
          </span>
        </h4>
        <Button asChild variant="outline" size="sm" className="h-9 border-[#e30613] text-[#e30613] hover:bg-red-50 active:scale-95 transition-transform">
          <label className="cursor-pointer font-medium flex items-center gap-2">
            <Camera className="w-4 h-4" />
            Adicionar
            <input type="file" multiple accept="image/*" className="hidden" onChange={onAdd} disabled={isSubmitting} />
          </label>
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* Fotos Existentes */}
        {existingPhotos.map((foto) => (
          <div key={foto.id} className="relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
            <img src={foto.url} className="w-full h-full object-cover" alt="Galeria" />
            <button 
              type="button" 
              onClick={() => onDeleteExisting(foto.id)} 
              className="absolute top-1 right-1 bg-white/90 p-1.5 rounded-full text-red-600 shadow-sm active:scale-90 transition-transform z-10"
            >
              <TrashIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {/* Novas Fotos */}
        {newFiles.map((file, idx) => (
          <div key={`new-${idx}`} className="relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden border-2 border-green-400 shadow-sm">
            <img src={URL.createObjectURL(file)} className="w-full h-full object-cover opacity-90" alt="Preview" />
            <button 
              type="button" 
              onClick={() => onRemoveNew(idx)} 
              className="absolute top-1 right-1 bg-white/90 p-1.5 rounded-full text-red-600 shadow-sm active:scale-90 transition-transform z-10"
            >
              <TrashIcon className="w-3.5 h-3.5" />
            </button>
            <div className="absolute bottom-0 left-0 right-0 bg-green-500/90 text-white text-[9px] text-center py-0.5 font-bold uppercase tracking-wider">
              Novo
            </div>
          </div>
        ))}

        {/* Placeholder Vazio */}
        {total === 0 && (
          <div className="col-span-3 py-6 flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-lg bg-gray-50/50">
            <ImageIcon className="w-8 h-8 text-gray-300 mb-2" />
            <span className="text-xs text-gray-400 text-center">Nenhuma foto adicionada</span>
          </div>
        )}
      </div>
      {isMissing && <p className="text-xs text-red-500 mt-2 font-medium">Mínimo de {minPhotos} fotos necessárias.</p>}
    </div>
  );
};

// --- TIPO LOCAL ---
interface ExistingFoto {
  id: number;
  url: string;
  tipo: string;
}

// --- PÁGINA PRINCIPAL ---
const PromotoraAutoCadastroPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, user } = useAuth();
  
  const isEditing = location.pathname.includes('/perfil');

  // Estados Gerais
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Estados Auxiliares
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);

  // Estados de Mídia
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [filesRosto, setFilesRosto] = useState<File[]>([]);
  const [filesCorpo, setFilesCorpo] = useState<File[]>([]);
  const [existingFotosRosto, setExistingFotosRosto] = useState<ExistingFoto[]>([]);
  const [existingFotosCorpo, setExistingFotosCorpo] = useState<ExistingFoto[]>([]);

  // Estilo Mobile Input Focus (Aumenta a área de toque e visibilidade)
  const focusStyle = "h-12 text-base focus-visible:border-[#e30613] focus-visible:ring-[#e30613] touch-manipulation";

  // Configuração do Formulário
  const { register, handleSubmit, formState: { errors, isSubmitting }, control, watch, setValue, reset } = useForm({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur',
    defaultValues: {
      situacao: SituacaoPromotoraEnum.INATIVO,
      nome: '', cpf: '', instagram: '', telefone: '', data_nascimento: '',
      username: '', senha: '', possui_carro: false, possui_moto: false,
      altura: undefined,
      manequim: undefined,
      perfis: [],
      chave_pix: '', tipo_chave_pix: undefined, experiencias: [],
      endereco: {
        logradouro: '', numero: '', bairro: '', cep: '', cidade: '',
        estado: undefined, complemento: ''
      }
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "experiencias"
  });

  const tipoChavePix = watch('tipo_chave_pix');
  const cpfValue = watch('cpf');
  const telefoneValue = watch('telefone');

  // 1. Carregar Experiências
  useEffect(() => {
    getExperiencias().then(setAvailableExperiencias).catch(() => toast.error('Erro ao carregar lista de experiências.'));
  }, []);

  // 2. Carregar Dados da Promotora (Edição)
  useEffect(() => {
    if (isEditing && user?.id) {
      const loadPromotoraData = async () => {
        setIsLoadingData(true);
        try {
          const promotoraId = Number(user.id);
          const data = await getPromotoraById(promotoraId);

          reset({
            nome: data.nome,
            cpf: data.cpf,
            instagram: data.instagram,
            telefone: data.telefone,
            data_nascimento: data.data_nascimento,
            username: data.username,
            senha: '', 
            possui_carro: Boolean(data.possui_carro),
            possui_moto: Boolean(data.possui_moto),
            altura: Number(data.altura),
            manequim: Number(data.manequim),
            situacao: data.situacao as SituacaoPromotoraEnum,
            tipo_chave_pix: data.tipo_chave_pix as TipoChavePixEnum,
            chave_pix: data.chave_pix,
            endereco: {
              logradouro: data.endereco.logradouro,
              numero: data.endereco.numero,
              bairro: data.endereco.bairro,
              cep: data.endereco.cep,
              cidade: data.endereco.cidade,
              estado: data.endereco.estado as any,
              complemento: data.endereco.complemento
            },
            experiencias: data.experiencias?.map(exp => ({
              experiencia_id: exp.id, 
              tempo_em_meses: null
            })) || []
          });

          if (data.foto_url) setFotoPreview(data.foto_url);

          if (data.fotos_galeria && Array.isArray(data.fotos_galeria)) {
            setExistingFotosRosto(data.fotos_galeria.filter((f: any) => f.tipo === 'ROSTO'));
            setExistingFotosCorpo(data.fotos_galeria.filter((f: any) => f.tipo === 'CORPO'));
          }

        } catch (error) {
          toast.error("Erro ao carregar seus dados.");
        } finally {
          setIsLoadingData(false);
        }
      };
      loadPromotoraData();
    }
  }, [isEditing, user, reset]);

  // 3. Convite VIP
  useEffect(() => {
    if (!isEditing && searchParams.get('invite') === 'vip_access') {
      setValue('situacao', SituacaoPromotoraEnum.ATIVO);
    }
  }, [searchParams, setValue, isEditing]);

  // 4. Automação PIX
  useEffect(() => {
    if (tipoChavePix === TipoChavePixEnum.CPF) {
      setValue('chave_pix', (cpfValue || '').replace(/[^\d]/g, ''));
    } else if (tipoChavePix === TipoChavePixEnum.Telefone) {
      setValue('chave_pix', (telefoneValue || '').replace(/[^\d]/g, ''));
    }
  }, [tipoChavePix, cpfValue, telefoneValue, setValue]);

  // --- Handlers ---

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error("Use JPG, PNG ou WebP.");
        return;
      }
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleGaleriaChange = (e: ChangeEvent<HTMLInputElement>, tipo: TipoFotoEnum) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(f => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 10 * 1024 * 1024);
    
    if (tipo === TipoFotoEnum.ROSTO) setFilesRosto(prev => [...prev, ...validFiles]);
    else setFilesCorpo(prev => [...prev, ...validFiles]);
    
    e.target.value = '';
  };

  const removeFileFromList = (index: number, tipo: TipoFotoEnum) => {
    if (tipo === TipoFotoEnum.ROSTO) setFilesRosto(prev => prev.filter((_, i) => i !== index));
    else setFilesCorpo(prev => prev.filter((_, i) => i !== index));
  };

  const handleDeleteExisting = async (fotoId: number, tipo: TipoFotoEnum) => {
    if (!confirm("Tem certeza que deseja excluir esta foto permanentemente?")) return;
    try {
      await selfDeleteFotoGaleria(fotoId);
      toast.success("Foto excluída.");
      if (tipo === TipoFotoEnum.ROSTO) setExistingFotosRosto(prev => prev.filter(f => f.id !== fotoId));
      else setExistingFotosCorpo(prev => prev.filter(f => f.id !== fotoId));
    } catch {
      toast.error("Erro ao excluir.");
    }
  };

  const handleConsultaCep = async (val: string) => {
    if (val.length < 8) return;
    setIsConsultingCep(true);
    setApiError(null);
    try {
      const data = await buscarCEP(val);
      setValue('endereco.logradouro', data.street);
      setValue('endereco.bairro', data.neighborhood);
      setValue('endereco.cidade', data.city);
      setValue('endereco.estado', data.state as any);
      toast.success("Endereço encontrado!");
    } catch (e: any) {
      toast.error(e.message || "CEP não encontrado.");
    } finally {
      setIsConsultingCep(false);
    }
  };

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);

    const totalRosto = existingFotosRosto.length + filesRosto.length;
    const totalCorpo = existingFotosCorpo.length + filesCorpo.length;

    if (!fotoPreview) return toast.error("A foto de perfil é obrigatória.");
    if (totalRosto < 3) return toast.error(`Mínimo 3 fotos de rosto.`);
    if (totalCorpo < 3) return toast.error(`Mínimo 3 fotos de corpo.`);

    try {
      let promotoraId: number | undefined;

      if (isEditing) {
        if (!user?.id) throw new Error("Usuário não identificado.");
        promotoraId = Number(user.id);
        const payload = { ...data };
        if (!payload.senha) delete payload.senha;
        await updatePromotora(promotoraId, payload);
        toast.success('Perfil atualizado!');
      } else {
        const novaPromotora = await autoCadastroPromotora(data);
        promotoraId = novaPromotora.id;
        toast.success('Cadastro realizado!');
        
        if (data.senha) {
           // Login automático após cadastro
           const credentials = await loginService({ login: data.username, senha: data.senha }, 'promotora');
           login(credentials, 'promotora');
        } else {
           navigate('/promotora/login');
           return;
        }
      }

      // Uploads Paralelos
      const uploads = [];
      if (fotoFile) uploads.push(uploadFotoPromotora(fotoFile));
      if (filesRosto.length > 0) uploads.push(selfUploadGaleria(filesRosto, TipoFotoEnum.ROSTO));
      if (filesCorpo.length > 0) uploads.push(selfUploadGaleria(filesCorpo, TipoFotoEnum.CORPO));

      // Aguarda todos os uploads terminarem (mesmo com erro em algum)
      await Promise.allSettled(uploads);

      navigate('/promotora/dashboard');

    } catch (error: any) {
      const msg = error.response?.data?.message || 'Erro ao processar.';
      setApiError(msg);
      toast.error(msg);
    }
  };

  if (isLoadingData) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50">
        <Loader2 className="w-10 h-10 animate-spin text-[#e30613] mb-4" />
        <p className="text-gray-600">Carregando perfil...</p>
      </div>
    );
  }

  return (
    <>
      <main className="min-h-screen bg-gray-50 pb-32"> {/* Espaço para o Sticky Footer */}
        <title>{isEditing ? 'Meu Perfil' : 'Cadastro de Promotora'}</title>

        {/* --- HEADER MOBILE --- */}
        <div className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3 shadow-[0_2px_4px_rgba(0,0,0,0.02)]">
          <Button asChild variant="ghost" size="icon" className="-ml-2 active:bg-gray-50">
            <Link to={isEditing ? "/promotora/dashboard" : "/promotora/login"}>
              <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
            </Link>
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-gray-900 truncate leading-tight">
              {isEditing ? 'Editar Perfil' : 'Criar Conta'}
            </h1>
            <p className="text-xs text-gray-500 truncate">
              {isEditing ? 'Mantenha seus dados atualizados' : 'Junte-se ao nosso time'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-4 max-w-lg mx-auto">
          
          {/* --- FOTO DE PERFIL (DESTAQUE) --- */}
          <div className="flex flex-col items-center py-4">
            <div className="relative w-32 h-32 rounded-full border-4 border-white shadow-md overflow-hidden bg-gray-200">
               {fotoPreview ? (
                 <img src={fotoPreview} alt="Perfil" className="w-full h-full object-cover" />
               ) : (
                 <div className="flex items-center justify-center h-full text-gray-400">
                   <ImageIcon className="w-10 h-10"/>
                 </div>
               )}
            </div>
            <Button asChild variant="secondary" size="sm" className="mt-[-16px] z-10 bg-white rounded-full shadow-sm text-xs border border-gray-200 text-[#e30613] hover:bg-gray-50">
              <label className="cursor-pointer flex items-center gap-1 px-3 py-1">
                <Camera className="w-3.5 h-3.5" /> 
                {isEditing ? 'Alterar' : 'Adicionar Foto'}
                <input type="file" className="hidden" accept="image/*" onChange={handleFotoChange} />
              </label>
            </Button>
          </div>

          {/* --- ACCORDION 1: DADOS PESSOAIS --- */}
          <MobileSection title="Dados Pessoais" icon={CheckIcon} defaultOpen={true} hasError={!!errors.nome || !!errors.cpf || !!errors.telefone}>
            <div className="space-y-4">
              <Input label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={focusStyle} />
              
              <Controller name="cpf" control={control} render={({ field }) => (
                <MaskedInput label="CPF *" mask="000.000.000-00" unmask value={field.value} onAccept={field.onChange} error={errors.cpf?.message} className={focusStyle} inputMode="numeric" />
              )} />
              
              <div className="grid grid-cols-2 gap-3">
                 <Input label="Nascimento *" type="date" {...register('data_nascimento')} error={errors.data_nascimento?.message} className={focusStyle} />
                 
                 <Controller name="telefone" control={control} render={({ field }) => (
                  <MaskedInput label="WhatsApp *" mask="(00) 00000-0000" unmask value={field.value} onAccept={field.onChange} error={errors.telefone?.message} className={focusStyle} inputMode="tel" />
                )} />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                 <Input label="Altura (cm)" type="number" placeholder="165" {...register('altura')} className={focusStyle} inputMode="numeric" />
                 <Input label="Manequim" type="number" placeholder="38" {...register('manequim')} className={focusStyle} inputMode="numeric" />
              </div>
              
              <Input label="Instagram (sem @)" {...register('instagram')} className={focusStyle} autoCapitalize="none" autoCorrect="off" />
            </div>
          </MobileSection>

          {/* --- ACCORDION 2: GALERIA DE FOTOS --- */}
          <MobileSection title="Minhas Fotos" icon={ImageIcon} defaultOpen={true}>
            <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-800 mb-4 border border-blue-100 leading-relaxed">
              <strong>Dica:</strong> Envie fotos com boa iluminação. Evite óculos escuros e filtros pesados.
            </div>
            
            <PhotoWidget 
              title="Fotos de Rosto" 
              tipo={TipoFotoEnum.ROSTO} 
              existingPhotos={existingFotosRosto} 
              newFiles={filesRosto} 
              onAdd={(e) => handleGaleriaChange(e, TipoFotoEnum.ROSTO)}
              onRemoveNew={(i) => removeFileFromList(i, TipoFotoEnum.ROSTO)}
              onDeleteExisting={(id) => handleDeleteExisting(id, TipoFotoEnum.ROSTO)}
              isSubmitting={isSubmitting}
            />
            
            <div className="my-6 border-t border-gray-100" />
            
            <PhotoWidget 
              title="Fotos de Corpo Inteiro" 
              tipo={TipoFotoEnum.CORPO} 
              existingPhotos={existingFotosCorpo} 
              newFiles={filesCorpo} 
              onAdd={(e) => handleGaleriaChange(e, TipoFotoEnum.CORPO)}
              onRemoveNew={(i) => removeFileFromList(i, TipoFotoEnum.CORPO)}
              onDeleteExisting={(id) => handleDeleteExisting(id, TipoFotoEnum.CORPO)}
              isSubmitting={isSubmitting}
            />
          </MobileSection>

          {/* --- ACCORDION 3: ENDEREÇO & TRANSPORTE --- */}
          <MobileSection title="Localização & Transporte" icon={CheckIcon}>
            <div className="space-y-4">
              <div className="relative">
                <Controller name="endereco.cep" control={control} render={({ field }) => (
                  <MaskedInput label="CEP *" mask="00000-000" unmask value={field.value || ''} onAccept={(v) => { field.onChange(v); if(String(v).length===8) handleConsultaCep(String(v)); }} className={cn(focusStyle, "pr-10")} inputMode="numeric" />
                )} />
                {isConsultingCep && <Loader2 className="absolute right-3 top-10 w-4 h-4 animate-spin text-gray-400" />}
              </div>
              
              <div className="grid grid-cols-[2fr_1fr] gap-3">
                 <Input label="Rua" {...register('endereco.logradouro')} className={focusStyle} readOnly />
                 <Input label="Número" {...register('endereco.numero')} className={focusStyle} inputMode="numeric" />
              </div>
              
              <Input label="Bairro" {...register('endereco.bairro')} className={focusStyle} />
              
              <div className="grid grid-cols-[2fr_1fr] gap-3">
                 <Input label="Cidade" {...register('endereco.cidade')} className={focusStyle} readOnly />
                 <div>
                    <label className="text-sm font-medium text-gray-700 block mb-1">UF</label>
                    <Controller name="endereco.estado" control={control} render={({ field }) => (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="h-12"><SelectValue placeholder="UF" /></SelectTrigger>
                        <SelectContent>
                          {ufsBrasil.map((uf) => (<SelectItem key={uf.sigla} value={uf.sigla}>{uf.sigla}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    )} />
                 </div>
              </div>
              
              <div className="flex gap-4 pt-2">
                <Controller control={control} name="possui_carro" render={({ field }) => (
                  <div className="flex items-center space-x-2 border border-gray-200 rounded-xl p-3 flex-1 justify-center bg-gray-50 active:bg-gray-100 transition-colors">
                    <Checkbox id="carro" checked={field.value} onCheckedChange={field.onChange} className="data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]" />
                    <Label htmlFor="carro" className="text-gray-700">Carro</Label>
                  </div>
                )} />
                <Controller control={control} name="possui_moto" render={({ field }) => (
                  <div className="flex items-center space-x-2 border border-gray-200 rounded-xl p-3 flex-1 justify-center bg-gray-50 active:bg-gray-100 transition-colors">
                    <Checkbox id="moto" checked={field.value} onCheckedChange={field.onChange} className="data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]" />
                    <Label htmlFor="moto" className="text-gray-700">Moto</Label>
                  </div>
                )} />
              </div>
            </div>
          </MobileSection>

          {/* --- ACCORDION 4: ACESSO & FINANCEIRO --- */}
          <MobileSection title="Acesso & Financeiro" icon={CheckIcon}>
            <div className="space-y-4">
              <Input label="Usuário de Login *" {...register('username')} className={focusStyle} autoCapitalize="none" error={errors.username?.message} />
              
              <Input label={isEditing ? 'Alterar Senha' : 'Criar Senha *'} type="password" {...register('senha')} className={focusStyle} error={errors.senha?.message} />
              
              <div className="pt-4 border-t border-gray-50">
                <label className="text-sm font-medium text-gray-700 block mb-1">Tipo de Chave Pix *</label>
                <Controller name="tipo_chave_pix" control={control} render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger className="h-12"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={TipoChavePixEnum.CPF}>CPF</SelectItem>
                      <SelectItem value={TipoChavePixEnum.Telefone}>Telefone</SelectItem>
                      <SelectItem value={TipoChavePixEnum.Email}>E-mail</SelectItem>
                      <SelectItem value={TipoChavePixEnum.Aleatoria}>Aleatória</SelectItem>
                    </SelectContent>
                  </Select>
                )} />
              </div>
              <Input label="Chave Pix *" {...register('chave_pix')} className={focusStyle} error={errors.chave_pix?.message} />
            </div>
          </MobileSection>

           {/* --- ACCORDION 5: EXPERIÊNCIAS --- */}
           <MobileSection title="Experiências" icon={CheckIcon}>
             <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between h-12 text-gray-500 font-normal">
                    Adicionar Experiência...
                    <ChevronsUpDownIcon className="ml-2 h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0 bg-white" align="start">
                  <Command>
                    <CommandInput placeholder="Buscar..." />
                    <CommandEmpty>
                        <Button variant="ghost" className="w-full text-xs" onClick={() => { setIsComboboxOpen(false); setIsQuickAddModalOpen(true); }}>
                            + Criar nova: "{availableExperiencias.length === 0 ? 'Nova' : '...'}"
                        </Button>
                    </CommandEmpty>
                    <CommandGroup className="max-h-60 overflow-y-auto">
                      {availableExperiencias.map((exp) => (
                        <CommandItem key={exp.id} onSelect={() => {
                          const exists = fields.findIndex(f => f.experiencia_id === exp.id);
                          if(exists >= 0) remove(exists); else append({ experiencia_id: exp.id, tempo_em_meses: null });
                        }}>
                          <div className={cn("mr-2 flex h-4 w-4 items-center justify-center border rounded", fields.some(f => f.experiencia_id === exp.id) ? "bg-[#e30613] border-[#e30613] text-white" : "opacity-50")}>
                            <CheckIcon className="h-3 w-3" />
                          </div>
                          {exp.descricao}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>

              <div className="flex flex-wrap gap-2 mt-4">
                {fields.map((field, idx) => (
                  <Badge key={field.id} variant="secondary" className="pl-3 pr-1 py-1.5 text-sm bg-white border border-gray-200 shadow-sm flex items-center gap-1">
                    {availableExperiencias.find(e => e.id === field.experiencia_id)?.descricao}
                    <button type="button" onClick={() => remove(idx)} className="p-1 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                        <XIcon className="w-3.5 h-3.5" />
                    </button>
                  </Badge>
                ))}
                {fields.length === 0 && <span className="text-sm text-gray-400 italic px-2">Nenhuma selecionada</span>}
              </div>
           </MobileSection>

           {/* Feedback de Erro Geral */}
           {apiError && <div className="p-4 bg-red-50 text-red-600 text-center rounded-lg text-sm border border-red-100">{apiError}</div>}
           
           <div className="h-4" /> {/* Spacer Final */}

           {isEditing && (
             <div className="pt-4 pb-2 flex gap-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1 h-12 font-semibold border-gray-300"
                  onClick={() => navigate('/promotora/dashboard')}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <LoadingButton 
                  onClick={handleSubmit(onSubmit)} 
                  isLoading={isSubmitting} 
                  className="flex-[2] h-12 bg-[#e30613] hover:bg-[#c40510] text-white font-bold text-lg shadow-sm"
                >
                  Salvar Alterações
                </LoadingButton>
             </div>
          )}

          {/* Feedback de Erro Geral */}
          {apiError && <div className="p-4 bg-red-50 text-red-600 text-center rounded-lg text-sm border border-red-100">{apiError}</div>}
           
          <div className="h-4" />
        </form>

        {!isEditing && (
          <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-200 p-4 px-6 z-50 flex gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] safe-area-bottom">
            <Button 
              type="button" 
              variant="outline" 
              className="flex-1 h-12 font-semibold text-gray-600 border-gray-300"
              onClick={() => navigate('/promotora/login')}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <LoadingButton 
              onClick={handleSubmit(onSubmit)} 
              isLoading={isSubmitting} 
              className="flex-[2] h-12 bg-[#e30613] hover:bg-[#c40510] text-white font-bold text-lg shadow-lg"
            >
              Finalizar
            </LoadingButton>
          </div>
        )}

        {/* EXIBIR NAVEGAÇÃO APENAS SE ESTIVER LOGADA (EDIÇÃO) */}
        {isEditing && <PromotoraBottomNav />}

      </main>
      
      <ExperienciaQuickAddModal 
        isOpen={isQuickAddModalOpen} 
        onClose={() => setIsQuickAddModalOpen(false)} 
        onSuccess={(n) => { 
            setAvailableExperiencias(p => [...p, n]); 
            append({ experiencia_id: n.id, tempo_em_meses: null }); 
            setIsQuickAddModalOpen(false); 
        }} 
      />
    </>
  );
};

export default PromotoraAutoCadastroPage;