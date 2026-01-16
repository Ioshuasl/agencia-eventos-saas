import { useEffect, useState, type MouseEvent } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';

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
import { CheckSquare, Square } from 'lucide-react';

const NOTIFICACAO_OPCOES: Record<string, string> = {
  orcamento_aprovado: 'Orçamento Aprovado (PDF)',
  promotora_pre_selecionada: 'Convite de Promotora (Pré-Seleção)',
  escala_alterada: 'Aviso de Alteração de Escala',
  resumo_amanha_equipe: 'Resumo Diário da Equipe (Amanhã)',
  lembrete_contagem_regressiva: 'Contagem Regressiva de Evento (6h, 1h)',
  registro_ponto: 'Notificação de Ponto (Entrada/Saída)',
  relatorio_fechamento: 'Relatório Financeiro de Fechamento de Evento',
  financeiro_diario: 'Relatório Financeiro Diário (Contas do Dia)',
  financeiro_semanal: 'Relatório Financeiro Semanal (Previsão)',
  contas_vencidas: 'Alerta de Contas Vencidas',
  ajuste_diaria: 'Ajuste de Valor de Diária',
  evento_fotos_enviadas: 'Envio de Fotos do Evento',
  alerta_atraso_ponto: 'Alerta de Atraso no Ponto'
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
  
  const [lastClickedIndex, setLastClickedIndex] = useState<number | null>(null);
  
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, control, setValue, watch } = useForm<UsuarioFormData>({
    resolver: zodResolver(usuarioSchema),
    mode: 'onBlur',
    defaultValues: {
      nome: '', email: '', username: '', cpf: '',
      numero_telefone: '', senha: '', permissoes: [],
      configuracao_notificacoes: {}, 
    }
  });

  const permissoesSelecionadas = watch('permissoes') || [];

  useEffect(() => {
    if (isOpen) {
      const fetchPermissoes = async () => {
        try {
          const data = await getPermissoes();
          setAvailablePermissoes(data);
        } catch (err) {
          toast.error('Erro ao carregar lista de permissões.');
        }
      };
      fetchPermissoes();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => { reset(); setLastClickedIndex(null); }, 300);
      return;
    }
    
    if (isEditing && usuarioToEdit) {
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
            configuracao_notificacoes: fullData.configuracao_notificacoes || {} 
          });
        } catch (err) {
          setApiError("Erro ao carregar dados.");
          toast.error("Erro ao carregar dados.");
          onClose();
        } finally {
          setIsFetchingDetails(false);
        }
      };
      fetchUsuarioDetails();
    } else {
      const defaultNotificacoes: Record<string, boolean> = {};
      Object.keys(NOTIFICACAO_OPCOES).forEach(key => defaultNotificacoes[key] = true);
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
        if (data.senha === '') delete data.senha;
        await updateUsuario(usuarioToEdit!.id, data);
        toast.success('Usuário atualizado!');
      } else {
        await createUsuario(data);
        toast.success('Usuário criado!');
      }
      onSuccess();
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Erro ao salvar.';
      setApiError(msg);
      toast.error(msg);
    }
  };

  const handleSelectAll = () => {
    if (permissoesSelecionadas.length === availablePermissoes.length) {
      setValue('permissoes', [], { shouldDirty: true });
    } else {
      const allIds = availablePermissoes.map(p => p.id);
      setValue('permissoes', allIds, { shouldDirty: true });
    }
  };

  const handlePermissionClick = (
    e: MouseEvent<HTMLDivElement>, 
    index: number, 
    permissaoId: number, 
    onChange: (value: any) => void,
    currentValue: number[]
  ) => {
    // Para a propagação imediatamente
    e.preventDefault();
    e.stopPropagation();

    // Lógica SHIFT + CLIQUE
    if (e.shiftKey && lastClickedIndex !== null) {
      const start = Math.min(lastClickedIndex, index);
      const end = Math.max(lastClickedIndex, index);
      const idsToSelect = availablePermissoes.slice(start, end + 1).map(p => p.id);
      const newSelection = Array.from(new Set([...currentValue, ...idsToSelect]));
      onChange(newSelection);
    } else {
      // Toggle Simples
      const isSelected = currentValue.includes(permissaoId);
      if (isSelected) {
        onChange(currentValue.filter(id => id !== permissaoId));
      } else {
        onChange([...currentValue, permissaoId]);
      }
    }
    setLastClickedIndex(index);
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] lg:max-w-4xl bg-white p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] flex flex-col">
        
        {isFetchingDetails && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
            <p className="text-lg font-semibold text-gray-700">Carregando dados...</p>
          </div>
        )}

        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl text-[#2d2d2d]">{isEditing ? 'Editar Usuário' : 'Novo Usuário'}</DialogTitle>
          <DialogDescription>{isEditing ? 'Altere os dados do usuário.' : 'Crie um novo usuário.'}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-y-hidden">
          <Tabs defaultValue="dados" className="flex-1 flex flex-col overflow-y-hidden">
            <TabsList className="mx-6 flex-shrink-0 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="dados" className={cn("flex-1 data-[state=active]:bg-[#e30613] data-[state=active]:text-white shadow-md rounded-md", focusStyle)}>Dados</TabsTrigger>
              <TabsTrigger value="permissoes" className={cn("flex-1 data-[state=active]:bg-[#e30613] data-[state=active]:text-white shadow-md rounded-md", focusStyle)}>Permissões</TabsTrigger>
              <TabsTrigger value="whatsapp" className={cn("flex-1 data-[state=active]:bg-[#25D366] data-[state=active]:text-white shadow-md rounded-md", focusStyle)}>WhatsApp</TabsTrigger>
            </TabsList>

            <TabsContent value="dados" className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="nome" label="Nome Completo *" {...register('nome')} error={errors.nome?.message} className={cn(focusStyle)} />
                  <Input id="email" label="Email *" type="email" {...register('email')} error={errors.email?.message} className={cn(focusStyle)} />
                  <Controller name="cpf" control={control} render={({ field }) => (
                    <MaskedInput id="cpf" label="CPF" mask="000.000.000-00" unmask={true} value={field.value || ''} onAccept={field.onChange} onBlur={field.onBlur} ref={field.ref} error={errors.cpf?.message} className={cn(focusStyle)} />
                  )} />
                  <Controller name="numero_telefone" control={control} render={({ field }) => (
                    <MaskedInput id="numero_telefone" label="Telefone" mask="(00) 00000-0000" unmask={true} value={field.value || ''} onAccept={field.onChange} onBlur={field.onBlur} ref={field.ref} error={errors.numero_telefone?.message} className={cn(focusStyle)} />
                  )} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input id="username" label="Usuário *" {...register('username')} error={errors.username?.message} className={cn(focusStyle)} />
                  <Input id="senha" label={isEditing ? 'Nova Senha' : 'Senha *'} type="password" {...register('senha')} error={errors.senha?.message} className={cn(focusStyle)} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="permissoes" className="flex-1 overflow-y-auto px-6 py-4">
              <section className="h-full flex flex-col">
                <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-md border border-gray-100">
                  <div className="text-sm text-gray-500"><span className="font-bold text-[#e30613]">{permissoesSelecionadas.length}</span> selecionadas</div>
                  <Button type="button" variant="ghost" size="sm" onClick={handleSelectAll} className="text-gray-700 hover:text-[#e30613] hover:bg-[#e30613]/10 h-8">
                    {permissoesSelecionadas.length === availablePermissoes.length ? <><Square className="w-4 h-4 mr-2" /> Desmarcar Todas</> : <><CheckSquare className="w-4 h-4 mr-2" /> Selecionar Todas</>}
                  </Button>
                </div>
                <div className="text-xs text-gray-400 mb-2 italic">Dica: Segure <strong>Shift</strong> e clique para selecionar várias.</div>

                <Controller
                  control={control}
                  name="permissoes"
                  render={({ field }) => (
                    <div className="space-y-1">
                      {availablePermissoes.map((permissao, index) => {
                        const isSelected = field.value?.includes(permissao.id);
                        return (
                          <div
                            key={permissao.id}
                            className={cn(
                              "relative flex items-center space-x-3 p-3 rounded-md border transition-colors select-none", // 'relative' é importante aqui
                              isSelected ? "bg-red-50 border-red-200" : "bg-white border-gray-200 hover:bg-gray-50"
                            )}
                          >
                            {/* CAMADA DE "ESCUDO" DE CLIQUE 
                                Esta div transparente cobre todo o item. 
                                O usuário clica nela, e não no checkbox/label reais.
                            */}
                            <div 
                                className="absolute inset-0 z-10 cursor-pointer"
                                onClick={(e) => handlePermissionClick(e, index, permissao.id, field.onChange, field.value || [])}
                            />

                            <Checkbox
                              id={`perm-${permissao.id}`}
                              checked={isSelected}
                              // Sem onChange aqui, é apenas visual
                              className={cn("data-[state=checked]:bg-[#e30613] data-[state=checked]:border-[#e30613]")}
                            />
                            <Label
                              htmlFor={`perm-${permissao.id}`}
                              className={cn("font-medium", isSelected ? "text-[#e30613]" : "text-gray-700")}
                            >
                              {permissao.descricao}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                />
              </section>
            </TabsContent>

            <TabsContent value="whatsapp" className="flex-1 overflow-y-auto p-6">
              <section className="space-y-4">
                 <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-md text-sm mb-4">Selecione as notificações WhatsApp.</div>
                 <div className="grid grid-cols-1 gap-3">
                   {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => (
                     <Controller
                       key={key}
                       control={control}
                       name={`configuracao_notificacoes.${key}` as any} 
                       render={({ field }) => (
                         <div className="flex items-center space-x-3 p-3 rounded-md border border-gray-200 hover:bg-gray-50 transition-colors">
                           <Checkbox id={`notif-${key}`} checked={field.value === true} onCheckedChange={field.onChange} className="data-[state=checked]:bg-[#25D366] data-[state=checked]:border-[#25D366]" />
                           <Label htmlFor={`notif-${key}`} className="font-medium text-gray-700 cursor-pointer flex-1">{label}</Label>
                         </div>
                       )}
                     />
                   ))}
                 </div>
              </section>
            </TabsContent>

            {apiError && <p className="text-sm text-red-600 text-center px-6 pb-4">{apiError}</p>}
          </Tabs>

          <DialogFooter className="p-6 border-t border-gray-300 bg-gray-50 flex-shrink-0">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
            <LoadingButton type="submit" isLoading={isSubmitting} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">{isSubmitting ? 'Salvando...' : 'Salvar Usuário'}</LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UsuarioFormModal;