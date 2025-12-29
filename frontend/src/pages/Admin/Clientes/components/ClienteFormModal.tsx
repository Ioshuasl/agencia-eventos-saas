// src/pages/Admin/Clientes/components/ClienteFormModal.tsx

import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Troca do react-toastify pelo sonner
import { format } from 'date-fns';
import { Rating } from 'react-simple-star-rating';
import { type AvaliacaoInterface } from '../../../../types/Avaliacao/AvaliacaoInterface';

import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { clienteSchema, type ClienteFormData } from '../../../../schemas/ClienteSchema';
import { createCliente, updateCliente } from '../../../../api/Cliente/ClienteService';
import { Input } from '../../../../components/ui/Input';
import { MaskedInput } from '../../../../components/ui/MaskedInput';
import { Button } from '../../../../components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { buscarCNPJ } from '@/functions/BuscarCnpj';
import { Search } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ufsBrasil } from '../../../../constants/ufsBrasil';
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { buscarCEP } from '@/functions/buscarCep';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';
import { useNavigate } from 'react-router-dom';

interface ClienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clienteToEdit: (ClienteInterface & { avaliacoes?: AvaliacaoInterface[], eventos?: EventoAssociadoInterface[] }) | null;
}

const ClienteFormModal = ({ isOpen, onClose, onSuccess, clienteToEdit }: ClienteFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCep, setIsConsultingCep] = useState(false);
  const [isConsultingCnpj, setIsConsultingCnpj] = useState(false);
  const isEditing = !!clienteToEdit;
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";
  const [eventos, setEventos] = useState<EventoAssociadoInterface[]>([]);
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch, setValue, control } = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema),
    mode: 'onBlur',
  });

  useEffect(() => {
    if (isEditing && clienteToEdit) {
      setEventos(clienteToEdit.eventos || []);

      reset({
        ...clienteToEdit,
        representante: clienteToEdit.representante || '',
        telefone_representante: clienteToEdit.telefone_representante || '',
      });
    } else {
      reset({
        nome_fantasia: '', razao_social: '', cnpj: '', telefone_empresa: '',
        inscricao_estadual: '', inscricao_municipal: '', 
        representante: '',
        cpf_representante: '', 
        telefone_representante: '',
        endereco: {
          logradouro: '', numero: '', complemento: '', bairro: '',
          cep: '', cidade: '', estado: '',
        }
      });
    }
  }, [isOpen, isEditing, clienteToEdit, reset]);

  const onSubmit = async (data: any) => {
    setApiError(null);
    try {
      if (isEditing) {
        await updateCliente(clienteToEdit!.id, data);
        // 👇 [MUDANÇA] Sonner
        toast.success('Cliente atualizado', {
          description: 'Os dados foram salvos com sucesso.'
        });
      } else {
        await createCliente(data);
        // 👇 [MUDANÇA] Sonner
        toast.success('Cliente criado', {
          description: 'Novo cliente cadastrado no sistema.'
        });
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.errors?.body || 'Erro ao salvar o fornecedor. Tente novamente.';
      console.log(errorMessage)
      setApiError(errorMessage);
      
      // 👇 [MUDANÇA] Sonner
      toast.error('Erro ao salvar', {
        description: errorMessage
      });
    }
  };

  const handleConsultaCnpj = async (cnpjValue?: string) => {
    const cnpj = cnpjValue || watch('cnpj'); // Pega o valor passado ou o valor do form
    
    if (!cnpj || cnpj.length < 14) {
      // 👇 [MUDANÇA] Sonner
      toast.warning('CNPJ Inválido', {
        description: 'Por favor, digite um CNPJ completo.'
      });
      return;
    }

    setIsConsultingCnpj(true);
    setApiError(null);

    try {
      const data = await buscarCNPJ(cnpj);

      setValue('razao_social', data.razao_social, { shouldValidate: true });
      setValue('nome_fantasia', data.nome_fantasia || data.razao_social, { shouldValidate: true });
      setValue('telefone_empresa', data.ddd_telefone_1, { shouldValidate: true });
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

      // 👇 [MUDANÇA] Sonner
      toast.success('Dados carregados', {
        description: 'Informações preenchidas via BrasilAPI.'
      });
    } catch (error: any) {
      const msg = error.message || "CNPJ não encontrado ou inválido.";
      setApiError(msg);
      
      // 👇 [MUDANÇA] Sonner
      toast.error('Erro na consulta', {
        description: msg
      });
    } finally {
      setIsConsultingCnpj(false);
    }
  };

  const handleConsultaCep = async (cepValue?: string) => {
      const cep = cepValue || watch('endereco.cep');
      if (!cep || cep.length < 8) { 
        // 👇 [MUDANÇA] Sonner
        toast.warning('CEP Inválido', {
            description: 'O CEP deve conter 8 dígitos.'
        });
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
        
        // 👇 [MUDANÇA] Sonner
        toast.success('Endereço encontrado', {
            description: 'Campos preenchidos automaticamente.'
        });
      } catch (error: any) {
        const msg = error.message || "CEP não encontrado ou inválido.";
        setApiError(msg);
        
        // 👇 [MUDANÇA] Sonner
        toast.error('Erro no CEP', {
            description: msg
        });
      } finally {
        setIsConsultingCep(false);
      }
    };

  if (!isOpen) {
    return null;
  }

  const avaliacoes = clienteToEdit?.avaliacoes || [];
  let mediaNotas: number | null = null;
  if (isEditing && avaliacoes.length > 0) {
    const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
    mediaNotas = parseFloat((totalNotas / avaliacoes.length).toFixed(1));
  }

  const handleVerEvento = (eventoId: number) => {
    // Constrói a rota com o ID dinâmico
    const rotaEdicao = `/eventos/${eventoId}/editar`;

    // Realiza a navegação
    navigate(rotaEdicao);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] lg:max-w-5xl bg-white p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="p-6">
          <DialogTitle className="text-2xl text-[#2d2d2d]">
            {isEditing ? 'Editar Cliente' : 'Novo Cliente'}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? 'Altere os dados do cliente.' : 'Preencha os dados para criar um novo cliente.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            <section>
              <h3 className="text-lg font-medium text-[#2d2d2d] mb-4">Dados da Empresa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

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
                          if (String(val).length === 14) {
                            handleConsultaCnpj(String(val));
                          }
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
                    onClick={() => handleConsultaCnpj()} // Botão manual ainda funciona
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

                <Input id="nome_fantasia" label="Nome Fantasia *" {...register('nome_fantasia')} error={errors.nome_fantasia?.message} className={cn(focusStyle)} />
                <Input id="razao_social" label="Razão Social" {...register('razao_social')} error={errors.razao_social?.message} className={cn(focusStyle)} />

                

                <Controller
                  name="telefone_empresa"
                  control={control}
                  render={({ field: { onChange, onBlur, value, ref } }) => (
                    <MaskedInput
                      id="telefone_empresa"
                      label="Telefone da Empresa *"
                      mask="(00) 0000[0]-0000"
                      unmask={true}
                      value={value || ''} //
                      onAccept={(val) => onChange(val)}
                      onBlur={onBlur}
                      ref={ref}
                      error={errors.telefone_empresa?.message}
                      className={cn(focusStyle)}
                    />
                  )}
                />

                <Input id="inscricao_estadual" label="Inscrição Estadual" {...register('inscricao_estadual')} error={errors.inscricao_estadual?.message} className={cn(focusStyle)} />
                <Input id="inscricao_municipal" label="Inscrição Municipal" {...register('inscricao_municipal')} error={errors.inscricao_municipal?.message} className={cn(focusStyle)} />
              </div>
            </section>

            <section>
              <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Dados do Representante</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="representante" label="Nome do Representante" {...register('representante')} error={errors.representante?.message} className={cn(focusStyle)} />

                <Controller
                  name="cpf_representante"
                  control={control}
                  render={({ field: { onChange, onBlur, value, ref } }) => (
                    <MaskedInput
                      id="cpf_representante"
                      label="CPF do Representante"
                      mask="000.000.000-00"
                      unmask={true}
                      value={value || ''} // (Onde o erro aconteceu)
                      onAccept={(val) => onChange(val)}
                      onBlur={onBlur}
                      ref={ref}
                      error={errors.cpf_representante?.message}
                      className={cn(focusStyle)}
                    />
                  )}
                />

                <Controller
                  name="telefone_representante"
                  control={control}
                  render={({ field: { onChange, onBlur, value, ref } }) => (
                    <MaskedInput
                      id="telefone_representante"
                      label="Telefone do Representante"
                      mask="(00) 00000-0000"
                      unmask={true}
                      value={value || ''} //
                      onAccept={(val) => onChange(val)}
                      onBlur={onBlur}
                      ref={ref}
                      error={errors.telefone_representante?.message}
                      className={cn(focusStyle)}
                    />
                  )}
                />
              </div>
            </section>

            <section>
              <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Endereço</h3>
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
                        if (String(val).length === 8) {
                          handleConsultaCep(String(val));
                        }
                      }}
                      onBlur={onBlur} 
                      ref={ref}
                      disabled={isConsultingCep}
                      error={errors.endereco?.cep?.message}
                      className={cn("pr-12", focusStyle)}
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

            {/* ... (Seção de Avaliações mantida) ... */}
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
                    Este cliente ainda não possui avaliações.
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
                      Este cliente não está vinculada a nenhum evento.
                    </p>
                  )}
                </section>
              )}

            {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
          </div>

          {/* ... (Footer do modal mantido) ... */}
          <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>
              Cancelar
            </Button>
            <LoadingButton
              type="submit"
              isLoading={isSubmitting}
              className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
            >
              {isSubmitting ? 'Salvando...' : 'Salvar Cliente'}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ClienteFormModal;