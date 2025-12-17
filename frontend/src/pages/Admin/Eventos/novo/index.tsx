import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner

import EventoForm from '../components/EventoForm';
import { createEvento, type EventoApiPayload } from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';

import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button';
import { ChevronLeftIcon } from 'lucide-react';

const NovoEventoPage = () => {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (formData: EventoApiPayload): Promise<EventoInterface> => { 
    console.log("data", formData);
    setIsSaving(true);
    try {
      const apiPayload: EventoApiPayload = {
        ...formData,
        data_fim: formData.data_fim ?? null,
        previsao_recebimento: formData.previsao_recebimento ?? null,
        lucro: formData.lucro ?? null,
      };

      const novoEvento = await createEvento(apiPayload); 
      
      // 👇 [MUDANÇA] Sonner
      toast.success('Orçamento criado', {
        description: 'Redirecionando para a lista de eventos...'
      });
      
      navigate(`/eventos`); 
      return novoEvento;
    } catch (error: any) {
      console.log(error);
      setIsSaving(false);
      // O erro geralmente é tratado dentro do EventoForm também, mas se borbulhar:
      toast.error('Erro ao criar', {
          description: 'Não foi possível iniciar o orçamento.'
      });
      throw error; 
    }
  };

  const handleGoBack = () => {
    navigate('/eventos');
  };

  return (
    <div className="container mx-auto bg-gray-50 min-h-screen">
      <title>Novo Orçamento</title>
      <header className="flex justify-between items-center mb-6 pb-4 bg-white p-4 rounded-lg shadow-sm">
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
            Novo Orçamento
          </h1>
        </div>
        <div className='flex gap-4'>
        <Button 
            variant="default"
            onClick={handleGoBack} 
            className='bg-[#e30613] text-white hover:bg-[#e30613]/90'
          >
            Cancelar
          </Button>
        <LoadingButton
          type="submit"
          form="evento-form"
          isLoading={isSaving}
          className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
        >
          {isSaving ? 'Salvando...' : 'Salvar e Continuar'}
        </LoadingButton>
        
        </div>
      </header>

      <main>
        <EventoForm
          isEditing={false}
          onSave={handleSave}
          onRefresh={() => null}
        />
      </main>
    </div>
  );
};

export default NovoEventoPage;