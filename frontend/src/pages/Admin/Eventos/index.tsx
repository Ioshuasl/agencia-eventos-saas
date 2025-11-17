'use client';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import { type EventoInterface } from '../../../types/Evento/EventoInterface';
import { getEventos, deleteEvento } from '../../../api/Evento/eventoService';
import { EventoStatusEnum } from '../../../enum/EventoStatusEnum';

// --- 1. Importações Adicionais ---
import { getClientesList } from '../../../api/Cliente/ClienteService'; // Assumindo este caminho
import { getTiposEvento } from '../../../api/Evento/tipoEventoService'; // Usando a função do seu service
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { type TipoEventoInterface } from '../../../types/Evento/TipoEventoInterface';
import EventoFilters, { type EventoFilterState } from './components/EventoFilters'; // Importa o novo filtro
// --------------------------------

import EventoList from './components/EventoList';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '@/components/ui/Button';

// Define os tipos para as listas de filtro
type ClienteListItem = Pick<ClienteInterface, 'id' | 'nome_fantasia'>;
type TipoEventoListItem = Pick<TipoEventoInterface, 'id' | 'nome'>;

const EventosPage = () => {
  const navigate = useNavigate();

  // --- Estados ---
  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- 2. Listas para popular os filtros ---
  const [clientesList, setClientesList] = useState<ClienteListItem[]>([]);
  const [tiposEventoList, setTiposEventoList] = useState<TipoEventoListItem[]>([]);

  // --- 3. Novo estado de filtros unificado ---
  const [filters, setFilters] = useState<EventoFilterState>({
    status: EventoStatusEnum.Aprovado, // Mantém o default
    clienteId: 'all',
    tipoEventoId: 'all',
    dataInicio: '',
    dataFim: '',
  });

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [eventoToDelete, setEventoToDelete] = useState<EventoInterface | null>(null);

  // --- 4. Carrega dados para os filtros ---
  useEffect(() => {
    const loadFilterData = async () => {
      try {
        // Carrega clientes e tipos de evento em paralelo
        const [clientesData, tiposData] = await Promise.all([
          getClientesList(),
          getTiposEvento() // Usando a função do seu tipoEventoService
        ]);
        setClientesList(clientesData);
        setTiposEventoList(tiposData);
      } catch (err) {
        toast.error('Erro ao carregar dados dos filtros.');
      }
    };
    loadFilterData();
  }, []);

  // --- 5. Atualiza a função de busca ---
  const fetchEventos = async (currentFilters: EventoFilterState) => {
    setIsLoading(true);
    setError(null);
    try {
      // Passa o objeto de filtros completo para o service
      const data = await getEventos(currentFilters);
      setEventos(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de eventos.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // --- 6. Atualiza o useEffect para observar o objeto de filtros ---
  useEffect(() => {
    fetchEventos(filters);
  }, [filters]);

  const handleNavigateToCreate = () => {
    navigate('/eventos/novo');
  };

  // --- 7. Nova função de 'Editar' para o clique na linha ---
  const handleEdit = (id: number) => {
    navigate(`/eventos/${id}/editar`);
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

  // --- 8. Novas funções de handler para os filtros ---
  const handleFilterChange = (filterName: keyof EventoFilterState, value: string) => {
    // Se o valor for "all", armazena 'undefined' para limpar o filtro no backend
    const realValue = value === 'all' ? undefined : value;
    setFilters(prev => ({ ...prev, [filterName]: realValue }));
  };

  const handleResetFilters = () => {
    setFilters({
      status: EventoStatusEnum.Aprovado, // Volta ao default
      clienteId: 'all',
      tipoEventoId: 'all',
      dataInicio: '',
      dataFim: '',
    });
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

      {/* --- 9. Remove o <select> antigo e adiciona o componente de Filtros --- */}
      <EventoFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        clientesList={clientesList}
        tiposEventoList={tiposEventoList}
      />

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando eventos...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <>
            <p className="text-sm text-gray-600 mb-4">
              Exibindo {eventos.length} eventos.
            </p>
            <EventoList
              eventos={eventos}
              onDelete={confirmDelete}
            />
          </>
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