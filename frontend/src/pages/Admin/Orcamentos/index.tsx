'use client';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

import { type EventoInterface } from '../../../types/Evento/EventoInterface';
// --- 1. USA O 'getEventos' EM VEZ DE 'getOrcamentos' ---
import { getEventos, deleteEvento } from '../../../api/Evento/eventoService';
import { EventoStatusEnum } from '../../../enum/EventoStatusEnum';

// --- 2. IMPORTAÇÕES ADICIONAIS PARA OS FILTROS ---
import { getClientesList } from '../../../api/Cliente/ClienteService'; // Assumindo este caminho
import { getTiposEvento } from '../../../api/Evento/tipoEventoService'; // Assumindo este caminho
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { type TipoEventoInterface } from '../../../types/Evento/TipoEventoInterface';
import EventoFilters, { type EventoFilterState } from '../Eventos/components/EventoFilters'; // Reutiliza o filtro
// -----------------------------------------------

import EventoList from '../Eventos/components/EventoList'; 
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '@/components/ui/Button';

// Define os tipos para as listas de filtro
type ClienteListItem = Pick<ClienteInterface, 'id' | 'nome_fantasia'>;
type TipoEventoListItem = Pick<TipoEventoInterface, 'id' | 'nome'>;

const OrcamentosPage = () => {
  const navigate = useNavigate();

  // --- Estados ---
  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- 3. ESTADOS ADICIONAIS PARA OS FILTROS ---
  const [clientesList, setClientesList] = useState<ClienteListItem[]>([]);
  const [tiposEventoList, setTiposEventoList] = useState<TipoEventoListItem[]>([]);

  // O estado do filtro começa com o status 'Orçamento' por padrão
  const [filters, setFilters] = useState<EventoFilterState>({
    status: EventoStatusEnum.Orcamento,
    clienteId: 'all',
    tipoEventoId: 'all',
    dataInicio: '',
    dataFim: '',
  });
  // ------------------------------------------

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [eventoToDelete, setEventoToDelete] = useState<EventoInterface | null>(null);

  // --- 4. CARREGA DADOS PARA OS DROPDOWNS DOS FILTROS ---
  useEffect(() => {
    const loadFilterData = async () => {
      try {
        const [clientesData, tiposData] = await Promise.all([
          getClientesList(),
          getTiposEvento() // Usa a função do service
        ]);
        setClientesList(clientesData);
        setTiposEventoList(tiposData);
      } catch (err) {
        toast.error('Erro ao carregar dados dos filtros.');
      }
    };
    loadFilterData();
  }, []);
  // ----------------------------------------------------

  // --- 5. ATUALIZA A FUNÇÃO DE BUSCA ---
  // Renomeada para 'fetchEventos' para consistência
  const fetchEventos = async (currentFilters: EventoFilterState) => {
    setIsLoading(true);
    setError(null);
    try {
      // Chama a função 'getEventos' com os filtros
      const data = await getEventos(currentFilters); 
      setEventos(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de orçamentos.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // 6. ATUALIZA O useEffect principal para depender dos filtros
  useEffect(() => {
    fetchEventos(filters);
  }, [filters]);

  const handleNavigateToCreate = () => {
    navigate('/eventos/novo');
  };

  // --- 7. ADICIONA A FUNÇÃO DE EDITAR ---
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
      toast.success('Orçamento excluído com sucesso!');
    } catch (err) {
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

  // --- 8. ADICIONA OS HANDLERS DOS FILTROS ---
  const handleFilterChange = (filterName: keyof EventoFilterState, value: string) => {
    const realValue = value === 'all' ? undefined : value;
    setFilters(prev => ({ ...prev, [filterName]: realValue }));
  };

  const handleResetFilters = () => {
    setFilters({
      status: EventoStatusEnum.Orcamento, // <-- Reseta para 'Orçamento'
      clienteId: 'all',
      tipoEventoId: 'all',
      dataInicio: '',
      dataFim: '',
    });
  };

  return (
    <div className="container mx-auto p-4 bg-white min-h-full">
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

      <EventoFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        clientesList={clientesList}
        tiposEventoList={tiposEventoList}
      />

      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando orçamentos...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && (
          <>
            {/* Adiciona contagem de resultados */}
            <p className="text-sm text-gray-600 mb-4">
              Exibindo {eventos.length} orçamentos.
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
        message="Tem certeza que deseja excluir este orçamento? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteEvento}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default OrcamentosPage;