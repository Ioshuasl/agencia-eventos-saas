import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, ListRestart } from 'lucide-react';

import { getSequencias, deleteSequencia } from '@/api/Sequencia/SequenciaService';
import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import SequenciaList from './SequenciaList';
import SequenciaFormModal from './SequenciaFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';

const SequenciasTab = () => {
  const [sequencias, setSequencias] = useState<SequenciaInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sequenciaToEdit, setSequenciaToEdit] = useState<SequenciaInterface | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [sequenciaToDelete, setSequenciaToDelete] = useState<SequenciaInterface | null>(null);

  const fetchSequencias = async () => {
    setIsLoading(true);
    try {
      const data = await getSequencias();
      setSequencias(data);
    } catch (err) {
      toast.error("Erro ao carregar", { description: "Não foi possível buscar as sequências do sistema." });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSequencias();
  }, []);

  const handleEdit = (seq: SequenciaInterface) => {
    setSequenciaToEdit(seq);
    setIsModalOpen(true);
  };

  const handleDelete = (nome: string) => {
    const s = sequencias.find(i => i.nome === nome);
    if(s) {
      setSequenciaToDelete(s);
      setIsConfirmModalOpen(true);
    }
  };

  const confirmDelete = async () => {
    if(!sequenciaToDelete) return;
    try {
      await deleteSequencia(sequenciaToDelete.nome);
      setSequencias(prev => prev.filter(s => s.nome !== sequenciaToDelete.nome));
      toast.success("Sequência excluída");
    } catch {
      toast.error("Erro ao excluir");
    } finally {
      setIsConfirmModalOpen(false);
      setSequenciaToDelete(null);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 pb-5">
        <div>
           <h3 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
              <div className="bg-blue-50 p-2 rounded-lg">
                  <ListRestart className="w-6 h-6 text-blue-600" />
              </div>
              Sequências Numéricas
           </h3>
           <p className="text-gray-500 mt-2 text-sm max-w-xl">
             Gerencie os contadores automáticos (auto-increment) utilizados para gerar IDs e códigos no sistema.
           </p>
        </div>
        
        <button 
          onClick={() => { setSequenciaToEdit(null); setIsModalOpen(true); }} 
          className="flex items-center justify-center h-10 px-5 bg-[#e30613] hover:bg-[#c40511] text-white text-sm font-medium rounded-lg shadow-sm hover:shadow-md transition-all active:scale-95 whitespace-nowrap"
        >
           <Plus className="w-4 h-4 mr-2" />
           Nova Sequência
        </button>
      </div>

      {/* Lista */}
      <div className="min-h-[200px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-gray-400">
            <div className="w-8 h-8 border-2 border-gray-200 border-t-[#e30613] rounded-full animate-spin"></div>
            <p className="text-sm">Carregando dados...</p>
          </div>
        ) : (
          <SequenciaList 
            sequencias={sequencias} 
            onEdit={handleEdit} 
            onDelete={handleDelete} 
          />
        )}
      </div>

      {/* Modais */}
      <SequenciaFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={() => { fetchSequencias(); setIsModalOpen(false); }} 
        sequenciaToEdit={sequenciaToEdit}
      />

      <ConfirmModal 
        isOpen={isConfirmModalOpen}
        onConfirm={confirmDelete}
        onCancel={() => setIsConfirmModalOpen(false)}
        title="Excluir Sequência?"
        message={`Tem certeza que deseja excluir a sequência "${sequenciaToDelete?.nome}"? Isso pode causar conflitos de numeração futura.`}
        confirmLabel="Sim, excluir"
        variant="danger"
      />
    </div>
  );
};

export default SequenciasTab;