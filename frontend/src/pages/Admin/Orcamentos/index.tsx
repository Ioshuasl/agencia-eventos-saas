'use client';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import { type EventoInterface } from '../../../types/Evento/EventoInterface';
import { getOrcamentos, deleteEvento } from '../../../api/Evento/eventoService';

// Você está reutilizando o EventoList, o que é ótimo!
import EventoList from '../Eventos/components/EventoList'; 
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';

const OrcamentosPage = () => {
  const navigate = useNavigate();

  // --- Estados ---
  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [eventoToDelete, setEventoToDelete] = useState<EventoInterface | null>(null);

  // --- Funções ---
  const fetchEventos = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrcamentos();
      setEventos(data);
    } catch (err) {
      // ✅ Texto corrigido
      const errorMessage = 'Erro ao carregar a lista de orçamentos.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEventos();
  },[]);

  const handleNavigateToCreate = () => {
    navigate('/eventos/novo'); // Rota para a página de criação
  };

  const confirmDelete = (id: number) => {
    const evento = eventos.find((e) => e.id === id);
    if (!evento) return;
    setEventoToDelete(evento);
    setIsConfirmModalOpen(true);
  };

  const handleDeleteEvento = async () => {
    if (!eventoToDelete) return;

    try {
      await deleteEvento(eventoToDelete.id);
      setEventos((prev) =>
        prev.filter((evento) => evento.id !== eventoToDelete.id)
      );
      // ✅ Texto corrigido
      toast.success('Orçamento excluído com sucesso!');
    } catch (err) {
      // ✅ Texto corrigido
      toast.error('Erro ao excluir o orçamento.');
    } finally {
      setIsConfirmModalOpen(false);
      setEventoToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setEventoToDelete(null);
  };

  // --- JSX ---
  return (
    <div className="container mx-auto p-4 md:p-8 bg-gray-50 min-h-full">
      <title>Orçamentos</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Orçamentos</h1>
        <Button 
          onClick={handleNavigateToCreate}
          className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
        >
          Novo Orçamento
        </Button>
      </header>

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando orçamentos...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <EventoList
            eventos={eventos}
            onDelete={confirmDelete}
          />
        )}
      </main>

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este orçamento? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteEvento}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default OrcamentosPage;