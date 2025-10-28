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
    type PaginationInfo
} from '@/api/Evento/eventoService'; // Ajuste o caminho
// Importa EventoInterface para o tipo de retorno de handleUpdate (se necessário)
import { type EventoInterface } from '@/types/Evento/EventoInterface'; // Ajuste o caminho

import EventoForm from '../../components/EventoForm'; // Ajuste o caminho

// Imports de UI
import { LoadingButton } from '@/components/ui/LoadingButton'; // Ajuste o caminho
import { Button } from '@/components/ui/Button'; // Ajuste o caminho
import { ChevronLeftIcon } from 'lucide-react';
// Importe seu componente Spinner
// import Spinner from '@/components/ui/Spinner';

// Define um tamanho de página padrão para as fotos
const FOTOS_PAGE_SIZE = 12; // Ajuste conforme necessário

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

  // Função para buscar dados, agora aceita 'page'
  const fetchData = useCallback(async (page: number = 1) => {
    if (!eventoId) {
      toast.error('ID do evento inválido.');
      navigate('/admin/eventos'); // Ajuste a rota de volta se necessário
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
      // Chama o serviço com paginação
      const data = await getEventoById(eventoId, page, FOTOS_PAGE_SIZE); //
      setInitialData(data); // Armazena { evento, fotoPagination }
    } catch (err: any) {
      setError('Erro ao carregar dados do evento.');
      toast.error(err.response?.data?.message || 'Erro ao carregar dados do evento.');
      // Só navega de volta se for o carregamento inicial que falhou
      if(!initialData) {
          navigate('/admin/eventos'); // Ajuste a rota de volta
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false); // Desativa ambos os loadings
    }
  }, [eventoId, navigate, initialData]); // initialData na dependência ajuda na lógica de loading

  // Busca inicial na montagem do componente
  useEffect(() => {
    fetchData(1); // Busca a primeira página ao carregar
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Navega para a página anterior ou lista
  const handleGoBack = () => {
    navigate(-1); // Ou '/admin/eventos'
  };

  // --- Renderização ---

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

  // Renderização principal com o formulário
  return (
    <div className="container mx-auto p-4 bg-gray-50 min-h-screen">
      <title>Editar Evento</title>
      <header className="flex justify-between items-center mb-6 pb-4 border-b bg-white p-4 rounded-lg shadow-sm">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={handleGoBack} aria-label="Voltar">
            <ChevronLeftIcon className="w-6 h-6 text-gray-600" />
          </Button>
          <h1 className="text-2xl font-semibold text-gray-800">
            Editar Evento #{initialData.evento.id} {initialData.evento.codigo ? `(${initialData.evento.codigo})` : ''}
          </h1>
          {/* Mostra um indicador de refresh durante a paginação */}
          {isRefreshing && <span className="text-sm text-gray-500 ml-2">(Atualizando fotos...)</span>}
        </div>
        <LoadingButton
          type="submit"
          form="evento-form" // ID do <form> dentro de EventoForm
          isLoading={isSaving}
          disabled={isRefreshing} // Desabilita salvar durante refresh
          className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
        >
          {isSaving ? 'Salvando...' : 'Salvar Alterações'}
        </LoadingButton>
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