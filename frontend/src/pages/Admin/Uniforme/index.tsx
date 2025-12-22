'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { type UniformeInterface } from '../../../types/Evento/UniformeInterface';
import { getUniformes, deleteUniforme, type PaginationInfo } from '../../../api/Evento/UniformeService';
import UniformeList from './components/UniformeList';
import UniformeFormModal from './components/UniformeFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '@/components/ui/Button';
import UniformeFilters from './components/UniformeFilters';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const UniformesPage = () => {
  // Estado para os dados e metadados
  const [uniformes, setUniformes] = useState<UniformeInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [meta, setMeta] = useState<PaginationInfo | null>(null);

  // Estado para Modais
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUniforme, setEditingUniforme] = useState<UniformeInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [uniformeToDelete, setUniformeToDelete] = useState<number | null>(null);

  const [filters, setFilters] = useState({ 
    search: '',
    page: 1,
    limit: 10
  });

  const fetchUniformes = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getUniformes({
        page: filters.page,
        limit: filters.limit,
        search: filters.search
      });
      setUniformes(response.data);
      setMeta(response.meta);
    } catch (err) {
      toast.error('Erro ao carregar uniformes do servidor.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => { 
    fetchUniformes(); 
  }, [fetchUniformes]);

  // Handlers para Filtros
  const handleFilterChange = (value: string) => {
    setFilters(prev => ({ ...prev, search: value, page: 1 })); // Reseta para pág 1 ao filtrar
  };

  const resetFilters = () => {
    setFilters({ search: '', page: 1, limit: 10 });
  };

  // Handlers para Paginação
  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handleDelete = async () => {
    if (!uniformeToDelete) return;
    try {
      await deleteUniforme(uniformeToDelete);
      toast.success('Uniforme removido com sucesso!');
      fetchUniformes();
    } catch {
      toast.error('Erro ao remover uniforme.');
    } finally { 
      setIsConfirmModalOpen(false); 
    }
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      <header className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">Gestão de Uniformes</h1>
        <Button 
          onClick={() => { setEditingUniforme(null); setIsModalOpen(true); }} 
          className="bg-[#e30613] text-white hover:bg-[#e30613]/90 shadow-md"
        >
          Novo Uniforme
        </Button>
      </header>

      {/* Componente de Filtro Padronizado */}
      <UniformeFilters 
        filters={{ nome: filters.search }} 
        onFilterChange={(_, val) => handleFilterChange(val)} 
        onResetFilters={resetFilters} 
      />

      <div className="space-y-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#e30613]"></div>
            <p className="text-gray-500">Carregando uniformes...</p>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center text-sm text-gray-500 px-1">
              <p>Exibindo {uniformes.length} de {meta?.totalItems || 0} uniformes</p>
              <p>Página {meta?.currentPage} de {meta?.totalPages}</p>
            </div>

            <UniformeList 
              uniformes={uniformes} 
              onEdit={(u) => { setEditingUniforme(u); setIsModalOpen(true); }} 
              onDelete={(id) => { setUniformeToDelete(id); setIsConfirmModalOpen(true); }} 
            />

            {/* Navegação de Paginação */}
            {meta && meta.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(filters.page - 1)}
                  disabled={filters.page === 1}
                  className="hover:bg-gray-100"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Anterior
                </Button>
                
                <div className="flex gap-1">
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <Button
                      key={pageNum}
                      variant={filters.page === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(pageNum)}
                      className={cn(
                        "w-8 h-8 p-0",
                        filters.page === pageNum ? "bg-[#e30613] hover:bg-[#e30613]/90" : "hover:bg-gray-100"
                      )}
                    >
                      {pageNum}
                    </Button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(filters.page + 1)}
                  disabled={filters.page === meta.totalPages}
                  className="hover:bg-gray-100"
                >
                  Próximo <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <UniformeFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => { fetchUniformes(); setIsModalOpen(false); }} 
        uniformeToEdit={editingUniforme} 
      />

      <ConfirmModal 
        isOpen={isConfirmModalOpen} 
        onConfirm={handleDelete} 
        onCancel={() => setIsConfirmModalOpen(false)} 
        message="Deseja excluir este uniforme permanentemente? Esta ação removerá o vínculo com qualquer evento futuro."
      />
    </div>
  );
};

export default UniformesPage;