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
  Loader2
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
import { ufsBrasil } from '../../../../constants/ufsBrasil';

// Serviços (API)
import {
  createPromotora,
  updatePromotora,
  getPromotoraById,
  adminUploadFotoPromotora,
  adminUploadGaleria, // Novo serviço
  adminDeleteFotoGaleria // Novo serviço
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
    tempo_em_meses: number;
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
  const [openCombobox, setOpenCombobox] = useState<number | null>(null);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // Hook Form Setup
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control, watch, setValue } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur',
    defaultValues: {
      data_nascimento: '',
      possui_carro: false,
      possui_moto: false,
      experiencias: [],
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
      // Limpeza ao fechar
      setTimeout(() => reset(), 300);
      setOpenCombobox(null);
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

          // Popula Galeria
          if (fullData.fotos_galeria) {
            setGaleriaRosto(fullData.fotos_galeria.filter(f => f.tipo === TipoFotoEnum.ROSTO));
            setGaleriaCorpo(fullData.fotos_galeria.filter(f => f.tipo === TipoFotoEnum.CORPO));
          }

          const experiencesForForm = fullData.experiencias.map((exp: ApiExperienciaAssociada) => ({
            experiencia_id: exp.id,
            tempo_em_meses: exp.PromotoraExperiencia.tempo_em_meses || null
          }));

          reset({
            ...fullData,
            data_nascimento: fullData.data_nascimento ? format(new Date(fullData.data_nascimento), 'yyyy-MM-dd') : '',
            experiencias: experiencesForForm,
            senha: '', // Senha vem vazia por segurança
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
      // Reset para criação
      setAvaliacoes([]);
      setEventos([]);
      setGaleriaRosto([]);
      setGaleriaCorpo([]);
      reset({
        nome: '', cpf: '', instagram: '', telefone: '', data_nascimento: '',
        username: '', senha: '', possui_carro: false, possui_moto: false,
        chave_pix: '', tipo_chave_pix: undefined, experiencias: [],
        endereco: {
          logradouro: '', numero: '', bairro: '', cep: '', cidade: '',
          estado: undefined, complemento: ''
        }
      });
    }
  }, [isOpen, isEditing, promotoraToEdit, reset, onClose]);


  // --- Handlers de Ações ---

  const handleQuickAddSuccess = (novaExperiencia: ExperienciaInterface) => {
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);
    append({ experiencia_id: novaExperiencia.id, tempo_em_meses: null });
    setIsQuickAddModalOpen(false);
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

    // Filtra arquivos válidos
    const validFiles = files.filter(f => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 5 * 1024 * 1024);
    if (validFiles.length !== files.length) toast.warn("Alguns arquivos foram ignorados (inválidos ou grandes demais).");
    if (validFiles.length === 0) return;

    setIsUploadingFoto(true);
    try {
        const result = await adminUploadGaleria(promotoraToEdit.id, validFiles, tipo);
        if (result.success) {
            toast.success(`Fotos de ${tipo === TipoFotoEnum.ROSTO ? 'Rosto' : 'Corpo'} enviadas!`);
            // Atualiza estado local
            if (tipo === TipoFotoEnum.ROSTO) {
                setGaleriaRosto(result.fotos);
            } else {
                setGaleriaCorpo(result.fotos);
            }
        }
    } catch (error) {
        toast.error("Erro ao enviar fotos para a galeria.");
    } finally {
        setIsUploadingFoto(false);
        e.target.value = ''; // Limpa input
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
        // Nota: Upload de Galeria na criação via admin requer salvar primeiro para gerar ID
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

  // Cálculo de Média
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
            
            {/* === ABAS DE NAVEGAÇÃO === */}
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
                    
                    {/* --- CONTEÚDO: DADOS CADASTRAIS --- */}
                    <TabsContent value="dados" className="p-6 space-y-6 m-0 h-full">
                        
                        {/* Foto Perfil */}
                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Foto de Perfil</h3>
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

                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Dados Pessoais</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
                            <Controller
                                name="cpf" control={control}
                                render={({ field }) => (
                                <MaskedInput id="cpf" label="CPF *" mask="000.000.000-00" unmask value={field.value} onAccept={field.onChange} onBlur={field.onBlur} error={errors.cpf?.message} className={cn(focusStyle)} />
                                )}
                            />
                            <Controller
                                name="telefone" control={control}
                                render={({ field }) => (
                                <MaskedInput id="telefone" label="Telefone *" mask="(00) 00000-0000" unmask value={field.value} onAccept={field.onChange} onBlur={field.onBlur} error={errors.telefone?.message} className={cn(focusStyle)} />
                                )}
                            />
                            <Input id="data_nascimento" label="Data de Nascimento *" type="date" {...register('data_nascimento')} error={errors.data_nascimento?.message} className={cn(focusStyle)} />
                            <Input id="instagram" label="Instagram" {...register('instagram')} error={errors.instagram?.message} className={cn(focusStyle)} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Acesso</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                            <Input id="senha" label={isEditing ? 'Nova Senha' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                            </div>
                        </section>

                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Endereço e Pagamento</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                {/* Endereço Col 1 */}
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

                                {/* Pix e Transporte Col 2 */}
                                <div className="space-y-6">
                                    <div className="p-4 bg-gray-50 rounded-lg space-y-4 border">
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
                                            {errors.tipo_chave_pix && <p className="mt-1 text-sm text-red-600">{errors.tipo_chave_pix.message}</p>}
                                        </div>
                                        <Input id="chave_pix" label="Chave PIX *" {...register('chave_pix')} error={errors.chave_pix?.message} />
                                    </div>
                                    
                                    <div className="p-4 bg-gray-50 rounded-lg space-y-4 border">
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

                        <section>
                            <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Experiências</h3>
                            <div className="space-y-4">
                            {fields.map((fieldItem, index) => (
                                <div key={fieldItem.id} className="flex items-end space-x-4">
                                <div className="flex-1">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Experiência *</label>
                                    <Controller
                                    control={control}
                                    name={`experiencias.${index}.experiencia_id`}
                                    render={({ field }) => (
                                        <Popover open={openCombobox === index} onOpenChange={(open) => setOpenCombobox(open ? index : null)}>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" role="combobox" className={cn("w-full justify-between font-normal", focusStyle)}>
                                            {field.value && !isNaN(field.value) ? availableExperiencias.find((exp) => exp.id === field.value)?.descricao : "Selecione..."}
                                            <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                                            <Command>
                                            <CommandInput placeholder="Buscar..." />
                                            <CommandEmpty>Não encontrado.</CommandEmpty>
                                            <CommandGroup className="max-h-60 overflow-y-auto">
                                                {availableExperiencias.map((exp) => (
                                                <CommandItem key={exp.id} value={exp.descricao} onSelect={() => { field.onChange(exp.id); setOpenCombobox(null); }} className="cursor-pointer aria-selected:bg-[#e30613]/10">
                                                    <CheckIcon className={cn("mr-2 h-4 w-4", field.value === exp.id ? "opacity-100 text-[#e30613]" : "opacity-0")} />
                                                    {exp.descricao}
                                                </CommandItem>
                                                ))}
                                            </CommandGroup>
                                            </Command>
                                        </PopoverContent>
                                        </Popover>
                                    )}
                                    />
                                    {errors.experiencias?.[index]?.experiencia_id && <p className="mt-1 text-sm text-red-600">{errors.experiencias?.[index]?.experiencia_id?.message}</p>}
                                </div>
                                <div className="w-32">
                                    <Input label="Meses" type="number" {...register(`experiencias.${index}.tempo_em_meses`, { valueAsNumber: true, setValueAs: v => v===''?null:Number(v) })} />
                                </div>
                                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-red-500 hover:text-red-700 mb-1">
                                    <TrashIcon className="w-5 h-5" />
                                </Button>
                                </div>
                            ))}
                            <div className="flex space-x-4">
                                <Button type="button" variant="outline" onClick={() => append({ experiencia_id: NaN, tempo_em_meses: null })} className="text-[#e30613] border-[#e30613]">
                                <PlusCircleIcon className="w-4 h-4 mr-2" /> Adicionar Experiência
                                </Button>
                                <Button type="button" variant="link" onClick={() => setIsQuickAddModalOpen(true)} className="text-[#e30613]">Cadastrar Nova Opção</Button>
                            </div>
                            </div>
                        </section>

                        {isEditing && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t pt-6">
                                {/* Avaliações */}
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
                                
                                {/* Eventos */}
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

                    {/* --- CONTEÚDO: GALERIA --- */}
                    {isEditing && (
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
                    )}
                </div>
            </Tabs>

            {apiError && <p className="px-6 pb-2 text-sm text-red-600 text-center">{apiError}</p>}

            <DialogFooter className="p-6 border-t bg-gray-50 shrink-0">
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