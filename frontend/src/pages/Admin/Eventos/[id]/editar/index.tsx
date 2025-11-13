// pages/Admin/Eventos/EditarEventoPage/index.tsx (REFATORADO)

import { useState, useEffect, useCallback } from 'react'; // (sem alterações)
import { useNavigate, useParams } from 'react-router-dom'; // (sem alterações)
// --- (INÍCIO DA REFATORAÇÃO) ---
// toast foi removido do exemplo anterior, mas se você usa sonner, mantenha-o
// import { toast } from 'sonner'; 
// --- (FIM DA REFATORAÇÃO) ---
import { toast } from 'react-toastify'; // Mantendo o seu import original

// Tipos atualizados do service
import {
  getEventoById,
  updateEvento,
  type EventoApiPayload,
  type GetEventoByIdResponse,
} from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';

import EventoForm from '../../components/EventoForm';

// Imports de UI
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button';
import { ChevronLeftIcon } from 'lucide-react';

// --- (INÍCIO DA REFATORAÇÃO) ---
// 1. Imports Adicionais para o Modal de Avaliação
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AvaliacaoForm } from '@/pages/Admin/Avaliacao/components/AvaliacaoForm';
import { AvaliacaoEntidadeEnum } from '@/enum/AvaliacaoEntidadeEnum'; // Ajuste o caminho
import { RelatorioEventoModal } from '../../components/RelatorioEventoModal';
// --- (FIM DA REFATORAÇÃO) ---


// Define um tamanho de página padrão para as fotos
const FOTOS_PAGE_SIZE = 12;

// (Função getStatusStyles - sem alterações)
const getStatusStyles = (status: EventoStatusEnum | undefined) => {
  let className = 'inline-block px-3 py-0.5 rounded-full text-xs font-medium uppercase tracking-wider';
  let text = status || 'Indefinido';

  switch (status) {
    case EventoStatusEnum.Orcamento:
      className += ' bg-yellow-100 text-yellow-800';
      text = 'Orçamento';
      break;
    case EventoStatusEnum.Aprovado:
      className += ' bg-green-100 text-green-800';
      text = 'Aprovado';
      break;
    case EventoStatusEnum.EmAndamento:
      className += ' bg-blue-100 text-blue-800';
      text = 'Em Andamento';
      break;
    case EventoStatusEnum.Finalizado:
      className += ' bg-indigo-100 text-indigo-800';
      text = 'Finalizado';
      break;
    case EventoStatusEnum.Concluido:
      className += ' bg-gray-600 text-white';
      text = 'Concluído';
      break;
    default:
      className += ' bg-gray-100 text-gray-800';
  }
  return { className, text };
};


// --- (INÍCIO DA REFATORAÇÃO) ---
// 2. Tipo para a Fila de Avaliação
type AvaliacaoQueueItem = {
  id: number;
  tipo: AvaliacaoEntidadeEnum;
  nome: string;
};
// --- (FIM DA REFATORAÇÃO) ---


const EditarEventoPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const eventoId = Number(id);

  const [initialData, setInitialData] = useState<GetEventoByIdResponse | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStatusChanging, setIsStatusChanging] = useState(false);

  // --- (INÍCIO DA REFATORAÇÃO) ---
  // 3. Estado para gerenciar a fila e o modal de avaliação
  const [avaliacaoQueue, setAvaliacaoQueue] = useState<AvaliacaoQueueItem[]>([]);
  const [currentAvaliacaoIndex, setCurrentAvaliacaoIndex] = useState(0);

  const isAvaliacaoModalOpen = avaliacaoQueue.length > 0;
  const currentAvaliacaoItem = avaliacaoQueue[currentAvaliacaoIndex];
  // --- (FIM DA REFATORAÇÃO) ---

  const [isRelatorioModalOpen, setIsRelatorioModalOpen] = useState(false);


  // (Função fetchData - sem alterações)
  const fetchData = useCallback(async (page: number = 1) => {
    if (!eventoId) {
      toast.error('ID do evento inválido.');
      navigate(-1);
      return;
    }

    if (!initialData) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const data = await getEventoById(eventoId, page, FOTOS_PAGE_SIZE);
      setInitialData(data);
    } catch (err: any) {
      setError('Erro ao carregar dados do evento.');
      toast.error(err.response?.data?.message || 'Erro ao carregar dados do evento.');
      if (!initialData) {
        navigate(-1);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [eventoId, navigate, initialData]);

  // (useEffect de busca inicial - sem alterações)
  useEffect(() => {
    fetchData(1);
  }, [eventoId]);

  // (Função handleUpdate - sem alterações)
  const handleUpdate = async (formData: EventoApiPayload): Promise<EventoInterface> => {
    setIsSaving(true);
    try {
      const eventoAtualizado = await updateEvento(eventoId, formData);
      toast.success('Evento atualizado com sucesso!');
      await fetchData(1);
      return eventoAtualizado;
    } catch (error: any) {
      setIsSaving(false);
      console.error("Erro ao salvar evento:", error.response?.data || error.message);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  // (Função handleChangeStatus - sem alterações, ela será chamada *depois* da fila)
  const handleChangeStatus = async (newStatus: EventoStatusEnum) => {
    setIsStatusChanging(true);
    try {
      await updateEvento(eventoId, { status: newStatus });

      let successMessage = 'Status atualizado!';
      if (newStatus === EventoStatusEnum.Aprovado) {
        successMessage = 'Evento aprovado com sucesso!';
      } else if (newStatus === EventoStatusEnum.Finalizado) {
        successMessage = 'Evento finalizado com sucesso!';
      }
      toast.success(successMessage);

      await fetchData(1);

    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erro ao atualizar o status.');
      console.error("Erro ao mudar status:", error);
    } finally {
      setIsStatusChanging(false);
    }
  };


  // --- (INÍCIO DA REFATORAÇÃO) ---
  // 4. Funções para controlar a Fila de Avaliação

  /**
   * Avança para o próximo item da fila ou finaliza o evento se a fila terminar.
   */
  const handleProximaAvaliacao = () => {
    if (currentAvaliacaoIndex < avaliacaoQueue.length - 1) {
      // Ainda há itens na fila, avança o índice
      setCurrentAvaliacaoIndex(prev => prev + 1);
    } else {
      // Fim da fila!
      setAvaliacaoQueue([]); // Limpa a fila (fecha o modal)
      setCurrentAvaliacaoIndex(0);

      // AGORA sim, executa a ação original de finalizar o evento
      toast.success('Todas as avaliações concluídas. Finalizando evento...');
      handleChangeStatus(EventoStatusEnum.Finalizado);
    }
  };

  /**
   * Chamado pelo botão "Finalizar Evento".
   * Constrói a fila de avaliação antes de mudar o status.
   */
  const handleIniciarFinalizacao = () => {
    if (!initialData?.evento) return;

    const { evento } = initialData;
    const queue: AvaliacaoQueueItem[] = [];

    // 1. Adicionar Cliente (baseado no JSON de exemplo)
    if (evento.cliente) {
      queue.push({
        id: evento.cliente.id,
        tipo: AvaliacaoEntidadeEnum.Cliente,
        nome: evento.cliente.nome_fantasia
      });
    }

    // 2. Adicionar Fornecedores (baseado no JSON de exemplo)
    evento.detalhesFornecedores?.forEach(detalhe => {
      if (detalhe.fornecedor) {
        queue.push({
          id: detalhe.fornecedor.id,
          tipo: AvaliacaoEntidadeEnum.Fornecedor,
          nome: detalhe.fornecedor.nome
        });
      }
    });

    // 3. Adicionar Promotoras (baseado no JSON de exemplo)
    evento.detalhesPromotoras?.forEach(detalhe => {
      if (detalhe.promotora) {
        queue.push({
          id: detalhe.promotora.id,
          tipo: AvaliacaoEntidadeEnum.Promotora,
          nome: detalhe.promotora.nome
        });
      }
    });

    if (queue.length > 0) {
      // Se há itens para avaliar, inicia a fila
      setAvaliacaoQueue(queue);
      setCurrentAvaliacaoIndex(0);
    } else {
      // Ninguém para avaliar, apenas finaliza o evento
      handleChangeStatus(EventoStatusEnum.Finalizado);
    }
  };
  // --- (FIM DA REFATORAÇÃO) ---


  // (Função handleGoBack - sem alterações)
  const handleGoBack = () => {
    navigate(-1);
  };

  // (Lógica de Loading/Erro - sem alterações)
  if (isLoading && !initialData?.evento) {
    return (
      <div className="container mx-auto p-4 flex justify-center items-center h-64">
        <p>Carregando dados do evento...</p>
      </div>
    );
  }

  if (error || !initialData?.evento) {
    return (
      <div className="container mx-auto p-4">
        <p className="text-red-600 text-center">{error || 'Não foi possível carregar o evento.'}</p>
        <Button variant="outline" onClick={handleGoBack} className="mt-4 mx-auto block">
          <ChevronLeftIcon className="w-4 h-4 mr-2" />
          Voltar
        </Button>
      </div>
    );
  }

  const currentStatus = initialData.evento.status;
  const { className: statusClassName, text: statusText } = getStatusStyles(currentStatus);

  // Renderização principal
  return (
    <div className="container mx-auto bg-gray-50 min-h-screen">
      <title>Editar Evento</title>
      <header className="flex justify-between items-center mb-6 pb-4 bg-white p-4 rounded-lg shadow-sm">

        {/* (Header - sem alterações, o original já estava bom) */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleGoBack} aria-label="Voltar">
            <ChevronLeftIcon className="w-6 h-6 text-gray-600" />
          </Button>

          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold text-gray-800 leading-tight">
              Editar Evento #{initialData.evento.id} {initialData.evento.codigo ? `(${initialData.evento.codigo})` : ''}
            </h1>
            <div>
              <span className={statusClassName}>
                {statusText}
              </span>
            </div>
          </div>

          {isRefreshing && <span className="text-sm text-gray-500 ml-2">(Atualizando fotos...)</span>}
        </div>

        <div className="flex items-center gap-2">
          {/* Botão Aprovar (sem alterações) */}
          {currentStatus === EventoStatusEnum.Orcamento && (
            <LoadingButton
              type="button"
              onClick={() => handleChangeStatus(EventoStatusEnum.Aprovado)}
              isLoading={isStatusChanging}
              disabled={isSaving || isRefreshing}
              className="bg-green-600 text-white hover:bg-green-700"
            >
              Aprovar Evento
            </LoadingButton>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => setIsRelatorioModalOpen(true)}
          >
            Ver Relatório
          </Button>

          {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
          {/* 5. O botão "Finalizar Evento" agora chama handleIniciarFinalizacao */}
          {currentStatus === EventoStatusEnum.Aprovado && (
            <LoadingButton
              type="button"
              onClick={handleIniciarFinalizacao} // <-- MUDANÇA AQUI
              isLoading={isStatusChanging}
              disabled={isSaving || isRefreshing || isAvaliacaoModalOpen} // <-- Desabilita se o modal estiver aberto
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              Finalizar Evento
            </LoadingButton>
          )}
          {/* --- (FIM DA REFATORAÇÃO) --- */}


          {/* Botão Salvar (sem alterações) */}
          <LoadingButton
            type="submit"
            form="evento-form"
            isLoading={isSaving}
            disabled={isRefreshing || isStatusChanging}
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
          >
            {isSaving ? 'Salvando...' : 'Salvar Alterações'}
          </LoadingButton>
        </div>
      </header>

      <main>
        {/* (Renderização do EventoForm - sem alterações) */}
        <EventoForm
          isEditing={true}
          initialData={initialData}
          onSave={handleUpdate}
          onRefresh={fetchData}
        />
      </main>

      {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
      {/* 6. Adiciona o Modal de Avaliação no final do JSX */}
      <Dialog open={isAvaliacaoModalOpen}>
        <DialogContent
          className="sm:max-w-md bg-white"
          onInteractOutside={(e) => {
            e.preventDefault(); // Impede fechar o modal clicando fora
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-xl">
              Avaliar: <span className="text-[#e30613]">{currentAvaliacaoItem?.nome}</span>
            </DialogTitle>
            <DialogDescription>
              Para finalizar o evento, por favor, avalie as entidades envolvidas.
              ({currentAvaliacaoIndex + 1} de {avaliacaoQueue.length})
            </DialogDescription>
          </DialogHeader>

          {currentAvaliacaoItem && (
            <div className="py-4">
              <AvaliacaoForm
                // A 'key' é essencial para forçar o reset do formulário
                // toda vez que o item atual da fila mudar.
                key={`${currentAvaliacaoItem.tipo}-${currentAvaliacaoItem.id}`}
                entidadeId={currentAvaliacaoItem.id}
                entidadeTipo={currentAvaliacaoItem.tipo}
                onAvaliacaoSucesso={handleProximaAvaliacao}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* --- (FIM DA REFATORAÇÃO) --- */}

      <RelatorioEventoModal
        evento={initialData.evento}
        open={isRelatorioModalOpen}
        onOpenChange={setIsRelatorioModalOpen}
      />

    </div>
  );
};

export default EditarEventoPage;