import { useEffect, useState, type MouseEvent } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { 
  X, 
  Loader2, 
  CheckCircle2, 
  User, 
  Shield, 
  Bell, 
  CheckSquare, 
  Square,
  Phone,
  Mail,
  CreditCard,
  Lock,
  MessageSquare
} from 'lucide-react';

import { type UsuarioInterface } from '../../../../types/Usuario/UsuarioInterface';
import { usuarioSchema, type UsuarioFormData } from '../../../../schemas/UsuarioSchema';
import {
  createUsuario,
  updateUsuario,
  getUsuarioById
} from '../../../../api/Usuario/usuarioService';
import { type PermissaoInterface } from '../../../../types/Permissao/PermissaoInterface';
import { getPermissoes } from '../../../../api/Permissao/PermissaoService';
import { cn } from "@/lib/utils";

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

// Tabs Nativas
type TabType = 'dados' | 'permissoes' | 'whatsapp';

interface UsuarioFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  usuarioToEdit: UsuarioInterface | null;
}

// Helpers de Máscara
const formatCPF = (v: string) => {
  return v
    .replace(/\D/g, '') // Remove tudo o que não é dígito
    .slice(0, 11) // Limita a 11 caracteres
    .replace(/(\d{3})(\d)/, '$1.$2') // Coloca ponto após o 3º dígito
    .replace(/(\d{3})(\d)/, '$1.$2') // Coloca ponto após o 6º dígito
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2'); // Coloca hífen antes dos últimos 2 dígitos
};
const formatPhone = (v: string) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2').replace(/(-\d{4})\d+?$/, '$1');

const UsuarioFormModal = ({ isOpen, onClose, onSuccess, usuarioToEdit }: UsuarioFormModalProps) => {
  const [activeTab, setActiveTab] = useState<TabType>('dados');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [availablePermissoes, setAvailablePermissoes] = useState<PermissaoInterface[]>([]);
  const [lastClickedIndex, setLastClickedIndex] = useState<number | null>(null);
  
  const isEditing = !!usuarioToEdit;

  // Estilos Padronizados (HTML Nativo)
  const inputClass = "w-full bg-white border border-gray-300 rounded-lg px-3 py-2.5 pl-9 text-sm text-gray-700 outline-none focus:border-[#e30613] focus:ring-1 focus:ring-[#e30613] transition-all placeholder:text-gray-400 disabled:bg-gray-100 disabled:text-gray-500";
  const labelClass = "block text-xs font-semibold text-gray-600 mb-1.5 ml-1";
  const iconInputClass = "absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none";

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

  // Efeitos
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const fetchPermissoes = async () => {
        try {
          const data = await getPermissoes();
          setAvailablePermissoes(data);
        } catch (err) { toast.error('Erro ao carregar lista de permissões.'); }
      };
      fetchPermissoes();
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => { reset(); setLastClickedIndex(null); setActiveTab('dados'); }, 200);
      return;
    }
    
    if (isEditing && usuarioToEdit) {
      const fetchUsuarioDetails = async () => {
        setIsFetchingDetails(true);
        try {
          const fullData = await getUsuarioById(usuarioToEdit.id); 
          const permissoesIds = fullData.permissoes.map((p: PermissaoInterface) => p.id); 
          reset({
            ...fullData,
            cpf: formatCPF(fullData.cpf || ''),
            numero_telefone: formatPhone(fullData.numero_telefone || ''),
            permissoes: permissoesIds,
            senha: '', 
            configuracao_notificacoes: fullData.configuracao_notificacoes || {} 
          });
        } catch (err) {
          toast.error("Erro ao carregar dados do usuário.");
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
    const cleanData = {
        ...data,
        cpf: data.cpf?.replace(/\D/g, ''),
        numero_telefone: data.numero_telefone?.replace(/\D/g, '')
    };

    try {
      if (isEditing) {
        if (!cleanData.senha) delete cleanData.senha; 
        await updateUsuario(usuarioToEdit!.id, cleanData);
        toast.success('Usuário atualizado!');
      } else {
        await createUsuario(cleanData);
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
    e.preventDefault();
    e.stopPropagation();

    if (e.shiftKey && lastClickedIndex !== null) {
      const start = Math.min(lastClickedIndex, index);
      const end = Math.max(lastClickedIndex, index);
      const idsToSelect = availablePermissoes.slice(start, end + 1).map(p => p.id);
      const newSelection = Array.from(new Set([...currentValue, ...idsToSelect]));
      onChange(newSelection);
    } else {
      const isSelected = currentValue.includes(permissaoId);
      if (isSelected) onChange(currentValue.filter(id => id !== permissaoId));
      else onChange([...currentValue, permissaoId]);
    }
    setLastClickedIndex(index);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
      
      <div className="relative bg-white w-full h-[100dvh] md:h-auto md:max-h-[90vh] md:max-w-4xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 md:zoom-in-95 duration-200">
        
        {/* Loading Overlay */}
        {isFetchingDetails && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-2xl">
            <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#e30613]" />
                <p className="text-sm font-medium text-gray-600">Carregando...</p>
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 text-[#e30613] rounded-xl flex items-center justify-center shrink-0">
              <User size={20} />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-gray-800 leading-tight">
                {isEditing ? 'Editar Usuário' : 'Novo Usuário'}
              </h2>
              <p className="text-xs text-gray-500">Gerencie acesso e notificações.</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
          
          {/* TABS HEADER (Nativo) */}
          <div className="px-6 pt-2 bg-gray-50/50 border-b border-gray-100 flex gap-1 shrink-0 overflow-x-auto custom-scrollbar">
             <button
                type="button"
                onClick={() => setActiveTab('dados')}
                className={cn(
                    "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-2",
                    activeTab === 'dados' ? "border-[#e30613] text-[#e30613]" : "border-transparent text-gray-500 hover:text-gray-700"
                )}
             >
                <User size={14} /> Dados Pessoais
             </button>
             <button
                type="button"
                onClick={() => setActiveTab('permissoes')}
                className={cn(
                    "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-2",
                    activeTab === 'permissoes' ? "border-[#e30613] text-[#e30613]" : "border-transparent text-gray-500 hover:text-gray-700"
                )}
             >
                <Shield size={14} /> Permissões
             </button>
             <button
                type="button"
                onClick={() => setActiveTab('whatsapp')}
                className={cn(
                    "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-2",
                    activeTab === 'whatsapp' ? "border-[#25D366] text-[#25D366]" : "border-transparent text-gray-500 hover:text-gray-700"
                )}
             >
                <Bell size={14} /> Notificações WhatsApp
             </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30 custom-scrollbar">
            
            {/* --- CONTEÚDO DADOS --- */}
            {activeTab === 'dados' && (
                <div className="space-y-5 animate-in fade-in slide-in-from-left-2 duration-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Nome */}
                        <div>
                            <label className={labelClass}>Nome Completo *</label>
                            <div className="relative">
                                <User className={iconInputClass} />
                                <input {...register('nome')} className={inputClass} placeholder="Ex: João da Silva" />
                            </div>
                            {errors.nome && <p className="text-red-500 text-xs mt-1 font-medium">{errors.nome.message}</p>}
                        </div>
                        {/* Email */}
                        <div>
                            <label className={labelClass}>Email *</label>
                            <div className="relative">
                                <Mail className={iconInputClass} />
                                <input {...register('email')} type="email" className={inputClass} placeholder="Ex: joao@email.com" />
                            </div>
                            {errors.email && <p className="text-red-500 text-xs mt-1 font-medium">{errors.email.message}</p>}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* CPF */}
                        <div>
                            <label className={labelClass}>CPF</label>
                            <div className="relative">
                                <CreditCard className={iconInputClass} />
                                <Controller name="cpf" control={control} render={({ field }) => (
                                    <input 
                                        {...field} 
                                        value={field.value ?? ''}
                                        className={inputClass} 
                                        placeholder="000.000.000-00" 
                                        maxLength={14}
                                        onChange={(e) => field.onChange(formatCPF(e.target.value))}
                                    />
                                )} />
                            </div>
                            {errors.cpf && <p className="text-red-500 text-xs mt-1 font-medium">{errors.cpf.message}</p>}
                        </div>
                        {/* Telefone */}
                        <div>
                            <label className={labelClass}>Telefone</label>
                            <div className="relative">
                                <Phone className={iconInputClass} />
                                <Controller name="numero_telefone" control={control} render={({ field }) => (
                                    <input 
                                        {...field} 
                                        value={field.value ?? ''}
                                        className={inputClass} 
                                        placeholder="(00) 00000-0000" 
                                        maxLength={15}
                                        onChange={(e) => field.onChange(formatPhone(e.target.value))}
                                    />
                                )} />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Username */}
                        <div>
                            <label className={labelClass}>Usuário (Login) *</label>
                            <div className="relative">
                                <User className={iconInputClass} />
                                <input {...register('username')} className={inputClass} placeholder="Ex: joaosilva" />
                            </div>
                            {errors.username && <p className="text-red-500 text-xs mt-1 font-medium">{errors.username.message}</p>}
                        </div>
                        {/* Senha */}
                        <div>
                            <label className={labelClass}>{isEditing ? 'Nova Senha (Opcional)' : 'Senha *'}</label>
                            <div className="relative">
                                <Lock className={iconInputClass} />
                                <input {...register('senha')} type="password" className={inputClass} placeholder="********" />
                            </div>
                            {errors.senha && <p className="text-red-500 text-xs mt-1 font-medium">{errors.senha.message}</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* --- CONTEÚDO PERMISSÕES --- */}
            {activeTab === 'permissoes' && (
                <div className="h-full flex flex-col animate-in fade-in slide-in-from-right-2 duration-200">
                    <div className="flex items-center justify-between mb-4 bg-white p-3 rounded-lg border border-gray-200 shadow-sm sticky top-0 z-10">
                        <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-[#e30613]" />
                            <span className="text-sm text-gray-600">
                                <strong className="text-gray-900">{permissoesSelecionadas.length}</strong> selecionadas
                            </span>
                        </div>
                        <button 
                            type="button" 
                            onClick={handleSelectAll} 
                            className="text-xs font-medium text-gray-500 hover:text-[#e30613] flex items-center gap-1 transition-colors bg-gray-50 px-2 py-1 rounded hover:bg-[#e30613]/10"
                        >
                            {permissoesSelecionadas.length === availablePermissoes.length ? <><Square size={14}/> Desmarcar Todas</> : <><CheckSquare size={14}/> Selecionar Todas</>}
                        </button>
                    </div>
                    
                    <div className="text-[10px] text-gray-400 mb-2 italic px-1">
                        Dica: Segure <strong>Shift</strong> para selecionar múltiplas.
                    </div>

                    <Controller
                        control={control}
                        name="permissoes"
                        render={({ field }) => (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-4">
                                {availablePermissoes.map((permissao, index) => {
                                    const isSelected = field.value?.includes(permissao.id);
                                    return (
                                        <div
                                            key={permissao.id}
                                            onClick={(e) => handlePermissionClick(e, index, permissao.id, field.onChange, field.value || [])}
                                            className={cn(
                                                "cursor-pointer p-3 rounded-lg border text-sm font-medium transition-all flex items-center gap-3 select-none relative",
                                                isSelected 
                                                    ? "bg-red-50 border-red-200 text-[#e30613] shadow-sm" 
                                                    : "bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                                            )}
                                        >
                                            <div className={cn(
                                                "w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0",
                                                isSelected ? "bg-[#e30613] border-[#e30613]" : "border-gray-300 bg-white"
                                            )}>
                                                {isSelected && <CheckCircle2 size={12} className="text-white" />}
                                            </div>
                                            <span className="truncate">{permissao.descricao}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    />
                </div>
            )}

            {/* --- CONTEÚDO WHATSAPP --- */}
            {activeTab === 'whatsapp' && (
                <div className="animate-in fade-in slide-in-from-right-2 duration-200">
                    <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm mb-5 flex items-start gap-3">
                        <MessageSquare className="w-5 h-5 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-bold">Notificações Automáticas</p>
                            <p className="text-xs opacity-90 mt-1 leading-relaxed">
                                Selecione os eventos que enviarão mensagens automáticas para o WhatsApp deste usuário.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        {Object.entries(NOTIFICACAO_OPCOES).map(([key, label]) => (
                            <Controller
                                key={key}
                                control={control}
                                name={`configuracao_notificacoes.${key}` as any} 
                                render={({ field }) => (
                                    <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-all cursor-pointer group">
                                        <div className="relative flex items-center">
                                            <input 
                                                type="checkbox" 
                                                checked={field.value === true} 
                                                onChange={field.onChange} 
                                                className="peer appearance-none w-5 h-5 border-2 border-gray-300 rounded checked:bg-[#25D366] checked:border-[#25D366] transition-colors"
                                            />
                                            <CheckCircle2 size={14} className="text-white absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 peer-checked:opacity-100 pointer-events-none" />
                                        </div>
                                        <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 select-none">
                                            {label}
                                        </span>
                                    </label>
                                )}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Mensagem de Erro Global */}
            {apiError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center font-medium animate-in fade-in slide-in-from-bottom-2">
                    {apiError}
                </div>
            )}

          </div>

          {/* FOOTER */}
          <div className="p-4 md:p-6 bg-white border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-4 py-3 md:py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting}
              className="flex-1 sm:flex-none px-6 py-3 md:py-2.5 rounded-lg bg-[#e30613] text-white font-medium hover:bg-[#c90511] shadow-lg shadow-red-100 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
              <span className="sm:hidden">Salvar</span>
              <span className="hidden sm:inline">Salvar Usuário</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UsuarioFormModal;