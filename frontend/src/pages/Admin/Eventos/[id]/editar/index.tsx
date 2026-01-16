import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import {
  getEventoById,
  updateEvento,
  type EventoApiPayload,
  type GetEventoByIdResponse,
} from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';


import { Button } from '@/components/ui/Button';
import { ChevronLeftIcon } from 'lucide-react';
import EventoForm from '../../components/EventoForm';

const FOTOS_PAGE_SIZE = 12;

const EditarEventoPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const eventoId = Number(id);

  const [initialData, setInitialData] = useState<GetEventoByIdResponse | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (page: number = 1) => {
    if (!eventoId) {
      toast.error('Erro', { description: 'ID inválido.' });
      navigate(-1);
      return;
    }
    // Não precisamos setar isLoading true em refresh, o Form lida com isso se quiser
    // ou passamos um prop isRefreshing
    try {
      const data = await getEventoById(eventoId, page, FOTOS_PAGE_SIZE);
      setInitialData(data);
    } catch (err: any) {
      setError('Erro ao carregar dados.');
      toast.error('Erro', { description: 'Falha ao buscar evento.' });
    } finally {
      setIsLoading(false);
    }
  }, [eventoId, navigate]);

  useEffect(() => {
    fetchData(1);
  }, [eventoId, fetchData]);

  const handleUpdate = async (formData: EventoApiPayload): Promise<EventoInterface> => {
    // A lógica de loading do botão salvar fica dentro do Form agora
    const eventoAtualizado = await updateEvento(eventoId, formData);
    // Atualizamos os dados locais após salvar
    await fetchData(1); 
    return eventoAtualizado;
  };

  const handleGoBack = () => navigate('/eventos'); // Ou navigate(-1)

  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Carregando evento...</div>;
  }

  if (error || !initialData) {
    return (
      <div className="p-8 flex flex-col items-center gap-4">
        <p className="text-red-500">{error || 'Evento não encontrado'}</p>
        <Button onClick={handleGoBack} variant="outline"><ChevronLeftIcon className="w-4 h-4 mr-2" /> Voltar</Button>
      </div>
    );
  }

  return (
    <EventoForm
      isEditing={true}
      initialData={initialData}
      onSave={handleUpdate}
      onRefresh={fetchData} // Passamos a função de recarregar para o form usar
      onCancel={handleGoBack}
    />
  );
};

export default EditarEventoPage;