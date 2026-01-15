import { useEffect, useState, useCallback } from 'react';
import { 
  Plus, FileText, Loader2, Download, 
  Trash2, Pencil, ExternalLink, RefreshCw 
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Services e Types


// Componentes
import { InvoiceForm } from '@/pages/Admin/Financeiro/components/InvoiceForm';
import type { NotaFiscalInterface } from '@/types/Financeiro/NotaFiscalInterface';
import NotaFiscalService from '@/api/Financeiro/NotaFiscalService';
import type { NotaFiscalFormData } from '@/schemas/NotaFiscalSchemas';
import { NotaFiscalStatusEnum } from '@/enum/NotaFiscalStatusEnum';

interface NotasFiscaisTabProps {
  eventoId: number;
  eventoCodigo?: string;
  clienteNome?: string;
}

const NotasFiscaisTab = ({ eventoId, eventoCodigo, clienteNome }: NotasFiscaisTabProps) => {
  const [notas, setNotas] = useState<NotaFiscalInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Controle do Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<NotaFiscalInterface | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // --- Busca de Dados ---
  const fetchNotas = useCallback(async () => {
    if (!eventoId) return;
    setIsLoading(true);
    try {
      // Filtra especificamente por este evento
      const data = await NotaFiscalService.getAll({ evento_id: eventoId });
      setNotas(data);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar notas fiscais.");
    } finally {
      setIsLoading(false);
    }
  }, [eventoId]);

  useEffect(() => {
    fetchNotas();
  }, [fetchNotas]);

  // --- Handlers ---
  const handleNewInvoice = () => {
    setEditingInvoice(null);
    setIsModalOpen(true);
  };

  const handleEditInvoice = (nota: NotaFiscalInterface) => {
    setEditingInvoice(nota);
    setIsModalOpen(true);
  };

  const handleDeleteInvoice = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir esta nota fiscal?")) return;
    try {
      await NotaFiscalService.delete(id);
      toast.success("Nota excluída com sucesso.");
      fetchNotas();
    } catch (error) {
      toast.error("Erro ao excluir nota.");
    }
  };

  const handleSaveInvoice = async (data: NotaFiscalFormData, id?: number) => {
    setIsSaving(true);
    try {
      // Força o ID do evento atual no payload para garantir o vínculo
      const payload = { ...data, evento_id: eventoId };

      if (id) {
        await NotaFiscalService.update(id, payload);
        toast.success("Nota atualizada com sucesso.");
      } else {
        await NotaFiscalService.create(payload);
        toast.success("Nota emitida/vinculada com sucesso.");
      }
      setIsModalOpen(false);
      fetchNotas();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar nota fiscal.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- Render Helpers ---
  const getStatusBadge = (status: NotaFiscalStatusEnum) => {
    switch (status) {
      case NotaFiscalStatusEnum.Emitida:
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100">Emitida</Badge>;
      case NotaFiscalStatusEnum.Cancelada:
        return <Badge className="bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-100">Cancelada</Badge>;
      default:
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100">Solicitação</Badge>;
    }
  };

  return (
    <section className="p-6 bg-white rounded-lg shadow-md min-h-[400px]">
      
      {/* Header da Aba */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <FileText className="text-[#e30613]" size={24} />
            Notas Fiscais do Evento
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Gerencie NF-e e NFS-e vinculadas ao evento <strong>{eventoCodigo}</strong>.
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={fetchNotas} title="Atualizar lista">
            <RefreshCw size={18} className={isLoading ? "animate-spin" : ""} />
          </Button>
          <Button 
            onClick={handleNewInvoice}
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90 shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Emitir Nota
          </Button>
        </div>
      </div>

      {/* Lista / Tabela */}
      <div className="border rounded-xl overflow-hidden border-gray-200 bg-gray-50/30">
        {isLoading ? (
          <div className="p-12 flex justify-center items-center text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : notas.length === 0 ? (
          <div className="p-12 flex flex-col justify-center items-center text-gray-400 gap-3">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
              <FileText size={32} className="opacity-30" />
            </div>
            <p className="text-sm font-medium">Nenhuma nota fiscal vinculada a este evento.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 text-gray-500 font-medium uppercase text-xs">
                <tr>
                  <th className="px-6 py-3">Número / Série</th>
                  <th className="px-6 py-3">Modelo</th>
                  <th className="px-6 py-3">Emissão</th>
                  <th className="px-6 py-3 text-right">Valor</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-center">Arquivo</th>
                  <th className="px-6 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {notas.map((nota) => (
                  <tr key={nota.id} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {nota.numero || <span className="text-gray-400 italic">S/N</span>} 
                      {nota.serie && <span className="text-gray-400 text-xs ml-1">({nota.serie})</span>}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {nota.modelo === 'NFE' ? 'NF-e (Produto)' : 'NFS-e (Serviço)'}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {nota.data_emissao ? new Date(nota.data_emissao).toLocaleDateString('pt-BR') : '-'}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-gray-700">
                      {Number(nota.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {getStatusBadge(nota.status)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {nota.url_arquivo ? (
                        <a 
                          href={nota.url_arquivo} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                          title="Baixar Arquivo"
                        >
                          <Download size={16} />
                        </a>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleEditInvoice(nota)}
                          className="h-8 w-8 hover:text-indigo-600"
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteInvoice(nota.id)}
                          className="h-8 w-8 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL DE EDIÇÃO/CRIAÇÃO */}
      {isModalOpen && (
        <InvoiceForm
          invoice={editingInvoice}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveInvoice}
          isLoading={isSaving}
          // Removemos a prop 'events' pois o InvoiceForm agora é autônomo,
          // mas como estamos DENTRO de um evento, podemos pré-fixar o evento?
          // O InvoiceForm atualizado na última rodada aceita que selecionemos o evento no modal interno.
          // Porém, para UX melhor, o ideal seria o InvoiceForm já vir com o eventoId pré-selecionado se passarmos no 'invoice' inicial ou via prop nova.
          // Como o InvoiceForm usa o estado interno baseado no 'invoice' prop, se for novo (invoice=null), ele vem vazio.
          // Pequena melhoria: vamos passar um objeto fake se for novo para pré-popular o evento.
        />
      )}
    </section>
  );
};

export default NotasFiscaisTab;