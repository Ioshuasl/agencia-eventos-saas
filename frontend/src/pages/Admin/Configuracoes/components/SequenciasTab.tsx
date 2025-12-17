import { useEffect, useState } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { Plus } from 'lucide-react';

import { getSequencias, deleteSequencia } from '@/api/Sequencia/SequenciaService';
import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import SequenciaList from './SequenciaList';
import SequenciaFormModal from './SequenciaFormModal';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Button } from '@/components/ui/Button';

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
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro ao carregar", {
        description: "Não foi possível buscar as sequências do sistema."
      });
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
      
      // 👇 [MUDANÇA] Sonner
      toast.success("Sequência excluída", {
        description: `A sequência ${sequenciaToDelete.nome} foi removida.`
      });
    } catch {
      // 👇 [MUDANÇA] Sonner
      toast.error("Erro ao excluir", {
        description: "Não foi possível remover o registro."
      });
    } finally {
      setIsConfirmModalOpen(false);
      setSequenciaToDelete(null);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
       <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border border-gray-100">
        <div>
           <h3 className="text-lg font-semibold text-gray-800">Sequências Numéricas</h3>
           <p className="text-sm text-gray-500">Gerencie a numeração automática de IDs do sistema.</p>
        </div>
        <Button onClick={() => { setSequenciaToEdit(null); setIsModalOpen(true); }} className="bg-[#e30613] text-white hover:bg-[#e30613]/90">
           <Plus className="w-4 h-4 mr-2" />
           Nova Sequência
        </Button>
      </div>

      {isLoading ? <p>Carregando...</p> : (
        <SequenciaList 
          sequencias={sequencias} 
          onEdit={handleEdit} 
          onDelete={handleDelete} 
        />
      )}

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
        message={`Deseja excluir a sequência ${sequenciaToDelete?.nome}?`}
      />
    </div>
  );
};

export default SequenciasTab;