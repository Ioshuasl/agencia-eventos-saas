'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { 
  Plus, Loader2, RefreshCw, Calendar as CalendarIcon, 
  ArrowUpRight, Search, FileText, Download,
  LayoutDashboard, Receipt, Pencil, Trash2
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

// --- NOTAS FISCAIS ---

// --- SERVIÇOS AUXILIARES (Para Lançamentos) ---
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
import type { NotaFiscalInterface } from '@/types/Financeiro/NotaFiscalInterface';
import NotaFiscalService from '@/api/Financeiro/NotaFiscalService';
import type { NotaFiscalFormData } from '@/schemas/NotaFiscalSchemas';
import { NotaFiscalStatusEnum } from '@/enum/NotaFiscalStatusEnum';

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

  // --- Filtros Fluxo (Mês Atual) ---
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

  // --- Listas de Apoio (Apenas para Lançamentos Financeiros) ---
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
      // O filtro de busca (invoiceSearch) é aplicado no front ou passado via query params
      // Aqui passamos como parâmetro caso o backend suporte filtro por numero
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

  // Efeitos de Inicialização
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

  // Filtro local de notas (Complementar ao backend)
  const filteredInvoices = useMemo(() => {
    if (!invoiceSearch) return invoices;
    const lowerSearch = invoiceSearch.toLowerCase();
    
    return invoices.filter(inv => {
      // Verifica campos básicos da nota
      const matchNota = inv.numero?.toLowerCase().includes(lowerSearch) ||
                        inv.modelo?.toLowerCase().includes(lowerSearch);
      
      // Verifica dados do evento associado (tratando possíveis nulos)
      const nomeCliente = inv.evento?.cliente?.nome_fantasia?.toLowerCase() || '';
      const codigoEvento = inv.evento?.codigo?.toLowerCase() || '';
      
      return matchNota || nomeCliente.includes(lowerSearch) || codigoEvento.includes(lowerSearch);
    });
  }, [invoices, invoiceSearch]);

  // ==================================================================================
  // HANDLERS
  // ==================================================================================

  // --- Handlers Lancamentos ---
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

  const handleDeleteInvoice = async (id: number) => {
    if(confirm("Tem certeza que deseja excluir este registro de nota?")) {
      try {
        await NotaFiscalService.delete(id);
        toast.success("Nota excluída.");
        fetchNotasFiscais();
      } catch (error) {
        toast.error("Erro ao excluir.");
      }
    }
  };

  return (
    <div className="w-full p-6 space-y-8 pb-20 animate-in fade-in duration-500">
      <title>Financeiro</title>
      
      {/* HEADER GLOBAL */}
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
                        <RefreshCw size={20} className={isFluxoLoading ? 'animate-spin' : ''} />
                    </button>
                    
                    <button 
                        onClick={() => { setEditingLancamento(null); setIsModalOpen(true); }}
                        className="bg-[#e30613] hover:bg-[#e30613]/90 text-white px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
                    >
                        <Plus size={18} /> Lançamento
                    </button>
                </>
            )}
             {activeTab === 'notas' && (
                 <button 
                    onClick={() => { setEditingInvoice(null); setIsInvoiceModalOpen(true); }}
                    className="bg-[#e30613] hover:bg-[#e30613]/90 text-white px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
                >
                    <Plus size={18} /> Emitir Nota
                </button>
             )}
        </div>
      </div>

      {/* --- ABA FLUXO DE CAIXA --- */}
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

            {isFluxoLoading && lancamentos.length === 0 ? (
                <div className="h-[50vh] flex flex-col items-center justify-center text-slate-400 gap-4">
                <Loader2 size={40} className="animate-spin text-indigo-600" />
                <p className="font-medium">Carregando painel financeiro...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-8">
                  {/* Coluna Esquerda */}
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
                                  className="text-xs font-bold text-[#e30613] hover:bg-[#e30613]/10 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                              >
                                  Ver Relatório Completo <ArrowUpRight size={14} />
                              </button>
                          </div>

                          <LancamentosList 
                              lancamentos={lancamentos.slice(0, 10)}
                              onEdit={handleOpenEditModal}
                              onDelete={(id) => { setLancamentoToDeleteId(id); setIsConfirmModalOpen(true); }}
                              onUpdateStatus={handleUpdateStatus}
                          />
                      </div>
                  </div>

                  {/* Coluna Direita */}
                  <div className="space-y-6">
                      <ExpenseChart data={expenseChartData} />
                      <div className="bg-indigo-900 p-8 rounded-[2rem] text-white shadow-xl relative overflow-hidden group">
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

      {/* --- ABA NOTAS FISCAIS --- */}
      {activeTab === 'notas' && (
          <div className="space-y-6 animate-in slide-in-from-right-2 fade-in duration-300">
              
              {/* Stats Rápidos */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><FileText size={24} /></div>
                      <div>
                          <p className="text-xs font-bold text-slate-400 uppercase">Emitidas</p>
                          <h4 className="text-xl font-bold text-slate-800">{invoices.length}</h4>
                      </div>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                      <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><ArrowUpRight size={24} /></div>
                      <div>
                          <p className="text-xs font-bold text-slate-400 uppercase">Total Faturado</p>
                          <h4 className="text-xl font-bold text-emerald-600">
                            {invoices.reduce((acc, curr) => acc + Number(curr.valor || 0), 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </h4>
                      </div>
                  </div>
              </div>

              {/* Lista */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
                      <div>
                        <h3 className="font-bold text-slate-800 text-lg">Notas Fiscais</h3>
                        <p className="text-sm text-slate-500">Gestão de documentos fiscais.</p>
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
                              {isNotasLoading ? (
                                <tr>
                                  <td colSpan={6} className="py-10 text-center text-slate-400">
                                    <div className="flex justify-center"><Loader2 className="animate-spin" /></div>
                                  </td>
                                </tr>
                              ) : filteredInvoices.length > 0 ? (
                                filteredInvoices.map((nota) => (
                                  <tr key={nota.id} className="hover:bg-slate-50/80 transition-colors group">
                                      <td className="px-8 py-4">
                                        <div className="flex flex-col">
                                          <span className="font-bold text-slate-700">{nota.numero || 'S/N'}</span>
                                          <span className="text-[10px] text-slate-400 uppercase">{nota.modelo} {nota.serie ? `- SÉRIE ${nota.serie}` : ''}</span>
                                        </div>
                                      </td>
                                      
                                      {/* 👇 COLUNA CORRIGIDA: Não usa mais 'nome', mas sim composição */}
                                      <td className="px-4 py-4 text-sm text-slate-600 font-medium">
                                        {nota.evento ? (
                                            <div className="flex flex-col">
                                                <span className="font-bold text-xs">{nota.evento.cliente?.nome_fantasia}</span>
                                                <span className="text-[10px] text-slate-400">
                                                    {nota.evento.tipo_evento?.nome} ({nota.evento.codigo || 'S/C'})
                                                </span>
                                            </div>
                                        ) : (
                                            '-'
                                        )}
                                      </td>

                                      <td className="px-4 py-4 text-sm text-slate-500">
                                          {nota.data_emissao ? new Date(nota.data_emissao).toLocaleDateString('pt-BR') : '-'}
                                      </td>
                                      <td className="px-4 py-4 text-center">
                                          <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase ${
                                              nota.status === NotaFiscalStatusEnum.Emitida ? 'bg-emerald-50 text-emerald-600' :
                                              nota.status === NotaFiscalStatusEnum.Cancelada ? 'bg-rose-50 text-rose-600' :
                                              'bg-amber-50 text-amber-600'
                                          }`}>
                                              {nota.status}
                                          </span>
                                      </td>
                                      <td className="px-4 py-4 text-right font-bold text-slate-700">
                                          {Number(nota.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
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
                                              {nota.url_arquivo && (
                                                <a href={nota.url_arquivo} target="_blank" rel="noreferrer" title="Baixar PDF/XML" className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
                                                    <Download size={16} />
                                                </a>
                                              )}
                                          </div>
                                      </td>
                                  </tr>
                                ))
                              ) : (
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

      {/* --- MODAIS DE LANÇAMENTO --- */}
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

      {/* --- MODAL DE NOTA FISCAL (Real) --- */}
      {isInvoiceModalOpen && (
        <InvoiceForm 
          invoice={editingInvoice}
          // REMOVIDO: events={formEvents} (Agora o modal busca internamente)
          onClose={() => { setIsInvoiceModalOpen(false); setEditingInvoice(null); }}
          onSave={handleSaveInvoice}
          isLoading={isNotasLoading}
        />
      )}
    </div>
  );
};

export default LancamentosFinanceirosPage;