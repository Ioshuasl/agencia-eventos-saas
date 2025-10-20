import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// TODO: Ajuste os caminhos de importação
import EventoForm from '../components/EventoForm';
import { createEvento, type EventoApiPayload } from '@/api/Evento/eventoService';
import { type EventoInterface } from '@/types/Evento/EventoInterface';

// Imports de UI
// TODO: Ajuste os caminhos de importação
import { LoadingButton } from '@/components/ui/LoadingButton';
import { Button } from '@/components/ui/Button';
import {ChevronLeftIcon } from 'lucide-react';

const NovoEventoPage = () => {
  const navigate = useNavigate();
  const [isSaving, setIsSaving] = useState(false);

  /**
   * Função passada para o EventoForm, será chamada no submit.
   */
  const handleSave = async (formData: EventoApiPayload): Promise<EventoInterface> => { 
    setIsSaving(true);
    try {
      const apiPayload: EventoApiPayload = {
        ...formData,
        codigo: formData.codigo ?? null, 
        data_fim: formData.data_fim ?? null,
        previsao_recebimento: formData.previsao_recebimento ?? null,
        previsao_pagamento: formData.previsao_pagamento ?? null,
        valor_recebido: formData.valor_recebido ?? null, //
        valor_promotoras: formData.valor_promotoras ?? null,
        lucro: formData.lucro ?? null,
      };

      // 2. Chama o service de criação com o payload corrigido
      const novoEvento = await createEvento(apiPayload); 
      toast.success('Orçamento criado com sucesso! Redirecionando...');
      navigate(`/eventos`); 
      return novoEvento;
    } catch (error: any) {
      setIsSaving(false);
      throw error; 
    }
  };

  const handleGoBack = () => {
    navigate('/eventos'); // Volta para a lista principal
  };

  return (
    <div className="container mx-auto p-4">
      {/* Este é o "Header Fixo" que o EventoForm espera.
        O botão 'Salvar e Continuar' tem a prop 'form="evento-form"'
        para se conectar ao <form> dentro do EventoForm.
      */}
      <header className="flex justify-between items-center mb-6 pb-4 border-b">
        <div className="flex items-center gap-2"> 
          <Button 
            variant="ghost" // Fica mais sutil
            size="icon"     // Tamanho de ícone
            onClick={handleGoBack} 
            aria-label="Voltar para Eventos" // Mantém acessibilidade
          >
            <ChevronLeftIcon className="w-6 h-6" /> {/* Ícone Chevron */}
          </Button>
          <h1 className="text-3xl font-bold text-gray-800">
            Novo Orçamento
          </h1>
        </div>
        <LoadingButton
          type="submit"
          form="evento-form" // ID do <form> dentro de EventoForm.tsx
          isLoading={isSaving}
          className="bg-blue-600 text-white hover:bg-blue-700"
        >
          {isSaving ? 'Salvando...' : 'Salvar e Continuar'}
        </LoadingButton>
      </header>

      <main>
        {/* Renderiza o formulário no modo de criação */}
        <EventoForm
          isEditing={false}
          onSave={handleSave}
        />
      </main>
    </div>
  );
};

export default NovoEventoPage;