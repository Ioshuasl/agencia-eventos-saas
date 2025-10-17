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

// Define as propriedades que o componente espera receber
interface ClienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clienteToEdit: ClienteInterface | null;
}

const ClienteFormModal = ({ isOpen, onClose, onSuccess, clienteToEdit }: ClienteFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);

  // Determina se o modal está em modo de edição
  const isEditing = !!clienteToEdit;

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema),
  });

  // useEffect para popular o formulário quando estiver em modo de edição
  useEffect(() => {
    if (isEditing && clienteToEdit) {
      // O 'reset' do react-hook-form preenche o formulário com os dados fornecidos
      reset(clienteToEdit);
    } else {
      // Limpa o formulário quando o modal é aberto para criação
      reset();
    }
  }, [isOpen, isEditing, clienteToEdit, reset]);

  // Função chamada ao submeter o formulário
  const onSubmit = async (data: any) => {
    setApiError(null);
    try {
      if (isEditing) {
        // Modo de Edição: chama o serviço de atualização
        await updateCliente(clienteToEdit!.id, data);
        toast.success('Cliente atualizado com sucesso!');
      } else {
        // Modo de Criação: chama o serviço de criação
        await createCliente(data);
        toast.success('Cliente criado com sucesso!');
      }
      onSuccess(); // Informa a página pai que a operação foi bem-sucedida
      onClose();   // Fecha o modal
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar o cliente. Tente novamente.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };
  
  // Se o modal não estiver aberto, não renderiza nada
  if (!isOpen) {
    return null;
  }

  return (
    // Overlay do modal
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      {/* Conteúdo do modal */}
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <header className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            {isEditing ? 'Editar Cliente' : 'Novo Cliente'}
          </h2>
        </header>

        {/* Formulário com scroll interno */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Seção de Dados da Empresa */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 border-b pb-2">Dados da Empresa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="nome_fantasia" label="Nome Fantasia *" {...register('nome_fantasia')} error={errors.nome_fantasia?.message} />
                <Input id="razao_social" label="Razão Social" {...register('razao_social')} error={errors.razao_social?.message} />
                <Input id="cnpj" label="CNPJ *" {...register('cnpj')} error={errors.cnpj?.message} />
                <Input id="telefone_empresa" label="Telefone da Empresa *" {...register('telefone_empresa')} error={errors.telefone_empresa?.message} />
                <Input id="inscricao_estadual" label="Inscrição Estadual" {...register('inscricao_estadual')} error={errors.inscricao_estadual?.message} />
                <Input id="inscricao_municipal" label="Inscrição Municipal" {...register('inscricao_municipal')} error={errors.inscricao_municipal?.message} />
              </div>
            </section>

            {/* Seção de Dados do Representante */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 border-b pb-2">Dados do Representante</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="representante" label="Nome do Representante *" {...register('representante')} error={errors.representante?.message} />
                <Input id="cpf_representante" label="CPF do Representante" {...register('cpf_representante')} error={errors.cpf_representante?.message} />
                <Input id="telefone_representante" label="Telefone do Representante *" {...register('telefone_representante')} error={errors.telefone_representante?.message} />
              </div>
            </section>

            {/* Seção de Endereço */}
            <section>
              <h3 className="text-lg font-medium text-gray-700 mb-4 border-b pb-2">Endereço</h3>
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