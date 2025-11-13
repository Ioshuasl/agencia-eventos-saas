// Localização: src/components/Modals/TipoEventoQuickModal.tsx

import { useState, useEffect } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import {
  getTiposEvento,
  createTipoEvento,
  updateTipoEvento,
  permanentDeleteTipoEvento, // Importado para exclusão permanente
  type TipoEventoData,
} from '@/api/Evento/tipoEventoService'; // Ajuste o caminho se necessário
import {
  tipoEventoFormSchema,
} from '@/schemas/TipoEventoSchema';

import { z } from 'zod'; // Importado para usar z.input

// Componentes de UI (shadcn/ui)
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  PlusCircle,
  Pencil,
  Save,
  XCircle,
  TrashIcon // Importado para exclusão permanente
} from 'lucide-react';

interface TipoEventoQuickModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

// Schema de criação (sem ID)
const createTipoEventoSchema = tipoEventoFormSchema.omit({ id: true });

// Tipo para o formulário (z.input) para resolver conflito de tipo
type TipoEventoCreateFormData = z.input<typeof createTipoEventoSchema>;


const TipoEventoQuickModal = ({ isOpen, onClose, onSuccess }: TipoEventoQuickModalProps) => {
  // --- Estados ---
  const [tiposEvento, setTiposEvento] = useState<TipoEventoData[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(true);

  // Estados para edição inline
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  // --- Formulário (para criar NOVO tipo) ---
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TipoEventoCreateFormData>({ // Tipo z.input
    resolver: zodResolver(createTipoEventoSchema), // Resolver correspondente
    defaultValues: {
      nome: "",
      ativo: true,
    },
  });

  // --- Funções ---

  /**
   * Busca e atualiza a lista de tipos de evento.
   * Sempre busca os inativos para gerenciamento.
   */
  const fetchTipos = async () => {
    setIsLoadingList(true);
    try {
      // Sempre incluímos os inativos neste modal de gerenciamento
      const data = await getTiposEvento(true);
      setTiposEvento(data);
    } catch (error) {
      toast.error("Falha ao carregar a lista de tipos de evento.");
    } finally {
      setIsLoadingList(false);
    }
  };

  /**
   * Carrega os dados quando o modal é aberto.
   */
  useEffect(() => {
    if (isOpen) {
      fetchTipos();
      reset(); // Limpa o formulário de criação
      setEditingId(null); // Cancela qualquer edição inline
    }
  }, [isOpen, reset]);

  /**
   * Submissão do formulário de NOVO tipo de evento.
   */
  const handleCreate: SubmitHandler<TipoEventoCreateFormData> = async (data) => {
    try {
      await createTipoEvento({ nome: data.nome, ativo: data.ativo });
      toast.success(`Tipo "${data.nome}" criado com sucesso!`);
      reset();
      await fetchTipos(); // Recarrega a lista
      onSuccess?.(); // Notifica o componente pai
    } catch (error: any) {
      if (error.response?.status === 409) {
        // Erro de nome duplicado (409 Conflict)
        toast.error(error.response.data.message);
      } else {
        toast.error("Erro ao criar o tipo de evento.");
      }
    }
  };

  // --- Handlers de Edição Inline ---

  /**
   * Ativa o modo de edição para um item da lista.
   */
  const handleStartEdit = (tipo: TipoEventoData) => {
    setEditingId(tipo.id);
    setEditingName(tipo.nome); // Armazena o nome atual em um estado separado
  };

  /**
   * Cancela o modo de edição.
   */
  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName("");
  };

  /**
   * Salva o nome editado.
   */
  const handleSaveEdit = async () => {
    if (!editingId || editingName.trim().length < 3) {
      toast.error("O nome deve ter pelo menos 3 caracteres.");
      return;
    }

    try {
      await updateTipoEvento(editingId, { nome: editingName });
      toast.success("Nome atualizado com sucesso.");
      setEditingId(null); // Desativa o modo de edição
      await fetchTipos(); // Recarrega a lista
      onSuccess?.(); // Notifica o componente pai
    } catch (error: any) {
      if (error.response?.status === 409) {
        // Erro de nome duplicado (409 Conflict)
        toast.error(error.response.data.message);
      } else {
        toast.error("Falha ao salvar a alteração.");
      }
    }
  };

  /**
   * Nova função para o delete permanente.
   */
  const handlePermanentDelete = async (id: number) => {
    if (!window.confirm("ATENÇÃO!\n\nExcluir permanentemente este tipo de evento?\n\nEsta ação não pode ser desfeita e SÓ FUNCIONARÁ se o tipo não estiver sendo usado por nenhum formulário.")) {
      return;
    }

    try {
      const resultado = await permanentDeleteTipoEvento(id);
      toast.success(resultado.message);
      await fetchTipos(); // Recarrega a lista
      onSuccess?.(); // Notifica o pai
    } catch (error: any) {
      // O 'catch' aqui vai pegar os erros 409 (em uso) ou 404 (não encontrado)
      const errorMessage = error.response?.data?.message || 'Erro ao excluir permanentemente.';
      toast.error(errorMessage);
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-white">
        <DialogHeader>
          <DialogTitle>Gerenciar Tipos de Evento</DialogTitle>
          <DialogDescription>
            Adicione, edite ou ative/desative os tipos de evento.
          </DialogDescription>
        </DialogHeader>

        {/* --- 1. Formulário de Criação --- */}
        <form onSubmit={handleSubmit(handleCreate)} className="flex items-start gap-2 pt-4">
          <div className="flex-1">
            <Input
              id="nome"
              label={null}
              placeholder="Nome do novo tipo"
              {...register('nome')}
              className="border-gray-300"
            />
            {errors.nome && (
              <p className="mt-1 text-sm text-red-600">{errors.nome.message}</p>
            )}
          </div>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PlusCircle className="h-4 w-4" />
            )}
            <span className="ml-2 hidden sm:inline">Adicionar</span>
          </Button>
        </form>

        {/* --- 2. Lista de Gerenciamento --- */}
        <div className="mt-4 border-t pt-4">
          <h5 className="text-sm font-semibold text-gray-700 mb-2">Tipos Existentes</h5>
          <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2">
            {isLoadingList ? (
              <div className="flex justify-center items-center h-20">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : tiposEvento.length === 0 ? (
                <p className="text-sm text-gray-500 italic text-center">Nenhum tipo cadastrado.</p>
            ) : (
              tiposEvento.map((tipo) => (
                <div
                  key={tipo.id}
                  className="flex items-center gap-2 rounded-md p-2 hover:bg-gray-50"
                >
                  {/* --- Modo de Edição --- */}
                  {editingId === tipo.id ? (
                    <>
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="h-8 flex-1 border-gray-300"
                        autoFocus
                        label="Editar nome" // Prop 'label' adicionada
                        onPointerDown={(e) => e.stopPropagation()} // Impede propagação
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onPointerDown={(e) => e.stopPropagation()} // Impede propagação
                        onClick={handleSaveEdit}
                        className="text-green-600 hover:text-green-700 h-8 w-8"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onPointerDown={(e) => e.stopPropagation()} // Impede propagação
                        onClick={handleCancelEdit}
                        className="text-gray-500 hover:text-gray-700 h-8 w-8"
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    /* --- Modo de Visualização --- */
                    <>
                      <span className="flex-1 text-sm font-medium text-gray-800">
                        {tipo.nome}
                      </span>
                      {!tipo.ativo && (
                        <Badge variant="destructive" className="text-xs">
                          Inativo
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onPointerDown={(e) => e.stopPropagation()} // Impede propagação
                        onClick={() => handleStartEdit(tipo)}
                        className="text-gray-500 hover:text-gray-700 h-8 w-8"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      
                      {/* --- Botão de Deletar Permanente --- */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onPointerDown={(e) => e.stopPropagation()} // Impede propagação
                        onClick={() => handlePermanentDelete(tipo.id)}
                        className="text-red-600 hover:text-red-700 h-8 w-8"
                        title="Excluir permanentemente" // Tooltip
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TipoEventoQuickModal;