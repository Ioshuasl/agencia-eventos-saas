import { useEffect, useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { TrashIcon, CheckIcon, ChevronsUpDownIcon, PlusCircleIcon } from 'lucide-react'; 

// TODO: Ajuste os caminhos de importação
import { 
  type PromotoraInterface, 
} from '../../../../types/Promotora/PromotoraInterface';
import { promotoraSchema, type PromotoraFormData } from '../../../../schemas/PromotoraSchema'; //
import { 
  createPromotora, 
  updatePromotora, 
  getPromotoraById //
} from '../../../../api/Promotora/promotoraService';
import { TipoChavePixEnum } from '../../../../enum/TipoChavePixEnum'; // TODO: Ajuste o caminho

// Imports para carregar a lista de experiências
import { getExperiencias } from '../../../../api/Experiencia/experienciaService'; //
import { type ExperienciaInterface } from '../../../../types/Experiencia/ExperienciaInterface'; // TODO: Ajuste o caminho

// Import do "mini-modal" de cadastro rápido
import ExperienciaQuickAddModal from '../../Experiencias/components/ExperienciaQuickAddModal';

// Imports de UI (shadcn)
// TODO: Ajuste os caminhos de importação
import { cn } from "@/lib/utils"; // Utilidade para classnames
import { Button } from '../../../../components/ui/Button';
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
import { Checkbox } from '@/components/ui/checkbox'; 
import { Label } from '@/components/ui/label';
import { Input } from '../../../../components/ui/Input';
import { LoadingButton } from '@/components/ui/LoadingButton';

interface PromotoraFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  promotoraToEdit: PromotoraInterface | null;
}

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
}

const PromotoraFormModal = ({ isOpen, onClose, onSuccess, promotoraToEdit }: PromotoraFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = !!promotoraToEdit;

  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [availableExperiencias, setAvailableExperiencias] = useState<ExperienciaInterface[]>([]);
  const [openCombobox, setOpenCombobox] = useState<number | null>(null);
  
  // Estado para o "mini-modal" de cadastro rápido
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm<PromotoraFormData>({
    resolver: zodResolver(promotoraSchema), //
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
          const data = await getExperiencias(); //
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
      setOpenCombobox(null); // Reseta o estado do combobox
      return;
    }

    if (isEditing && promotoraToEdit) {
      // --- MODO EDIÇÃO ---
      const fetchPromotoraDetails = async () => {
        setIsFetchingDetails(true);
        setApiError(null);
        try {
          // Busca os dados completos da promotora
          const fullData = await getPromotoraById(promotoraToEdit.id) as FullPromotoraData; //

          // Transforma o array de 'experiencias' da API para o formato do formulário
          const experiencesForForm = fullData.experiencias.map((exp: ApiExperienciaAssociada) => ({
            experiencia_id: exp.id,
            tempo_em_meses: exp.PromotoraExperiencia.tempo_em_ses || null //
          }));

          // Popula o formulário com os dados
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
    // 1. Adiciona a nova experiência à lista do combobox (evita re-fetch)
    setAvailableExperiencias(currentList => [...currentList, novaExperiencia]);

    // 2. Adiciona uma nova linha de experiência no formulário e JÁ SELECIONA a nova
    append({ 
      experiencia_id: novaExperiencia.id, 
      tempo_em_meses: null 
    });

    // 3. Fecha o mini-modal
    setIsQuickAddModalOpen(false);
  };

  const onSubmit = async (data: PromotoraFormData) => {
    setApiError(null);
    try {
      if (isEditing) {
        if (data.senha === '') {
          delete data.senha;
        }
        await updatePromotora(promotoraToEdit!.id, data); //
        toast.success('Promotora atualizada com sucesso!');
      } else {
        await createPromotora(data); //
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
  
  if (!isOpen) {
    return null;
  }

  return (
    // O z-50 aqui garante que o mini-modal (z-60) fique por cima
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 animate-fade-in">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col relative">

        {/* Overlay de Loading */}
        {isFetchingDetails && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
            <p className="text-lg font-semibold text-gray-700">Carregando dados da promotora...</p>
          </div>
        )}

        <header className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            {isEditing ? 'Editar Promotora' : 'Nova Promotora'}
          </h2>
        </header>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">

            {/* Seção de Dados Pessoais */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Dados Pessoais</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} />
                <Input id="cpf" label="CPF *" {...register('cpf')} error={errors.cpf?.message} />
                <Input id="telefone" label="Telefone *" {...register('telefone')} error={errors.telefone?.message} />
                <Input id="instagram" label="Instagram" {...register('instagram')} error={errors.instagram?.message} />
              </div>
            </section>

            {/* Seção de Acesso */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Acesso</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} />
                <Input id="senha" label={isEditing ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} />
              </div>
            </section>
            
            {/* Seção de Pagamento (PIX) */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Dados de Pagamento (PIX)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tipo_chave_pix" className="block text-sm font-medium text-gray-700">Tipo de Chave *</label>
                  <select
                    id="tipo_chave_pix"
                    {...register('tipo_chave_pix')}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="">Selecione...</option>
                    {Object.values(TipoChavePixEnum).map((tipo) => (
                      <option key={tipo} value={tipo}>{tipo}</option>
                    ))}
                  </select>
                  {errors.tipo_chave_pix && <p className="mt-1 text-sm text-red-600">{errors.tipo_chave_pix.message}</p>}
                </div>
                <Input id="chave_pix" label="Chave PIX *" {...register('chave_pix')} error={errors.chave_pix?.message} />
              </div>
            </section>

            {/* Seção de Transporte (com Checkbox shadcn) */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Transporte</h3>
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
                      />
                      <Label
                        htmlFor="possui_carro"
                        className="text-sm font-medium leading-none text-gray-900 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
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
                      />
                      <Label
                        htmlFor="possui_moto"
                        className="text-sm font-medium leading-none text-gray-900 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Possui Moto
                      </Label>
                    </div>
                  )}
                />
              </div>
            </section>
            
            {/* Seção de Endereço */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Endereço</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Input id="endereco.logradouro" label="Logradouro *" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} />
                </div>
                <Input id="endereco.numero" label="Número *" {...register('endereco.numero')} error={errors.endereco?.numero?.message} />
                <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} />
                <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} />
                <Input id="endereco.cep" label="CEP *" {...register('endereco.cep')} error={errors.endereco?.cep?.message} />
                <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} />
                <Input id="endereco.estado" label="Estado (UF) *" {...register('endereco.estado')} error={errors.endereco?.estado?.message} maxLength={2} />
              </div>
            </section>

            {/* Seção de Experiências (com Combobox) */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Experiências</h3>
              <div className="space-y-4">
                {fields.map((fieldItem, index) => (
                  <div key={fieldItem.id} className="flex items-end space-x-4 rounded-md">
                    
                    {/* --- Início do Combobox --- */}
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Experiência *
                      </label>
                      <Controller
                        control={control}
                        name={`experiencias.${index}.experiencia_id`} //
                        render={({ field }) => (
                          <Popover open={openCombobox === index} onOpenChange={(open) => setOpenCombobox(open ? index : null)}>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                role="combobox"
                                aria-expanded={openCombobox === index}
                                className="w-full justify-between font-normal"
                              >
                                {field.value && !isNaN(field.value)
                                  ? availableExperiencias.find((exp) => exp.id === field.value)?.descricao
                                  : "Selecione uma experiência..."}
                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 bg-white dark:bg-zinc-950 border shadow-md">
                              <Command>
                                <CommandInput placeholder="Buscar experiência..." />
                                <CommandEmpty>Nenhuma experiência encontrada.</CommandEmpty>
                                <CommandGroup className="max-h-60 overflow-y-auto">
                                  {availableExperiencias.map((exp) => (
                                    <CommandItem
                                      key={exp.id}
                                      value={exp.descricao} // Valor usado para a busca
                                      onSelect={() => {
                                        field.onChange(exp.id); // Define o ID no formulário
                                        setOpenCombobox(null); // Fecha o popover
                                      }}
                                    >
                                      <CheckIcon
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          field.value === exp.id ? "opacity-100" : "opacity-0"
                                        )}
                                      />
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
                    {/* --- Fim do Combobox --- */}
                    
                    {/* Campo de Tempo (meses) */}
                    <div className="flex-1">
                       <Input
                        id={`experiencias.${index}.tempo_em_meses`}
                        label="Tempo (meses)"
                        type="number"
                        {...register(`experiencias.${index}.tempo_em_meses`, { //
                          valueAsNumber: true,
                          setValueAs: (v) => v === '' ? null : Number(v) 
                        })}
                        error={errors.experiencias?.[index]?.tempo_em_meses?.message}
                      />
                    </div>

                    <Button type="button" onClick={() => remove(index)} className="bg-red-500 text-white hover:bg-red-600" aria-label="Remover Experiência">
                      <TrashIcon className="w-5 h-5" />
                    </Button>
                  </div>
                ))}
                
                {/* Botões de Ação */}
                <div className="flex space-x-4">
                  <Button 
                    type="button" 
                    onClick={() => append({ experiencia_id: NaN, tempo_em_meses: null })} //
                    className="bg-gray-200 text-gray-700 hover:bg-gray-300"
                  >
                    Adicionar Experiência
                  </Button>

                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setIsQuickAddModalOpen(true)}
                    className="text-blue-600 border-blue-600 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <PlusCircleIcon className="w-4 h-4 mr-2" />
                    Cadastrar Nova Experiência
                  </Button>
                </div>
              </div>
            </section>
            
            {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
          </div>
        </form>

        {/* Rodapé do modal */}
        <footer className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end space-x-4">
          <Button type="button" onClick={onClose} className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50" disabled={isFetchingDetails}>
            Cancelar
          </Button>
          <LoadingButton 
            type="submit" 
            onClick={handleSubmit(onSubmit)} 
            isLoading={isSubmitting || isFetchingDetails} // Desativa enquanto carrega
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {isFetchingDetails ? 'Carregando...' : (isSubmitting ? 'Salvando...' : 'Salvar Promotora')}
          </LoadingButton>
        </footer>
      </div>

      {/* Renderização do "mini-modal" de cadastro rápido */}
      <ExperienciaQuickAddModal
        isOpen={isQuickAddModalOpen}
        onClose={() => setIsQuickAddModalOpen(false)}
        onSuccess={handleQuickAddSuccess}
      />
    </div>
  );
};

export default PromotoraFormModal;