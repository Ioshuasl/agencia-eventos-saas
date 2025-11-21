'use client';

import { useState, useEffect, useMemo } from 'react'; // <-- Adicionado useMemo
import { toast } from 'react-toastify';
import { type FornecedorInterface } from '../../../types/Fornecedor/FornecedorInterface';
import { getFornecedores, deleteFornecedor, getFornecedorById } from '../../../api/Fornecedor/FornecedorService';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";

// Componentes
import FornecedorList from './components/FornecedorList';
import FornecedorFormModal from './components/FornecedorFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import FornecedorFilters from './components/FornecedorFilters';

// Define a interface completa
type FornecedorCompleto = FornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
};

const FornecedoresPage = () => {
  // --- Estados ---
  const [fornecedores, setFornecedores] = useState<FornecedorCompleto[]>([]); // Lista mestre
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de criação/edição
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<FornecedorCompleto | null>(null);

  // Modal de confirmação
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [fornecedorToDelete, setFornecedorToDelete] = useState<FornecedorCompleto | null>(null);

  // --- NOVO ESTADO DE FILTROS ---
  const [filters, setFilters] = useState({
    nome: '',
    cnpj: '',
    cidade: '',
    estado: 'all',
    avaliacao: 'all',
  });

  // --- NOVAS FUNÇÕES DE FILTRO ---
  const handleFilterChange = (filterName: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const resetFilters = () => {
    setFilters({
      nome: '',
      cnpj: '',
      cidade: '',
      estado: 'all',
      avaliacao: 'all',
    });
  };

  // --- Funções ---
  const fetchFornecedores = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getFornecedores() as FornecedorCompleto[];
      setFornecedores(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de fornecedores.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFornecedores();
  }, []);

  // --- NOVA LÓGICA DE FILTRAGEM ---
  const filteredFornecedores = useMemo(() => {
    return fornecedores.filter(f => {
      // Calcula a média de notas
      const avaliacoes = f.avaliacoes || [];
      let mediaNotas: number | null = null;
      if (avaliacoes.length > 0) {
        mediaNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0) / avaliacoes.length;
      }

      // Checa filtros
      if (filters.nome && !f.nome.toLowerCase().includes(filters.nome.toLowerCase())) {
        return false;
      }
      if (filters.cnpj && !f.cnpj.replace(/\D/g, '').includes(filters.cnpj.replace(/\D/g, ''))) {
        return false;
      }
      if (filters.cidade && f.endereco && !f.endereco.cidade.toLowerCase().includes(filters.cidade.toLowerCase())) {
        return false;
      }
      if (filters.estado !== 'all' && f.endereco && f.endereco.estado !== filters.estado) {
        return false;
      }
      
      // Lógica do filtro de avaliação
      if (filters.avaliacao !== 'all') {
        const filterNota = parseFloat(filters.avaliacao);
        if (filterNota === 0) { // "Não avaliados"
          if (mediaNotas !== null) return false;
        } else if (filterNota === 5) { // "5 estrelas"
           if (mediaNotas === null || mediaNotas < 5) return false;
        } else { // "X estrelas ou mais"
          if (mediaNotas === null || mediaNotas < filterNota) return false;
        }
      }
      
      return true; // Passou em todos os filtros
    });
  }, [fornecedores, filters]);

  // Abrir modal de criação
  const handleOpenCreateModal = () => {
    setEditingFornecedor(null);
    setIsModalOpen(true);
  };

  // Abrir modal de edição
  const handleOpenEditModal = async (id: number) => {
    setIsLoading(true); // Opcional: mostrar loading no modal ou na tela principal
    try {
        // Realiza a chamada individual para obter os dados mais recentes
        const data = await getFornecedorById(id) as FornecedorCompleto; 
        
        // Define os dados e abre o modal
        setEditingFornecedor(data);
        setIsModalOpen(true);
    } catch (error) {
        toast.error('Erro ao carregar os detalhes do fornecedor.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingFornecedor(null);
  };

  // Abrir modal de confirmação
  const confirmDelete = (id: number) => {
    const fornecedor = fornecedores.find((c) => c.id === id);
    if (!fornecedor) return;
    setFornecedorToDelete(fornecedor);
    setIsConfirmModalOpen(true);
  };

  // Confirmação de exclusão
  const handleDeleteFornecedor = async () => {
    if (!fornecedorToDelete) return;
    try {
      await deleteFornecedor(fornecedorToDelete.id);
      setFornecedores((prev) =>
        prev.filter((fornecedor) => fornecedor.id !== fornecedorToDelete.id)
      );
      toast.success('Fornecedor excluído(a) com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o(a) fornecedor.');
    } finally {
      setIsConfirmModalOpen(false);
      setFornecedorToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setFornecedorToDelete(null);
  };

  const handleSuccess = () => {
    fetchFornecedores(); 
    handleCloseModal();
  };

  return (
    <div className="container mx-auto p-4">
      <title>Fornecedores</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Fornecedores</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Novo(a) Fornecedor</Button>
      </header>

      <main>
        {/* --- ADICIONA O COMPONENTE DE FILTROS --- */}
        <FornecedorFilters 
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={resetFilters}
        />

        {isLoading && <p className="text-center text-gray-500">Carregando fornecedores...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        
        {!isLoading && !error && (
          <>
            {/* Adiciona contagem de resultados */}
            <p className="text-sm text-gray-600 mb-4">
              Exibindo {filteredFornecedores.length} de {fornecedores.length} fornecedores.
            </p>
            {/* Passa a lista filtrada */}
            <FornecedorList
              fornecedores={filteredFornecedores}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />
          </>
        )}
      </main>

      {/* Modal de criação/edição */}
      <FornecedorFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        fornecedorToEdit={editingFornecedor} 
      />

      {/* Modal de confirmação de exclusão */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita."
        onConfirm={handleDeleteFornecedor}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default FornecedoresPage;