'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { type LancamentoFinanceiroInterface } from '../../../types/Financeiro/LancamentoFinanceiroInterface';
import {
  getLancamentos,
  getLancamentoById,
  deleteLancamento,
  updateLancamento,
  type LancamentosResponse,
  type LancamentoFiltros
} from '../../../api/Financeiro/lancamentoFinanceiroService';
import { getClientesList } from '@/api/Cliente/ClienteService';
import { getPromotorasList } from '@/api/Promotora/promotoraService';
import { getFornecedoresList } from '@/api/Fornecedor/FornecedorService';
import { getEventosList } from '@/api/Evento/eventoService';
import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';

// Componentes da UI
import LancamentosList from './components/LancamentosList';
import LancamentosFormModal from './components/LancamentosFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
// Removido o 'Input' genérico, usaremos inputs padrão estilizados

type ListaEntidade = { id: number; nome: string; };

const formatarValor = (valor: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);
};

const initialStateFiltros: LancamentoFiltros = {
  data_vencimento_inicio: '',
  data_vencimento_fim: '',
  tipo: undefined,
  status: undefined,
};

const formatDateToInput = (date: Date): string => {
  const year = date.getFullYear();
  // Adiciona +1 pois getMonth() começa em 0 (Janeiro)
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const LancamentosFinanceirosPage = () => {
  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiroInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [somas, setSomas] = useState({
    total_receber_pendente: 0,
    total_pagar_pendente: 0,
  });

  const [filtros, setFiltros] = useState<LancamentoFiltros>(() => {
    const hoje = new Date();
    
    const futuro = new Date();
    futuro.setMonth(hoje.getMonth() + 3);

    return {
      ...initialStateFiltros,
      data_vencimento_inicio: formatDateToInput(hoje), // Data Atual
      data_vencimento_fim: formatDateToInput(futuro),  // Data Atual + 30 dias
    };
  });

  // Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLancamento, setEditingLancamento] = useState<LancamentoFinanceiroInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [lancamentoToDeleteId, setLancamentoToDeleteId] = useState<number | null>(null);

  const [listasEntidades, setListasEntidades] = useState({
    clientesList: [] as ListaEntidade[],
    promotorasList: [] as ListaEntidade[],
    fornecedoresList: [] as ListaEntidade[],
    eventosList: [] as ListaEntidade[],
  });

  // --- Lógica de Busca ---
  const fetchLancamentos = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filtrosAtivos: LancamentoFiltros = {};
      Object.entries(filtros).forEach(([key, value]) => {
        if (value) {
          filtrosAtivos[key as keyof LancamentoFiltros] = value;
        }
      });

      const data: LancamentosResponse = await getLancamentos(filtrosAtivos);
      setLancamentos(data.lancamentos);
      setSomas(data.somas);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de lançamentos.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [filtros]);

  const fetchEntidadesParaModal = async () => {
    try {
      const [
        clientesData,
        promotorasData,
        fornecedoresData,
        eventosData
      ] = await Promise.all([
        getClientesList(),
        getPromotorasList(),
        getFornecedoresList(),
        getEventosList(),
      ]);
      const clientes = clientesData.map(cliente => ({
        id: cliente.id,
        nome: cliente.nome_fantasia,
      }));
      const promotoras = promotorasData;
      const fornecedores = fornecedoresData;
      const eventos = eventosData.map(evento => ({
        id: evento.id,
        nome: `${evento.codigo || `ID ${evento.id}`} - ${evento.cliente.nome_fantasia}`,
      }));
      setListasEntidades({
        clientesList: clientes,
        promotorasList: promotoras,
        fornecedoresList: fornecedores,
        eventosList: eventos,
      });
    } catch (err) {
      console.error("Erro ao carregar listas de apoio:", err);
      toast.error("Erro ao carregar listas de apoio para o formulário.");
    }
  };

  // Efeito para busca inicial e busca por filtros
  useEffect(() => {
    fetchLancamentos();
  }, [fetchLancamentos]);

  // Efeito para buscar dados do modal (apenas 1 vez)
  useEffect(() => {
    fetchEntidadesParaModal();
  }, []);

  // Handlers
  const handleFilterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFiltros(prevFiltros => ({
      ...prevFiltros,
      [name]: value,
    }));
  };

  const handleOpenCreateModal = () => { setEditingLancamento(null); setIsModalOpen(true); };

  const handleOpenEditModal = async (id: number) => {
    setIsLoading(true); // Opcional: mostrar loading no modal ou na tela principal
    try {
      // Realiza a chamada individual para obter os dados mais recentes
      const data = await getLancamentoById(id) as LancamentoFinanceiroInterface;

      // Define os dados e abre o modal
      setEditingLancamento(data);
      setIsModalOpen(true);
    } catch (error) {
      toast.error('Erro ao carregar os detalhes do fornecedor.');
    } finally {
      setIsLoading(false);
    }
  }

  const handleCloseModal = () => { setIsModalOpen(false); setEditingLancamento(null); };
  const confirmDelete = (id: number) => { setLancamentoToDeleteId(id); setIsConfirmModalOpen(true); };
  const handleCancelDelete = () => { setIsConfirmModalOpen(false); setLancamentoToDeleteId(null); };

  const handleUpdateStatus = async (id: number, status: LancamentoStatusEnum) => {
    try {
      await updateLancamento(id, { status: status });

      toast.success('Status atualizado com sucesso!');
      fetchLancamentos(); // Re-busca os dados para atualizar a lista e os totais
    } catch (err) {
      toast.error('Erro ao atualizar o status do lançamento.');
      console.error("Erro ao atualizar status:", err);
    }
  };

  const handleDelete = async () => {
    if (!lancamentoToDeleteId) return;
    try {
      await deleteLancamento(lancamentoToDeleteId);
      toast.success('Lançamento excluído com sucesso!');
      fetchLancamentos(); // Re-busca
    } catch (err) {
      toast.error('Erro ao excluir o lançamento.');
    } finally {
      setIsConfirmModalOpen(false);
      setLancamentoToDeleteId(null);
    }
  };

  const handleSuccess = () => {
    fetchLancamentos(); // Re-busca
  };

  // --- JSX ---
  return (
    <div className="container mx-auto p-4">
      <header className="flex justify-between items-center mb-6">
        <title>Financeiro</title>
        <h1 className="text-3xl font-bold text-gray-800">Lançamentos Financeiros</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">
          Novo Lançamento
        </Button>
      </header>

      {/* --- 1. CARDS DE SOMAS (Refatorado) --- */}
      <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card A Receber */}
        <div className="bg-white p-3 shadow-lg rounded-lg border-l-4 border-green-500">
          <h3 className="text-xs font-medium text-gray-500 uppercase">
            A Receber (Pendente)
          </h3>
          <p className="mt-1 text-xl font-semibold text-green-600">
            {isLoading ? '...' : formatarValor(somas.total_receber_pendente)}
          </p>
        </div>
        {/* Card A Pagar */}
        <div className="bg-white p-3 shadow-lg rounded-lg border-l-4 border-red-500">
          <h3 className="text-xs font-medium text-gray-500 uppercase">
            A Pagar (Pendente)
          </h3>
          <p className="mt-1 text-xl font-semibold text-red-600">
            {isLoading ? '...' : formatarValor(somas.total_pagar_pendente)}
          </p>
        </div>
      </div>

      {/* --- 2. BARRA DE FILTROS (Refatorada) --- */}
      <div className="flex flex-wrap items-end gap-3 mb-4 p-4 bg-white shadow-md rounded-lg">
        {/* Filtro Data Início */}
        <div className='flex-1'>
          <label htmlFor="data_vencimento_inicio" className="block text-xs font-medium text-gray-500">Venc. Início</label>
          <input
            type="date"
            id="data_vencimento_inicio"
            name="data_vencimento_inicio"
            value={filtros.data_vencimento_inicio || ''}
            onChange={handleFilterChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
          />
        </div>

        {/* Filtro Data Fim */}
        <div className='flex-1'>
          <label htmlFor="data_vencimento_fim" className="block text-xs font-medium text-gray-500">Venc. Fim</label>
          <input
            type="date"
            id="data_vencimento_fim"
            name="data_vencimento_fim"
            value={filtros.data_vencimento_fim || ''}
            onChange={handleFilterChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
          />
        </div>

        {/* Filtro Tipo */}
        <div className='flex-1'>
          <label htmlFor="tipo" className="block text-xs font-medium text-gray-500">Tipo</label>
          <select
            id="tipo"
            name="tipo"
            value={filtros.tipo || ''}
            onChange={handleFilterChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
          >
            <option value="">Todos</option>
            {Object.values(LancamentoTipoEnum).map(tipo => (
              <option key={tipo} value={tipo}>{tipo}</option>
            ))}
          </select>
        </div>

        {/* Filtro Status */}
        <div className='flex-1'>
          <label htmlFor="status" className="block text-xs font-medium text-gray-500">Status</label>
          <select
            id="status"
            name="status"
            value={filtros.status || ''}
            onChange={handleFilterChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm"
          >
            <option value="">Todos</option>
            {Object.values(LancamentoStatusEnum).map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        {/* Botões do Filtro (alinhados à direita) */}
        <div className="flex items-center gap-2 ml-auto">
          <Button type="button" variant="outline" size="sm" onClick={() => setFiltros(initialStateFiltros)}>
            Limpar
          </Button>
          {/* O 'fetchLancamentos' já lê o estado 'filtros', 
              então não precisamos de 'onSubmit' no form. */}
          <Button type="button" size="sm" onClick={fetchLancamentos} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">
            {isLoading ? 'Buscando...' : 'Filtrar'}
          </Button>
        </div>
      </div>


      <main>
        {isLoading && <p className="text-center text-gray-500">Carregando lançamentos...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}

        {!isLoading && !error && (
          <LancamentosList
            lancamentos={lancamentos}
            onEdit={handleOpenEditModal}
            onDelete={confirmDelete}
            onUpdateStatus={handleUpdateStatus}
          />
        )}
      </main>

      {/* Modais */}
      <LancamentosFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        lancamentoToEdit={editingLancamento}
        {...listasEntidades}
      />
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este lançamento? Esta ação não pode ser desfeita."
        onConfirm={handleDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default LancamentosFinanceirosPage;