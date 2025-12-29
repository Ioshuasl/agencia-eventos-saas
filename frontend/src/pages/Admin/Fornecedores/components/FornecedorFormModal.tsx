// src/pages/Admin/Fornecedores/components/FornecedorFormModal.tsx

import { useEffect, useState, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Rating } from 'react-simple-star-rating';
import { useNavigate } from 'react-router-dom';
import { Search, Settings2 } from 'lucide-react';
import { cn } from "@/lib/utils";

// Tipos e Schemas
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';
import { type FornecedorInterface } from '../../../../types/Fornecedor/FornecedorInterface';
import { fornecedorSchema, type FornecedorFormData } from '../../../../schemas/FornecedorSchema';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';

// Services
import { createFornecedor, updateFornecedor } from '../../../../api/Fornecedor/FornecedorService';
import { getCategorias, type CategoriaFornecedor } from '../../../../api/Fornecedor/CategoriaService';
import { buscarCNPJ } from '@/functions/BuscarCnpj';
import { buscarCEP } from '@/functions/buscarCep';

// Componentes UI
import { Input } from '../../../../components/ui/Input';
import { MaskedInput } from '../../../../components/ui/MaskedInput';
import { Button } from '../../../../components/ui/Button';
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
import { ufsBrasil } from '../../../../constants/ufsBrasil';

// Componente Novo
import CategoriaManagerModal from './CategoriaManagerModal';

interface FornecedorFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  fornecedorToEdit: (FornecedorInterface & { avaliacoes?: AvaliacaoInterface[], eventos?: EventoAssociadoInterface[] }) | null;
}

const FornecedorFormModal = ({ isOpen, onClose, onSuccess, fornecedorToEdit }: FornecedorFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCnpj, setIsConsultingCnpj] = useState(false);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);

  // --- Estados para Categoria ---
  const [categorias, setCategorias] = useState<CategoriaFornecedor[]>([]);
  const [isCategoriaModalOpen, setIsCategoriaModalOpen] = useState(false);
  const [isLoadingCategorias, setIsLoadingCategorias] = useState(false);

  const navigate = useNavigate();
  const isEditing = !!fornecedorToEdit;
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch, setValue, control } = useForm<FornecedorFormData>({
    resolver: zodResolver(fornecedorSchema),
    mode: 'onBlur',
  });

  // Função para carregar categorias
  const loadCategorias = useCallback(async () => {
    setIsLoadingCategorias(true);
    try {
      const data = await getCategorias();
      setCategorias(data);
    } catch (error) {
      console.error("Erro ao buscar categorias", error);
      toast.error("Não foi possível carregar as categorias.");
    } finally {
      setIsLoadingCategorias(false);
    }
  }, []);

  // Carrega categorias ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      loadCategorias();
    }
  }, [isOpen, loadCategorias]);

  useEffect(() => {
    if (isEditing && fornecedorToEdit) {
      setEventos(fornecedorToEdit.eventos || []);

      reset({
        ...fornecedorToEdit,
        // Garante que o ID da categoria seja passado corretamente ou undefined se nulo
        categoriaFornecedor_id: fornecedorToEdit.categoriaFornecedor_id,
        endereco: {
          ...fornecedorToEdit.endereco,
          estado: fornecedorToEdit.endereco?.estado,
        }
      });
    } else {
      reset({
        nome: '',
        cnpj: '',
        telefone: '',
        categoriaFornecedor_id: null,
        endereco: {
          logradouro: '', numero: '', complemento: '', bairro: '',
          cep: '', cidade: '', estado: undefined,
        }
      });
    }
  }, [isOpen, isEditing, fornecedorToEdit, reset]);

  const onSubmit = async (data: FornecedorFormData) => {
    setApiError(null);
    try {
      if (isEditing) {
        await updateFornecedor(fornecedorToEdit!.id, data);
        toast.success('Fornecedor atualizado com sucesso!');
      } else {
        await createFornecedor(data);
        toast.success('Fornecedor criado com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar o fornecedor.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleConsultaCnpj = async (cnpjValue?: string) => {
    const cnpj = cnpjValue || watch('cnpj');
    if (!cnpj || cnpj.length < 14) {
      toast.error("Por favor, digite um CNPJ válido.");
      return;
    }

    setIsConsultingCnpj(true);
    setApiError(null);

    try {
      const data = await buscarCNPJ(cnpj);

      setValue('nome', data.razao_social, { shouldValidate: true });
      setValue('telefone', data.ddd_telefone_1, { shouldValidate: true });
      const logradouroCompleto = data.descricao_tipo_de_logradouro
        ? `${data.descricao_tipo_de_logradouro} ${data.logradouro}`
        : data.logradouro;
      setValue('endereco.logradouro', logradouroCompleto, { shouldValidate: true });
      setValue('endereco.numero', data.numero === 'S/N' ? '' : data.numero, { shouldValidate: true });
      setValue('endereco.complemento', data.complemento, { shouldValidate: true });
      setValue('endereco.bairro', data.bairro, { shouldValidate: true });
      setValue('endereco.cep', data.cep.replace(/[^\d]/g, ''), { shouldValidate: true });
      setValue('endereco.cidade', data.municipio, { shouldValidate: true });
      setValue('endereco.estado', data.uf, { shouldValidate: true });

      toast.success("Dados preenchidos via BrasilAPI!");
    } catch (error: any) {
      setApiError(error.message || "CNPJ não encontrado.");
      toast.error("Erro ao consultar CNPJ.");
    } finally {
      setIsConsultingCnpj(false);
    }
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
      if (!watch('endereco.logradouro')) {
        setValue('endereco.logradouro', data.street, { shouldValidate: true });
      }
      setValue('endereco.bairro', data.neighborhood, { shouldValidate: true });
      setValue('endereco.cidade', data.city, { shouldValidate: true });
      setValue('endereco.estado', data.state as any, { shouldValidate: true });
      toast.success("Endereço encontrado!");
    } catch (error: any) {
      setApiError(error.message);
      toast.error("Erro ao consultar CEP.");
    } finally {
      setIsConsultingCep(false);
    }
  };

  if (!isOpen) return null;

  const avaliacoes = fornecedorToEdit?.avaliacoes || [];
  let mediaNotas: number | null = null;
  if (isEditing && avaliacoes.length > 0) {
    const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
    mediaNotas = parseFloat((totalNotas / avaliacoes.length).toFixed(1));
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-[90vw] lg:max-w-5xl bg-white p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] flex flex-col">
          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="text-2xl text-[#2d2d2d]">
              {isEditing ? 'Editar Fornecedor' : 'Novo Fornecedor'}
            </DialogTitle>
            <DialogDescription>
              {isEditing ? 'Altere os dados do fornecedor.' : 'Preencha os dados para criar um novo fornecedor.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">

            <div className="flex-1 overflow-y-auto p-6 space-y-6">

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b border-gray-100">Dados Gerais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  {/* CNPJ */}
                  <div className="relative">
                    <Controller
                      name="cnpj"
                      control={control}
                      render={({ field: { onChange, onBlur, value, ref } }) => (
                        <MaskedInput
                          id="cnpj"
                          label="CNPJ *"
                          mask="00.000.000/0000-00"
                          unmask={true}
                          value={value || ''}
                          onAccept={(val) => {
                            onChange(val);
                            if (String(val).length === 14) handleConsultaCnpj(String(val));
                          }}
                          onBlur={onBlur}
                          ref={ref}
                          disabled={isConsultingCnpj}
                          error={errors.cnpj?.message}
                          className={cn("pr-12", focusStyle)}
                        />
                      )}
                    />
                    <LoadingButton
                      type="button"
                      onClick={() => handleConsultaCnpj(watch('cnpj'))}
                      isLoading={isConsultingCnpj}
                      disabled={isConsultingCnpj || isSubmitting}
                      className={cn(
                        "absolute right-[0px] bottom-[0px] h-[calc(67%-2px)] aspect-square p-0",
                        "flex items-center justify-center",
                        "rounded-l-none rounded-r-md border-l border-gray-300",
                        "bg-gray-50 text-gray-600 hover:bg-gray-100",
                        focusStyle
                      )}
                    >
                      <Search size={16} />
                    </LoadingButton>
                  </div>

                  <Input id="nome" label="Nome / Razão Social *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />

                  <Controller
                    name="telefone"
                    control={control}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        id="telefone"
                        label="Telefone *"
                        mask="(00) 0000[0]-0000"
                        unmask={true}
                        value={value || ''}
                        onAccept={onChange}
                        onBlur={onBlur}
                        ref={ref}
                        error={errors.telefone?.message}
                        className={cn(focusStyle)}
                      />
                    )}
                  />

                  {/* --- CAMPO DE CATEGORIA --- */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
                    <div className="flex gap-2 items-center">
                      <div className="flex-1 relative">
                        <Controller
                          name="categoriaFornecedor_id"
                          control={control}
                          render={({ field }) => (
                            <Select
                              // Converte o valor para string para o Select, ou undefined para mostrar o placeholder
                              value={field.value?.toString() ?? undefined}
                              onValueChange={(val) => field.onChange(Number(val))}
                              disabled={isLoadingCategorias}
                            >
                              <SelectTrigger className={cn("w-full bg-white", focusStyle)}>
                                <SelectValue placeholder={isLoadingCategorias ? "Carregando..." : "Selecione a Categoria (Opcional)"} />
                              </SelectTrigger>
                              <SelectContent>
                                {categorias.map((cat) => (
                                  <SelectItem key={cat.id} value={String(cat.id)}>
                                    {cat.nome}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />

                        {/* Botão para Limpar a Seleção (aparece apenas se houver valor) */}
                        {!!watch('categoriaFornecedor_id') && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-8 top-1/2 -translate-y-1/2 h-6 w-6 text-gray-400 hover:text-red-500"
                            onClick={() => setValue('categoriaFornecedor_id', null as any)} // Força null
                            title="Remover categoria"
                          >
                            <span className="sr-only">Limpar</span>
                            <span className="text-xs font-bold">✕</span>
                          </Button>
                        )}
                      </div>

                      {/* Botão de Atalho para Gerenciar Categorias */}
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="aspect-square bg-gray-50 hover:bg-gray-100 border-gray-300"
                        title="Gerenciar Categorias"
                        onClick={() => setIsCategoriaModalOpen(true)}
                      >
                        <Settings2 className="w-4 h-4 text-gray-600" />
                      </Button>
                    </div>
                    {errors.categoriaFornecedor_id && (
                      <p className="mt-1 text-sm text-red-600">{errors.categoriaFornecedor_id.message}</p>
                    )}
                  </div>

                </div>
              </section>

              <section>
                <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b border-gray-100">Endereço</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Controller
                    name="endereco.cep"
                    control={control}
                    render={({ field: { onChange, onBlur, value, ref } }) => (
                      <MaskedInput
                        id="endereco.cep"
                        label="CEP"
                        mask="00000-000"
                        unmask={true}
                        value={value || ''}
                        onAccept={(val) => {
                          onChange(val);
                          if (String(val).length === 8) handleConsultaCep(String(val));
                        }}
                        onBlur={onBlur}
                        ref={ref}
                        disabled={isConsultingCep}
                        error={errors.endereco?.cep?.message}
                        className={cn(focusStyle)}
                      />
                    )}
                  />
                  <div className="md:col-span-2">
                    <Input id="endereco.logradouro" label="Logradouro" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                  </div>
                  <Input id="endereco.numero" label="Número" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                  <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                  <Input id="endereco.bairro" label="Bairro" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />

                  <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">UF *</label>
                    <Controller
                      name="endereco.estado"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                          <SelectTrigger className={cn("w-full bg-white", focusStyle)}>
                            <SelectValue placeholder="UF" />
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

              {/* Seção Avaliações */}
              {isEditing && avaliacoes.length > 0 && mediaNotas && (
                <section>
                  <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b border-gray-100">Avaliações</h3>
                  <div className="p-4 bg-gray-50 rounded-lg mb-4 flex items-center justify-between border border-gray-100">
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
                </section>
              )}

              {/* Seção Eventos */}
              {isEditing && (
                <section>
                  <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2 border-b border-gray-100">Eventos Vinculados</h3>
                  {eventos.length > 0 ? (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-2 border rounded-md p-2 bg-gray-50">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Código</th>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                            <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Valor</th>
                            <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase">Ação</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {eventos.map((evento) => (
                            <tr key={evento.id}>
                              <td className="px-3 py-2 text-sm text-gray-900">{evento.codigo}</td>
                              <td className="px-3 py-2 text-sm text-gray-600">{evento.tipo_evento?.nome || '-'}</td>
                              <td className="px-3 py-2 text-sm text-right text-gray-600">
                                {evento.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </td>
                              <td className="px-3 py-2 text-center">
                                <Button variant="link" size="sm" className="text-[#e30613] p-0 h-auto" onClick={() => navigate(`/eventos/${evento.id}/editar`)}>
                                  Ver
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">Nenhum evento vinculado.</p>
                  )}
                </section>
              )}

              {apiError && <p className="text-sm text-red-600 text-center bg-red-50 p-2 rounded">{apiError}</p>}
            </div>

            <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>
                Cancelar
              </Button>
              <LoadingButton
                type="submit"
                isLoading={isSubmitting}
                className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
              >
                {isSubmitting ? 'Salvando...' : 'Salvar Fornecedor'}
              </LoadingButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Renderização do Modal de Gerenciamento de Categorias */}
      <CategoriaManagerModal
        isOpen={isCategoriaModalOpen}
        onClose={() => setIsCategoriaModalOpen(false)}
        onRefresh={loadCategorias}
      />
    </>
  );
};

export default FornecedorFormModal;