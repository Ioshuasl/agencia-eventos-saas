'use client';

import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { type PromotoraInterface as BasePromotoraInterface } from '../../../types/Promotora/PromotoraInterface';
import { type AvaliacaoInterface } from "../../../types/Avaliacao/AvaliacaoInterface";
import { getPromotoras, deletePromotora, getPromotoraById } from '../../../api/Promotora/promotoraService';
import PromotoraList from './components/PromotoraList';
import PromotoraFormModal from './components/PromotoraFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '../../../components/ui/Button';
import PromotoraFilters from './components/PromotoraFilters';
import type { EventoAssociadoInterface } from '@/types/Evento/EventoInterface';

// (Interfaces mantidas)
interface EnderecoInterface {
  cidade: string;
  estado: string;
}
type PromotoraCompleta = BasePromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  foto_url: string | null;
  endereco: EnderecoInterface;
  eventos?: EventoAssociadoInterface[];
};

const PromotorasPage = () => {
  const [promotoras, setPromotoras] = useState<PromotoraCompleta[]>([]); 
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromotora, setEditingPromotora] = useState<PromotoraCompleta | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [promotoraToDelete, setPromotoraToDelete] = useState<PromotoraCompleta | null>(null);

  // --- CORREÇÃO 1 AQUI ---
  const [filters, setFilters] = useState({
    nome: '',
    cpf: '',
    cidade: '',
    estado: '',
    avaliacao: 'all', // Alterado de '' para 'all'
  });

  const handleFilterChange = (filterName: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  // --- CORREÇÃO 2 AQUI ---
  const resetFilters = () => {
    setFilters({
      nome: '',
      cpf: '',
      cidade: '',
      estado: '',
      avaliacao: 'all', // Alterado de '' para 'all'
    });
  };

  const fetchPromotoras = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getPromotoras() as PromotoraCompleta[];
      setPromotoras(data);
    } catch (err) {
      const errorMessage = 'Erro ao carregar a lista de promotoras.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPromotoras();
  }, []);

  // --- CORREÇÃO 3 AQUI ---
  const filteredPromotoras = useMemo(() => {
    return promotoras.filter(p => {
      // (Lógica da média mantida)
      const avaliacoes = p.avaliacoes || [];
      let mediaNotas: number | null = null;
      if (avaliacoes.length > 0) {
        const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
        mediaNotas = totalNotas / avaliacoes.length;
      }

      // (Filtros de texto mantidos)
      if (filters.nome && !p.nome.toLowerCase().includes(filters.nome.toLowerCase())) {
        return false;
      }
      if (filters.cpf && !p.cpf.replace(/\D/g, '').includes(filters.cpf.replace(/\D/g, ''))) {
        return false;
      }
      if (filters.cidade && p.endereco && !p.endereco.cidade.toLowerCase().includes(filters.cidade.toLowerCase())) {
        return false;
      }
      if (filters.estado && p.endereco && !p.endereco.estado.toUpperCase().includes(filters.estado.toUpperCase())) {
        return false;
      }
      
      // Lógica do filtro de avaliação (alterada)
      if (filters.avaliacao !== 'all') { // <-- Verifica se NÃO é 'all'
        const filterNota = parseFloat(filters.avaliacao);
        
        if (filterNota === 0) { // "Não avaliadas"
          if (mediaNotas !== null) return false;
        } else if (filterNota === 5) { // "5 estrelas"
           if (mediaNotas === null || mediaNotas < 5) return false;
        } else { // "X estrelas ou mais"
          if (mediaNotas === null || mediaNotas < filterNota) return false;
        }
      }
      
      return true; // Passou em todos os filtros
    });
  }, [promotoras, filters]);
  // -----------------------

  // (Restante do componente mantido)
  const handleOpenCreateModal = () => {
    setEditingPromotora(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = async (id: number) => {
    setIsLoading(true); // Opcional: mostrar loading no modal ou na tela principal
    try {
        // Realiza a chamada individual para obter os dados mais recentes
        // O PromotoraFormModal já tem o getPromotoraById importado, então podemos
        // tipar aqui como BasePromotoraInterface para garantir a compatibilidade
        const data = await getPromotoraById(id) as PromotoraCompleta; 
        
        // Define os dados e abre o modal
        setEditingPromotora(data);
        setIsModalOpen(true);
    } catch (error) {
        console.error('Erro ao buscar detalhes da promotora:', error);
        toast.error('Erro ao carregar os detalhes da promotora. Por favor, tente novamente.');
    } finally {
        // Redefine o loading geral. Se preferir um loading no modal, mude o estado aqui
        // Mas o importante é que o modal será aberto após o fim do loading.
        // O modal de edição é inteligente o suficiente para não depender do loading desta página.
        setIsLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPromotora(null);
  };

  const confirmDelete = (id: number) => {
    const promotora = promotoras.find((c) => c.id === id);
    if (!promotora) return;
    setPromotoraToDelete(promotora);
    setIsConfirmModalOpen(true);
  };

  const handleDeletePromotora = async () => {
    if (!promotoraToDelete) return;
    try {
      await deletePromotora(promotoraToDelete.id);
      setPromotoras((prev) =>
        prev.filter((promotora) => promotora.id !== promotoraToDelete.id)
      );
      toast.success('Promotora excluída(a) com sucesso!');
    } catch (err) {
      toast.error('Erro ao excluir o(a) promotora.');
    } finally {
      setIsConfirmModalOpen(false);
      setPromotoraToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setIsConfirmModalOpen(false);
    setPromotoraToDelete(null);
  };

  const handleSuccess = () => {
    fetchPromotoras();
    handleCloseModal();
  };

  return (
    <div className="container mx-auto p-4">
      <title>Promotoras</title>
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Promotoras</h1>
        <Button onClick={handleOpenCreateModal} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">Nova Promotora</Button>
      </header>

      <main>
        <PromotoraFilters 
          filters={filters} 
          onFilterChange={handleFilterChange} 
          onResetFilters={resetFilters} 
        />

        {isLoading && <p className="text-center text-gray-500">Carregando promotoras...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        
        {!isLoading && !error && (
          <>
            <p className="text-sm text-gray-600 mb-4">
              Exibindo {filteredPromotoras.length} de {promotoras.length} promotoras.
            </p>
            
            <PromotoraList
              promotoras={filteredPromotoras}
              onEdit={handleOpenEditModal}
              onDelete={confirmDelete}
            />
          </>
        )}
      </main>

      <PromotoraFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
        promotoraToEdit={editingPromotora}
      />

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita."
        onConfirm={handleDeletePromotora}
        onCancel={handleCancelDelete}
      />
    </div>
  );
};

export default PromotorasPage;