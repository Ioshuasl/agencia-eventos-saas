import { useEffect, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  Plus, FileText, Loader2, Download, 
  Trash2, RefreshCw, AlertTriangle, CheckCircle2, 
  Calendar, Tag, Edit2
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

import { InvoiceForm } from '@/pages/Admin/Financeiro/components/InvoiceForm';
import type { NotaFiscalInterface } from '@/types/Financeiro/NotaFiscalInterface';
import NotaFiscalService from '@/api/Financeiro/NotaFiscalService';
import type { NotaFiscalFormData } from '@/schemas/NotaFiscalSchemas';
import { NotaFiscalStatusEnum } from '@/enum/NotaFiscalStatusEnum';

interface NotasFiscaisTabProps {
  eventoId: number;
  eventoCodigo?: string;
  clienteNome?: string;
  valorTotal?: number;
}

const NotasFiscaisTab = ({ eventoId, eventoCodigo, valorTotal = 0 }: NotasFiscaisTabProps) => {
  const [notas, setNotas] = useState<NotaFiscalInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<NotaFiscalInterface | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchNotas = useCallback(async () => {
    if (!eventoId) return;
    setIsLoading(true);
    try {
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

  // Cálculos
  const { totalEmitido, saldoRestante } = useMemo(() => {
    const emitido = notas
      .filter(n => n.status === NotaFiscalStatusEnum.Emitida)
      .reduce((acc, curr) => acc + Number(curr.valor || 0), 0);
    
    const restante = Math.max(0, valorTotal - emitido);
    return { totalEmitido: emitido, saldoRestante: restante };
  }, [notas, valorTotal]);

  const handleNewInvoice = () => {
    setEditingInvoice({
        evento_id: eventoId,
        modelo: 'NFSE',
        status: 'solicitacao',
    } as any); 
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
      const payload = { ...data, evento_id: eventoId };
      if (id) {
        await NotaFiscalService.update(id, payload);
        toast.success("Nota atualizada com sucesso.");
      } else {
        await NotaFiscalService.create(payload);
        toast.success("Nota emitida com sucesso.");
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

  // Helpers Visuais
  const getBadgeStyle = (status: NotaFiscalStatusEnum) => {
    switch (status) {
      case NotaFiscalStatusEnum.Emitida: return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case NotaFiscalStatusEnum.Cancelada: return 'bg-rose-50 text-rose-600 border-rose-100';
      default: return 'bg-amber-50 text-amber-600 border-amber-100';
    }
  };

  const getTypeStyle = (modelo: string) => {
    return modelo === 'NFE' 
      ? 'bg-blue-50 text-blue-600 border-blue-100' 
      : 'bg-indigo-50 text-indigo-600 border-indigo-100';
  };

  return (
    <section className="p-4 md:p-6 bg-white rounded-lg shadow-md min-h-[500px] flex flex-col">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 md:mb-8 gap-4">
        <div>
          <h3 className="text-lg md:text-xl font-bold text-gray-800 flex items-center gap-2">
            <FileText className="text-[#e30613]" size={24} />
            Gestão Fiscal
          </h3>
          <p className="text-xs md:text-sm text-gray-500 mt-1">
            Notas vinculadas ao evento <strong>{eventoCodigo}</strong>.
          </p>
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            type="button" 
            variant="ghost" 
            size="icon" 
            onClick={fetchNotas} 
            className="border border-slate-200"
          >
            <RefreshCw size={18} className={isLoading ? "animate-spin" : ""} />
          </Button>
          <Button 
            type="button"
            onClick={handleNewInvoice}
            className="bg-[#e30613] text-white hover:bg-[#e30613]/90 shadow-sm flex-1 sm:flex-none text-xs md:text-sm uppercase font-bold tracking-wider"
          >
            <Plus className="w-4 h-4 mr-2" />
            Emitir Nota
          </Button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6 md:gap-8 items-start h-full flex-1">
        
        {/* ================= ESQUERDA: LISTA (CARDS) ================= */}
        <div className="flex-1 w-full min-w-0 flex flex-col gap-4">
          {isLoading ? (
            <div className="p-12 flex justify-center items-center text-gray-400 border border-dashed border-slate-200 rounded-2xl">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : notas.length === 0 ? (
            <div className="py-16 md:py-24 border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50/50 flex flex-col justify-center items-center text-gray-400 gap-3">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm">
                <FileText size={32} className="opacity-20 text-slate-900" />
              </div>
              <p className="text-sm font-medium">Nenhuma nota fiscal vinculada.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notas.map((nota) => (
                <div 
                  key={nota.id} 
                  className={cn(
                    "p-4 md:p-5 bg-white rounded-2xl border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group transition-all shadow-sm",
                    "hover:border-[#e30613]/30 hover:shadow-md"
                  )}
                >
                  <div className="flex items-start sm:items-center gap-4 w-full sm:w-auto">
                    <div className={cn("p-3 rounded-xl border shadow-sm shrink-0", getTypeStyle(nota.modelo))}>
                      {nota.modelo === 'NFE' ? <Tag size={20} /> : <FileText size={20} />}
                    </div>
                    
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-black text-slate-800">
                          {nota.numero ? `NF ${nota.numero}` : 'S/ Número'}
                        </p>
                        <span className={cn("text-[9px] font-black uppercase px-2 py-0.5 rounded-md border whitespace-nowrap", getTypeStyle(nota.modelo))}>
                          {nota.modelo}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[10px] md:text-xs text-slate-400 font-bold">
                        {nota.serie && <span>Série {nota.serie}</span>}
                        {nota.serie && <span className="w-1 h-1 bg-slate-300 rounded-full" />}
                        <span className="flex items-center gap-1">
                          <Calendar size={10} /> 
                          {nota.data_emissao ? new Date(nota.data_emissao).toLocaleDateString('pt-BR') : '-'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto border-t sm:border-t-0 border-slate-50 pt-3 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-sm md:text-base font-black text-slate-800">
                        {Number(nota.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </p>
                      <span className={cn("text-[9px] font-black uppercase px-2 py-0.5 rounded-full border inline-block mt-0.5", getBadgeStyle(nota.status))}>
                        {nota.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {nota.url_arquivo && (
                        <a 
                          href={nota.url_arquivo} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                          title="Baixar Arquivo"
                        >
                          <Download size={16} />
                        </a>
                      )}
                      <button 
                        type="button"
                        onClick={() => handleEditInvoice(nota)}
                        className="p-2 text-slate-400 hover:text-[#e30613] hover:bg-red-50 rounded-xl transition-all"
                        title="Editar"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleDeleteInvoice(nota.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        title="Excluir"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ================= DIREITA: PAINEL DE CONSOLIDAÇÃO ================= */}
        <div className="w-full xl:w-[360px] shrink-0 flex flex-col gap-6">
            
            <div className="pb-2 border-b border-slate-100 hidden xl:block">
               <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Resumo Financeiro</h4>
            </div>

            {/* 1. Card Total Emitido (Estilo Brand Red) */}
            <div className="p-6 md:p-8 bg-[#e30613] rounded-[2rem] text-white shadow-xl shadow-red-200 relative overflow-hidden group">
                <div className="absolute right-0 top-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                    <FileText size={80} className="text-white" />
                </div>
                <p className="text-[10px] font-black text-white/80 uppercase tracking-widest mb-2">Total Emitido (NFS-e)</p>
                <p className="text-3xl font-black text-white">
                    {totalEmitido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                <div className="mt-6 pt-4 border-t border-white/20">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-white/80 uppercase">Orçamento Total</span>
                        <span className="text-xs font-black text-white">{valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                    </div>
                </div>
            </div>

            {/* 2. Card Saldo Restante (Dinâmico) */}
            {saldoRestante > 0 ? (
                <div className="p-6 md:p-8 bg-gray-50 rounded-[2rem] border border-gray-100 shadow-sm relative overflow-hidden">
                    <div className="flex items-center gap-3 mb-3 text-gray-500">
                        <AlertTriangle size={20} className="text-[#e30613]" />
                        <h5 className="text-[10px] font-black uppercase tracking-wider">Saldo a Faturar</h5>
                    </div>
                    <p className="text-2xl font-black text-gray-800">
                        {saldoRestante.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </p>
                    <div className="w-full bg-gray-200 h-1.5 rounded-full mt-4 overflow-hidden">
                        <div 
                            className="bg-[#e30613] h-full rounded-full transition-all duration-500" 
                            style={{ width: `${Math.min(((valorTotal - saldoRestante) / valorTotal) * 100, 100)}%` }}
                        />
                    </div>
                    <p className="text-[10px] text-gray-400 mt-2 font-medium">
                        {valorTotal > 0 ? ((valorTotal - saldoRestante) / valorTotal * 100).toFixed(1) : 0}% faturado
                    </p>
                </div>
            ) : (
                <div className="p-6 md:p-8 bg-emerald-50 rounded-[2rem] border border-emerald-100 text-center shadow-sm">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600 mb-3" />
                    <h5 className="text-xs font-black text-emerald-900 uppercase tracking-wider">Faturamento Completo</h5>
                    <p className="text-[10px] text-emerald-600 mt-2 font-medium">100% do orçamento foi emitido em notas.</p>
                </div>
            )}
        </div>
      </div>

      {isModalOpen && createPortal(
        <InvoiceForm
          invoice={editingInvoice}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveInvoice}
          isLoading={isSaving}
        />,
        document.body
      )}
    </section>
  );
};

export default NotasFiscaisTab;