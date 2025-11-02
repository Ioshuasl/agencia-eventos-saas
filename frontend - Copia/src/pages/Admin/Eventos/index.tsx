'use client';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import { type EventoInterface } from '../../../types/Evento/EventoInterface';
import { getEventos, deleteEvento } from '../../../api/Evento/eventoService';

import EventoList from './components/EventoList';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button'; // ✅ Componente de Botão
import { EventoStatusEnum } from '../../../enum/EventoStatusEnum';

const EventosPage = () => {
  const navigate = useNavigate();

  // --- Estados ---
  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<EventoStatusEnum | undefined>(EventoStatusEnum.Aprovado);

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [eventoToDelete, setEventoToDelete] = useState<EventoInterface | null>(null);

  // --- Funções ---
  const fetchEventos = async (status?: EventoStatusEnum) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getEventos(status);
      setEventos(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de eventos.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEventos(statusFilter);
  }, [statusFilter]);

  const handleNavigateToCreate = () => {
    navigate('/eventos/novo');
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
      toast.success('Evento excluído com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o evento.');
    } finally {
      setIsConfirmModalOpen(false);
      setEventoToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setEventoToDelete(null);
  };

  return (
    <div className="container p-4 bg-white mx-auto min-h-full">
      <title>Eventos</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Eventos</h1>
        <Button 
          onClick={handleNavigateToCreate}
          className="bg-[#e30613] text-white hover:bg-[#e30613]/90"
        >
          Novo Evento
        </Button>
      </header>

      <div className="mb-6">
        <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-1">
          Filtrar por Status:
        </label>
        <select 
          id="status-filter"
          onChange={(e) => setStatusFilter(e.target.value as EventoStatusEnum || undefined)}
          className="block w-full max-w-xs rounded-md border-gray-300 shadow-sm
                     focus:border-[#e30613] focus:ring focus:ring-[#e30613] focus:ring-opacity-50
                     transition duration-150 ease-in-out"
        >
          <option value="">Todos</option>
          <option value={EventoStatusEnum.Aprovado} selected>Aprovado</option>
          <option value={EventoStatusEnum.Orcamento}>Orçamento</option>
          <option value={EventoStatusEnum.Concluido}>Concluído</option>
          <option value={EventoStatusEnum.Finalizado}>Finalizado</option>
        </select>
      </div>

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando eventos...</p>}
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
        message="Tem certeza que deseja excluir este evento? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteEvento}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default EventosPage;