import React, { useEffect, useState } from 'react';
import { type EscalaDoDiaItem, type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import { getEscalaDoDia, getFinanceiroFuturo, getFinanceiroDia } from '@/api/Dashboard/DashboardService';
import { EscalaCard } from './components/EscalaCard';
import { EscalaTable } from './components/EscalaTable';
import { FinanceiroTable } from './components/FinanceiroTable';
import { DetalheDiariaModal } from './components/DetalheDiariaModal';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { RefreshCcw, Loader2, LayoutGrid, List, Calendar as CalendarIcon, Wallet, TrendingUp, AlertCircle, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfDay, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getLancamentoById } from '@/api/Financeiro/lancamentoFinanceiroService';
import type { LancamentoFinanceiroInterface } from '@/types/Financeiro/LancamentoFinanceiroInterface';
import LancamentosFormModal from '../Financeiro/components/LancamentosFormModal';
import { getClientesList } from '@/api/Cliente/ClienteService';
import { getPromotorasList } from '@/api/Promotora/promotoraService';
import { getFornecedoresList } from '@/api/Fornecedor/FornecedorService';
import { getEventosList } from '@/api/Evento/eventoService';

type ListaEntidade = { id: number; nome: string; };

// Definição das 3 Abas
type TabMode = 'escala' | 'financeiro_previsao' | 'financeiro_hoje';
type ViewMode = 'cards' | 'table';

export const DashboardPage: React.FC = () => {
    // --- ESTADOS ---
    const [date, setDate] = useState<Date | undefined>(startOfDay(new Date()));

    // Dados da API
    const [escala, setEscala] = useState<EscalaDoDiaItem[]>([]);
    const [lancamentosDia, setLancamentosDia] = useState<LancamentoFuturoItem[]>([]);
    const [lancamentosFuturo, setLancamentosFuturo] = useState<LancamentoFuturoItem[]>([]);

    const [editingLancamento, setEditingLancamento] = useState<LancamentoFinanceiroInterface | null>(null);

    const [loading, setLoading] = useState<boolean>(false);

    // Controle de UI
    const [activeTab, setActiveTab] = useState<TabMode>('escala');
    const [viewMode, setViewMode] = useState<ViewMode>('table');

    // --- CORREÇÃO: Estados separados para os modais ---
    const [isEscalaModalOpen, setIsEscalaModalOpen] = useState(false);
    const [isFinanceiroModalOpen, setIsFinanceiroModalOpen] = useState(false);

    const [selectedItem, setSelectedItem] = useState<EscalaDoDiaItem | null>(null);

    const [listasEntidades, setListasEntidades] = useState({
        clientesList: [] as ListaEntidade[],
        promotorasList: [] as ListaEntidade[],
        fornecedoresList: [] as ListaEntidade[],
        eventosList: [] as ListaEntidade[],
    });

    const fetchEntidadesParaModal = async () => {
        try {
            const [
                clientesData,
                promotorasData,
                fornecedoresData,
                eventosData
            ] = await Promise.all([
                getClientesList(),
                getPromotorasList(),
                getFornecedoresList(),
                getEventosList(),
            ]);
            const clientes = clientesData.map(cliente => ({
                id: cliente.id,
                nome: cliente.nome_fantasia,
            }));
            const promotoras = promotorasData;
            const fornecedores = fornecedoresData;
            const eventos = eventosData.map(evento => ({
                id: evento.id,
                nome: `${evento.codigo || `ID ${evento.id}`} - ${evento.cliente.nome_fantasia}`,
            }));
            setListasEntidades({
                clientesList: clientes,
                promotorasList: promotoras,
                fornecedoresList: fornecedores,
                eventosList: eventos,
            });
        } catch (err) {
            console.error("Erro ao carregar listas de apoio:", err);
            toast.error("Erro ao carregar listas de apoio para o formulário.");
        }
    };

    // --- BUSCA DE DADOS ---
    const fetchData = async (dateToFetch: Date) => {
        setLoading(true);
        try {
            const dateString = format(dateToFetch, 'yyyy-MM-dd');

            // Carrega as 3 fontes de dados simultaneamente
            const [escalaData, financeiroDiaData, financeiroFuturoData] = await Promise.all([
                getEscalaDoDia(dateString),
                getFinanceiroDia(dateString),
                getFinanceiroFuturo(dateString)
            ]);

            setEscala(escalaData);
            setLancamentosDia(financeiroDiaData);
            setLancamentosFuturo(financeiroFuturoData);

        } catch (error) {
            console.error(error);
            toast.error("Erro ao carregar dados do dashboard.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (date) fetchData(date);
    }, [date]);

    // --- NOTIFICAÇÃO DO SONNER ---
    useEffect(() => {
        const isHoje = date && isSameDay(date, new Date());

        if (!loading && isHoje && lancamentosDia.length > 0) {
            const timer = setTimeout(() => {
                toast(`Você possui ${lancamentosDia.length} de contas a vencer hoje`, {
                    description: "Não esqueça de verificar o financeiro do dia.",
                    action: {
                        label: "Olhar",
                        onClick: () => setActiveTab('financeiro_hoje'),
                    },
                    duration: 2000,
                    id: 'alerta-contas-hoje',
                    icon: <AlertCircle className="text-amber-500" size={20} />
                });
            }, 500);

            return () => clearTimeout(timer);
        }
    }, [lancamentosDia, loading, date]);

    useEffect(() => {
        fetchEntidadesParaModal();
    }, []);


    // --- HANDLERS (ESCALA) ---
    const handleItemClick = (item: EscalaDoDiaItem) => {
        setSelectedItem(item);
        setIsEscalaModalOpen(true); // Abre apenas o modal de escala
    };

    const handleCloseEscalaModal = () => {
        setIsEscalaModalOpen(false);
        setTimeout(() => setSelectedItem(null), 300);
    };

    // --- HANDLERS (FINANCEIRO) ---
    const handleOpenEditFinanceiroModal = async (id: number) => {
        try {
            const data = await getLancamentoById(id) as LancamentoFinanceiroInterface;
            setEditingLancamento(data);
            setIsFinanceiroModalOpen(true); // Abre apenas o modal financeiro
        } catch (error) {
            toast.error('Erro ao carregar os detalhes do fornecedor.');
        }
    }

    const handleCloseFinanceiroModal = () => {
        setIsFinanceiroModalOpen(false);
        setEditingLancamento(null);
    };

    const handleSuccessFinanceiro = () => {
        if (date) fetchData(date);
        // O modal financeiro pode fechar automaticamente aqui se desejar, ou manter aberto
        // handleCloseFinanceiroModal(); 
    };

    const handleDateSelect = (newDate: Date | undefined) => {
        setDate(newDate ? startOfDay(newDate) : undefined);
    };

    // Função auxiliar para somar valores financeiros
    const calcularTotal = (items: LancamentoFuturoItem[], tipo: 'receber' | 'pagar') => {
        return items
            .filter(l => l.tipo === tipo)
            .reduce((acc, curr) => acc + parseFloat(curr.valor), 0);
    };

    // Função auxiliar para contar itens
    const contarItens = (items: LancamentoFuturoItem[], tipo: 'receber' | 'pagar') => {
        return items.filter(l => l.tipo === tipo).length;
    };

    // --- RENDER ---
    return (
        <div className="p-4 space-y-8 max-w-[1600px] mx-auto bg-white min-h-screen">

            <title>Dashboard</title>

            {/* HEADER */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-gray-100 pb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
                    <p className="text-gray-500 mt-2 text-sm font-medium">
                        Visão geral da operação em <span className="text-[#e30613]">{date ? format(date, "d 'de' MMMM", { locale: ptBR }) : '...'}</span>
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-gray-50 text-gray-600 font-normal py-1.5 px-3">
                        Hoje: {format(new Date(), "dd/MM/yyyy")}
                    </Badge>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-10 items-start">

                {/* SIDEBAR ESQUERDA (Calendário + Resumos) */}
                <div className="space-y-6">
                    {/* Calendário */}
                    <div className="border border-gray-100 rounded-2xl p-4 shadow-sm bg-white">
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">Calendário</h2>
                        <Calendar
                            mode="single"
                            selected={date}
                            onSelect={handleDateSelect}
                            locale={ptBR}
                            captionLayout="dropdown"  // Ativa o modo de seleção
                            fromYear={2020}           // Define o ano inicial da lista
                            toYear={2030}             // Define o ano final da lista
                            className="p-0"
                            classNames={{
                                head_cell: "text-gray-400 font-medium text-[0.8rem] w-9",
                                cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-transparent",
                                day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-gray-50 rounded-full transition-colors",
                                day_selected: "!bg-[#e30613] !text-white hover:!bg-[#e30613] focus:!bg-[#e30613]",
                                selected: "!bg-[#e30613] !text-white",
                                today: "text-[#e30613] bg-red-100 font-bold",
                                // Ajuste para centralizar os seletores caso necessário
                                caption_dropdowns: "flex justify-center gap-1",
                            }}
                        />
                    </div>

                    {/* Cards de Resumo Inteligentes */}
                    {date && (
                        <div className="space-y-4 animate-in fade-in duration-500">

                            {/* Card: Escala */}
                            {activeTab === 'escala' && (
                                <div className="border border-gray-100 rounded-2xl p-6 shadow-sm bg-gray-50/50 relative overflow-hidden">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-[#e30613]" />
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Custo Operacional</p>
                                    <div className="text-2xl font-bold text-gray-900">
                                        {escala
                                            .reduce((acc, curr) => acc + parseFloat(curr.financeiro_estimado.total_dia), 0)
                                            .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                                        }
                                    </div>
                                    <p className="text-sm text-gray-500 mt-2 flex items-center gap-1">
                                        <span className="font-bold text-gray-800">{escala.length}</span> promotoras
                                    </p>
                                </div>
                            )}

                            {/* Card: Previsão Financeira */}
                            {activeTab === 'financeiro_previsao' && (
                                <>
                                    <div className="border border-gray-100 rounded-2xl p-6 shadow-sm bg-white relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total a Receber (Futuro)</p>
                                        <div className="text-2xl font-bold text-indigo-600">
                                            {calcularTotal(lancamentosFuturo, 'receber').toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                            <FileText size={12} /> {contarItens(lancamentosFuturo, 'receber')} lançamentos
                                        </p>
                                    </div>
                                    <div className="border border-gray-100 rounded-2xl p-6 shadow-sm bg-white relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-red-400" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total a Pagar (Futuro)</p>
                                        <div className="text-2xl font-bold text-red-500">
                                            {calcularTotal(lancamentosFuturo, 'pagar').toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                            <FileText size={12} /> {contarItens(lancamentosFuturo, 'pagar')} lançamentos
                                        </p>
                                    </div>
                                </>
                            )}

                            {/* Card: Contas de Hoje */}
                            {activeTab === 'financeiro_hoje' && (
                                <>
                                    <div className="border border-gray-100 rounded-2xl p-6 shadow-sm bg-white relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Recebimentos Hoje</p>
                                        <div className="text-2xl font-bold text-emerald-600">
                                            {calcularTotal(lancamentosDia, 'receber').toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                            <FileText size={12} /> {contarItens(lancamentosDia, 'receber')} conta(s)
                                        </p>
                                    </div>
                                    <div className="border border-gray-100 rounded-2xl p-6 shadow-sm bg-white relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-red-600" />
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Pagamentos Hoje</p>
                                        <div className="text-2xl font-bold text-red-600">
                                            {calcularTotal(lancamentosDia, 'pagar').toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                            <FileText size={12} /> {contarItens(lancamentosDia, 'pagar')} conta(s)
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* ÁREA DE CONTEÚDO PRINCIPAL */}
                <div className="space-y-6">

                    {/* Toolbar de Navegação (3 Abas) */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex p-1 bg-gray-100 rounded-lg overflow-x-auto max-w-full">
                            {/* Botões das abas (MANTIDOS IGUAIS) */}
                            <button
                                onClick={() => setActiveTab('escala')}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${activeTab === 'escala'
                                    ? 'bg-white text-[#e30613] shadow-sm'
                                    : 'text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                <CalendarIcon size={16} />
                                Escala Operacional
                            </button>

                            <button
                                onClick={() => setActiveTab('financeiro_previsao')}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${activeTab === 'financeiro_previsao'
                                    ? 'bg-white text-[#e30613] shadow-sm'
                                    : 'text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                <TrendingUp size={16} />
                                Previsão Financeira
                            </button>

                            <button
                                onClick={() => setActiveTab('financeiro_hoje')}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap ${activeTab === 'financeiro_hoje'
                                    ? 'bg-white text-[#e30613] shadow-sm'
                                    : 'text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                <Wallet size={16} />
                                Contas a vencer hoje
                                {lancamentosDia.length > 0 && (
                                    <span className={`ml-1.5 flex items-center justify-center text-[10px] font-bold h-5 min-w-[20px] px-1 rounded-full ${activeTab === 'financeiro_hoje'
                                        ? 'bg-[#e30613] text-white'
                                        : 'bg-red-100 text-[#e30613]'
                                        }`}>
                                        {lancamentosDia.length}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* Controles da Direita */}
                        <div className="flex items-center gap-3">
                            {activeTab === 'escala' && (
                                <div className="bg-gray-100 p-1 rounded-lg flex items-center">
                                    <button
                                        onClick={() => setViewMode('table')}
                                        className={`p-2 rounded-md transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-[#e30613]' : 'text-gray-400 hover:text-gray-600'}`}
                                    >
                                        <List size={18} />
                                    </button>
                                    <button
                                        onClick={() => setViewMode('cards')}
                                        className={`p-2 rounded-md transition-all ${viewMode === 'cards' ? 'bg-white shadow-sm text-[#e30613]' : 'text-gray-400 hover:text-gray-600'}`}
                                    >
                                        <LayoutGrid size={18} />
                                    </button>
                                </div>
                            )}

                            <Button
                                variant="outline"
                                size="icon"
                                onClick={() => date && fetchData(date)}
                                className="border-gray-200 text-gray-500 hover:text-[#e30613] hover:border-[#e30613]"
                            >
                                <RefreshCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                            </Button>
                        </div>
                    </div>

                    {/* CONTEÚDO DINÂMICO */}
                    <div className="min-h-[400px]">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <Loader2 className="h-8 w-8 animate-spin mb-3 text-[#e30613]" />
                                <p className="text-sm font-medium">Sincronizando dados...</p>
                            </div>
                        ) : (
                            <>
                                {/* CONTEÚDO 1: ESCALA */}
                                {activeTab === 'escala' && (
                                    escala.length === 0 ? (
                                        <EmptyState icon={CalendarIcon} title="Agenda Livre" desc="Nenhum evento agendado para esta data." />
                                    ) : (
                                        viewMode === 'table' ? (
                                            <EscalaTable items={escala} onRowClick={handleItemClick} />
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                                {escala.map((item, index) => (
                                                    <EscalaCard key={`${item.promotora.id}-${index}`} item={item} onClick={() => handleItemClick(item)} />
                                                ))}
                                            </div>
                                        )
                                    )
                                )}

                                {/* CONTEÚDO 2: PREVISÃO FINANCEIRA (FUTURO) */}
                                {activeTab === 'financeiro_previsao' && (
                                    lancamentosFuturo.length === 0 ? (
                                        <EmptyState icon={TrendingUp} title="Sem previsão futura" desc="Não há lançamentos previstos a partir desta data." />
                                    ) : (
                                        <FinanceiroTable items={lancamentosFuturo} onEdit={handleOpenEditFinanceiroModal} />
                                    )
                                )}

                                {/* CONTEÚDO 3: CONTAS DO DIA */}
                                {activeTab === 'financeiro_hoje' && (
                                    lancamentosDia.length === 0 ? (
                                        <EmptyState icon={AlertCircle} title="Dia sem contas" desc="Nada a pagar ou receber na data de hoje." />
                                    ) : (
                                        <FinanceiroTable items={lancamentosDia} onEdit={handleOpenEditFinanceiroModal} />
                                    )
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* MODAL DETALHES DA ESCALA */}
            {/* Agora usa isEscalaModalOpen */}
            <DetalheDiariaModal
                isOpen={isEscalaModalOpen}
                onClose={handleCloseEscalaModal}
                data={selectedItem}
            />

            {/* MODAL FINANCEIRO */}
            {/* Agora usa isFinanceiroModalOpen */}
            <LancamentosFormModal
                isOpen={isFinanceiroModalOpen}
                onClose={handleCloseFinanceiroModal}
                onSuccess={handleSuccessFinanceiro}
                lancamentoToEdit={editingLancamento}
                {...listasEntidades}
            />
        </div>
    );
};

// Componente simples para estado vazio
const EmptyState = ({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) => (
    <div className="flex flex-col items-center justify-center h-80 rounded-2xl bg-gray-50 border border-dashed border-gray-200">
        <div className="h-12 w-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
            <Icon className="text-gray-300" />
        </div>
        <h3 className="text-gray-900 font-medium">{title}</h3>
        <p className="text-gray-400 text-sm mt-1">{desc}</p>
    </div>
);