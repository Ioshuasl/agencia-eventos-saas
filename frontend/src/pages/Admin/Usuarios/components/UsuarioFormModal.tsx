import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';

// TODO: Ajuste os caminhos de importação
import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface'; //
import { usuarioSchema, type UsuarioFormData } from '../../../../schemas/UsuarioSchema';
import { 
  createUsuario, 
  updateUsuario, 
  getUsuarioById 
} from '../../../../api/Usuario/usuarioService'; //
import { type PermissaoInterface } from '../../../../types/Permissao/PermissaoInterface'; //
import { getPermissoes } from '../../../../api/Permissao/PermissaoService'; //

import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { LoadingButton } from '@/components/ui/LoadingButton';
// NOVOS IMPORTS DE TABS E CHECKBOX
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface UsuarioFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  usuarioToEdit: UsuarioInterface | null;
}

const UsuarioFormModal = ({ isOpen, onClose, onSuccess, usuarioToEdit }: UsuarioFormModalProps) => {
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = !!usuarioToEdit;

  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [availablePermissoes, setAvailablePermissoes] = useState<PermissaoInterface[]>([]);
  // Estado 'isComboboxOpen' removido

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm<UsuarioFormData>({
    resolver: zodResolver(usuarioSchema),
    defaultValues: {
      nome: '',
      email: '',
      username: '',
      cpf: '',
      senha: '',
      permissoes: [], 
    }
  });

  // 1. Busca a lista de TODAS as permissões disponíveis (para os checkboxes)
  useEffect(() => {
    if (isOpen) {
      const fetchPermissoes = async () => {
        try {
          const data = await getPermissoes(); //
          setAvailablePermissoes(data);
        } catch (err) {
          toast.error('Erro ao carregar lista de permissões.');
          console.error(err);
        }
      };
      fetchPermissoes();
    }
  }, [isOpen]);

  // 2. Gerencia o preenchimento (edição) ou limpeza (criação) do formulário
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => reset(), 300);
      return;
    }

    if (isEditing && usuarioToEdit) {
      // --- MODO EDIÇÃO ---
      const fetchUsuarioDetails = async () => {
        setIsFetchingDetails(true);
        setApiError(null);
        try {
          const fullData = await getUsuarioById(usuarioToEdit.id); //

          // Transforma o array de OBJETOS 'permissoes' em um array de IDs
          // Esta lógica permanece a MESMA de antes
          const permissoesIds = fullData.permissoes.map((p: PermissaoInterface) => p.id); //

          reset({
            ...fullData,
            permissoes: permissoesIds,
            senha: '', 
          });

        } catch (err) {
          setApiError("Erro ao carregar os dados do usuário para edição.");
          toast.error("Erro ao carregar os dados do usuário.");
          onClose(); 
        } finally {
          setIsFetchingDetails(false);
        }
      };
      fetchUsuarioDetails();

    } else {
      // --- MODO CRIAÇÃO ---
      reset({
        nome: '',
        email: '',
        username: '',
        cpf: '',
        senha: '',
        permissoes: [],
      });
    }
  }, [isOpen, isEditing, usuarioToEdit, reset, onClose]);

  // 3. Lógica de onSubmit permanece A MESMA
  const onSubmit = async (data: UsuarioFormData) => {
    setApiError(null);
    try {
      if (isEditing) {
        if (data.senha === '') {
          delete data.senha;
        }
        await updateUsuario(usuarioToEdit!.id, data); //
        toast.success('Usuário atualizado com sucesso!');
      } else {
        await createUsuario(data); //
        toast.success('Usuário criado com sucesso!');
      }
      onSuccess(); 
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao salvar o usuário.';
      setApiError(errorMessage);
      toast.error(errorMessage);
    }
  };
  
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 animate-fade-in">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col relative">

        {/* Overlay de Loading */}
        {isFetchingDetails && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
            <p className="text-lg font-semibold text-gray-700">Carregando dados do usuário...</p>
          </div>
        )}

        <header className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            {isEditing ? 'Editar Usuário' : 'Novo Usuário'}
          </h2>
        </header>

        {/* 4. O <form> agora tem um ID e envolve as Tabs */}
        <form 
          id="usuario-form" 
          onSubmit={handleSubmit(onSubmit)} 
          className="flex-1 flex flex-col overflow-y-hidden" // Permite que o conteúdo da aba role
        >
          <Tabs defaultValue="dados" className="flex-1 flex flex-col overflow-y-hidden">
            
            {/* Abas (Triggers) */}
            <TabsList className="mx-6 mt-4 flex-shrink-0">
              <TabsTrigger value="dados">Dados do Usuário</TabsTrigger>
              <TabsTrigger value="permissoes">Permissões</TabsTrigger>
            </TabsList>

            {/* Conteúdo da Aba 1 (Dados) */}
            <TabsContent value="dados" className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                <section>
                  <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Dados do Usuário</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} />
                    <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} />
                    <Input id="email" label="Email *" type="email" {...register('email')} error={errors.email?.message} />
                    <Input id="cpf" label="CPF" {...register('cpf')} error={errors.cpf?.message} />
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Acesso</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input id="senha" label={isEditing ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} />
                  </div>
                </section>
              </div>
            </TabsContent>

            {/* Conteúdo da Aba 2 (Permissões) */}
            <TabsContent value="permissoes" className="flex-1 overflow-y-auto p-6">
              <section>
                <h3 className="text-lg font-medium text-gray-700 mb-4 pb-2">Permissões do Usuário</h3>
                
                {/* 5. Controller para o grupo de Checkboxes */}
                <Controller
                  control={control}
                  name="permissoes"
                  render={({ field }) => (
                    <div className="space-y-4">
                      {availablePermissoes.map((permissao) => {
                        // Verifica se a permissão está no array 'field.value'
                        const isSelected = field.value?.includes(permissao.id);
                        
                        return (
                          <div 
                            key={permissao.id} 
                            className="flex items-start space-x-3 p-3 rounded-md border border-gray-200 hover:bg-gray-50"
                          >
                            <Checkbox
                              id={`perm-${permissao.id}`}
                              checked={isSelected}
                              onCheckedChange={(checked) => {
                                const currentIds = field.value || [];
                                if (checked) {
                                  // Adiciona o ID
                                  field.onChange([...currentIds, permissao.id]);
                                } else {
                                  // Remove o ID
                                  field.onChange(currentIds.filter((id) => id !== permissao.id));
                                }
                              }}
                            />
                            <div className="grid gap-1.5 leading-none">
                              <Label
                                htmlFor={`perm-${permissao.id}`}
                                className="font-medium text-gray-800"
                              >
                                {permissao.descricao} {/* */}
                              </Label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                />
                
                {errors.permissoes && <p className="mt-4 text-sm text-red-600">{errors.permissoes.message}</p>}
              </section>
            </TabsContent>

            {apiError && (
              <p className="text-sm text-red-600 text-center px-6 pb-4">{apiError}</p>
            )}
          </Tabs>
        </form>

        {/* Rodapé do modal */}
        <footer className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end space-x-4 flex-shrink-0">
          <Button type="button" onClick={onClose} className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50" disabled={isFetchingDetails}>
            Cancelar
          </Button>
          <LoadingButton 
            type="submit" 
            form="usuario-form" // 6. Conecta o botão ao <form> pelo ID
            isLoading={isSubmitting || isFetchingDetails}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {isFetchingDetails ? 'Carregando...' : (isSubmitting ? 'Salvando...' : 'Salvar Usuário')}
          </LoadingButton>
        </footer>
      </div>
    </div>
  );
};

export default UsuarioFormModal;