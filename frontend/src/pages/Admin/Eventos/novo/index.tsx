import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import EventoForm from '../components/EventoForm';
import { createEvento, type EventoApiPayload } from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';

const NovoEventoPage = () => {
  const navigate = useNavigate();

  const handleSave = async (data: EventoApiPayload): Promise<EventoInterface> => {
    try {
      // A montagem do payload e validação já foram feitas dentro do EventoForm
      const novoEvento = await createEvento(data);
      
      toast.success('Evento criado com sucesso!', {
        description: 'Redirecionando para a lista de eventos...'
      });
      
      navigate('/eventos');
      return novoEvento;
    } catch (error: any) {
      // Ao lançar o erro aqui, o EventoForm captura e exibe a mensagem de erro no cabeçalho
      console.error("Erro ao criar evento:", error);
      throw error; 
    }
  };

  const handleCancel = () => {
    navigate('/eventos');
  };

  return (
    // Adicionei o container para alinhar com o design da página de edição
    // p-4 garante que no mobile o formulário não cole nas bordas da tela
    <div className="container mx-auto max-w-5xl p-4 animate-in fade-in duration-300">
      <title>Novo Orçamento</title>
      
      <EventoForm
        isEditing={false}
        onSave={handleSave}
        onRefresh={() => {}} // Não é necessário refresh em criação
        onCancel={handleCancel}
      />
    </div>
  );
};

export default NovoEventoPage;