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

// Removido Button do shadcn
import { ChevronLeftIcon, AlertCircle, Loader2 } from 'lucide-react';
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
      toast.error('ID inválido.');
      navigate(-1);
      return;
    }
    
    try {
      const data = await getEventoById(eventoId, page, FOTOS_PAGE_SIZE);
      setInitialData(data);
    } catch (err: any) {
      console.error(err);
      setError('Não foi possível carregar os dados do evento.');
      toast.error('Falha ao buscar evento.');
    } finally {
      setIsLoading(false);
    }
  }, [eventoId, navigate]);

  useEffect(() => {
    fetchData(1);
  }, [eventoId, fetchData]);

  const handleUpdate = async (formData: EventoApiPayload): Promise<EventoInterface> => {
    // A lógica de loading do botão salvar é gerenciada pelo EventoForm
    const eventoAtualizado = await updateEvento(eventoId, formData);
    // Atualiza os dados locais após salvar para garantir sincronia
    await fetchData(1); 
    return eventoAtualizado;
  };

  const handleGoBack = () => navigate('/eventos'); 

  // --- ESTADO DE CARREGAMENTO (Responsivo e Centralizado) ---
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4">
        <div className="animate-spin text-[#e30613] mb-4">
            <Loader2 className="w-10 h-10" />
        </div>
        <p className="text-gray-500 font-medium animate-pulse">Carregando detalhes do evento...</p>
      </div>
    );
  }

  // --- ESTADO DE ERRO (Card Amigável Mobile) ---
  if (error || !initialData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center">
        <div className="bg-red-50 p-4 rounded-full mb-4 ring-8 ring-red-50/50">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        
        <h2 className="text-xl font-bold text-gray-800 mb-2">Ops! Algo deu errado.</h2>
        <p className="text-gray-500 mb-8 max-w-xs mx-auto">
            {error || 'O evento que você está tentando acessar não foi encontrado ou foi removido.'}
        </p>
        
        {/* Botão Nativo (Sem Shadcn) */}
        <button 
            onClick={handleGoBack} 
            className="inline-flex items-center justify-center px-5 py-2.5 border border-gray-300 shadow-sm text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 hover:text-[#e30613] hover:border-[#e30613]/30 transition-all active:scale-95"
        >
            <ChevronLeftIcon className="w-4 h-4 mr-2" /> 
            Voltar para Listagem
        </button>
      </div>
    );
  }

  // --- RENDERIZAÇÃO PRINCIPAL ---
  // O EventoForm receberá o contexto e deve lidar com sua própria responsividade interna
  return (
    <div className="container mx-auto max-w-5xl animate-in fade-in duration-300">
      <EventoForm
        isEditing={true}
        initialData={initialData}
        onSave={handleUpdate}
        onRefresh={fetchData} 
        onCancel={handleGoBack}
      />
    </div>
  );
};

export default EditarEventoPage;