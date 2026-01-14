import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner'; 

import {
  aprovarEvento,
  downloadRelatorioPdf,
  finalizarEvento,
  getEventoById,
  updateEvento,
  type EventoApiPayload,
  type GetEventoByIdResponse,
} from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';

import EventoForm from '../../components/EventoForm';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button';
import { ChevronLeftIcon, DollarSignIcon } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AvaliacaoForm } from '@/pages/Admin/Avaliacao/components/AvaliacaoForm';
import { AvaliacaoEntidadeEnum } from '@/enum/AvaliacaoEntidadeEnum';

const FOTOS_PAGE_SIZE = 12;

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

const formatCurrency = (value: number | null | undefined) => {
  if (value === null || value === undefined) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

type AvaliacaoQueueItem = {
  id: number;
  tipo: AvaliacaoEntidadeEnum;
  nome: string;
};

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

  const [avaliacaoQueue, setAvaliacaoQueue] = useState<AvaliacaoQueueItem[]>([]);
  const [currentAvaliacaoIndex, setCurrentAvaliacaoIndex] = useState(0);

  const isAvaliacaoModalOpen = avaliacaoQueue.length > 0;
  const currentAvaliacaoItem = avaliacaoQueue[currentAvaliacaoIndex];
  const [isDownloading, setIsDownloading] = useState(false);

  const fetchData = useCallback(async (page: number = 1) => {
    if (!eventoId) {
      // 👇 [MUDANÇA] Sonner
      toast.error('Erro de navegação', {
        description: 'ID do evento inválido.'
      });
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
      // 👇 [MUDANÇA] Sonner
      toast.error('Erro ao carregar', {
        description: err.response?.data?.message || 'Não foi possível buscar os dados do evento.'
      });
      if (!initialData) {
        navigate(-1);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [eventoId, navigate, initialData]);

  useEffect(() => {
    fetchData(1);
  }, [eventoId]);

  const handleUpdate = async (formData: EventoApiPayload): Promise<EventoInterface> => {
    setIsSaving(true);
    try {
      const eventoAtualizado = await updateEvento(eventoId, formData);
      // 👇 [MUDANÇA] Sonner
      toast.success('Evento atualizado', {
        description: 'Todas as alterações foram salvas.'
      });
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

  const handleAprovarEvento = async () => {
    setIsStatusChanging(true);
    try {
      await aprovarEvento(eventoId);
      // 👇 [MUDANÇA] Sonner
      toast.success('Evento Aprovado', {
        description: 'Lançamento financeiro "A RECEBER" gerado com sucesso!'
      });
      await fetchData(1);
    } catch (error: any) {
      // 👇 [MUDANÇA] Sonner
      toast.error('Erro ao aprovar', {
        description: error.response?.data?.message || 'Falha ao mudar status para Aprovado.'
      });
    } finally {
      setIsStatusChanging(false);
    }
  };

  const handleProximaAvaliacao = () => {
    if (currentAvaliacaoIndex < avaliacaoQueue.length - 1) {
      setCurrentAvaliacaoIndex(prev => prev + 1);
    } else {
      setAvaliacaoQueue([]);
      setCurrentAvaliacaoIndex(0);
      handleFinalizarEventoApi();
    }
  };

  const handleFinalizarEventoApi = async () => {
    setIsStatusChanging(true);
    try {
      await finalizarEvento(eventoId);
      // 👇 [MUDANÇA] Sonner
      toast.success('Evento Finalizado', {
        description: 'Lançamentos a pagar gerados e evento concluído!'
      });
      await fetchData(1);
    } catch (error: any) {
      // 👇 [MUDANÇA] Sonner
      toast.error('Erro ao finalizar', {
        description: error.response?.data?.message || 'Falha ao encerrar o evento.'
      });
    } finally {
      setIsStatusChanging(false);
    }
  };

  const handleIniciarFinalizacao = () => {
    if (!initialData?.evento) return;

    const { evento } = initialData;
    const queue: AvaliacaoQueueItem[] = [];

    if (evento.cliente) {
      queue.push({
        id: evento.cliente.id,
        tipo: AvaliacaoEntidadeEnum.Cliente,
        nome: evento.cliente.nome_fantasia
      });
    }

    evento.detalhesFornecedores?.forEach(detalhe => {
      if (detalhe.fornecedor) {
        queue.push({
          id: detalhe.fornecedor.id,
          tipo: AvaliacaoEntidadeEnum.Fornecedor,
          nome: detalhe.fornecedor.nome
        });
      }
    });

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
      setAvaliacaoQueue(queue);
      setCurrentAvaliacaoIndex(0);
    } else {
      handleFinalizarEventoApi();
    }
  };

  const handleDownloadRelatorio = async () => {
    setIsDownloading(true);
    try {
      const blob = await downloadRelatorioPdf(eventoId);
      
      // Cria um link temporário para forçar o download no navegador
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // O nome do arquivo geralmente vem do Header do backend, mas definimos um fallback aqui
      const nomeArquivo = `Relatorio_Evento_${initialData?.evento.codigo || eventoId}.pdf`;
      link.setAttribute('download', nomeArquivo);
      
      document.body.appendChild(link);
      link.click();
      
      // Limpeza
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Download concluído', {
        description: 'O relatório foi baixado com sucesso.'
      });
    } catch (error) {
      console.error(error);
      toast.error('Erro no download', {
        description: 'Não foi possível gerar o PDF do relatório.'
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleGoBack = () => {
    navigate(-1);
  };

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
  const lucroValue = initialData.evento.lucro || 0;

  return (
    <div className="container mx-auto min-h-screen">
      <title>Editar Evento</title>
      <header className="flex justify-between items-center mb-6 pb-4 bg-white p-4 rounded-lg shadow-sm">

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleGoBack} aria-label="Voltar">
            <ChevronLeftIcon className="w-6 h-6 text-gray-600" />
          </Button>

          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold text-gray-800 leading-tight">
              Editar Evento #{initialData.evento.id} {initialData.evento.codigo ? `(${initialData.evento.codigo})` : ''}
            </h1>
            <div className="flex items-center gap-3">
              <span className={statusClassName}>
                {statusText}
              </span>
              
              {currentStatus === EventoStatusEnum.Finalizado && (
                <div className="flex items-center gap-1 px-3 py-0.5 rounded-full bg-gray-100 border border-gray-200">
                  <DollarSignIcon className="w-3 h-3 text-gray-500" />
                  <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Lucro:</span>
                  <span className={`text-xs font-bold ${lucroValue >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(lucroValue)}
                  </span>
                </div>
              )}

            </div>
          </div>

          {isRefreshing && <span className="text-sm text-gray-500 ml-2">(Atualizando fotos...)</span>}
        </div>

        <div className="flex items-center gap-2">
          {currentStatus === EventoStatusEnum.Orcamento && (
            <LoadingButton
              type="button"
              onClick={handleAprovarEvento}
              isLoading={isStatusChanging}
              disabled={isSaving || isRefreshing}
              className="bg-green-600 text-white hover:bg-green-700"
            >
              Aprovar Evento
            </LoadingButton>
          )}

          {currentStatus === EventoStatusEnum.Finalizado && (
              <LoadingButton
                type="button"
                onClick={handleDownloadRelatorio}
                isLoading={isDownloading}
                disabled={isSaving || isRefreshing}
                className="bg-gray-500 text-white hover:bg-gray-400"
              >
                {isDownloading ? 'Gerando PDF...' : 'Baixar Relatório'}
              </LoadingButton>
            )}

          {currentStatus === EventoStatusEnum.Aprovado && (
            <LoadingButton
              type="button"
              onClick={handleIniciarFinalizacao}
              isLoading={isStatusChanging}
              disabled={isSaving || isRefreshing || isAvaliacaoModalOpen}
              className="bg-gray-500 text-white hover:bg-gray-400"
            >
              Finalizar Evento
            </LoadingButton>
          )}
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
        <EventoForm
          isEditing={true}
          initialData={initialData}
          onSave={handleUpdate}
          onRefresh={fetchData}
        />
      </main>

      <Dialog open={isAvaliacaoModalOpen}>
        <DialogContent
          className="sm:max-w-md bg-white"
          onInteractOutside={(e) => e.preventDefault()}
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
                key={`${currentAvaliacaoItem.tipo}-${currentAvaliacaoItem.id}`}
                entidadeId={currentAvaliacaoItem.id}
                entidadeTipo={currentAvaliacaoItem.tipo}
                onAvaliacaoSucesso={handleProximaAvaliacao}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EditarEventoPage;