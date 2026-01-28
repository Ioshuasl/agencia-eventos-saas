import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'sonner';
import { Users, X, MessageSquarePlus, Smartphone } from 'lucide-react';

import { createGrupoRemote } from '@/api/Whatsapp/grupoWhatsappService';
import type { InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';
import type { UsuarioInterface } from '@/types/Usuario/UsuarioInterface';
import { UserMultiSelect } from './UserMultiSelect'; // Reutilizando seu componente existente

interface GrupoFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  instancias: InstanciaWhatsappInterface[];
  usuarios: UsuarioInterface[];
}

interface GrupoFormData {
  nome: string;
  description: string;
  instancia_id: string; // ID da instância que vai criar
  participantesIds: number[]; // IDs dos usuários selecionados
}

const GrupoFormModal = ({ isOpen, onClose, onSuccess, instancias, usuarios }: GrupoFormModalProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filtra apenas instâncias conectadas para criar o grupo
  const instanciasConectadas = instancias.filter(i => i.ativa);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<GrupoFormData>({
    defaultValues: {
      nome: '',
      description: '',
      instancia_id: '',
      participantesIds: []
    }
  });

  useEffect(() => {
    if (isOpen) {
      reset({ nome: '', description: '', instancia_id: '', participantesIds: [] });
    }
  }, [isOpen, reset]);

  const onSubmit = async (data: GrupoFormData) => {
    if (!data.instancia_id) {
      toast.error("Selecione uma instância para criar o grupo.");
      return;
    }
    if (data.participantesIds.length === 0) {
      toast.error("Selecione pelo menos um participante.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Encontrar a instância pelo ID
      const instanciaSelecionada = instancias.find(i => String(i.id) === data.instancia_id);
      if (!instanciaSelecionada) throw new Error("Instância inválida.");

      // 2. Converter IDs de usuários em números de telefone
      const telefonesParticipantes = usuarios
        .filter(u => data.participantesIds.includes(u.id) && u.numero_telefone)
        .map(u => u.numero_telefone!);

      if (telefonesParticipantes.length === 0) {
        throw new Error("Os usuários selecionados não possuem telefone cadastrado.");
      }

      // 3. Chamar API
      await createGrupoRemote({
        nome: data.nome,
        description: data.description,
        instancia_nome: instanciaSelecionada.nome_api,
        participantes: telefonesParticipantes,
        tipos_notificacao: [] // Começa vazio, configura na aba principal
      });

      toast.success("Grupo criado no WhatsApp!", {
        description: `O grupo "${data.nome}" foi criado e vinculado.`
      });
      
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.details || error.message || "Erro ao criar grupo.";
      toast.error("Falha na criação", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper fake para o UserMultiSelect já que ele espera uma Promise
  const handleFakeUpdate = async (ids: number[]) => { 
    // O Controller do react-hook-form vai gerenciar o estado, 
    // mas o UserMultiSelect exige essa prop.
    return Promise.resolve();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[550px] flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <div className="bg-white p-1.5 rounded-lg border border-gray-200 shadow-sm">
                <MessageSquarePlus className="w-5 h-5 text-green-600" />
              </div>
              Novo Grupo WhatsApp
            </h3>
            <p className="text-sm text-gray-500 mt-1 pl-1">
              Crie um grupo real no WhatsApp e vincule ao sistema.
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          <form id="grupo-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 ml-1">Nome do Grupo</label>
              <input
                {...register('nome', { required: "Nome é obrigatório" })}
                placeholder="Ex: Financeiro Oppus"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all"
              />
              {errors.nome && <span className="text-xs text-red-500 ml-1">{errors.nome.message}</span>}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 ml-1">Descrição (Opcional)</label>
              <textarea
                {...register('description')}
                placeholder="Ex: Grupo oficial para notificações financeiras."
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 ml-1 flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-gray-400" /> Instância Criadora
                </label>
                <div className="relative">
                  <select
                    {...register('instancia_id', { required: true })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all appearance-none bg-white cursor-pointer"
                  >
                    <option value="">Selecione...</option>
                    {instanciasConectadas.map(inst => (
                      <option key={inst.id} value={inst.id}>{inst.nome_api}</option>
                    ))}
                  </select>
                </div>
                {instanciasConectadas.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    Você precisa de uma instância ativa para criar grupos.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 ml-1 flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-gray-400" /> Participantes Iniciais
                </label>
                <Controller
                  name="participantesIds"
                  control={control}
                  render={({ field }) => (
                    <UserMultiSelect
                      allUsers={usuarios}
                      selectedUserIds={field.value}
                      onUpdate={async (ids) => {
                        field.onChange(ids);
                        await handleFakeUpdate(ids);
                      }}
                    />
                  )}
                />
                <p className="text-[10px] text-gray-400 ml-1">
                  Usuários sem telefone serão ignorados.
                </p>
              </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="grupo-form"
            disabled={isSubmitting || instanciasConectadas.length === 0}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-xl shadow-md shadow-green-200 hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] flex items-center gap-2"
          >
            {isSubmitting && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {isSubmitting ? 'Criando...' : 'Criar Grupo'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GrupoFormModal;