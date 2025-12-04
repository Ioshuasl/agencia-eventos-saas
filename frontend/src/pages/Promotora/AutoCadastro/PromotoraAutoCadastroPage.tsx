'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form'; 
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { 
  TrashIcon, 
  CheckIcon, 
  ChevronsUpDownIcon, 
  PlusCircleIcon, 
  ChevronLeftIcon, 
  UploadCloudIcon, 
  Image as ImageIcon,
  Loader2
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

// Schemas e Tipos
import { promotoraSchema, type PromotoraFormData } from '@/schemas/PromotoraSchema';
import { type ExperienciaInterface } from '@/types/Experiencia/ExperienciaInterface';
import { TipoChavePixEnum } from '@/enum/TipoChavePixEnum';
import { TipoFotoEnum } from '@/enum/TipoFotoEnum'; // Certifique-se de que este Enum existe

// Serviços
import { 
  autoCadastroPromotora,
  uploadFotoPromotora,
  selfUploadGaleria 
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

const PromotoraAutoCadastroPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Estados Gerais
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  
  // Estados de Dados Auxiliares
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [openCombobox, setOpenCombobox] = useState<number | null>(null);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);

  // Estados de Mídia
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [filesRosto, setFilesRosto] = useState<File[]>([]);
  const [filesCorpo, setFilesCorpo] = useState<File[]>([]);

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // Configuração do Formulário
  const { register, handleSubmit, formState: { errors, isSubmitting }, control, watch, setValue } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur',
    defaultValues: {
      nome: '', cpf: '', instagram: '', telefone: '', data_nascimento: '',
      username: '', senha: '', possui_carro: false, possui_moto: false,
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

  // Efeito: Atualiza Chave PIX automaticamente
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

  // Efeito: Carrega Experiências
  useEffect(() => {
    const fetchExperiencias = async () => {
      try {
        const data = await getExperiencias();
        setAvailableExperiencias(data);
      } catch (err) { 
        toast.error('Erro ao carregar lista de experiências.'); 
      }
    };
    fetchExperiencias();
  }, []);

  // --- Handlers de Mídia ---

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error("Formato inválido. Use JPG, PNG ou WebP.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Arquivo muito grande. Limite de 5MB.");
        return;
      }
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleGaleriaChange = (e: ChangeEvent<HTMLInputElement>, tipo: TipoFotoEnum) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    // Filtra arquivos válidos
    const validFiles = files.filter(f => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 5 * 1024 * 1024);
    
    if (validFiles.length !== files.length) {
        toast.warn("Alguns arquivos foram ignorados (formato inválido ou maior que 5MB).");
    }

    if (tipo === TipoFotoEnum.ROSTO) {
        setFilesRosto(prev => [...prev, ...validFiles]);
    } else {
        setFilesCorpo(prev => [...prev, ...validFiles]);
    }
    
    // Limpa o input para permitir selecionar o mesmo arquivo novamente se quiser
    e.target.value = '';
  };

  const removeFileFromList = (index: number, tipo: TipoFotoEnum) => {
      if (tipo === TipoFotoEnum.ROSTO) {
          setFilesRosto(prev => prev.filter((_, i) => i !== index));
      } else {
          setFilesCorpo(prev => prev.filter((_, i) => i !== index));
      }
  };

  // --- Handlers de Lógica ---

  const handleQuickAddSuccess = (novaExperiencia: ExperienciaInterface) => {
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);
    append({ experiencia_id: novaExperiencia.id, tempo_em_meses: null });
    setIsQuickAddModalOpen(false);
  };

  const handleConsultaCep = async (cepValue?: string) => {
    const cep = cepValue || watch('endereco.cep');
    if (!cep || cep.length < 8) { 
      toast.error("CEP inválido."); 
      return; 
    }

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

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    const fotoParaUpload = fotoFile; 
    const galeriaRostoParaUpload = filesRosto;
    const galeriaCorpoParaUpload = filesCorpo;

    try {
      // 1. Cadastro
      await autoCadastroPromotora(data);
      toast.success('Cadastro realizado com sucesso!');

      if (!data.senha) {
        toast.warn("Senha não definida. Redirecionando para login.");
        navigate('/promotora/login');
        return;
      }

      // 2. Login Automático
      const loginCredentials = { login: data.username, senha: data.senha };
      const responseData = await loginService(loginCredentials, 'promotora');
      login(responseData, 'promotora');
      
      // 3. Uploads de Mídia
      let uploadErrors = false;

      // Foto de Perfil
      if (fotoParaUpload) {
        try {
          await uploadFotoPromotora(fotoParaUpload); 
        } catch (e) { 
            console.error("Erro foto perfil", e);
            uploadErrors = true;
        }
      }

      // Galeria Rosto
      if (galeriaRostoParaUpload.length > 0) {
        try {
            await selfUploadGaleria(galeriaRostoParaUpload, TipoFotoEnum.ROSTO);
        } catch (e) { 
            console.error("Erro galeria rosto", e);
            uploadErrors = true;
        }
      }

      // Galeria Corpo
      if (galeriaCorpoParaUpload.length > 0) {
        try {
            await selfUploadGaleria(galeriaCorpoParaUpload, TipoFotoEnum.CORPO);
        } catch (e) { 
            console.error("Erro galeria corpo", e);
            uploadErrors = true;
        }
      }

      if (uploadErrors) {
          toast.warn("Cadastro concluído, mas houve erro ao enviar algumas fotos. Você pode tentar novamente no seu perfil.");
      } else {
          toast.success("Perfil configurado com sucesso!");
      }

      navigate('/promotora/dashboard');

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro no processo de cadastro.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };

  return (
    <>
      <main className="min-h-screen bg-gray-100 p-4 sm:p-8">
        <title>Cadastro de Promotora</title>

        <div className="max-w-5xl mx-auto bg-white rounded-lg shadow-xl overflow-hidden">

          <div className="p-4 sm:p-6 pb-4">
            <div className="flex items-center gap-4 mb-4">
              <Button asChild variant="outline" size="icon" className="rounded-full" aria-label="Voltar">
                <Link to="/promotora/login">
                  <ChevronLeftIcon className="w-5 h-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-[#2d2d2d]">
                  Cadastre-se como Promotora
                </h1>
                <p className="text-sm text-gray-600">
                  Preencha seus dados e envie suas fotos para avaliação.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="p-4 sm:p-6 space-y-8">

              {/* === FOTO DE PERFIL === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Foto de Perfil</h3>
                <div className="flex items-center gap-6">
                  <div className="relative w-28 h-28 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center border shadow-sm">
                    {fotoPreview ? (
                      <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-gray-400">Sem foto</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button asChild variant="outline" className={cn(focusStyle)}>
                      <label htmlFor="foto-upload" className="cursor-pointer">
                        <UploadCloudIcon className="w-4 h-4 mr-2" />
                        {fotoFile ? "Trocar Arquivo" : "Escolher Foto de Perfil"}
                      </label>
                    </Button>
                    <input 
                      id="foto-upload" 
                      type="file" 
                      className="hidden" 
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleFotoChange}
                      disabled={isSubmitting}
                    />
                    <span className="text-xs text-gray-500">JPG, PNG ou WebP (Máx 5MB)</span>
                  </div>
                </div>
              </section>

              {/* === GALERIA DE FOTOS (NOVO) === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-2 pb-2 border-b">Galeria de Fotos</h3>
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-6 text-sm text-blue-800">
                    <p>Por favor, envie <strong>pelo menos 3 fotos de rosto</strong> e <strong>3 fotos de corpo inteiro</strong> para que possamos te incluir nos nossos castings.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Galeria Rosto */}
                    <div className="flex flex-col gap-4">
                        <div className="flex justify-between items-center">
                            <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                                <ImageIcon className="w-4 h-4" /> Fotos de Rosto ({filesRosto.length})
                            </h4>
                            <Button asChild variant="secondary" size="sm" className="h-8">
                                <label className="cursor-pointer text-xs font-medium">
                                    + Adicionar
                                    <input 
                                        type="file" multiple accept="image/*" 
                                        className="hidden" 
                                        onChange={(e) => handleGaleriaChange(e, TipoFotoEnum.ROSTO)} 
                                        disabled={isSubmitting} 
                                    />
                                </label>
                            </Button>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2 min-h-[100px] bg-gray-50 rounded-lg p-2 border border-dashed border-gray-300">
                            {filesRosto.map((file, idx) => (
                                <div key={idx} className="relative aspect-[3/4] bg-gray-200 rounded overflow-hidden group border shadow-sm">
                                    <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" alt="Preview Rosto" />
                                    <button 
                                        type="button" 
                                        onClick={() => removeFileFromList(idx, TipoFotoEnum.ROSTO)}
                                        className="absolute top-1 right-1 bg-white/90 p-1 rounded-full text-red-600 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50"
                                    >
                                        <TrashIcon className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                            {filesRosto.length === 0 && (
                                <div className="col-span-3 flex items-center justify-center text-xs text-gray-400 italic">
                                    Nenhuma foto selecionada
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Galeria Corpo */}
                    <div className="flex flex-col gap-4">
                        <div className="flex justify-between items-center">
                            <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                                <ImageIcon className="w-4 h-4" /> Fotos de Corpo ({filesCorpo.length})
                            </h4>
                            <Button asChild variant="secondary" size="sm" className="h-8">
                                <label className="cursor-pointer text-xs font-medium">
                                    + Adicionar
                                    <input 
                                        type="file" multiple accept="image/*" 
                                        className="hidden" 
                                        onChange={(e) => handleGaleriaChange(e, TipoFotoEnum.CORPO)} 
                                        disabled={isSubmitting} 
                                    />
                                </label>
                            </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-2 min-h-[100px] bg-gray-50 rounded-lg p-2 border border-dashed border-gray-300">
                            {filesCorpo.map((file, idx) => (
                                <div key={idx} className="relative aspect-[3/4] bg-gray-200 rounded overflow-hidden group border shadow-sm">
                                    <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" alt="Preview Corpo" />
                                    <button 
                                        type="button" 
                                        onClick={() => removeFileFromList(idx, TipoFotoEnum.CORPO)}
                                        className="absolute top-1 right-1 bg-white/90 p-1 rounded-full text-red-600 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50"
                                    >
                                        <TrashIcon className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                            {filesCorpo.length === 0 && (
                                <div className="col-span-3 flex items-center justify-center text-xs text-gray-400 italic">
                                    Nenhuma foto selecionada
                                </div>
                            )}
                        </div>
                    </div>
                </div>
              </section>

              {/* === DADOS PESSOAIS === */}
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

              {/* === ACESSO === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Acesso</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                  <Input id="senha" label={'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                </div>
              </section>

              {/* === DADOS DE PAGAMENTO === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Dados de Pagamento (PIX)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tipo_chave_pix" className="block text-sm font-medium text-gray-700">Tipo de Chave *</label>
                    <Controller
                      name="tipo_chave_pix" control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className={cn("w-full mt-1 bg-white", focusStyle)}>
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={TipoChavePixEnum.CPF}>CPF</SelectItem>
                            <SelectItem value={TipoChavePixEnum.Telefone}>Telefone</SelectItem>
                            <SelectItem value={TipoChavePixEnum.Email}>E-mail</SelectItem>
                            <SelectItem value={TipoChavePixEnum.Aleatoria}>Chave Aleatória</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.tipo_chave_pix && <p className="mt-1 text-sm text-red-600">{errors.tipo_chave_pix.message}</p>}
                  </div>
                  <Input id="chave_pix" label="Chave PIX *" {...register('chave_pix')} error={errors.chave_pix?.message} className={cn(focusStyle)} />
                </div>
              </section>

              {/* === TRANSPORTE === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Transporte</h3>
                <div className="flex space-x-6">
                  <Controller control={control} name="possui_carro" render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox id="possui_carro" checked={field.value} onCheckedChange={field.onChange} className={cn("data-[state=checked]:bg-[#e30613]", focusStyle)} />
                        <Label htmlFor="possui_carro">Possui Carro</Label>
                      </div>
                    )}
                  />
                  <Controller control={control} name="possui_moto" render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox id="possui_moto" checked={field.value} onCheckedChange={field.onChange} className={cn("data-[state=checked]:bg-[#e30613]", focusStyle)} />
                        <Label htmlFor="possui_moto">Possui Moto</Label>
                      </div>
                    )}
                  />
                </div>
              </section>

              {/* === ENDEREÇO === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Endereço</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="relative">
                    <Controller name="endereco.cep" control={control} render={({ field }) => (
                        <MaskedInput 
                          id="endereco.cep" label="CEP *" mask="00000-000" unmask value={field.value || ''} 
                          onAccept={(val) => { 
                            field.onChange(val); 
                            if (String(val).length === 8) handleConsultaCep(String(val)); 
                          }} 
                          onBlur={field.onBlur} disabled={isConsultingCep} error={errors.endereco?.cep?.message} className={cn("pr-12", focusStyle)} 
                        />
                      )}
                    />
                    {isConsultingCep && (
                        <div className="absolute right-2 top-8 text-gray-400">
                             <Loader2 className="w-4 h-4 animate-spin"/>
                        </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <Input id="endereco.logradouro" label="Logradouro *" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                  </div>
                  <Input id="endereco.numero" label="Número *" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                  <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                  <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />
                  <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Estado (UF) *</label>
                    <Controller name="endereco.estado" control={control} render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger id="endereco.estado" className={cn("w-full mt-1 bg-white", focusStyle)}>
                            <SelectValue placeholder="UF" />
                          </SelectTrigger>
                          <SelectContent>
                            {ufsBrasil.map((uf) => (
                              <SelectItem key={uf.sigla} value={uf.sigla}>{uf.sigla} - {uf.nome}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.endereco?.estado && <p className="mt-1 text-sm text-red-600">{errors.endereco.estado.message}</p>}
                  </div>
                </div>
              </section>
              
              {/* === EXPERIÊNCIAS === */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Experiências</h3>
                <div className="space-y-4">
                  {fields.map((fieldItem, index) => (
                    <div key={fieldItem.id} className="flex flex-col sm:flex-row sm:items-end sm:space-x-4 space-y-4 sm:space-y-0">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Experiência *</label>
                        <Controller control={control} name={`experiencias.${index}.experiencia_id`} render={({ field }) => (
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
                      <div className="flex-1">
                        <Input id={`experiencias.${index}.tempo_em_meses`} label="Tempo (meses)" type="number" {...register(`experiencias.${index}.tempo_em_meses`, { valueAsNumber: true, setValueAs: (v) => v === '' ? null : Number(v) })} error={errors.experiencias?.[index]?.tempo_em_meses?.message} className={cn(focusStyle)} />
                      </div>
                      <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-red-500 hover:text-red-700 sm:mb-1 self-end">
                        <TrashIcon className="w-5 h-5" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                    <Button type="button" variant="outline" onClick={() => append({ experiencia_id: NaN, tempo_em_meses: null })} className="border-[#e30613] text-[#e30613]">
                      <PlusCircleIcon className="w-4 h-4 mr-2" /> Adicionar Experiência
                    </Button>
                    <Button type="button" variant="link" onClick={() => setIsQuickAddModalOpen(true)} className="text-[#e30613]">
                      <PlusCircleIcon className="w-4 h-4 mr-2" /> Cadastrar Nova Opção
                    </Button>
                  </div>
                </div>
              </section>

              {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
            </div>

            <div className="p-4 sm:p-6 border-t bg-gray-50 flex flex-col sm:flex-row sm:justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => navigate('/promotora/login')} disabled={isSubmitting} className={cn(focusStyle)}>
                Cancelar
              </Button>
              <LoadingButton type="submit" isLoading={isSubmitting} className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}>
                {isSubmitting ? 'Cadastrando...' : 'Finalizar Cadastro'}
              </LoadingButton>
            </div>
          </form>
        </div>
      </main>

      <ExperienciaQuickAddModal
        isOpen={isQuickAddModalOpen}
        onClose={() => setIsQuickAddModalOpen(false)}
        onSuccess={handleQuickAddSuccess}
      />
    </>
  );
};

export default PromotoraAutoCadastroPage;