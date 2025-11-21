import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { TrashIcon, CheckIcon, ChevronsUpDownIcon, PlusCircleIcon, UploadCloudIcon } from 'lucide-react';
import { format } from 'date-fns';
import { Rating } from 'react-simple-star-rating';
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';

// Tipos
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface';
import { promotoraSchema, type PromotoraFormData } from '../../../../schemas/PromotoraSchema';
import {
  createPromotora,
  updatePromotora,
  getPromotoraById,
  adminUploadFotoPromotora
} from '../../../../api/Promotora/promotoraService';
import { TipoChavePixEnum } from '../../../../enum/TipoChavePixEnum';
import { getExperiencias } from '../../../../api/Experiencia/experienciaService';
import { type ExperienciaInterface } from '../../../../types/Experiencia/ExperienciaInterface';
import { buscarCEP } from '@/functions/buscarCep';
import { ufsBrasil } from '../../../../constants/ufsBrasil';
// Componentes de UI
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '../../../../components/ui/Input';
import { LoadingButton } from '@/components/ui/LoadingButton';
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
import ExperienciaQuickAddModal from '../../Experiencias/components/ExperienciaQuickAddModal';
import { MaskedInput } from '@/components/ui/MaskedInput';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';
import { useNavigate } from 'react-router-dom';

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
}
interface PromotoraFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  promotoraToEdit: PromotoraInterface | null;
}

const PromotoraFormModal = ({ isOpen, onClose, onSuccess, promotoraToEdit }: PromotoraFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = !!promotoraToEdit;
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [openCombobox, setOpenCombobox] = useState<number | null>(null);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoInterface[]>([]);
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [isUploadingFoto, setIsUploadingFoto] = useState(false);
  const navigate = useNavigate();

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control, watch, setValue } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema),
    mode: 'onBlur', // Validação ao sair do campo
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

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => reset(), 300);
      setOpenCombobox(null);
      setAvaliacoes([]);
      setFotoFile(null);
      setFotoPreview(null);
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

          const experiencesForForm = fullData.experiencias.map((exp: ApiExperienciaAssociada) => ({
            experiencia_id: exp.id,
            tempo_em_meses: exp.PromotoraExperiencia.tempo_em_meses || null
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

  const handleQuickAddSuccess = (novaExperiencia: ExperienciaInterface) => {
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);
    append({ experiencia_id: novaExperiencia.id, tempo_em_meses: null });
    setIsQuickAddModalOpen(false);
  };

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

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    setIsUploadingFoto(false);
    const fotoParaUpload = fotoFile;

    try {
      if (isEditing) {
        if (data.senha === '') delete data.senha;

        await updatePromotora(promotoraToEdit!.id, data);
        toast.success('Dados da promotora atualizados!');

        if (fotoParaUpload) {
          setIsUploadingFoto(true);
          await adminUploadFotoPromotora(promotoraToEdit!.id, fotoParaUpload);
          toast.success('Foto de perfil atualizada com sucesso!');
        }
      } else {
        const novaPromotora = await createPromotora(data);
        toast.success('Promotora criada com sucesso!');

        if (fotoParaUpload) {
          setIsUploadingFoto(true);
          await adminUploadFotoPromotora(novaPromotora.id, fotoParaUpload);
          toast.success('Foto de perfil enviada com sucesso!');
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

  const handleVerEvento = (eventoId: number) => {
    // Constrói a rota com o ID dinâmico
    const rotaEdicao = `/eventos/${eventoId}/editar`;

    // Realiza a navegação
    navigate(rotaEdicao);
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
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
              <p className="text-lg font-semibold text-gray-700">
                {isFetchingDetails ? 'Carregando dados...' : (isUploadingFoto ? 'Enviando foto...' : 'Salvando...')}
              </p>
            </div>
          )}

          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="text-2xl text-[#2d2d2d]">
              {isEditing ? 'Editar Promotora' : 'Nova Promotora'}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? 'Altere os dados da promotora.' : 'Preencha os dados para criar uma nova promotora.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Foto de Perfil</h3>
                <div className="flex items-center gap-6">
                  <div className="relative w-32 h-32 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                    {fotoPreview ? (
                      <img src={fotoPreview} alt="Preview da Promotora" className="w-full h-full object-cover" />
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
                    <input
                      id="foto-upload"
                      type="file"
                      className="hidden"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleFotoChange}
                      disabled={isProcessing}
                    />
                    <span className="text-xs text-gray-500">JPG, PNG ou WebP (Máx 5MB)</span>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Dados Pessoais</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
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
                  <Input
                    id="data_nascimento"
                    label="Data de Nascimento *"
                    type="date"
                    {...register('data_nascimento')}
                    error={errors.data_nascimento?.message}
                    className={cn(focusStyle)}
                  />
                  <Input id="instagram" label="Instagram" {...register('instagram')} error={errors.instagram?.message} className={cn(focusStyle)} />
                </div>
              </section>

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Acesso</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                  <Input id="senha" label={isEditing ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                </div>
              </section>

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Dados de Pagamento (PIX)</h3>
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
                            {/* Assumindo que seu enum tem os valores corretos */}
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
                  />
                </div>
              </section>

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Transporte</h3>
                <div className="flex space-x-6">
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

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Endereço</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="relative">
                    <Controller
                      name="endereco.cep"
                      control={control}
                      render={({ field: { onChange, onBlur, value, ref } }) => (
                        <MaskedInput
                          id="endereco.cep"
                          label="CEP"
                          mask="00000-000"
                          unmask={true} // Salva só os números
                          value={value || ''}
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
                      disabled={isConsultingCep || isProcessing}
                      className={cn(
                        "absolute right-[1px] bottom-[1px] h-[calc(100%-2px)] aspect-square p-0",
                        "flex items-center justify-center rounded-l-none rounded-r-md border-l border-gray-300",
                        "bg-gray-50 text-gray-600 hover:bg-gray-100",
                        focusStyle
                      )}
                    >
                      <Search size={16} />
                    </LoadingButton>
                    */}
                  </div>
                  <div className="md:col-span-2">
                    <Input id="endereco.logradouro" label="Logradouro" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                  </div>
                  <Input id="endereco.numero" label="Número" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                  <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                  <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />
                  <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />

                  {/* Campo de Estado (UF) como Select */}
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

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Experiências</h3>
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
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        className={cn("text-red-500 hover:text-red-700 hover:bg-red-50 mb-1", focusStyle)}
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

              {isEditing && (
                <section>
                  <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Avaliações Recebidas</h3>
                  {avaliacoes.length > 0 && mediaNotas ? (
                    <>
                      <div className="p-4 bg-gray-100 rounded-lg mb-4 flex items-center justify-between">
                        <div>
                          <span className="text-sm text-gray-600 block">Média Geral</span>
                          <span className="text-2xl font-bold text-[#2d2d2d]">{mediaNotas.toString().replace('.', ',')}</span>
                        </div>
                        <div className="text-right">
                          <Rating
                            initialValue={mediaNotas}
                            readonly
                            size={20}
                            fillColor="#e30613"
                            emptyColor="#d1d5db"
                            allowFraction
                            SVGclassName="inline-block"
                          />
                          <span className="text-sm text-gray-500 block ml-1">
                            ({avaliacoes.length} {avaliacoes.length === 1 ? 'avaliação' : 'avaliações'})
                          </span>
                        </div>
                      </div>
                      <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                        {avaliacoes.map((avaliacao) => (
                          <div key={avaliacao.id} className="p-3 border border-gray-200 rounded-md bg-white">
                            <div className="flex justify-between items-center mb-1">
                              <Rating
                                initialValue={avaliacao.nota}
                                readonly
                                size={18}
                                fillColor="#e30613"
                                emptyColor="#d1d5db"
                                SVGclassName="inline-block"
                              />
                              <span className="text-xs text-gray-500">
                                {format(new Date(avaliacao.data_avaliacao), 'dd/MM/yyyy')}
                              </span>
                            </div>
                            {avaliacao.comentario ? (
                              <p className="text-sm text-gray-700 italic">"{avaliacao.comentario}"</p>
                            ) : (
                              <p className="text-sm text-gray-400 italic">Nenhum comentário.</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-gray-500 italic text-center">
                      Esta promotora ainda não possui avaliações.
                    </p>
                  )}
                </section>
              )}

              {isEditing && (
                <section>
                  <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Eventos Vinculados</h3>
                  {eventos.length > 0 ? (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                      {/* TABELA DE EVENTOS */}
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50 sticky top-0">
                            <tr>
                              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Código</th>
                              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                              <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Valor (R$)</th>
                              <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {eventos.map((evento) => (
                              <tr key={evento.id}>
                                <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                                  {evento.codigo}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-600">
                                  {evento.tipo_evento?.nome || 'N/A'}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right text-gray-600">
                                  {evento.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-center">
                                  <Button
                                    variant="link"
                                    size="sm"
                                    className="p-0 h-auto text-[#e30613] hover:text-[#e30613]/90"
                                    onClick={() => handleVerEvento(evento.id)} // Chama a função de navegação
                                  >
                                    Ver Evento
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic text-center">
                      Esta promotora não está vinculada a nenhum evento.
                    </p>
                  )}
                </section>
              )}

              {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
            </div>

            <DialogFooter className="p-6 border-t bg-gray-50">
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