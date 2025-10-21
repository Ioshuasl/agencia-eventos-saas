import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';

import { type ClienteInterface } from '../../../../types/Cliente/ClienteInterface';
import { clienteSchema, type ClienteFormData } from '../../../../schemas/ClienteSchema'; // Precisaremos criar este schema
import { createCliente, updateCliente } from '../../../../api/Cliente/ClienteService';
import { Input } from '../../../../components/ui/Input';
import { Button } from '../../../../components/ui/Button';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { consultaCnpjApi } from '@/api/Consulta/ConsultaCnpjService';
import { Search } from 'lucide-react';

// Define as propriedades que o componente espera receber
interface ClienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clienteToEdit: ClienteInterface | null;
}

const ClienteFormModal = ({ isOpen, onClose, onSuccess, clienteToEdit }: ClienteFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const [isConsultingCnpj, setIsConsultingCnpj] = useState(false);

  const isEditing = !!clienteToEdit;

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch, setValue } = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema),
  });

  useEffect(() => {
    if (isEditing && clienteToEdit) {
      reset(clienteToEdit);
    } else {
      reset();
    }
  }, [isOpen, isEditing, clienteToEdit, reset]);

  const onSubmit = async (data: any) => {
    setApiError(null);
    try {
      if (isEditing) {
        await updateCliente(clienteToEdit!.id, data);
        toast.success('Cliente atualizado com sucesso!');
      } else {
        await createCliente(data);
        toast.success('Cliente criado com sucesso!');
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar o cliente. Tente novamente.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };

  const handleConsultaCnpj = async () => {
    const cnpj = watch('cnpj');
    if (!cnpj) {
      toast.error("Por favor, digite um CNPJ.");
      return;
    }

    setIsConsultingCnpj(true);
    setApiError(null);

    try {
      const data = await consultaCnpjApi(cnpj); // Chama o serviço (agora ReceitaWS)

      // ATUALIZAÇÃO: Mapeia os campos do ReceitaWS para o formulário
      setValue('razao_social', data.nome, { shouldValidate: true });
      setValue('nome_fantasia', data.fantasia || data.nome, { shouldValidate: true });
      setValue('telefone_empresa', data.telefone, { shouldValidate: true });

      // Endereço (os nomes são iguais)
      setValue('endereco.logradouro', data.logradouro, { shouldValidate: true });
      setValue('endereco.numero', data.numero, { shouldValidate: true });
      setValue('endereco.complemento', data.complemento, { shouldValidate: true });
      setValue('endereco.bairro', data.bairro, { shouldValidate: true });
      setValue('endereco.cep', data.cep.replace(/[^\d]/g, ''), { shouldValidate: true });
      setValue('endereco.cidade', data.municipio, { shouldValidate: true });
      setValue('endereco.estado', data.uf, { shouldValidate: true });

      toast.success("Dados do cliente preenchidos!");

    } catch (error: any) {
      const msg = error.message || "CNPJ não encontrado ou inválido.";
      setApiError(msg);
      toast.error(msg);
    } finally {
      setIsConsultingCnpj(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 animate-fade-in">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        <header className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            {isEditing ? 'Editar Cliente' : 'Novo Cliente'}
          </h2>
        </header>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Seção de Dados da Empresa */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Dados da Empresa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="nome_fantasia" label="Nome Fantasia *" {...register('nome_fantasia')} error={errors.nome_fantasia?.message} />
                <Input id="razao_social" label="Razão Social" {...register('razao_social')} error={errors.razao_social?.message} />
                <div className="relative">
                  <Input
                    id="cnpj"
                    label="CNPJ *"
                    {...register('cnpj')}
                    error={errors.cnpj?.message}
                    disabled={isConsultingCnpj}
                  />
                  <LoadingButton
                    type="button"
                    onClick={handleConsultaCnpj}
                    isLoading={isConsultingCnpj || isSubmitting}
                    disabled={isConsultingCnpj || isSubmitting}

                    className="absolute right-1 bottom-[4px] p-2"
                  >
                    <Search size={16} />
                  </LoadingButton>
                </div>
                <Input id="telefone_empresa" label="Telefone da Empresa *" {...register('telefone_empresa')} error={errors.telefone_empresa?.message} />
                <Input id="inscricao_estadual" label="Inscrição Estadual" {...register('inscricao_estadual')} error={errors.inscricao_estadual?.message} />
                <Input id="inscricao_municipal" label="Inscrição Municipal" {...register('inscricao_municipal')} error={errors.inscricao_municipal?.message} />
              </div>
            </section>

            {/* Seção de Dados do Representante */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Dados do Representante</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="representante" label="Nome do Representante *" {...register('representante')} error={errors.representante?.message} />
                <Input id="cpf_representante" label="CPF do Representante" {...register('cpf_representante')} error={errors.cpf_representante?.message} />
                <Input id="telefone_representante" label="Telefone do Representante *" {...register('telefone_representante')} error={errors.telefone_representante?.message} />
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

            {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
          </div>
        </form>

        {/* Rodapé do modal com os botões */}
        <footer className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end space-x-4">
          <Button type="button" onClick={onClose} className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50">
            Cancelar
          </Button>
          <LoadingButton type="submit" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting} className="bg-blue-600 text-white hover:bg-blue-700">
            {isSubmitting ? 'Salvando...' : 'Salvar Cliente'}
          </LoadingButton>
        </footer>
      </div>
    </div>
  );
};

export default ClienteFormModal;