import { useState, useEffect, useCallback } from 'react'; // <-- Importar useCallback
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

// TODO: Ajuste os caminhos de importação
import EventoForm from '../../components/EventoForm'; // Reutiliza o mesmo formulário
import { getEventoById, updateEvento, type EventoApiPayload } from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';

// Imports de UI
// TODO: Ajuste os caminhos de importação
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button';
import { ChevronLeftIcon } from 'lucide-react';
// Importe um componente de Loading/Spinner se tiver
// import Spinner from '@/components/ui/Spinner'; 

const EditarEventoPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>(); // Pega o ID da URL
  const eventoId = Number(id); // Converte para número

  const [initialData, setInitialData] = useState<EventoInterface | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true); // Loading para buscar os dados
  const [isSaving, setIsSaving] = useState(false); // Loading para salvar
  const [error, setError] = useState<string | null>(null);


  // --- (INÍCIO DAS ALTERAÇÕES) ---
  // Mover fetchData para fora do useEffect e envolvê-lo em useCallback
  // Isso permite que a função seja passada como prop 'onRefresh'
  const fetchData = useCallback(async () => {
    // Guarda para evitar execução se eventoId não for válido
    if (!eventoId) {
      toast.error('ID do evento inválido.');
      navigate('/eventos'); // Volta se o ID não for válido
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      const data = await getEventoById(eventoId); //
      setInitialData(data);
    } catch (err: any) {
      setError('Erro ao carregar dados do evento.');
      toast.error(err.response?.data?.message || 'Erro ao carregar dados do evento.');
      navigate('/eventos'); // Volta para a lista se não conseguir carregar
    } finally {
      setIsLoading(false);
    }
  }, [eventoId, navigate]); // Dependências do useCallback

  // useEffect agora apenas chama a função fetchData
  useEffect(() => {
    fetchData();
  }, [fetchData]); // A dependência agora é a própria função
  // --- (FIM DAS ALTERAÇÕES) ---


  /**
   * Função passada para o EventoForm, será chamada no submit.
   */
  const handleUpdate = async (formData: EventoApiPayload): Promise<EventoInterface> => {
    setIsSaving(true);
    try {
      // 1. Chama o service de atualização
      const eventoAtualizado = await updateEvento(eventoId, formData); 
      toast.success('Evento atualizado com sucesso!');
      
      // 2. Opcional: Atualiza os dados iniciais OU navega de volta
      setInitialData(eventoAtualizado); // Atualiza os dados na tela (bom para o onRefresh)
      // navigate('/eventos'); // Ou volta para a lista após salvar
      
      // Atualiza os dados locais após salvar, para refletir mudanças
      // sem precisar de um reload completo da página.
      await fetchData(); 

      return eventoAtualizado;
    } catch (error: any) {
      console.log(error.response.data)
      setIsSaving(false);
      // O erro já é tratado e exibido pelo EventoForm (via toast)
      // Mas precisamos parar o loading aqui
      throw error; // Propaga o erro para o EventoForm saber que falhou
    } finally {
       // Como ficamos na página, definimos setIsSaving(false)
       setIsSaving(false);
    }
  };

  /**
   * Navega de volta para a lista de eventos
   */
  const handleGoBack = () => {
    navigate('/eventos'); 
  };

  // --- Renderização ---

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 flex justify-center items-center h-64">
        {/* TODO: Substituir por seu componente Spinner */}
        <p>Carregando dados do evento...</p> 
      </div>
    );
  }

  if (error || !initialData) {
    // A mensagem de erro já foi mostrada via toast, aqui apenas evitamos renderizar o form
    // O useEffect já deve ter redirecionado, mas é uma segurança extra.
    return (
       <div className="container mx-auto p-4">
         <p className="text-red-600 text-center">{error || 'Não foi possível carregar o evento.'}</p>
          <Button variant="outline" onClick={handleGoBack} className="mt-4">
            <ChevronLeftIcon className="w-4 h-4 mr-2" />
            Voltar para Eventos
          </Button>
       </div>
    );
  }

  return (
    <div className="container mx-auto p-4 bg-white">
      <title>Editar Evento</title>
      <header className="flex justify-between items-center mb-6 pb-4 border-b">
        <div className="flex items-center gap-2"> 
          <Button 
            variant="ghost"
            size="icon"    
            onClick={handleGoBack} 
            aria-label="Voltar para Eventos"
          >
            <ChevronLeftIcon className="w-6 h-6" /> 
          </Button>
          <h1 className="text-3xl font-bold text-gray-800">
            Editar Evento
          </h1>
        </div>
        
        <LoadingButton
          type="submit"
          form="evento-form" // ID do <form> dentro de EventoForm.tsx
          isLoading={isSaving}
          className="bg-blue-600 text-white hover:bg-blue-700"
        >
          {isSaving ? 'Salvando...' : 'Salvar Alterações'}
        </LoadingButton>
      </header>

      <main>
        {/* Renderiza o formulário no modo de edição com dados iniciais */}
        <EventoForm
          isEditing={true}
          initialData={initialData}
          onSave={handleUpdate}
          // --- (ALTERAÇÃO) ---
          onRefresh={fetchData} // <-- Passa a função de refresh real
        />
      </main>
    </div>
  );
};

export default EditarEventoPage;