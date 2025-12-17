import { useMemo, useState } from 'react';
import {
  Plus
} from 'lucide-react';
import { toast } from 'sonner';

import { type LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';
import { Button } from '@/components/ui/Button'; 


// 👇 [NOVO] Import do Modal de Confirmação (Ajuste o caminho conforme onde você salvou o arquivo)
import ConfirmModal from '@/components/ui/ConfirmModal'; 

// 👇 [NOVO] Import do serviço de delete
import { deleteLancamento } from '@/api/Financeiro/lancamentoFinanceiroService';

import LancamentosList from '@/pages/Admin/Financeiro/components/LancamentosList';
import LancamentosFormModal from '@/pages/Admin/Financeiro/components/LancamentosFormModal'; 

interface EntidadeSimples { 
  id: number; 
  nome?: string | null; 
  nome_fantasia?: string | null; 
  razao_social?: string | null; 
}

interface FinanceiroTabProps {
  lancamentos?: LancamentoFinanceiroInterface[];
  clientes?: EntidadeSimples[];
  promotoras?: EntidadeSimples[];
  fornecedores?: EntidadeSimples[];
  eventoAtual?: { id: number; codigo: string }; 
  onRefresh?: () => void; 
}

const FinanceiroTab = ({ 
  lancamentos = [],
  clientes = [],
  promotoras = [],
  fornecedores = [],
  eventoAtual,
  onRefresh
}: FinanceiroTabProps) => {

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lancamentoSelecionado, setLancamentoSelecionado] = useState<LancamentoFinanceiroInterface | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [lancamentoToDelete, setLancamentoToDelete] = useState<number | null>(null);

  const clientesList = useMemo(() => clientes.map(c => ({ 
    id: c.id, 
    nome: c.nome_fantasia || c.razao_social || c.nome || 'Cliente' 
  })), [clientes]);

  const promotorasList = useMemo(() => promotoras.map(p => ({ 
    id: p.id, 
    nome: p.nome || 'Promotora' 
  })), [promotoras]);

  const fornecedoresList = useMemo(() => fornecedores.map(f => ({ 
    id: f.id, 
    nome: f.nome || 'Fornecedor' 
  })), [fornecedores]);
  
  const eventosList = useMemo(() => eventoAtual ? [{ id: eventoAtual.id, nome: eventoAtual.codigo }] : [], [eventoAtual]);

  const handleEdit = (id: number) => {
    const item = lancamentos.find(l => l.id === id);
    if (item) {
      setLancamentoSelecionado(item);
      setIsModalOpen(true);
    }
  };

  const handleNovoLancamento = () => {
    setLancamentoSelecionado(null); 
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setLancamentoSelecionado(null);
  };

  const handleModalSuccess = () => {
    if (onRefresh) onRefresh();
  };

  // 👇 [ATUALIZADO] Abre o modal de confirmação em vez do toast de restrição
  const handleDelete = (id: number) => {
    setLancamentoToDelete(id);
    setIsDeleteModalOpen(true);
  };

  // 👇 [NOVO] Função que efetiva a exclusão
  const confirmDelete = async () => {
    if (!lancamentoToDelete) return;

    try {
      await deleteLancamento(lancamentoToDelete);
      toast.success('Lançamento excluído com sucesso');
      if (onRefresh) onRefresh();
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Erro ao excluir lançamento.';
      toast.error('Erro', { description: msg });
    } finally {
      setIsDeleteModalOpen(false);
      setLancamentoToDelete(null);
    }
  };

  const handleUpdateStatus = (_id: number, _status: LancamentoStatusEnum) => {
    toast.info("Em breve", {
      description: "A alteração rápida de status estará disponível na próxima atualização."
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 mt-4">

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-50 bg-gray-50/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Extrato Financeiro do Evento</h3>
              <p className="text-xs text-gray-500">Gestão de entradas e saídas.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <div className="hidden sm:block px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium border border-gray-200">
                {lancamentos.length} Itens
             </div>
             
             <Button 
                onClick={handleNovoLancamento} 
                size="sm" 
                className="bg-[#e30613] text-white hover:bg-[#e30613]/90 shadow-sm transition-all"
             >
                <Plus className="w-4 h-4 mr-2" />
                Lançamento Extra
             </Button>
          </div>
        </div>
        
        <div className="p-0">
          <LancamentosList 
            lancamentos={lancamentos}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onUpdateStatus={handleUpdateStatus}
          />
        </div>
      </section>

      {isModalOpen && (
        <LancamentosFormModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
          lancamentoToEdit={lancamentoSelecionado}
          clientesList={clientesList}
          promotorasList={promotorasList}
          fornecedoresList={fornecedoresList}
          eventosList={eventosList}
          defaultEventoId={eventoAtual?.id}
        />
      )}

      {/* 👇 [NOVO] Componente Modal de Confirmação */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onCancel={() => {
            setIsDeleteModalOpen(false);
            setLancamentoToDelete(null);
        }}
        onConfirm={confirmDelete}
        message="Tem certeza que deseja excluir este lançamento? Esta ação não pode ser desfeita."
      />
    </div>
  );
};

export default FinanceiroTab;