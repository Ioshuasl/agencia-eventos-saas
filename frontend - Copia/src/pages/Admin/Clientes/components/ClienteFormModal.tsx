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
import { cn } from "@/lib/utils"; // ✅ Import do 'cn'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from "@/components/ui/dialog"; // ✅ Import do Shadcn Dialog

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

  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 bg-white">
        <DialogHeader className="p-6 s">
          <DialogTitle className="text-2xl text-[#2d2d2d]">
            {isEditing ? 'Editar Cliente' : 'Novo Cliente'}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? 'Altere os dados do cliente.' : 'Preencha os dados para criar um novo cliente.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
          
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <section>
              <h3 className="text-lg font-medium text-[#2d2d2d] mb-4">Dados da Empresa</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="nome_fantasia" label="Nome Fantasia *" {...register('nome_fantasia')} error={errors.nome_fantasia?.message} className={cn(focusStyle)} />
                <Input id="razao_social" label="Razão Social" {...register('razao_social')} error={errors.razao_social?.message} className={cn(focusStyle)} />
                
                <div className="relative">
                  <Input
                    id="cnpj"
                    label="CNPJ *"
                    {...register('cnpj')}
                    error={errors.cnpj?.message}
                    disabled={isConsultingCnpj}
                    className={cn("pr-12", focusStyle)} 
                  />
                  <LoadingButton
                    type="button"
                    onClick={handleConsultaCnpj}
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
                
                <Input id="telefone_empresa" label="Telefone da Empresa *" {...register('telefone_empresa')} error={errors.telefone_empresa?.message} className={cn(focusStyle)} />
                <Input id="inscricao_estadual" label="Inscrição Estadual" {...register('inscricao_estadual')} error={errors.inscricao_estadual?.message} className={cn(focusStyle)} />
                <Input id="inscricao_municipal" label="Inscrição Municipal" {...register('inscricao_municipal')} error={errors.inscricao_municipal?.message} className={cn(focusStyle)} />
              </div>
            </section>

            {/* Seção de Dados do Representante */}
            <section>
              <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Dados do Representante</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input id="representante" label="Nome do Representante *" {...register('representante')} error={errors.representante?.message} className={cn(focusStyle)} />
                <Input id="cpf_representante" label="CPF do Representante" {...register('cpf_representante')} error={errors.cpf_representante?.message} className={cn(focusStyle)} />
                <Input id="telefone_representante" label="Telefone do Representante *" {...register('telefone_representante')} error={errors.telefone_representante?.message} className={cn(focusStyle)} />
              </div>
            </section>

            {/* Seção de Endereço */}
            <section>
              <h3 className="text-lg font-medium text-[#2d2d2d] mb-4 pb-2">Endereço</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Input id="endereco.logradouro" label="Logradouro *" {...register('endereco.logradouro')} error={errors.endereco?.logradouro?.message} className={cn(focusStyle)} />
                </div>
                <Input id="endereco.numero" label="Número *" {...register('endereco.numero')} error={errors.endereco?.numero?.message} className={cn(focusStyle)} />
                <Input id="endereco.complemento" label="Complemento" {...register('endereco.complemento')} error={errors.endereco?.complemento?.message} className={cn(focusStyle)} />
                <Input id="endereco.bairro" label="Bairro *" {...register('endereco.bairro')} error={errors.endereco?.bairro?.message} className={cn(focusStyle)} />
                <Input id="endereco.cep" label="CEP *" {...register('endereco.cep')} error={errors.endereco?.cep?.message} className={cn(focusStyle)} />
                <Input id="endereco.cidade" label="Cidade *" {...register('endereco.cidade')} error={errors.endereco?.cidade?.message} className={cn(focusStyle)} />
                <Input id="endereco.estado" label="Estado (UF) *" {...register('endereco.estado')} error={errors.endereco?.estado?.message} maxLength={2} className={cn(focusStyle)} />
              </div>
            </section>

            {apiError && <p className="text-sm text-red-600 text-center">{apiError}</p>}
          </div>

          {/* ✅ Rodapé do modal (sticky) */}
          <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className={cn(focusStyle)}>
              Cancelar
            </Button>
            {/* ✅ Botão Salvar com cor da marca */}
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