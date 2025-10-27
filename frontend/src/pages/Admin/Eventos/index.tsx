'use client';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import { type EventoInterface } from '../../../types/Evento/EventoInterface'; //
import { getEventos, deleteEvento } from '../../../api/Evento/eventoService'; //

import EventoList from './components/EventoList';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import { EventoStatusEnum } from '../../../enum/EventoStatusEnum'; //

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
      // Passa o status para a função da API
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

  // Busca os eventos quando o componente é montado ou o filtro muda
  useEffect(() => {
    fetchEventos(statusFilter);
  }, [statusFilter]);

  // Navega para a página de criação
  const handleNavigateToCreate = () => {
    navigate('/eventos/novo'); // Rota para a página de criação
  };

  // Abrir modal de confirmação
  const confirmDelete = (id: number) => {
    const evento = eventos.find((e) => e.id === id);
    if (!evento) return;
    setEventoToDelete(evento);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão
  const handleDeleteEvento = async () => {
    if (!eventoToDelete) return;

    try {
      await deleteEvento(eventoToDelete.id); //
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

  // --- JSX ---
  return (
    <div className="container mx-auto p-4">
      <title>Eventos</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Eventos</h1>
        <Button onClick={handleNavigateToCreate}>Novo Evento</Button>
      </header>

      <div className="mb-4">
        <label>Filtrar por Status:</label>
        <select onChange={(e) => setStatusFilter(e.target.value as EventoStatusEnum || undefined)}>
          <option value="">Todos</option>
          <option value={EventoStatusEnum.Aprovado}>Aprovado</option>
          <option value={EventoStatusEnum.Orcamento}>Orçamento</option>
          <option value={EventoStatusEnum.Concluido}>Concluído</option>
          {/*<option value={EventoStatusEnum.CANCELADO}>Cancelado</option>*/}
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

      {/* Modal de confirmação de exclusão */}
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