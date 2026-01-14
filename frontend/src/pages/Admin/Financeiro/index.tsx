'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { 
  Plus, Loader2, RefreshCw, Calendar as CalendarIcon, 
  ArrowUpRight, Search, FileText, Download,
  LayoutDashboard, Receipt, Pencil, Trash2
} from 'lucide-react';

import { type LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import {
  getLancamentos,
  getLancamentoById,
  deleteLancamento,
  updateLancamento,
  type LancamentosResponse,
  type LancamentoFiltros
} from '@/api/Financeiro/lancamentoFinanceiroService';

// Serviços de Apoio
import { getClientesList } from '@/api/Cliente/ClienteService';
import { getPromotorasList } from '@/api/Promotora/promotoraService';
import { getFornecedoresList } from '@/api/Fornecedor/FornecedorService';
import { getEventosList } from '@/api/Evento/eventoService';

// Enums
import { LancamentoTipoEnum } from '@/enum/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '@/enum/LancamentoStatusEnum';

// Componentes
import LancamentosList from './components/LancamentosList';
import LancamentosFormModal from './components/LancamentosFormModal';
import { FinancialStats } from './components/FinancialStats';
import { ExpenseChart, type ExpenseData } from './components/ExpenseChart';
import { AllTransactionsModal } from './components/AllTransactionsModal';
import { InvoiceForm } from './components/InvoiceForm'; 
import ConfirmModal from '@/components/ui/ConfirmModal';

type ListaEntidade = { id: number; nome: string; };

// --- MOCK DATA INICIAL PARA NOTAS FISCAIS ---
const INITIAL_MOCK_INVOICES = [
  { id: '1', number: '2024/001', series: '1', eventTitle: 'Workshop Tech 2024', eventId: '10', issueDate: '2024-01-10', valor: 15000.00, status: 'Emitida', type: 'NFSE' },
  { id: '2', number: '2024/002', series: '1', eventTitle: 'Casamento Silva & Souza', eventId: '12', issueDate: '2024-01-12', valor: 4500.50, status: 'Emitida', type: 'NFSE' },
  { id: '3', number: '2024/003', series: '1', eventTitle: 'Festa Corporativa XP', eventId: '15', issueDate: '2024-01-15', valor: 1200.00, status: 'Cancelada', type: 'NFSE' },
  { id: '4', number: '2024/004', series: '1', eventTitle: 'Show Festival Verão', eventId: '20', issueDate: '2024-01-18', valor: 22800.00, status: 'Pendente', type: 'NFE' },
] as any[]; // Type cast simples para o mock

const formatDateToInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const LancamentosFinanceirosPage = () => {
  // --- Estados de Navegação ---
  const [activeTab, setActiveTab] = useState<'fluxo' | 'notas'>('fluxo');
  
  // --- Estados de Dados (Fluxo) ---
  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiroInterface[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [somas, setSomas] = useState({
    total_receber_pendente: 0,
    total_pagar_pendente: 0,
  });

  // --- Estados de Dados (Notas Fiscais) ---
  const [invoices, setInvoices] = useState(INITIAL_MOCK_INVOICES);
  const [invoiceSearch, setInvoiceSearch] = useState('');

  // --- Filtros (Mês Atual) ---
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
  const [editingInvoice, setEditingInvoice] = useState<any | null>(null); 
  const [lancamentoToDeleteId, setLancamentoToDeleteId] = useState<number | null>(null);

  // --- Listas de Apoio ---
  const [listasEntidades, setListasEntidades] = useState({
    clientesList: [] as ListaEntidade[],
    promotorasList: [] as ListaEntidade[],
    fornecedoresList: [] as ListaEntidade[],
    eventosList: [] as ListaEntidade[],
  });

  // --- Fetch Data ---
  const fetchLancamentos = useCallback(async () => {
    setIsLoading(true);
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
      setIsLoading(false);
    }
  }, [filtros]);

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
  useEffect(() => { fetchEntidadesParaModal(); }, []);

  // --- Helpers e Memos ---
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

  const formEvents = useMemo(() => {
    return listasEntidades.eventosList.map(e => ({
      id: e.id.toString(),
      title: e.nome,
      code: `EVT-${e.id}`
    }));
  }, [listasEntidades.eventosList]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => 
      inv.number.toLowerCase().includes(invoiceSearch.toLowerCase()) ||
      inv.eventTitle.toLowerCase().includes(invoiceSearch.toLowerCase())
    );
  }, [invoices, invoiceSearch]);

  // --- Handlers ---
  const handleOpenEditModal = async (id: number) => {
    try {
      const data = await getLancamentoById(id);
      setEditingLancamento(data);
      setIsModalOpen(true);
    } catch (error) {
      toast.error('Erro', { description: 'Não foi possível carregar o lançamento.' });
    }
  };

  const handleDelete = async () => {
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

  const handleSaveInvoice = (eventId: string, invoiceData: any) => {
    const event = formEvents.find(e => e.id === eventId);
    const eventTitle = event?.title || 'Evento Desconhecido';
    
    if (editingInvoice) {
      setInvoices(prev => prev.map(inv => inv.id === invoiceData.id ? { ...invoiceData, eventId, eventTitle } : inv));
      toast.success('Nota Atualizada', { description: `Nota ${invoiceData.number} salva com sucesso.` });
    } else {
      setInvoices(prev => [{ ...invoiceData, eventId, eventTitle }, ...prev]);
      toast.success('Nota Emitida', { description: 'Nota fiscal registrada no sistema.' });
    }
    setIsInvoiceModalOpen(false);
    setEditingInvoice(null);
  };

  const handleEditInvoice = (invoice: any) => {
    setEditingInvoice(invoice);
    setIsInvoiceModalOpen(true);
  };

  const handleDeleteInvoice = (id: string) => {
    if(confirm("Tem certeza que deseja excluir este registro de nota?")) {
      setInvoices(prev => prev.filter(i => i.id !== id));
      toast.success("Nota excluída.");
    }
  };

  return (
    // 👇 AQUI ESTAVA O PROBLEMA: Mudamos de 'container max-w-7xl' para 'w-full'
    <div className="w-full p-6 space-y-8 pb-20 animate-in fade-in duration-500">
      
      {/* 1. Header Global */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Financeiro</h2>
          <p className="text-slate-500 mt-1">Gestão completa de fluxo de caixa e documentos fiscais.</p>
        </div>
        
        <div className="flex items-center gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl">
                <button 
                    onClick={() => setActiveTab('fluxo')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'fluxo' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <LayoutDashboard size={16} /> Fluxo de Caixa
                </button>
                <button 
                    onClick={() => setActiveTab('notas')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'notas' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <Receipt size={16} /> Notas Fiscais
                </button>
            </div>

            {activeTab === 'fluxo' && (
                <>
                    <button 
                        onClick={fetchLancamentos}
                        className="p-3 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-200"
                        title="Atualizar dados"
                    >
                        <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                    </button>
                    
                    <button 
                        onClick={() => { setEditingLancamento(null); setIsModalOpen(true); }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
                    >
                        <Plus size={18} /> Lançamento
                    </button>
                </>
            )}
             {activeTab === 'notas' && (
                 <button 
                    onClick={() => { setEditingInvoice(null); setIsInvoiceModalOpen(true); }}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-slate-500/20 transition-all active:scale-95"
                >
                    <Plus size={18} /> Emitir Nota
                </button>
             )}
        </div>
      </div>

      {/* CONTEÚDO DA ABA: FLUXO DE CAIXA */}
      {activeTab === 'fluxo' && (
        <div className="space-y-8 animate-in slide-in-from-bottom-2 fade-in duration-300">
            {/* Filtros Rápidos */}
            <div className="flex justify-end">
                <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
                    <CalendarIcon size={14} className="ml-2 text-slate-400" />
                    <input 
                        type="date"
                        value={filtros.data_vencimento_inicio}
                        onChange={(e) => setFiltros(prev => ({ ...prev, data_vencimento_inicio: e.target.value }))}
                        className="border-none bg-transparent text-xs font-bold text-slate-600 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-slate-300 mx-1">até</span>
                    <input 
                        type="date"
                        value={filtros.data_vencimento_fim}
                        onChange={(e) => setFiltros(prev => ({ ...prev, data_vencimento_fim: e.target.value }))}
                        className="border-none bg-transparent text-xs font-bold text-slate-600 focus:ring-0 cursor-pointer"
                    />
                </div>
            </div>

            {isLoading && lancamentos.length === 0 ? (
                <div className="h-[50vh] flex flex-col items-center justify-center text-slate-400 gap-4">
                <Loader2 size={40} className="animate-spin text-indigo-600" />
                <p className="font-medium">Carregando painel financeiro...</p>
                </div>
            ) : (
                // Alterei o grid aqui para aproveitar melhor telas largas
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8">
                
                {/* Coluna Esquerda: Stats + Lista */}
                <div className="space-y-8 min-w-0">
                    <FinancialStats 
                        totalReceber={somas.total_receber_pendente} 
                        totalPagar={somas.total_pagar_pendente} 
                    />
                    
                    <div className="relative">
                        <div className="flex items-center justify-between mb-4 px-2">
                            <h3 className="font-bold text-slate-800 text-lg">Últimas Movimentações</h3>
                            <button 
                                onClick={() => setIsAllTransactionsOpen(true)}
                                className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                            >
                                Ver Relatório Completo <ArrowUpRight size={14} />
                            </button>
                        </div>

                        <LancamentosList 
                            lancamentos={lancamentos.slice(0, 10)} // Mostra mais itens já que a tela é maior
                            onEdit={handleOpenEditModal}
                            onDelete={(id) => { setLancamentoToDeleteId(id); setIsConfirmModalOpen(true); }}
                            onUpdateStatus={handleUpdateStatus}
                        />
                    </div>
                </div>

                {/* Coluna Direita: Gráficos (Fixa em 400px no XL, abaixo no mobile) */}
                <div className="space-y-6">
                    <ExpenseChart data={expenseChartData} />
                    
                    <div className="bg-indigo-900 p-8 rounded-[2rem] text-white shadow-xl relative overflow-hidden group">
                        <div className="relative z-10">
                            <h4 className="font-bold text-xl mb-2">Balanço do Período</h4>
                            <p className="text-indigo-200 text-sm mb-6 font-medium">
                            Baseado nos filtros de data selecionados.
                            </p>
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

      {/* CONTEÚDO DA ABA: NOTAS FISCAIS */}
      {activeTab === 'notas' && (
          <div className="space-y-6 animate-in slide-in-from-right-2 fade-in duration-300">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                          <FileText size={24} />
                      </div>
                      <div>
                          <p className="text-xs font-bold text-slate-400 uppercase">Emitidas</p>
                          <h4 className="text-xl font-bold text-slate-800">{invoices.length}</h4>
                      </div>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                          <ArrowUpRight size={24} />
                      </div>
                      <div>
                          <p className="text-xs font-bold text-slate-400 uppercase">Total Faturado</p>
                          <h4 className="text-xl font-bold text-emerald-600">
                            {invoices.reduce((acc, curr) => acc + curr.valor, 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </h4>
                      </div>
                  </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                      <div>
                        <h3 className="font-bold text-slate-800 text-lg">Notas Fiscais de Serviço (NFS-e)</h3>
                        <p className="text-sm text-slate-500">Gestão de emissões fiscais por evento.</p>
                      </div>
                      <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                          <input 
                              type="text" 
                              value={invoiceSearch}
                              onChange={(e) => setInvoiceSearch(e.target.value)}
                              placeholder="Buscar nota ou evento..." 
                              className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-64"
                          />
                      </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                      <table className="w-full text-left">
                          <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              <tr>
                                  <th className="px-8 py-4">Número</th>
                                  <th className="px-4 py-4">Evento / Projeto</th>
                                  <th className="px-4 py-4">Emissão</th>
                                  <th className="px-4 py-4 text-center">Status</th>
                                  <th className="px-4 py-4 text-right">Valor</th>
                                  <th className="px-8 py-4 text-right">Ações</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                              {filteredInvoices.map((nota) => (
                                  <tr key={nota.id} className="hover:bg-slate-50/80 transition-colors group">
                                      <td className="px-8 py-4">
                                        <div className="flex flex-col">
                                          <span className="font-bold text-slate-700">{nota.numero}</span>
                                          <span className="text-[10px] text-slate-400 uppercase">{nota.type} - Série {nota.serie}</span>
                                        </div>
                                      </td>
                                      <td className="px-4 py-4 text-sm text-slate-600 font-medium">
                                        {nota.eventTitle}
                                      </td>
                                      <td className="px-4 py-4 text-sm text-slate-500">
                                          {new Date(nota.issueDate).toLocaleDateString('pt-BR')}
                                      </td>
                                      <td className="px-4 py-4 text-center">
                                          <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase ${
                                              nota.status === 'Emitida' ? 'bg-emerald-50 text-emerald-600' :
                                              nota.status === 'Cancelada' ? 'bg-rose-50 text-rose-600' :
                                              'bg-amber-50 text-amber-600'
                                          }`}>
                                              {nota.status}
                                          </span>
                                      </td>
                                      <td className="px-4 py-4 text-right font-bold text-slate-700">
                                          {nota.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                      </td>
                                      <td className="px-8 py-4 text-right">
                                          <div className="flex justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                              <button 
                                                onClick={() => handleEditInvoice(nota)}
                                                className="p-2 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors"
                                                title="Editar"
                                              >
                                                  <Pencil size={16} />
                                              </button>
                                              <button 
                                                onClick={() => handleDeleteInvoice(nota.id)}
                                                className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                                                title="Excluir"
                                              >
                                                  <Trash2 size={16} />
                                              </button>
                                              {nota.fileLink && (
                                                <a href={nota.fileLink} target="_blank" rel="noreferrer" title="Baixar PDF" className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
                                                    <Download size={16} />
                                                </a>
                                              )}
                                          </div>
                                      </td>
                                  </tr>
                              ))}
                              {filteredInvoices.length === 0 && (
                                <tr>
                                  <td colSpan={6} className="text-center py-10 text-slate-400 text-sm">
                                    Nenhuma nota fiscal encontrada.
                                  </td>
                                </tr>
                              )}
                          </tbody>
                      </table>
                  </div>
              </div>
          </div>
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

      <ConfirmModal
        isOpen={isConfirmModalOpen}
        message="Tem certeza que deseja excluir este registro financeiro?"
        onConfirm={handleDelete}
        onCancel={() => { setIsConfirmModalOpen(false); setLancamentoToDeleteId(null); }}
      />

      {isInvoiceModalOpen && (
        <InvoiceForm 
          invoice={editingInvoice}
          events={formEvents}
          onClose={() => { setIsInvoiceModalOpen(false); setEditingInvoice(null); }}
          onSave={handleSaveInvoice}
        />
      )}
    </div>
  );
};

export default LancamentosFinanceirosPage;