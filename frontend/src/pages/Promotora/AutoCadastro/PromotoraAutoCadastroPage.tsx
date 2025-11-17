// src/pages/Admin/Promotoras/components/PromotoraAutoCadastroPage.tsx (Completo)

'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
// --- MUDANÇA AQUI ---
import { useForm, useFieldArray, Controller } from 'react-hook-form'; 
// --------------------
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { TrashIcon, CheckIcon, ChevronsUpDownIcon, PlusCircleIcon, Search, ChevronLeftIcon, UploadCloudIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

// Tipos
import { promotoraSchema, type PromotoraFormData } from '@/schemas/PromotoraSchema';
import { 
  autoCadastroPromotora,
  uploadFotoPromotora
} from '@/api/Promotora/promotoraService';
import { TipoChavePixEnum } from '@/enum/TipoChavePixEnum';
import { getExperiencias } from '@/api/Experiencia/experienciaService';
import { type ExperienciaInterface } from '@/types/Experiencia/ExperienciaInterface';
import { buscarCEP } from '@/functions/buscarCep';
import { ufsBrasil } from '@/constants/ufsBrasil'; 

// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/Input'; // <-- Mantém para campos normais
// --- MUDANÇA AQUI ---
import { MaskedInput } from '@/components/ui/MaskedInput'; // <-- Importa o novo componente
// --------------------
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
import { useAuth } from '@/hooks/Auth/useAuth';
import { loginService } from '@/api/Auth/AuthService';
import { LoadingButton } from '@/components/ui/LoadingButton';

const PromotoraAutoCadastroPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // ... (Todos os 'useState' mantidos) ...
  const [apiError, setApiError] = useState<string | null>(null);
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [openCombobox, setOpenCombobox] = useState<number | null>(null);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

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

  // ... (Lógica de 'watch' para 'tipoChavePix' mantida) ...
  const tipoChavePix = watch('tipo_chave_pix');
  const cpfValue = watch('cpf');
  const telefoneValue = watch('telefone');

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

  // ... (useEffect de 'fetchExperiencias' mantido) ...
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

  // ... (handleQuickAddSuccess mantido) ...
  const handleQuickAddSuccess = (novaExperiencia: ExperienciaInterface) => {
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);
    append({ experiencia_id: novaExperiencia.id, tempo_em_meses: null });
    setIsQuickAddModalOpen(false);
  };

  // ... (handleFotoChange mantido) ...
  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error("Formato de arquivo inválido. Use JPG, PNG ou WebP.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Arquivo muito grande. O limite é de 5MB.");
        return;
      }
      setFotoFile(file);
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  // ... (onSubmit mantido) ...
  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    const fotoParaUpload = fotoFile; 

    try {
      // Passo 1: Cadastrar
      await autoCadastroPromotora(data);
      toast.success('Cadastro realizado com sucesso! Fazendo login...');

      if (!data.senha) {
        toast.error("Cadastro realizado, mas não foi possível fazer login. Tente manualmente.");
        navigate('/promotora/login');
        return;
      }

      // Passo 2: Login
      const loginCredentials = { login: data.username, senha: data.senha };
      const responseData = await loginService(loginCredentials, 'promotora');
      login(responseData, 'promotora');
      
      // Passo 3: Upload da Foto (se houver)
      if (fotoParaUpload) {
        toast.info('Enviando sua foto de perfil...');
        try {
          await uploadFotoPromotora(fotoParaUpload); 
          toast.success('Foto de perfil enviada!');
        } catch (fotoError: any) {
          toast.warn('Seu cadastro foi concluído, mas houve um erro ao enviar a foto. Você pode tentar novamente no seu perfil.');
        }
      }

      // Passo 4: Redirecionar
      navigate('/promotora/dashboard');

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro no processo de cadastro ou login.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };
  
  // --- MUDANÇA AQUI ---
  // Atualiza a função para aceitar o CEP como argumento
  const handleConsultaCep = async (cepValue?: string) => {
    const cep = cepValue || watch('endereco.cep');
    if (!cep || cep.length < 8) { 
      toast.error("Por favor, digite um CEP válido."); 
      return; 
    }

    setIsConsultingCep(true);
    setApiError(null);
    try {
      const data = await buscarCEP(cep);
      setValue('endereco.logradouro', data.street, { shouldValidate: true });     
      setValue('endereco.bairro', data.neighborhood, { shouldValidate: true });
      setValue('endereco.cidade', data.city, { shouldValidate: true });        
      setValue('endereco.estado', data.state as any, { shouldValidate: true }); // Faz o cast para a sigla       
      toast.success("Endereço preenchido!");
    } catch (error: any) {
      const msg = error.message || "CEP não encontrado ou inválido.";
      setApiError(msg);
      toast.error(msg);
    } finally {
      setIsConsultingCep(false);
    }
  };
  // --------------------

  return (
    <>
      <main className="min-h-screen bg-gray-100 p-4 sm:p-8">
        <title>Cadastro de Promotora</title>

        <div className="max-w-5xl mx-auto bg-white rounded-lg shadow-xl overflow-hidden">

          {/* ... (Header mantido) ... */}
          <div className="p-4 sm:p-6 pb-4">
            <div className="flex items-center gap-4 mb-4">
              <Button asChild variant="outline" size="icon" className="rounded-full" aria-label="Voltar para o login">
                <Link to="/promotora/login">
                  <ChevronLeftIcon className="w-5 h-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-[#2d2d2d]">
                  Cadastre-se como Promotora
                </h1>
                <p className="text-sm text-gray-600">
                  Preencha todos os dados para criar sua conta.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>

            <div className="p-4 sm:p-6 space-y-6">

              {/* ... (Seção de Foto mantida) ... */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Foto de Perfil</h3>
                <div className="flex items-center gap-6">
                  {/* ... (Preview) ... */}
                  <div className="relative w-32 h-32 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                    {fotoPreview ? (
                      <img src={fotoPreview} alt="Preview da Promotora" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-gray-500">Sem foto</span>
                    )}
                  </div>
                  {/* ... (Botão de Upload) ... */}
                  <div className="flex flex-col gap-2">
                    <Button asChild variant="outline" className={cn(focusStyle)}>
                      <label htmlFor="foto-upload" className="cursor-pointer">
                        <UploadCloudIcon className="w-4 h-4 mr-2" />
                        {fotoFile ? "Trocar Arquivo" : "Enviar Foto"}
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

              {/* Seção de Dados Pessoais */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Dados Pessoais</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Campo NOME (normal) */}
                  <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
                  
                  {/* --- MUDANÇA AQUI: CPF --- */}
                  <Controller
                    name="cpf"
                    control={control}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        id="cpf"
                        label="CPF *"
                        mask="000.000.000-00"
                        unmask={true} // Salva só os números
                        value={value}
                        onAccept={(val) => onChange(val)} // 'onAccept' é o "onChange" do imask
                        onBlur={onBlur} // Dispara a validação do Zod
                        ref={ref}
                        error={errors.cpf?.message}
                        className={cn(focusStyle)}
                      />
                    )}
                  />
                  {/* --------------------------- */}
                  
                  {/* --- MUDANÇA AQUI: TELEFONE --- */}
                  <Controller
                    name="telefone"
                    control={control}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        id="telefone"
                        label="Telefone *"
                        mask="(00) 00000-0000"
                        unmask={true} // Salva só os números
                        value={value}
                        onAccept={(val) => onChange(val)}
                        onBlur={onBlur}
                        ref={ref}
                        error={errors.telefone?.message}
                        className={cn(focusStyle)}
                      />
                    )}
                  />
                  {/* ----------------------------- */}
                  
                  {/* Campo DATA DE NASCIMENTO (normal) */}
                  <Input 
                    id="data_nascimento" 
                    label="Data de Nascimento *" 
                    type="date" 
                    {...register('data_nascimento')} 
                    error={errors.data_nascimento?.message} 
                    className={cn(focusStyle)}
                  />
                  {/* Campo INSTAGRAM (normal) */}
                  <Input id="instagram" label="Instagram" {...register('instagram')} error={errors.instagram?.message} className={cn(focusStyle)} />
                </div>
              </section>

              {/* ... (Seção de Acesso mantida) ... */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Acesso</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                  <Input id="senha" label={'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                </div>
              </section>

              {/* ... (Seção de Pagamento PIX mantida) ... */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Dados de Pagamento (PIX)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tipo_chave_pix" className="block text-sm font-medium text-gray-700">Tipo de Chave *</label>
                    <Controller
                      name="tipo_chave_pix"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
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
                  <Input 
                    id="chave_pix" 
                    label="Chave PIX *" 
                    {...register('chave_pix')} 
                    error={errors.chave_pix?.message} 
                    className={cn(focusStyle)}
                    disabled={tipoChavePix === TipoChavePixEnum.CPF || tipoChavePix === TipoChavePixEnum.Telefone} 
                  />
                </div>
              </section>

              {/* ... (Seção de Transporte mantida) ... */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Transporte</h3>
                <div className="flex space-x-6">
                  {/* ... (Checkbox Carro) ... */}
                  <Controller
                    control={control}
                    name="possui_carro"
                    render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="possui_carro"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          onBlur={field.onBlur}
                          className={cn("data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]", focusStyle)}
                        />
                        <Label htmlFor="possui_carro" className="text-sm font-medium leading-none text-gray-900">
                          Possui Carro
                        </Label>
                      </div>
                    )}
                  />
                  {/* ... (Checkbox Moto) ... */}
                  <Controller
                    control={control}
                    name="possui_moto"
                    render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="possui_moto"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          onBlur={field.onBlur}
                          className={cn("data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]", focusStyle)}
                        />
                        <Label htmlFor="possui_moto" className="text-sm font-medium leading-none text-gray-900">
                          Possui Moto
                        </Label>
                      </div>
                    )}
                  />
                </div>
              </section>

              {/* Seção de Endereço */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Endereço</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* --- MUDANÇA AQUI: CEP --- */}
                  <div className="relative">
                    <Controller
                      name="endereco.cep"
                      control={control}
                      render={({ field: { onChange, onBlur, value, ref } }) => (
                        <MaskedInput
                          id="endereco.cep"
                          label="CEP *"
                          mask="00000-000"
                          unmask={true} // Salva só os números
                          value={value}
                          onAccept={(val) => {
                            onChange(val); // Atualiza o form
                            // Dispara a busca de CEP quando o campo está completo (8 dígitos)
                            if (String(val).length === 8) {
                              handleConsultaCep(String(val));
                            }
                          }}
                          onBlur={onBlur} // Dispara a validação
                          ref={ref}
                          disabled={isConsultingCep}
                          error={errors.endereco?.cep?.message}
                          className={cn("pr-12", focusStyle)}
                        />
                      )}
                    />
                    {/*
                    <LoadingButton
                      type="button"
                      onClick={() => handleConsultaCep(watch('endereco.cep'))} 
                      isLoading={isConsultingCep}
                      disabled={isConsultingCep || isSubmitting}
                      className={cn(
                        "absolute right-[1px] bottom-[1px] h-[calc(100%-2px)] aspect-square p-0",
                        "flex items-center justify-center rounded-l-none rounded-r-md border-l border-gray-300",
                        "bg-gray-50 text-gray-600 hover:bg-gray-100",
                        focusStyle
                      )}
                      aria-label="Buscar CEP"
                    >
                      <Search size={16} />
                    </LoadingButton>
                    */}
                  </div>

                  <div className="md:col-span-2">
                    <Input id="endereco.logradouro" label="Logradouro *" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                  </div>
                  <Input id="endereco.numero" label="Número *" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                  <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                  <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />
                  <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />
                  
                  <div>
                    <label htmlFor="endereco.estado" className="block text-sm font-medium text-gray-700">Estado (UF) *</label>
                    <Controller
                      name="endereco.estado"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                          <SelectTrigger id="endereco.estado" className={cn("w-full mt-1 bg-white", focusStyle)}>
                            <SelectValue placeholder="Selecione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {ufsBrasil.map((uf) => (
                              <SelectItem key={uf.sigla} value={uf.sigla}>
                                {uf.sigla} - {uf.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.endereco?.estado && <p className="mt-1 text-sm text-red-600">{errors.endereco.estado.message}</p>}
                  </div>
                </div>
              </section>
              
              {/* ... (Seção de Experiências mantida) ... */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b">Experiências</h3>
                <div className="space-y-4">
                  {fields.map((fieldItem, index) => (
                    <div key={fieldItem.id} className="flex flex-col sm:flex-row sm:items-end sm:space-x-4 space-y-4 sm:space-y-0">
                      {/* ... (Combobox de Experiência) ... */}
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Experiência *</label>
                        <Controller
                          control={control}
                          name={`experiencias.${index}.experiencia_id`}
                          render={({ field }) => (
                            <Popover open={openCombobox === index} onOpenChange={(open) => setOpenCombobox(open ? index : null)}>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  role="combobox"
                                  className={cn("w-full justify-between font-normal", focusStyle)}
                                >
                                  {field.value && !isNaN(field.value)
                                    ? availableExperiencias.find((exp) => exp.id === field.value)?.descricao
                                    : "Selecione..."}
                                  <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white">
                                <Command>
                                  <CommandInput placeholder="Buscar experiência..." />
                                  <CommandEmpty>Nenhuma experiência encontrada.</CommandEmpty>
                                  <CommandGroup className="max-h-60 overflow-y-auto">
                                    {availableExperiencias.map((exp) => (
                                      <CommandItem
                                        key={exp.id}
                                        value={exp.descricao}
                                        onSelect={() => { field.onChange(exp.id); setOpenCombobox(null); }}
                                        className="cursor-pointer aria-selected:bg-[#e30613]/10 aria-selected:text-[#e30613]"
                                      >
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
                        {errors.experiencias?.[index]?.experiencia_id && (
                          <p className="mt-1 text-sm text-red-600">{errors.experiencias?.[index]?.experiencia_id?.message}</p>
                        )}
                      </div>
                      {/* ... (Input de Tempo) ... */}
                      <div className="flex-1">
                        <Input
                          id={`experiencias.${index}.tempo_em_meses`}
                          label="Tempo (meses)"
                          type="number"
                          {...register(`experiencias.${index}.tempo_em_meses`, { valueAsNumber: true, setValueAs: (v) => v === '' ? null : Number(v) })}
                          error={errors.experiencias?.[index]?.tempo_em_meses?.message}
                          className={cn(focusStyle)}
                        />
                      </div>
                      {/* ... (Botão de Remover) ... */}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        className={cn("text-red-500 hover:text-red-700 hover:bg-red-50 sm:mb-1 self-end", focusStyle)}
                        aria-label="Remover Experiência"
                      >
                        <TrashIcon className="w-5 h-5" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => append({ experiencia_id: NaN, tempo_em_meses: null })}
                      className={cn("border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                    >
                      <PlusCircleIcon className="w-4 h-4 mr-2" />
                      Adicionar Experiência
                    </Button>
                    <Button
                      type="button"
                      variant="link"
                      onClick={() => setIsQuickAddModalOpen(true)}
                      className={cn("p-0 h-auto text-[#e30613] hover:text-[#e30613]/90 justify-start sm:justify-center", focusStyle)}
                    >
                      <PlusCircleIcon className="w-4 h-4 mr-2" />
                      Cadastrar Nova Experiência
                    </Button>
                  </div>
                </div>
              </section>

              {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
            </div>

            {/* ... (Footer com botões mantido) ... */}
            <div className="p-4 sm:p-6 border-t bg-gray-50 flex flex-col sm:flex-row sm:justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => navigate('/promotora/login')} disabled={isSubmitting} className={cn(focusStyle)}>
                Cancelar
              </Button>
              <LoadingButton
                type="submit"
                isLoading={isSubmitting}
                className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
              >
                {isSubmitting ? 'Cadastrando...' : 'Finalizar Cadastro'}
              </LoadingButton>
            </div>
          </form>
        </div>
      </main>

      {/* ... (Modal QuickAdd mantido) ... */}
      <ExperienciaQuickAddModal
        isOpen={isQuickAddModalOpen}
        onClose={() => setIsQuickAddModalOpen(false)}
        onSuccess={handleQuickAddSuccess}
      />
    </>
  );
};

export default PromotoraAutoCadastroPage;