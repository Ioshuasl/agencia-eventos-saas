'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { 
  Plus, Loader2, RefreshCw, Calendar as CalendarIcon, 
  ArrowUpRight, LayoutDashboard, Receipt
} from 'lucide-react';

// --- FINANCEIRO (LANÇAMENTOS) ---
import { type LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import {
  getLancamentos,
  getLancamentoById,
  deleteLancamento,
  updateLancamento,
  type LancamentosResponse,
  type LancamentoFiltros
} from '@/api/Financeiro/lancamentoFinanceiroService';
import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';

// --- SERVIÇOS AUXILIARES ---
import { getClientesList } from '@/api/Cliente/ClienteService';
import { getPromotorasList } from '@/api/Promotora/promotoraService';
import { getFornecedoresList } from '@/api/Fornecedor/FornecedorService';
import { getEventosList } from '@/api/Evento/eventoService';

// --- COMPONENTES ---
import LancamentosList from './components/LancamentosList';
import LancamentosFormModal from './components/LancamentosFormModal';
import { FinancialStats } from './components/FinancialStats';
import { ExpenseChart, type ExpenseData } from './components/ExpenseChart';
import { AllTransactionsModal } from './components/AllTransactionsModal';
import { InvoiceForm } from './components/InvoiceForm'; 
import ConfirmModal from '@/components/ui/ConfirmModal';

// Novo componente importado
import { InvoicesList } from './components/InvoicesList';

import type { NotaFiscalInterface } from '@/types/Financeiro/NotaFiscalInterface';
import NotaFiscalService from '@/api/Financeiro/NotaFiscalService';
import type { NotaFiscalFormData } from '@/schemas/NotaFiscalSchemas';

type ListaEntidade = { id: number; nome: string; };

const formatDateToInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const LancamentosFinanceirosPage = () => {
  // --- Estados de Navegação ---
  const [activeTab, setActiveTab] = useState<'fluxo' | 'notas'>('fluxo');
  
  // --- Estados: Fluxo de Caixa ---
  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiroInterface[]>([]);
  const [isFluxoLoading, setIsFluxoLoading] = useState(true);
  const [somas, setSomas] = useState({ total_receber_pendente: 0, total_pagar_pendente: 0 });

  // --- Estados: Notas Fiscais ---
  const [invoices, setInvoices] = useState<NotaFiscalInterface[]>([]);
  const [isNotasLoading, setIsNotasLoading] = useState(false);
  const [invoiceSearch, setInvoiceSearch] = useState('');

  // --- Filtros ---
  const [filtros, setFiltros] = useState<LancamentoFiltros>(() => {
    const hoje = new Date();
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
    return {
        data_vencimento_inicio: formatDateToInput(inicioMes),
        data_vencimento_fim: formatDateToInput(fimMes),
    };
  });

  // --- Controle de Modais ---
  const [isModalOpen, setIsModalOpen] = useState(false); 
  const [isAllTransactionsOpen, setIsAllTransactionsOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false); 
  
  const [editingLancamento, setEditingLancamento] = useState<LancamentoFinanceiroInterface | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<NotaFiscalInterface | null>(null); 
  
  const [lancamentoToDeleteId, setLancamentoToDeleteId] = useState<number | null>(null);
  const [invoiceToDeleteId, setInvoiceToDeleteId] = useState<number | null>(null);

  // --- Listas de Apoio ---
  const [listasEntidades, setListasEntidades] = useState({
    clientesList: [] as ListaEntidade[],
    promotorasList: [] as ListaEntidade[],
    fornecedoresList: [] as ListaEntidade[],
    eventosList: [] as ListaEntidade[],
  });

  // ==================================================================================
  // FETCH DATA
  // ==================================================================================

  const fetchLancamentos = useCallback(async () => {
    setIsFluxoLoading(true);
    try {
      const filtrosAtivos: LancamentoFiltros = {};
      Object.entries(filtros).forEach(([key, value]) => {
        if (value) filtrosAtivos[key as keyof LancamentoFiltros] = value;
      });
      const data: LancamentosResponse = await getLancamentos(filtrosAtivos);
      setLancamentos(data.lancamentos);
      setSomas(data.somas);
    } catch (err) {
      toast.error('Erro de conexão', { description: 'Não foi possível carregar os lançamentos.' });
    } finally {
      setIsFluxoLoading(false);
    }
  }, [filtros]);

  const fetchNotasFiscais = useCallback(async () => {
    setIsNotasLoading(true);
    try {
      const data = await NotaFiscalService.getAll({ numero: invoiceSearch });
      setInvoices(data);
    } catch (err) {
      toast.error('Erro ao buscar notas', { description: 'Falha ao carregar notas fiscais.' });
    } finally {
      setIsNotasLoading(false);
    }
  }, [invoiceSearch]);

  const fetchEntidadesParaModal = async () => {
    try {
      const [clientesData, promotorasData, fornecedoresData, eventosData] = await Promise.all([
        getClientesList(), getPromotorasList(), getFornecedoresList(), getEventosList(),
      ]);
      setListasEntidades({
        clientesList: clientesData.map(c => ({ id: c.id, nome: c.nome_fantasia })),
        promotorasList: promotorasData,
        fornecedoresList: fornecedoresData,
        eventosList: eventosData.map(e => ({ id: e.id, nome: `${e.cliente.nome_fantasia} - ${e.tipo_evento?.nome}` })),
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchLancamentos(); }, [fetchLancamentos]);
  useEffect(() => { 
    if (activeTab === 'notas') fetchNotasFiscais(); 
  }, [activeTab, fetchNotasFiscais]);
  useEffect(() => { fetchEntidadesParaModal(); }, []);

  // ==================================================================================
  // MEMOS
  // ==================================================================================

  const expenseChartData = useMemo<ExpenseData[]>(() => {
    const expenses = lancamentos.filter(l => l.tipo === LancamentoTipoEnum.Pagar);
    const totals: Record<string, number> = {};
    expenses.forEach(l => {
        const catName = l.categoria_financeira?.nome || 'Sem Categoria';
        totals[catName] = (totals[catName] || 0) + Number(l.valor);
    });
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];
    return Object.entries(totals)
      .map(([name, value], index) => ({ name, value, color: colors[index % colors.length] }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [lancamentos]);

  // ==================================================================================
  // HANDLERS
  // ==================================================================================

  const handleOpenEditModal = async (id: number) => {
    try {
      const data = await getLancamentoById(id);
      setEditingLancamento(data);
      setIsModalOpen(true);
    } catch (error) {
      toast.error('Erro', { description: 'Não foi possível carregar o lançamento.' });
    }
  };

  const handleConfirmDeleteLancamento = async () => {
    if (!lancamentoToDeleteId) return;
    try {
      await deleteLancamento(lancamentoToDeleteId);
      toast.success('Excluído', { description: 'Registro removido.' });
      fetchLancamentos();
    } catch (err) {
      toast.error('Erro', { description: 'Falha ao excluir.' });
    } finally {
      setIsConfirmModalOpen(false);
      setLancamentoToDeleteId(null);
    }
  };

  const handleUpdateStatus = async (id: number, status: LancamentoStatusEnum) => {
    try {
      await updateLancamento(id, { status });
      toast.success('Atualizado', { description: `Status alterado para ${status}.` });
      fetchLancamentos();
    } catch (err) {
      toast.error('Erro', { description: 'Falha ao atualizar status.' });
    }
  };

  // --- Handlers Notas Fiscais ---
  const handleSaveInvoice = async (data: NotaFiscalFormData, id?: number) => {
    setIsNotasLoading(true);
    try {
      if (id) {
        await NotaFiscalService.update(id, data);
        toast.success('Nota Atualizada', { description: `Nota ${data.numero} salva com sucesso.` });
      } else {
        await NotaFiscalService.create(data);
        toast.success('Nota Emitida', { description: 'Nota fiscal registrada no sistema.' });
      }
      fetchNotasFiscais();
      setIsInvoiceModalOpen(false);
      setEditingInvoice(null);
    } catch (error) {
      toast.error("Erro ao salvar", { description: "Verifique os dados e tente novamente." });
    } finally {
      setIsNotasLoading(false);
    }
  };

  const handleEditInvoice = (invoice: NotaFiscalInterface) => {
    setEditingInvoice(invoice);
    setIsInvoiceModalOpen(true);
  };

  const handleDeleteInvoiceTrigger = (id: number) => {
    setInvoiceToDeleteId(id);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmDeleteInvoice = async () => {
    if (!invoiceToDeleteId) return;
    try {
      await NotaFiscalService.delete(invoiceToDeleteId);
      toast.success("Nota excluída.");
      fetchNotasFiscais();
    } catch (error) {
      toast.error("Erro ao excluir.");
    } finally {
      setIsConfirmModalOpen(false);
      setInvoiceToDeleteId(null);
    }
  };

  return (
    <div className="w-full p-4 md:p-6 space-y-6 md:space-y-8 pb-24 animate-in fade-in duration-500">
      <title>Financeiro</title>
      
      {/* HEADER GLOBAL */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800 tracking-tight">Financeiro</h2>
          <p className="text-slate-500 mt-1 text-sm md:text-base">Gestão de fluxo de caixa e fiscal.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full md:w-auto">
            <div className="flex bg-slate-100 p-1 rounded-xl w-full md:w-auto overflow-x-auto">
                <button 
                    onClick={() => setActiveTab('fluxo')}
                    className={`flex-1 md:flex-none flex justify-center items-center gap-2 px-3 md:px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'fluxo' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <LayoutDashboard size={16} /> <span className="hidden xs:inline">Fluxo</span>
                </button>
                <button 
                    onClick={() => setActiveTab('notas')}
                    className={`flex-1 md:flex-none flex justify-center items-center gap-2 px-3 md:px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${activeTab === 'notas' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <Receipt size={16} /> <span className="hidden xs:inline">Notas</span>
                </button>
            </div>

            {activeTab === 'fluxo' && (
                <>
                    <button 
                        onClick={fetchLancamentos}
                        className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200 hidden sm:block"
                        title="Atualizar dados"
                    >
                        <RefreshCw size={20} className={isFluxoLoading ? 'animate-spin' : ''} />
                    </button>
                    
                    <button 
                        onClick={() => { setEditingLancamento(null); setIsModalOpen(true); }}
                        className="flex-1 md:flex-none justify-center bg-[#e30613] hover:bg-[#e30613]/90 text-white px-5 py-2.5 md:py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all active:scale-95 whitespace-nowrap"
                    >
                        <Plus size={18} /> <span className="hidden sm:inline">Lançamento</span> <span className="sm:hidden">Novo</span>
                    </button>
                </>
            )}
             {activeTab === 'notas' && (
                 <button 
                    onClick={() => { setEditingInvoice(null); setIsInvoiceModalOpen(true); }}
                    className="flex-1 md:flex-none justify-center bg-[#e30613] hover:bg-[#e30613]/90 text-white px-5 py-2.5 md:py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all active:scale-95 whitespace-nowrap"
                >
                    <Plus size={18} /> <span className="hidden sm:inline">Emitir Nota</span> <span className="sm:hidden">Nova Nota</span>
                </button>
             )}
        </div>
      </div>

      {/* --- ABA FLUXO DE CAIXA --- */}
      {activeTab === 'fluxo' && (
        <div className="space-y-6 md:space-y-8 animate-in slide-in-from-bottom-2 fade-in duration-300">
            <div className="flex flex-col sm:flex-row justify-end gap-3">
                <div className="flex items-center bg-white border border-slate-200 rounded-xl p-2 shadow-sm w-full sm:w-auto">
                    <CalendarIcon size={16} className="ml-2 text-slate-400 shrink-0" />
                    <input 
                        type="date"
                        value={filtros.data_vencimento_inicio}
                        onChange={(e) => setFiltros(prev => ({ ...prev, data_vencimento_inicio: e.target.value }))}
                        className="border-none bg-transparent text-xs font-bold text-slate-600 focus:ring-0 cursor-pointer w-full sm:w-auto"
                    />
                    <span className="text-slate-300 mx-1">até</span>
                    <input 
                        type="date"
                        value={filtros.data_vencimento_fim}
                        onChange={(e) => setFiltros(prev => ({ ...prev, data_vencimento_fim: e.target.value }))}
                        className="border-none bg-transparent text-xs font-bold text-slate-600 focus:ring-0 cursor-pointer w-full sm:w-auto"
                    />
                </div>
            </div>

            {isFluxoLoading && lancamentos.length === 0 ? (
                <div className="h-[50vh] flex flex-col items-center justify-center text-slate-400 gap-4">
                  <Loader2 size={40} className="animate-spin text-indigo-600" />
                  <p className="font-medium">Carregando painel...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 md:gap-8">
                  <div className="space-y-6 md:space-y-8 min-w-0">
                      <FinancialStats 
                          totalReceber={somas.total_receber_pendente} 
                          totalPagar={somas.total_pagar_pendente} 
                      />
                      
                      <div className="relative">
                          <div className="flex items-center justify-between mb-4 px-1">
                              <h3 className="font-bold text-slate-800 text-lg">Movimentações</h3>
                              <button 
                                  onClick={() => setIsAllTransactionsOpen(true)}
                                  className="text-xs font-bold text-[#e30613] hover:bg-[#e30613]/10 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                              >
                                  Ver Tudo <ArrowUpRight size={14} />
                              </button>
                          </div>

                          <LancamentosList 
                              lancamentos={lancamentos}
                              onEdit={handleOpenEditModal}
                              onDelete={(id) => { setLancamentoToDeleteId(id); setIsConfirmModalOpen(true); }}
                              onUpdateStatus={handleUpdateStatus}
                          />
                      </div>
                  </div>

                  <div className="space-y-6 flex flex-col-reverse xl:flex-col">
                      <ExpenseChart data={expenseChartData} />
                      <div className="bg-indigo-900 p-6 md:p-8 rounded-[2rem] text-white shadow-xl relative overflow-hidden group">
                          <div className="relative z-10">
                              <h4 className="font-bold text-xl mb-2">Balanço do Período</h4>
                              <p className="text-indigo-200 text-sm mb-6 font-medium">Baseado nos filtros de data.</p>
                              <div className="text-3xl font-bold text-emerald-400 tracking-tight">
                              {(somas.total_receber_pendente - somas.total_pagar_pendente) > 0 ? '+' : ''}
                              {(somas.total_receber_pendente - somas.total_pagar_pendente).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </div>
                          </div>
                          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-colors"></div>
                      </div>
                  </div>
                </div>
            )}
        </div>
      )}

      {/* --- ABA NOTAS FISCAIS (Refatorada) --- */}
      {activeTab === 'notas' && (
          <InvoicesList 
            invoices={invoices}
            isLoading={isNotasLoading}
            searchTerm={invoiceSearch}
            onSearchChange={setInvoiceSearch}
            onEdit={handleEditInvoice}
            onDelete={handleDeleteInvoiceTrigger}
          />
      )}

      {/* --- MODAIS --- */}
      <LancamentosFormModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingLancamento(null); }}
        onSuccess={() => fetchLancamentos()}
        lancamentoToEdit={editingLancamento}
        {...listasEntidades}
      />

      <AllTransactionsModal 
        isOpen={isAllTransactionsOpen}
        onClose={() => setIsAllTransactionsOpen(false)}
        transactions={lancamentos}
        onEdit={handleOpenEditModal}
        onDelete={(id) => { setLancamentoToDeleteId(id); setIsConfirmModalOpen(true); }}
      />

      {/* ConfirmModal Dinâmico */}
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message={invoiceToDeleteId 
          ? "Tem certeza que deseja excluir permanentemente esta Nota Fiscal?" 
          : "Tem certeza que deseja excluir este registro financeiro?"
        }
        onConfirm={invoiceToDeleteId ? handleConfirmDeleteInvoice : handleConfirmDeleteLancamento}
        onCancel={() => { 
          setIsConfirmModalOpen(false); 
          setLancamentoToDeleteId(null); 
          setInvoiceToDeleteId(null); 
        }}
      />

      {isInvoiceModalOpen && (
        <InvoiceForm 
          invoice={editingInvoice}
          onClose={() => { setIsInvoiceModalOpen(false); setEditingInvoice(null); }}
          onSave={handleSaveInvoice}
          isLoading={isNotasLoading}
        />
      )}
    </div>
  );
};

export default LancamentosFinanceirosPage;