import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

// Tipos atualizados do service
import {
    getEventoById,
    updateEvento,
    type EventoApiPayload,
    // Importa os tipos de resposta e paginação
    type GetEventoByIdResponse,
} from '@/api/Evento/eventoService'; // Ajuste o caminho
// Importa EventoInterface para o tipo de retorno de handleUpdate (se necessário)
import { type EventoInterface } from '@/types/Evento/EventoInterface'; // Ajuste o caminho
import { EventoStatusEnum } from '@/enum/EventoStatusEnum';

import EventoForm from '../../components/EventoForm'; // Ajuste o caminho

// Imports de UI
import { LoadingButton } from '@/components/ui/LoadingButton'; // Ajuste o caminho
import { Button } from '@/components/ui/Button'; // Ajuste o caminho
import { ChevronLeftIcon } from 'lucide-react';
// Importe seu componente Spinner
// import Spinner from '@/components/ui/Spinner';

// Define um tamanho de página padrão para as fotos
const FOTOS_PAGE_SIZE = 12; // Ajuste conforme necessário

const getStatusStyles = (status: EventoStatusEnum | undefined) => {
  let className = 'inline-block px-3 py-0.5 rounded-full text-xs font-medium uppercase tracking-wider';
  let text = status || 'Indefinido';

  switch (status) {
    case EventoStatusEnum.Orcamento:
      className += ' bg-yellow-100 text-yellow-800';
      text = 'Orçamento'; // Texto capitalizado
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

const EditarEventoPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const eventoId = Number(id);

  // Estado armazena a resposta completa da API { evento, fotoPagination }
  const [initialData, setInitialData] = useState<GetEventoByIdResponse | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true); // Loading inicial
  const [isRefreshing, setIsRefreshing] = useState(false); // Loading para refresh/paginação
  const [isSaving, setIsSaving] = useState(false); // Loading para salvar
  const [error, setError] = useState<string | null>(null);
  const [isStatusChanging, setIsStatusChanging] = useState(false);

  // Função para buscar dados, agora aceita 'page'
  const fetchData = useCallback(async (page: number = 1) => {
    if (!eventoId) {
      toast.error('ID do evento inválido.');
      navigate(-1); // Ajuste a rota de volta se necessário
      return;
    }

    // Define loading apropriado (inicial vs. refresh)
    if (!initialData) {
        setIsLoading(true);
    } else {
        setIsRefreshing(true); // Indica refresh para paginação ou pós-save
    }
    setError(null);

    try {
      const data = await getEventoById(eventoId, page, FOTOS_PAGE_SIZE); //
      setInitialData(data); // Armazena { evento, fotoPagination }
    } catch (err: any) {
      setError('Erro ao carregar dados do evento.');
      toast.error(err.response?.data?.message || 'Erro ao carregar dados do evento.');
      if(!initialData) {
          navigate(-1); // Ajuste a rota de volta
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false); // Desativa ambos os loadings
    }
  }, [eventoId, navigate, initialData]); // initialData na dependência ajuda na lógica de loading

  // Busca inicial na montagem do componente
  useEffect(() => {
    fetchData(1); // Busca a primeira página ao carregar
  }, [eventoId]); // Dependência apenas no eventoId para busca inicial

  // Função para salvar as alterações
  const handleUpdate = async (formData: EventoApiPayload): Promise<EventoInterface> => {
    setIsSaving(true);
    try {
      const eventoAtualizado = await updateEvento(eventoId, formData); //
      toast.success('Evento atualizado com sucesso!');

      // Após salvar, recarrega os dados (página 1 das fotos)
      await fetchData(1);

      // Retorna apenas o evento atualizado (se o Form precisar)
      // O tipo de retorno de updateEvento é EventoInterface
      return eventoAtualizado;
    } catch (error: any) {
      setIsSaving(false);
      console.error("Erro ao salvar evento:", error.response?.data || error.message);
      // O erro já deve ser tratado/exibido pelo EventoForm
      throw error; // Propaga para o EventoForm saber que falhou
    } finally {
       setIsSaving(false); // Garante que desativa o loading
    }
  };

  const handleChangeStatus = async (newStatus: EventoStatusEnum) => {
    setIsStatusChanging(true);
    try {
      // Chama a mesma função 'updateEvento', mas enviando apenas o status
      await updateEvento(eventoId, { status: newStatus });

      let successMessage = 'Status atualizado!';
      if (newStatus === EventoStatusEnum.Aprovado) {
        successMessage = 'Evento aprovado com sucesso!';
      } else if (newStatus === EventoStatusEnum.Finalizado) {
        successMessage = 'Evento finalizado com sucesso!';
      }
      toast.success(successMessage);

      // Recarrega todos os dados do evento (incluindo o novo status)
      await fetchData(1);

    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erro ao atualizar o status.');
      console.error("Erro ao mudar status:", error);
    } finally {
      setIsStatusChanging(false);
    }
  };

  // Navega para a página anterior ou lista
  const handleGoBack = () => {
    navigate(-1);
  };


  // Mostra loading apenas na busca inicial (antes de ter qualquer 'evento')
  if (isLoading && !initialData?.evento) {
    return (
      <div className="container mx-auto p-4 flex justify-center items-center h-64">
        {/* Substitua pelo seu Spinner */}
        <p>Carregando dados do evento...</p>
      </div>
    );
  }

  // Mostra erro se a busca inicial falhou ou não encontrou o evento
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

  // Renderização principal com o formulário
  return (
    <div className="container mx-auto bg-gray-50 min-h-screen">
      <title>Editar Evento</title>
      <header className="flex justify-between items-center mb-6 pb-4 bg-white p-4 rounded-lg shadow-sm">
        
        {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
        {/* Aumentei o gap e agrupei Título + Badge em uma div */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleGoBack} aria-label="Voltar">
            <ChevronLeftIcon className="w-6 h-6 text-gray-600" />
          </Button>
          
          {/* Div para agrupar Título e Badge */}
          <div className="flex flex-col gap-1"> 
            <h1 className="text-2xl font-semibold text-gray-800 leading-tight">
              Editar Evento #{initialData.evento.id} {initialData.evento.codigo ? `(${initialData.evento.codigo})` : ''}
            </h1>
            {/* O SPAN (badge) de status adicionado aqui */}
            <div>
              <span className={statusClassName}>
                {statusText}
              </span>
            </div>
          </div>

          {isRefreshing && <span className="text-sm text-gray-500 ml-2">(Atualizando fotos...)</span>}
        </div>
        {/* --- (FIM DA REFATORAÇÃO) --- */}
        
        <div className="flex items-center gap-2">
          {/* ... (Botões de Ação: Aprovar, Finalizar, Salvar - sem alterações) ... */}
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

          {currentStatus === EventoStatusEnum.Aprovado && (
            <LoadingButton
              type="button"
              onClick={() => handleChangeStatus(EventoStatusEnum.Finalizado)}
              isLoading={isStatusChanging}
              disabled={isSaving || isRefreshing}
              className="bg-blue-600 text-white hover:bg-blue-700"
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
        {/* Passa a resposta completa da API e a função fetchData como onRefresh */}
        <EventoForm
          isEditing={true}
          initialData={initialData} // Passa { evento, fotoPagination }
          onSave={handleUpdate}
          onRefresh={fetchData} // Passa a função que aceita 'page'
        />
      </main>
    </div>
  );
};

export default EditarEventoPage;