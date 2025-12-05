import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { 
  TrashIcon, 
  CheckIcon, 
  ChevronsUpDownIcon, 
  PlusCircleIcon, 
  UploadCloudIcon, 
  Image as ImageIcon,
  Loader2,
  XIcon 
} from 'lucide-react';
import { format } from 'date-fns';
import { Rating } from 'react-simple-star-rating';
import { useNavigate } from 'react-router-dom';

// Tipos e Interfaces
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';
import { type PromotoraInterface, type PromotoraFotoInterface } from '../../../../types/Promotora/PromotoraInterface';
import { type ExperienciaInterface } from '../../../../types/Experiencia/ExperienciaInterface';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';
import { promotoraSchema, type PromotoraFormData } from '../../../../schemas/PromotoraSchema';

// Enums e Constantes
import { TipoChavePixEnum } from '../../../../enum/TipoChavePixEnum';
import { TipoFotoEnum } from '../../../../enum/TipoFotoEnum';
import { ManequimEnum } from '../../../../enum/ManequimEnum'; // <--- IMPORTANTE: Certifique-se que o arquivo existe
import { ufsBrasil } from '../../../../constants/ufsBrasil';

// Serviços (API)
import {
  createPromotora,
  updatePromotora,
  getPromotoraById,
  adminUploadFotoPromotora,
  adminUploadGaleria,
  adminDeleteFotoGaleria
} from '../../../../api/Promotora/promotoraService';
import { getExperiencias } from '../../../../api/Experiencia/experienciaService';
import { buscarCEP } from '@/functions/buscarCep';

// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '../../../../components/ui/Input';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { MaskedInput } from '@/components/ui/MaskedInput';
import { Badge } from '@/components/ui/badge'; 
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ExperienciaQuickAddModal from '../../Experiencias/components/ExperienciaQuickAddModal';

// Interfaces Internas
interface ApiExperienciaAssociada {
  id: number;
  descricao: string;
  PromotoraExperiencia: {
    tempo_em_meses: number | null;
  }
}

type FullPromotoraData = PromotoraInterface & {
  endereco: any;
  experiencias: ApiExperienciaAssociada[];
  avaliacoes?: AvaliacaoInterface[];
  eventos?: EventoAssociadoInterface[];
  fotos_galeria?: PromotoraFotoInterface[];
}

interface PromotoraFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  promotoraToEdit: PromotoraInterface | null;
}

const PromotoraFormModal = ({ isOpen, onClose, onSuccess, promotoraToEdit }: PromotoraFormModalProps) => {
  const navigate = useNavigate();
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = !!promotoraToEdit;
  
  // Loading States
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [isUploadingFoto, setIsUploadingFoto] = useState(false);
  const [isConsultingCep, setIsConsultingCep] = useState(false);

  // Data States
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoInterface[]>([]);
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);
  
  // Gallery States
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [galeriaRosto, setGaleriaRosto] = useState<PromotoraFotoInterface[]>([]);
  const [galeriaCorpo, setGaleriaCorpo] = useState<PromotoraFotoInterface[]>([]);

  // UI States
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // Hook Form Setup
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control, watch, setValue } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur',
    defaultValues: {
      nome: '', cpf: '', instagram: '', telefone: '', data_nascimento: '',
      username: '', senha: '', possui_carro: false, possui_moto: false,
      
      // --- INICIALIZAÇÃO CORRETA DOS NOVOS CAMPOS ---
      altura: '' as unknown as number, // Hack para input number iniciar vazio
      manequim: undefined,
      // ----------------------------------------------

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

  // --- Efeitos ---

  // Lógica automática para Chave PIX
  useEffect(() => {
    if (tipoChavePix === TipoChavePixEnum.CPF) {
      const cpfLimpo = (cpfValue || '').replace(/[^\d]/g, '');
      setValue('chave_pix', cpfLimpo, { shouldValidate: true, shouldDirty: true });
    }
    else if (tipoChavePix === TipoChavePixEnum.Telefone) {
      const telefoneLimpo = (telefoneValue || '').replace(/[^\d]/g, '');
      setValue('chave_pix', telefoneLimpo, { shouldValidate: true, shouldDirty: true });
    }
  }, [tipoChavePix, cpfValue, telefoneValue, setValue]);

  // Carregar Experiências disponíveis
  useEffect(() => {
    if (isOpen) {
      const fetchExperiencias = async () => {
        try {
          const data = await getExperiencias();
          setAvailableExperiencias(data);
        } catch (err) { toast.error('Erro ao carregar lista de experiências.'); }
      };
      fetchExperiencias();
    }
  }, [isOpen]);

  // Carregar Dados da Promotora ou Resetar
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => reset(), 300);
      setIsComboboxOpen(false);
      setAvaliacoes([]);
      setEventos([]);
      setFotoFile(null);
      setFotoPreview(null);
      setGaleriaRosto([]);
      setGaleriaCorpo([]);
      return;
    }

    setFotoFile(null);
    setFotoPreview(null);

    if (isEditing && promotoraToEdit) {
      const fetchPromotoraDetails = async () => {
        setIsFetchingDetails(true);
        setApiError(null);
        try {
          const fullData = await getPromotoraById(promotoraToEdit.id) as FullPromotoraData;
          setAvaliacoes(fullData.avaliacoes || []);
          setEventos(fullData.eventos || []);

          if (fullData.fotos_galeria) {
            setGaleriaRosto(fullData.fotos_galeria.filter(f => f.tipo === TipoFotoEnum.ROSTO));
            setGaleriaCorpo(fullData.fotos_galeria.filter(f => f.tipo === TipoFotoEnum.CORPO));
          }

          const experiencesForForm = fullData.experiencias.map((exp: ApiExperienciaAssociada) => ({
            experiencia_id: exp.id,
            tempo_em_meses: null // Força null pois não usamos mais
          }));

          reset({
            ...fullData,
            data_nascimento: fullData.data_nascimento ? format(new Date(fullData.data_nascimento), 'yyyy-MM-dd') : '',
            experiencias: experiencesForForm,
            senha: '', 
            endereco: {
              ...fullData.endereco,
              estado: fullData.endereco.estado || undefined
            }
          });

          setFotoPreview(fullData.foto_url || null);

        } catch (err) {
          toast.error("Erro ao carregar os dados da promotora.");
          onClose();
        } finally {
          setIsFetchingDetails(false);
        }
      };
      fetchPromotoraDetails();

    } else {
      setAvaliacoes([]);
      setEventos([]);
      setGaleriaRosto([]);
      setGaleriaCorpo([]);
      // Reset completo com valores padrão seguros
      reset({
        nome: '', cpf: '', instagram: '', telefone: '', data_nascimento: '',
        username: '', senha: '', possui_carro: false, possui_moto: false,
        altura: '' as unknown as number, manequim: undefined, // Reset seguro
        chave_pix: '', tipo_chave_pix: undefined, experiencias: [],
        endereco: {
          logradouro: '', numero: '', bairro: '', cep: '', cidade: '',
          estado: undefined, complemento: ''
        }
      });
    }
  }, [isOpen, isEditing, promotoraToEdit, reset, onClose]);


  // --- Handlers ---

  const handleQuickAddSuccess = (novaExperiencia: ExperienciaInterface) => {
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);
    append({ experiencia_id: novaExperiencia.id, tempo_em_meses: null });
    setIsQuickAddModalOpen(false);
  };

  const toggleExperiencia = (experienciaId: number) => {
    const index = fields.findIndex(f => f.experiencia_id === experienciaId);
    if (index >= 0) {
      remove(index);
    } else {
      append({ experiencia_id: experienciaId, tempo_em_meses: null });
    }
  };

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error("Formato inválido.");
      if (file.size > 5 * 1024 * 1024) return toast.error("Arquivo muito grande (Máx 5MB).");
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleGaleriaUpload = async (e: ChangeEvent<HTMLInputElement>, tipo: TipoFotoEnum) => {
    if (!promotoraToEdit) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter(f => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 5 * 1024 * 1024);
    if (validFiles.length !== files.length) toast.warn("Alguns arquivos foram ignorados.");
    if (validFiles.length === 0) return;

    setIsUploadingFoto(true);
    try {
        const result = await adminUploadGaleria(promotoraToEdit.id, validFiles, tipo);
        if (result.success) {
            toast.success(`Fotos enviadas!`);
            if (tipo === TipoFotoEnum.ROSTO) {
                setGaleriaRosto(result.fotos);
            } else {
                setGaleriaCorpo(result.fotos);
            }
        }
    } catch (error) {
        toast.error("Erro ao enviar fotos.");
    } finally {
        setIsUploadingFoto(false);
        e.target.value = '';
    }
  };

  const handleDeleteGaleriaFoto = async (fotoId: number, tipo: TipoFotoEnum) => {
    if (!promotoraToEdit) return;
    try {
        await adminDeleteFotoGaleria(promotoraToEdit.id, fotoId);
        toast.success("Foto removida.");
        if (tipo === TipoFotoEnum.ROSTO) {
            setGaleriaRosto(prev => prev.filter(f => f.id !== fotoId));
        } else {
            setGaleriaCorpo(prev => prev.filter(f => f.id !== fotoId));
        }
    } catch (error) {
        toast.error("Erro ao remover foto.");
    }
  };

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    setIsUploadingFoto(false);
    const fotoParaUpload = fotoFile;

    try {
      if (isEditing) {
        if (data.senha === '') delete data.senha;
        await updatePromotora(promotoraToEdit!.id, data);
        toast.success('Dados atualizados!');
        if (fotoParaUpload) {
          setIsUploadingFoto(true);
          await adminUploadFotoPromotora(promotoraToEdit!.id, fotoParaUpload);
          toast.success('Foto de perfil atualizada!');
        }
      } else {
        const novaPromotora = await createPromotora(data);
        toast.success('Promotora criada com sucesso!');
        if (fotoParaUpload) {
          setIsUploadingFoto(true);
          await adminUploadFotoPromotora(novaPromotora.id, fotoParaUpload);
          toast.success('Foto de perfil enviada!');
        }
      }
      onSuccess();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar a promotora.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsUploadingFoto(false);
    }
  };

  const handleConsultaCep = async (cepValue?: string) => {
    const cep = cepValue || watch('endereco.cep');
    if (!cep || cep.length < 8) return toast.error("CEP inválido.");
    setIsConsultingCep(true);
    setApiError(null);
    try {
      const data = await buscarCEP(cep);
      setValue('endereco.logradouro', data.street, { shouldValidate: true });
      setValue('endereco.bairro', data.neighborhood, { shouldValidate: true });
      setValue('endereco.cidade', data.city, { shouldValidate: true });
      setValue('endereco.estado', data.state as any, { shouldValidate: true });     
      toast.success("Endereço preenchido!");
    } catch (error: any) {
      const msg = error.message || "CEP não encontrado.";
      setApiError(msg);
      toast.error(msg);
    } finally {
      setIsConsultingCep(false);
    }
  };

  const handleVerEvento = (eventoId: number) => {
    navigate(`/eventos/${eventoId}/editar`);
  };

  let mediaNotas: number | null = null;
  if (isEditing && avaliacoes.length > 0) {
    const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
    mediaNotas = parseFloat((totalNotas / avaliacoes.length).toFixed(1));
  }

  const isProcessing = isSubmitting || isFetchingDetails || isUploadingFoto;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 bg-white">

          {isProcessing && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-20 rounded-lg">
              <div className="flex flex-col items-center gap-2">
                 <Loader2 className="w-8 h-8 animate-spin text-[#e30613]" />
                 <p className="text-lg font-semibold text-gray-700">
                   {isFetchingDetails ? 'Carregando dados...' : (isUploadingFoto ? 'Processando fotos...' : 'Salvando...')}
                 </p>
              </div>
            </div>
          )}

          <DialogHeader className="p-6 pb-2 shrink-0">
            <DialogTitle className="text-2xl text-[#2d2d2d]">
              {isEditing ? 'Editar Promotora' : 'Nova Promotora'}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? 'Gerencie dados cadastrais e fotos.' : 'Preencha os dados básicos. Salve para adicionar galeria.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            
            <Tabs defaultValue="dados" className="flex-1 flex flex-col overflow-hidden">
                <div className="px-6 pt-2 shrink-0">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="dados">Dados Cadastrais</TabsTrigger>
                        <TabsTrigger value="galeria" disabled={!isEditing}>
                            Galeria de Fotos {(!isEditing) && "(Salve primeiro)"}
                        </TabsTrigger>
                    </TabsList>
                </div>

                <div className="flex-1 overflow-y-auto">
                    <TabsContent value="dados" className="p-6 space-y-6 m-0 h-full">
                        
                        {/* Seção Foto Perfil */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Foto de Perfil</h3>
                            <div className="flex items-center gap-6">
                            <div className="relative w-24 h-24 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center border border-gray-300 shadow-sm">
                                {fotoPreview ? (
                                <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
                                ) : (
                                <span className="text-xs text-gray-500">Sem foto</span>
                                )}
                            </div>
                            <div className="flex flex-col gap-2">
                                <Button asChild variant="outline" className={cn(focusStyle)}>
                                <label htmlFor="foto-upload" className="cursor-pointer">
                                    <UploadCloudIcon className="w-4 h-4 mr-2" />
                                    {fotoFile ? "Trocar Arquivo" : (isEditing ? "Alterar Foto" : "Enviar Foto")}
                                </label>
                                </Button>
                                <input id="foto-upload" type="file" className="hidden" accept="image/*" onChange={handleFotoChange} disabled={isProcessing} />
                                <span className="text-xs text-gray-500">Máx 5MB</span>
                            </div>
                            </div>
                        </section>

                        {/* Seção Dados Pessoais (ATUALIZADA) */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Dados Pessoais</h3>
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                
                                {/* Linha 1 */}
                                <div className="md:col-span-6">
                                    <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
                                </div>
                                <div className="md:col-span-3">
                                    <Controller name="cpf" control={control} render={({ field }) => (
                                        <MaskedInput id="cpf" label="CPF *" mask="000.000.000-00" unmask value={field.value} onAccept={field.onChange} onBlur={field.onBlur} error={errors.cpf?.message} className={cn(focusStyle)} />
                                        )} />
                                </div>
                                <div className="md:col-span-3">
                                    <Controller name="telefone" control={control} render={({ field }) => (
                                        <MaskedInput id="telefone" label="Telefone *" mask="(00) 00000-0000" unmask value={field.value} onAccept={field.onChange} onBlur={field.onBlur} error={errors.telefone?.message} className={cn(focusStyle)} />
                                        )} />
                                </div>

                                {/* Linha 2 (Novos Campos) */}
                                <div className="md:col-span-3">
                                    <Input id="data_nascimento" label="Data de Nascimento *" type="date" {...register('data_nascimento')} error={errors.data_nascimento?.message} className={cn(focusStyle)} />
                                </div>
                                <div className="md:col-span-3">
                                    <Input 
                                        id="altura" 
                                        label="Altura (cm) *" 
                                        placeholder="ex: 165" 
                                        type="number" 
                                        {...register('altura')} 
                                        error={errors.altura?.message} 
                                        className={cn(focusStyle)} 
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Manequim *</label>
                                    <Controller 
                                        name="manequim" 
                                        control={control} 
                                        render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className={cn("w-full bg-white", focusStyle)}>
                                                    <SelectValue placeholder="Selecione..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value={ManequimEnum.P}>P</SelectItem>
                                                    <SelectItem value={ManequimEnum.M}>M</SelectItem>
                                                    <SelectItem value={ManequimEnum.G}>G</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        )} 
                                    />
                                    {errors.manequim && <p className="mt-1 text-sm text-red-600">{errors.manequim.message}</p>}
                                </div>
                                <div className="md:col-span-3">
                                    <Input id="instagram" label="Instagram" {...register('instagram')} error={errors.instagram?.message} className={cn(focusStyle)} />
                                </div>
                            </div>
                        </section>

                        {/* Seção Acesso */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Acesso</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input id="username" label="Usuário *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                            <Input id="senha" label={isEditing ? 'Nova Senha' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                            </div>
                        </section>

                        {/* Seção Endereço e Pix */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Endereço e Pagamento</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                <div className="space-y-4">
                                    <div className="relative">
                                        <Controller name="endereco.cep" control={control} render={({ field }) => (
                                        <MaskedInput id="endereco.cep" label="CEP *" mask="00000-000" unmask value={field.value||''} onAccept={(v) => { field.onChange(v); if(String(v).length === 8) handleConsultaCep(String(v)); }} onBlur={field.onBlur} disabled={isConsultingCep} error={errors.endereco?.cep?.message} className={cn("pr-10", focusStyle)} />
                                        )} />
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="col-span-2">
                                            <Input id="endereco.logradouro" label="Logradouro" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} />
                                        </div>
                                        <Input id="endereco.numero" label="Número" {...register('endereco.numero')} error={errors.endereco?.numero?.message} />
                                    </div>
                                    <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} />
                                    <div className="grid grid-cols-2 gap-2">
                                        <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} />
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Estado (UF) *</label>
                                            <Controller name="endereco.estado" control={control} render={({ field }) => (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="w-full mt-1"><SelectValue placeholder="UF" /></SelectTrigger>
                                                <SelectContent>{ufsBrasil.map(uf => <SelectItem key={uf.sigla} value={uf.sigla}>{uf.sigla}</SelectItem>)}</SelectContent>
                                                </Select>
                                            )} />
                                            {errors.endereco?.estado && <p className="mt-1 text-sm text-red-600">{errors.endereco.estado.message}</p>}
                                        </div>
                                    </div>
                                    <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} />
                                </div>

                                <div className="space-y-6">
                                    <div className="p-4 rounded-lg space-y-4 border border-gray-300">
                                        <h4 className="font-medium text-sm text-gray-700">Dados de PIX</h4>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Tipo de Chave *</label>
                                            <Controller name="tipo_chave_pix" control={control} render={({ field }) => (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="w-full mt-1 bg-white"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value={TipoChavePixEnum.CPF}>CPF</SelectItem>
                                                    <SelectItem value={TipoChavePixEnum.Telefone}>Telefone</SelectItem>
                                                    <SelectItem value={TipoChavePixEnum.Email}>E-mail</SelectItem>
                                                    <SelectItem value={TipoChavePixEnum.Aleatoria}>Chave Aleatória</SelectItem>
                                                </SelectContent>
                                                </Select>
                                            )} />
                                        </div>
                                        <Input id="chave_pix" label="Chave PIX *" {...register('chave_pix')} error={errors.chave_pix?.message} />
                                    </div>
                                    
                                    <div className="p-4 rounded-lg space-y-4 border border-gray-300">
                                        <h4 className="font-medium text-sm text-gray-700">Transporte</h4>
                                        <div className="flex space-x-6">
                                            <Controller control={control} name="possui_carro" render={({ field }) => (
                                                <div className="flex items-center space-x-2">
                                                    <Checkbox id="possui_carro" checked={field.value} onCheckedChange={field.onChange} className="data-[state=checked]:bg-[#e30613]" />
                                                    <Label htmlFor="possui_carro">Possui Carro</Label>
                                                </div>
                                            )} />
                                            <Controller control={control} name="possui_moto" render={({ field }) => (
                                                <div className="flex items-center space-x-2">
                                                    <Checkbox id="possui_moto" checked={field.value} onCheckedChange={field.onChange} className="data-[state=checked]:bg-[#e30613]" />
                                                    <Label htmlFor="possui_moto">Possui Moto</Label>
                                                </div>
                                            )} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* === EXPERIÊNCIAS (MULTISLECT) === */}
                        <section>
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-lg font-medium text-[#2d2d2d]">Experiências</h3>
                                <Button type="button" variant="link" onClick={() => setIsQuickAddModalOpen(true)} className="text-[#e30613] text-sm px-0 h-auto">
                                    Cadastrar Nova Opção
                                </Button>
                            </div>
                            
                            <div className="space-y-3">
                                <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={isComboboxOpen}
                                            className={cn("w-full justify-between font-normal text-left", focusStyle)}
                                        >
                                            Selecione as experiências...
                                            <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white" align="start">
                                        <Command>
                                            <CommandInput placeholder="Buscar experiência..." />
                                            <CommandEmpty>Nenhuma experiência encontrada.</CommandEmpty>
                                            <CommandGroup className="max-h-60 overflow-y-auto">
                                                {availableExperiencias.map((exp) => {
                                                    const isSelected = fields.some(f => f.experiencia_id === exp.id);
                                                    return (
                                                        <CommandItem
                                                            key={exp.id}
                                                            value={exp.descricao}
                                                            onSelect={() => toggleExperiencia(exp.id)}
                                                            className="cursor-pointer"
                                                        >
                                                            <div className={cn(
                                                                "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                                                                isSelected ? "bg-[#e30613] border-[#e30613] text-white" : "opacity-50 [&_svg]:invisible"
                                                            )}>
                                                                <CheckIcon className="h-3 w-3" />
                                                            </div>
                                                            {exp.descricao}
                                                        </CommandItem>
                                                    );
                                                })}
                                            </CommandGroup>
                                        </Command>
                                    </PopoverContent>
                                </Popover>

                                {/* Lista de Tags Selecionadas */}
                                <div className="flex flex-wrap gap-2 min-h-[30px]">
                                    {fields.length > 0 ? (
                                        fields.map((fieldItem, index) => {
                                            const expNome = availableExperiencias.find(e => e.id === fieldItem.experiencia_id)?.descricao || "Desconhecido";
                                            return (
                                                <Badge key={fieldItem.id} variant="secondary" className="px-3 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200 flex items-center gap-1 text-sm font-normal">
                                                    {expNome}
                                                    <button
                                                        type="button"
                                                        onClick={() => remove(index)}
                                                        className="ml-1 rounded-full p-0.5 hover:bg-red-100 hover:text-red-600 focus:outline-none transition-colors"
                                                    >
                                                        <XIcon className="w-3 h-3" />
                                                    </button>
                                                </Badge>
                                            );
                                        })
                                    ) : (
                                        <p className="text-sm text-gray-400 italic">Nenhuma experiência selecionada.</p>
                                    )}
                                </div>
                                {errors.experiencias && <p className="text-sm text-red-600">Selecione ao menos uma experiência se necessário.</p>}
                            </div>
                        </section>

                        {/* Seções de Leitura (Eventos/Avaliações) */}
                        {isEditing && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
                                <section>
                                    <h3 className="text-lg font-medium text-[#2d2d2d] mb-4">Avaliações</h3>
                                    {avaliacoes.length > 0 && mediaNotas ? (
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="text-2xl font-bold">{mediaNotas.toString().replace('.', ',')}</span>
                                                <Rating initialValue={mediaNotas} readonly size={20} fillColor="#e30613" allowFraction SVGclassName="inline-block" />
                                                <span className="text-sm text-gray-500">({avaliacoes.length})</span>
                                            </div>
                                            <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                                                {avaliacoes.map((av) => (
                                                    <div key={av.id} className="p-3 border rounded-md bg-gray-50 text-sm">
                                                        <div className="flex justify-between mb-1">
                                                            <Rating initialValue={av.nota} readonly size={14} fillColor="#e30613" />
                                                            <span className="text-xs text-gray-500">{format(new Date(av.data_avaliacao), 'dd/MM/yyyy')}</span>
                                                        </div>
                                                        <p className="italic text-gray-700">"{av.comentario || 'Sem comentário'}"</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : <p className="text-sm text-gray-500 italic">Nenhuma avaliação.</p>}
                                </section>
                                
                                <section>
                                    <h3 className="text-lg font-medium text-[#2d2d2d] mb-4">Eventos Recentes</h3>
                                    {eventos.length > 0 ? (
                                        <div className="max-h-60 overflow-y-auto border rounded-md">
                                            <table className="min-w-full divide-y divide-gray-200">
                                                <thead className="bg-gray-50">
                                                    <tr>
                                                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Código</th>
                                                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">Valor</th>
                                                        <th className="px-3 py-2"></th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-200">
                                                    {eventos.map((ev) => (
                                                        <tr key={ev.id}>
                                                            <td className="px-3 py-2 text-sm">{ev.codigo}</td>
                                                            <td className="px-3 py-2 text-sm text-right">{ev.valor.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</td>
                                                            <td className="px-3 py-2 text-center">
                                                                <Button variant="link" size="sm" className="h-auto p-0 text-[#e30613]" onClick={() => handleVerEvento(ev.id)}>Ver</Button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : <p className="text-sm text-gray-500 italic">Nenhum evento vinculado.</p>}
                                </section>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="galeria" className="p-6 space-y-8 m-0 h-full">
                        {/* ROSTO */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-medium text-[#2d2d2d] flex items-center gap-2">
                                        <ImageIcon className="w-5 h-5" /> Fotos de Rosto
                                    </h3>
                                    <p className="text-sm text-gray-500">Fotos focadas no rosto para identificação.</p>
                                </div>
                                <Button asChild variant="outline" className="border-dashed border-gray-400">
                                    <label className="cursor-pointer flex items-center gap-2">
                                        <PlusCircleIcon className="w-4 h-4" /> Adicionar Fotos
                                        <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleGaleriaUpload(e, TipoFotoEnum.ROSTO)} disabled={isUploadingFoto} />
                                    </label>
                                </Button>
                            </div>
                            {galeriaRosto.length === 0 ? (
                                <div className="h-32 bg-gray-50 border border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 text-sm">
                                    Nenhuma foto de rosto.
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                                    {galeriaRosto.map(foto => (
                                        <div key={foto.id} className="group relative aspect-[3/4] rounded-md overflow-hidden bg-gray-100 border shadow-sm">
                                            <img src={foto.url} alt="Galeria Rosto" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteGaleriaFoto(foto.id, TipoFotoEnum.ROSTO)}
                                                className="absolute top-1 right-1 bg-white p-1.5 rounded-full text-red-600 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 shadow-sm"
                                                title="Excluir foto"
                                            >
                                                <TrashIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="border-t" />
                        {/* CORPO */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-medium text-[#2d2d2d] flex items-center gap-2">
                                        <ImageIcon className="w-5 h-5" /> Fotos de Corpo
                                    </h3>
                                    <p className="text-sm text-gray-500">Fotos de corpo inteiro para avaliação de perfil.</p>
                                </div>
                                <Button asChild variant="outline" className="border-dashed border-gray-400">
                                    <label className="cursor-pointer flex items-center gap-2">
                                        <PlusCircleIcon className="w-4 h-4" /> Adicionar Fotos
                                        <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleGaleriaUpload(e, TipoFotoEnum.CORPO)} disabled={isUploadingFoto} />
                                    </label>
                                </Button>
                            </div>
                            {galeriaCorpo.length === 0 ? (
                                <div className="h-32 bg-gray-50 border border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 text-sm">
                                    Nenhuma foto de corpo.
                                </div>
                            ) : (
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                                    {galeriaCorpo.map(foto => (
                                        <div key={foto.id} className="group relative aspect-[3/4] rounded-md overflow-hidden bg-gray-100 border shadow-sm">
                                            <img src={foto.url} alt="Galeria Corpo" className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteGaleriaFoto(foto.id, TipoFotoEnum.CORPO)}
                                                className="absolute top-1 right-1 bg-white p-1.5 rounded-full text-red-600 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 shadow-sm"
                                                title="Excluir foto"
                                            >
                                                <TrashIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </div>
            </Tabs>

            {apiError && <p className="px-6 pb-2 text-sm text-red-600 text-center">{apiError}</p>}

            <DialogFooter className="p-6 bg-gray-50 shrink-0">
              <Button type="button" variant="outline" onClick={onClose} disabled={isProcessing} className={cn(focusStyle)}>
                Cancelar
              </Button>
              <LoadingButton
                type="submit"
                isLoading={isProcessing}
                className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
              >
                {isProcessing ? 'Salvando...' : 'Salvar Promotora'}
              </LoadingButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ExperienciaQuickAddModal
        isOpen={isQuickAddModalOpen}
        onClose={() => setIsQuickAddModalOpen(false)}
        onSuccess={handleQuickAddSuccess}
      />
    </>
  );
};

export default PromotoraFormModal;