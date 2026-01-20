'use client';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PlusIcon } from 'lucide-react';

import { type EventoInterface } from '../../../types/Evento/EventoInterface';
import { getEventos, deleteEvento } from '../../../api/Evento/eventoService';
import { getClientesList } from '../../../api/Cliente/ClienteService'; 
import { getTiposEvento } from '../../../api/Evento/tipoEventoService'; 
import { type ClienteInterface } from '../../../types/Cliente/ClienteInterface';
import { type TipoEventoInterface } from '../../../types/Evento/TipoEventoInterface';
import EventoFilters, { type EventoFilterState } from './components/EventoFilters';

import EventoList from './components/EventoList';
import ConfirmModal from '@/components/ui/ConfirmModal'; 

type ClienteListItem = Pick<ClienteInterface, 'id' | 'nome_fantasia'>;
type TipoEventoListItem = Pick<TipoEventoInterface, 'id' | 'nome'>;

const EventosPage = () => {
  const navigate = useNavigate();

  const [eventos, setEventos] = useState<EventoInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [clientesList, setClientesList] = useState<ClienteListItem[]>([]);
  const [tiposEventoList, setTiposEventoList] = useState<TipoEventoListItem[]>([]);

  const [filters, setFilters] = useState<EventoFilterState>({
    status: '',
    clienteId: 'all',
    tipoEventoId: 'all',
    dataInicio: '',
    dataFim: '',
  });

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [eventoToDelete, setEventoToDelete] = useState<EventoInterface | null>(null);

  useEffect(() => {
    const loadFilterData = async () => {
      try {
        const [clientesData, tiposData] = await Promise.all([
          getClientesList(),
          getTiposEvento()
        ]);
        setClientesList(clientesData);
        setTiposEventoList(tiposData);
      } catch (err) {
        toast.error('Erro ao carregar dados dos filtros.');
      }
    };
    loadFilterData();
  }, []);

  const fetchEventos = async (currentFilters: EventoFilterState) => {
    setIsLoading(true);
    setError(null);
    try {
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

  useEffect(() => {
    fetchEventos(filters);
  }, [filters]);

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

  const handleFilterChange = (filterName: keyof EventoFilterState, value: string) => {
    const realValue = value === 'all' ? undefined : value;
    setFilters(prev => ({ ...prev, [filterName]: realValue }));
  };

  const handleResetFilters = () => {
    setFilters({
      status: '',
      clienteId: 'all',
      tipoEventoId: 'all',
      dataInicio: '',
      dataFim: '',
    });
  };

  return (
    <div className="container mx-auto p-4 min-h-full max-w-7xl">
      <title>Eventos</title>
      
      {/* HEADER AJUSTADO PARA MOBILE */}
      <header className="flex items-center justify-between mb-6 gap-3">
        <div>
           {/* Texto menor no mobile (xl) e maior no desktop (3xl) para não brigar com o botão */}
           <h1 className="text-xl sm:text-3xl font-bold text-gray-800 truncate">Gestão de Eventos</h1>
           
           {/* Subtítulo oculto no mobile (hidden sm:block) para economizar espaço vertical e alinhar o header */}
           <p className="hidden sm:block text-gray-500 text-sm mt-1">Gerencie seus orçamentos e eventos</p>
        </div>
        
        {/* Botão sempre alinhado à direita, sem largura total no mobile */}
        <button 
          onClick={handleNavigateToCreate}
          className="shrink-0 inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#e30613] hover:bg-[#e30613]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#e30613] transition-colors"
        >
          <PlusIcon className="w-5 h-5 sm:mr-2" />
          {/* O texto "Novo Evento" pode ser oculto em telas MUITO pequenas se quiser, mas aqui deixei visível */}
          <span className="hidden sm:inline">Novo Evento</span> 
          <span className="sm:hidden">Novo</span> 
        </button>
      </header>

      {/* FILTROS (Accordion) */}
      <EventoFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        clientesList={clientesList}
        tiposEventoList={tiposEventoList}
      />

      <main className="mt-6">
        {isLoading && (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#e30613]"></div>
          </div>
        )}
        
        {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
                <span className="block sm:inline">{error}</span>
            </div>
        )}
        
        {!isLoading && !error && (
          <>
            <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-gray-600">
                Exibindo <strong>{eventos.length}</strong> eventos.
                </p>
            </div>
            
            {/* LISTA (Cards no Mobile / Tabela no Desktop) */}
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