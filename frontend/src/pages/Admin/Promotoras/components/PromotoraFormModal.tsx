// src/pages/Admin/Promotoras/components/PromotoraFormModal.tsx (Completo e Atualizado)

import { useEffect, useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { TrashIcon, CheckIcon, ChevronsUpDownIcon, PlusCircleIcon, Search } from 'lucide-react'; 
import { format } from 'date-fns';
import { Rating } from 'react-simple-star-rating';
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface'; // Ajuste o caminho

// Tipos
import { type PromotoraInterface } from '../../../../types/Promotora/PromotoraInterface';
import { promotoraSchema, type PromotoraFormData } from '../../../../schemas/PromotoraSchema';
import { createPromotora, updatePromotora, getPromotoraById } from '../../../../api/Promotora/promotoraService';
import { TipoChavePixEnum } from '../../../../enum/TipoChavePixEnum';
import { getExperiencias } from '../../../../api/Experiencia/experienciaService';
import { type ExperienciaInterface } from '../../../../types/Experiencia/ExperienciaInterface';
import { consultaCepApi } from '@/api/Consulta/ConsultaCepService';

// Componentes de UI Refatorados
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

// Tipo local para os dados reais da API
interface ApiExperienciaAssociada {
  id: number;
  descricao: string;
  PromotoraExperiencia: { 
    tempo_em_ses: number; 
  }
}

// Tipo para os dados completos da promotora (API retorna isso)
type FullPromotoraData = PromotoraInterface & {
  endereco: any; 
  experiencias: ApiExperienciaAssociada[];
  avaliacoes?: AvaliacaoInterface[]; // <-- Inclui avaliações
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
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoInterface[]>([]); // Estado local para avaliações

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control, watch, setValue } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema), 
    defaultValues: {
      possui_carro: false,
      possui_moto: false,
      experiencias: [],
      endereco: { logradouro: '', numero: '', bairro: '', cep: '', cidade: '', estado: '', complemento: '' }
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "experiencias"
  });

  // Busca as experiências (para o combobox)
  useEffect(() => {
    if (isOpen) {
      const fetchExperiencias = async () => {
        try {
          const data = await getExperiencias(); 
          setAvailableExperiencias(data);
        } catch (err) {
          toast.error('Erro ao carregar lista de experiências.');
          console.error(err);
        }
      };
      fetchExperiencias();
    }
  }, [isOpen]);

  // Gerencia o preenchimento (edição) ou limpeza (criação) do formulário
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => reset(), 300); 
      setOpenCombobox(null); 
      setAvaliacoes([]); // Limpa as avaliações ao fechar
      return;
    }

    if (isEditing && promotoraToEdit) {
      // --- MODO EDIÇÃO ---
      const fetchPromotoraDetails = async () => {
        setIsFetchingDetails(true);
        setApiError(null);
        try {
          const fullData = await getPromotoraById(promotoraToEdit.id) as FullPromotoraData;

          setAvaliacoes(fullData.avaliacoes || []); // Salva as avaliações no estado local

          const experiencesForForm = fullData.experiencias.map((exp: ApiExperienciaAssociada) => ({
            experiencia_id: exp.id,
            tempo_em_meses: exp.PromotoraExperiencia.tempo_em_ses || null 
          }));

          reset({
            ...fullData,
            experiencias: experiencesForForm, 
            senha: '', // Senha sempre vazia na edição
          });

        } catch (err) {
          setApiError("Erro ao carregar os dados da promotora para edição.");
          toast.error("Erro ao carregar os dados da promotora.");
          console.error(err); 
          onClose(); 
        } finally {
          setIsFetchingDetails(false);
        }
      };
      fetchPromotoraDetails();

    } else {
      // --- MODO CRIAÇÃO ---
      setAvaliacoes([]); // Garante que está limpo no modo de criação
      reset({
        nome: '',
        cpf: '',
        instagram: '',
        telefone: '',
        username: '',
        senha: '',
        possui_carro: false,
        possui_moto: false,
        chave_pix: '',
        tipo_chave_pix: undefined,
        experiencias: [],
        endereco: { logradouro: '', numero: '', bairro: '', cep: '', cidade: '', estado: '', complemento: '' }
      });
    }
  }, [isOpen, isEditing, promotoraToEdit, reset, onClose]);

  /**
   * Chamado quando o mini-modal 'ExperienciaQuickAddModal' salva com sucesso.
   */
  const handleQuickAddSuccess = (novaExperiencia: ExperienciaInterface) => {
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);
    append({ 
      experiencia_id: novaExperiencia.id, 
      tempo_em_meses: null 
    });
    setIsQuickAddModalOpen(false);
  };

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    try {
      if (isEditing) {
        if (data.senha === '') {
          delete data.senha;
        }
        await updatePromotora(promotoraToEdit!.id, data); 
        toast.success('Promotora atualizada com sucesso!');
      } else {
        await createPromotora(data); 
        toast.success('Promotora criada com sucesso!');
      }
      onSuccess(); 
    } catch (error: any)
    {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar a promotora.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleConsultaCep = async () => {
    const cep = watch('endereco.cep'); 
    if (!cep) {
      toast.error("Por favor, digite um CEP.");
      return;
    }

    setIsConsultingCep(true);
    setApiError(null);

    try {
      const data = await consultaCepApi(cep);
      setValue('endereco.logradouro', data.logradouro, { shouldValidate: true });
      setValue('endereco.bairro', data.bairro, { shouldValidate: true });
      setValue('endereco.cidade', data.localidade, { shouldValidate: true });
      setValue('endereco.estado', data.uf, { shouldValidate: true });
      setValue('endereco.complemento', data.complemento, { shouldValidate: true });

      toast.success("Endereço preenchido!");
      
    } catch (error: any) {
      const msg = error.message || "CEP não encontrado ou inválido.";
      setApiError(msg);
      toast.error(msg);
    } finally {
      setIsConsultingCep(false);
    }
  };

  // Lógica para calcular a média
  let mediaNotas: number | null = null;
  if (isEditing && avaliacoes.length > 0) {
    const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
    mediaNotas = parseFloat((totalNotas / avaliacoes.length).toFixed(1));
  }
  
  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 bg-white">
          
          {isFetchingDetails && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
              <p className="text-lg font-semibold text-gray-700">Carregando dados...</p>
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

              {/* Seção de Dados Pessoais */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Dados Pessoais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
                  <Input id="cpf" label="CPF *" {...register('cpf')} error={errors.cpf?.message} className={cn(focusStyle)} />
                  <Input id="telefone" label="Telefone *" {...register('telefone')} error={errors.telefone?.message} className={cn(focusStyle)} />
                  <Input id="instagram" label="Instagram" {...register('instagram')} error={errors.instagram?.message} className={cn(focusStyle)} />
                </div>
              </section>

              {/* Seção de Acesso */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Acesso</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                  <Input id="senha" label={isEditing ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                </div>
              </section>
              
              {/* Seção de Pagamento (PIX) */}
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
                            {Object.values(TipoChavePixEnum).map((tipo) => (
                              <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.tipo_chave_pix && <p className="mt-1 text-sm text-red-600">{errors.tipo_chave_pix.message}</p>}
                  </div>
                  <Input id="chave_pix" label="Chave PIX *" {...register('chave_pix')} error={errors.chave_pix?.message} className={cn(focusStyle)} />
                </div>
              </section>

              {/* Seção de Transporte (com Checkbox Shadcn) */}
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
              
              {/* Seção de Endereço */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Endereço</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="relative">
                    <Input
                      id="endereco.cep"
                      label="CEP *"
                      {...register('endereco.cep')}
                      error={errors.endereco?.cep?.message}
                      disabled={isConsultingCep}
                      className={cn("pr-12", focusStyle)}
                    />
                    <LoadingButton
                      type="button"
                      onClick={handleConsultaCep}
                      isLoading={isConsultingCep}
                      disabled={isConsultingCep || isSubmitting}
                      className={cn(
                        "absolute right-[1px] bottom-[1px] h-[calc(100%-2px)] aspect-square p-0",
                        "flex items-center justify-center rounded-l-none rounded-r-md border-l border-gray-300",
                        "bg-gray-50 text-gray-600 hover:bg-gray-100",
                        focusStyle
                      )}
                    >
                      <Search size={16}/>
                    </LoadingButton>
                  </div>

                  <div className="md:col-span-2">
                    <Input id="endereco.logradouro" label="Logradouro *" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                  </div>
                  <Input id="endereco.numero" label="Número *" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                  <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                  <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />
                  <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />
                  <Input id="endereco.estado" label="Estado (UF) *" {...register('endereco.estado')} error={errors.endereco?.estado?.message} maxLength={2} className={cn(focusStyle)} />
                </div>
              </section>

              {/* Seção de Experiências */}
              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Experiências</h3>
                <div className="space-y-4">
                  {fields.map((fieldItem, index) => (
                    <div key={fieldItem.id} className="flex items-end space-x-4">
                      {/* Combobox */}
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
                      className={cn("border-[#e30613] text-[#e30613] hover:text-[#e3Vogal13] hover:bg-[#e30613]/10", focusStyle)}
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

              {/* Nova Seção de Avaliações (Apenas em Edição) */}
              {isEditing && (
                <section>
                  <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Avaliações Recebidas</h3>
                  {avaliacoes.length > 0 && mediaNotas ? (
                    <>
                      {/* Card da Média */}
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

                      {/* Lista de Avaliações */}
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
              
              {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
            </div>

            <DialogFooter className="p-6 border-t bg-gray-50">
              <Button type="button" variant="outline" onClick={onClose} disabled={isFetchingDetails || isSubmitting} className={cn(focusStyle)}>
                Cancelar
              </Button>
              <LoadingButton 
                type="submit" 
                isLoading={isSubmitting || isFetchingDetails}
                className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
              >
                {isFetchingDetails ? 'Carregando...' : (isSubmitting ? 'Salvando...' : 'Salvar Promotora')}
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