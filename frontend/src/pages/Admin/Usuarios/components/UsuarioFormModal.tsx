import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';

import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { usuarioSchema, type UsuarioFormData } from '../../../../schemas/UsuarioSchema';
import {
  createUsuario,
  updateUsuario,
  getUsuarioById
} from '../../../../api/Usuario/usuarioService';
import { type PermissaoInterface } from '../../../../types/Permissao/PermissaoInterface';
import { getPermissoes } from '../../../../api/Permissao/PermissaoService';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { MaskedInput } from '@/components/ui/MaskedInput';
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from '@/lib/utils';

// --- Mapeamento das chaves do Backend para Labels Legíveis ---
const NOTIFICACAO_OPCOES: Record<string, string> = {
  orcamento_aprovado: 'Orçamento Aprovado (PDF)',
  promotora_pre_selecionada: 'Convite de Promotora (Pré-Seleção)',
  resumo_amanha_equipe: 'Resumo Diário da Equipe (Amanhã)',
  lembrete_contagem_regressiva: 'Contagem Regressiva de Evento (6h, 1h)',
  registro_ponto: 'Notificação de Ponto (Entrada/Saída)',
  relatorio_fechamento: 'Relatório Financeiro de Fechamento de Evento',
  financeiro_diario: 'Relatório Financeiro Diário (Contas do Dia)',
  financeiro_semanal: 'Relatório Financeiro Semanal (Previsão)',
  contas_vencidas: 'Alerta de Contas Vencidas'
};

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
  
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control } = useForm<UsuarioFormData>({
    resolver: zodResolver(usuarioSchema),
    mode: 'onBlur',
    defaultValues: {
      nome: '',
      email: '',
      username: '',
      cpf: '',
      numero_telefone: '',
      senha: '',
      permissoes: [],
      configuracao_notificacoes: {}, 
    }
  });

  // Carrega Permissões
  useEffect(() => {
    if (isOpen) {
      const fetchPermissoes = async () => {
        try {
          const data = await getPermissoes();
          setAvailablePermissoes(data);
        } catch (err) {
          toast.error('Erro ao carregar lista de permissões.');
          console.error(err);
        }
      };
      fetchPermissoes();
    }
  }, [isOpen]);

  // Reseta Formulário e Carrega Dados do Usuário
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
          const fullData = await getUsuarioById(usuarioToEdit.id); 
          const permissoesIds = fullData.permissoes.map((p: PermissaoInterface) => p.id); 
          
          reset({
            ...fullData,
            permissoes: permissoesIds,
            senha: '',
            // Garante que venha um objeto, mesmo que vazio
            configuracao_notificacoes: fullData.configuracao_notificacoes || {} 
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
      // Preenche todos como TRUE por padrão para novos usuários (UX melhor)
      const defaultNotificacoes: Record<string, boolean> = {};
      Object.keys(NOTIFICACAO_OPCOES).forEach(key => {
        defaultNotificacoes[key] = true;
      });

      reset({
        nome: '', email: '', username: '', cpf: '',
        numero_telefone: '', senha: '', permissoes: [],
        configuracao_notificacoes: defaultNotificacoes
      });
    }
  }, [isOpen, isEditing, usuarioToEdit, reset, onClose]);

  const onSubmit = async (data: UsuarioFormData) => {
    setApiError(null);
    try {
      if (isEditing) {
        if (data.senha === '') {
          delete data.senha;
        }
        await updateUsuario(usuarioToEdit!.id, data);
        toast.success('Usuário atualizado com sucesso!');
      } else {
        await createUsuario(data);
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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 bg-white">
        
        {isFetchingDetails && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
            <p className="text-lg font-semibold text-gray-700">Carregando dados...</p>
          </div>
        )}

        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl text-[#2d2d2d]">
            {isEditing ? 'Editar Usuário' : 'Novo Usuário'}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? 'Altere os dados, permissões e notificações do usuário.' : 'Preencha os dados para criar um novo usuário.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-y-hidden">
          
          <Tabs defaultValue="dados" className="flex-1 flex flex-col overflow-y-hidden">
            <TabsList className="mx-6 flex-shrink-0 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger 
                value="dados" 
                className={cn("flex-1 data-[state=active]:bg-[#e30613] data-[state=active]:text-white data-[state=active]:shadow-md rounded-md", focusStyle)}
              >
                Dados do Usuário
              </TabsTrigger>
              <TabsTrigger 
                value="permissoes"
                className={cn("flex-1 data-[state=active]:bg-[#e30613] data-[state=active]:text-white data-[state=active]:shadow-md rounded-md", focusStyle)}
              >
                Permissões
              </TabsTrigger>
              {/* --- 1. NOVA ABA WHATSAPP --- */}
              <TabsTrigger 
                value="whatsapp"
                className={cn("flex-1 data-[state=active]:bg-[#25D366] data-[state=active]:text-white data-[state=active]:shadow-md rounded-md flex items-center justify-center gap-2", focusStyle)}
              >
                WhatsApp
              </TabsTrigger>
            </TabsList>


            {/* --- ABA 1: DADOS --- */}
            <TabsContent value="dados" className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                <section>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
                    <Input id="email" label="Email *" type="email" {...register('email')} error={errors.email?.message} className={cn(focusStyle)} />
                    
                    <Controller
                      name="cpf"
                      control={control}
                      render={({ field: { onChange, onBlur, value, ref } }) => (
                        <MaskedInput
                          id="cpf"
                          label="CPF"
                          mask="000.000.000-00"
                          unmask={true} 
                          value={value || ''}
                          onAccept={(val) => onChange(val)}
                          onBlur={onBlur}
                          ref={ref}
                          error={errors.cpf?.message}
                          className={cn(focusStyle)}
                        />
                      )}
                    />
                    
                    <Controller
                      name="numero_telefone"
                      control={control}
                      render={({ field: { onChange, onBlur, value, ref } }) => (
                        <MaskedInput
                          id="numero_telefone"
                          label="Telefone (WhatsApp)"
                          mask="(00) 00000-0000"
                          unmask={true}
                          value={value || ''}
                          onAccept={(val) => onChange(val)}
                          onBlur={onBlur}
                          ref={ref}
                          error={errors.numero_telefone?.message}
                          className={cn(focusStyle)}
                        />
                      )}
                    />
                  </div>
                </section>

                <section>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input id="username" label="Username *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                    <Input id="senha" label={isEditing ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                  </div>
                </section>
              </div>
            </TabsContent>

            {/* --- ABA 2: PERMISSÕES --- */}
            <TabsContent value="permissoes" className="flex-1 overflow-y-auto p-6">
              <section>
                <Controller
                  control={control}
                  name="permissoes"
                  render={({ field }) => (
                    <div className="space-y-4">
                      {availablePermissoes.map((permissao) => {
                        const isSelected = field.value?.includes(permissao.id);
                        return (
                          <div
                            key={permissao.id}
                            className="flex items-center space-x-3 p-3 rounded-md border border-gray-200 hover:bg-gray-50"
                          >
                            <Checkbox
                              id={`perm-${permissao.id}`}
                              checked={isSelected}
                              onCheckedChange={(checked) => {
                                const currentIds = field.value || [];
                                if (checked) {
                                  field.onChange([...currentIds, permissao.id]);
                                } else {
                                  field.onChange(currentIds.filter((id) => id !== permissao.id));
                                }
                              }}
                              className={cn("data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]", focusStyle)}
                            />
                            <Label
                              htmlFor={`perm-${permissao.id}`}
                              className="font-medium text-gray-800 cursor-pointer"
                            >
                              {permissao.descricao}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                />
                {errors.permissoes && <p className="mt-4 text-sm text-red-600">{errors.permissoes.message}</p>}
              </section>
            </TabsContent>

            {/* --- 2. NOVA ABA: WHATSAPP --- */}
            <TabsContent value="whatsapp" className="flex-1 overflow-y-auto p-6">
              <section className="space-y-4">
                 <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-md text-sm mb-4">
                   Selecione quais notificações este usuário deve receber via WhatsApp.
                   Certifique-se de que o telefone esteja cadastrado corretamente.
                 </div>

                 <div className="grid grid-cols-1 gap-3">
                   {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => (
                     <Controller
                       key={key}
                       control={control}
                       // Mapeia para configuracao_notificacoes.key
                       name={`configuracao_notificacoes.${key}` as any} 
                       render={({ field }) => (
                         <div className="flex items-center space-x-3 p-3 rounded-md border border-gray-200 hover:bg-gray-50 transition-colors">
                           <Checkbox
                             id={`notif-${key}`}
                             // Garante que é booleano
                             checked={field.value === true} 
                             onCheckedChange={field.onChange}
                             // Estilo verde WhatsApp
                             className={cn("data-[state=checked]:bg-[#25D366] data-[state=checked]:border-[#25D366]", focusStyle)}
                           />
                           <Label
                             htmlFor={`notif-${key}`}
                             className="font-medium text-gray-700 cursor-pointer select-none flex-1"
                           >
                             {label}
                           </Label>
                         </div>
                       )}
                     />
                   ))}
                 </div>
              </section>
            </TabsContent>

            {apiError && (
              <p className="text-sm text-red-600 text-center px-6 pb-4">{apiError}</p>
            )}
          </Tabs>

          <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50 flex-shrink-0">
            <Button type="button" variant="outline" onClick={onClose} disabled={isFetchingDetails || isSubmitting} className={cn(focusStyle)}>
              Cancelar
            </Button>
            <LoadingButton
              type="submit"
              isLoading={isSubmitting || isFetchingDetails}
              className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
            >
              {isFetchingDetails ? 'Carregando...' : (isSubmitting ? 'Salvando...' : 'Salvar Usuário')}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UsuarioFormModal;