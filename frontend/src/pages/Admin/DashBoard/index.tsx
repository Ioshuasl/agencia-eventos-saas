import React, { useEffect, useState } from 'react';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import { getEscalaDoDia } from '@/api/Dashboard/DashboardService';
import { EscalaCard } from './components/EscalaCard';
import { EscalaTable } from './components/EscalaTable';
import { DetalheDiariaModal } from './components/DetalheDiariaModal';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import { RefreshCcw, Loader2, LayoutGrid, List, Calendar as CalendarIcon } from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';


type ViewMode = 'cards' | 'table';

export const DashboardPage: React.FC = () => {
    const [date, setDate] = useState<Date | undefined>(startOfDay(new Date()));
    const [escala, setEscala] = useState<EscalaDoDiaItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [viewMode, setViewMode] = useState<ViewMode>('table');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<EscalaDoDiaItem | null>(null);

    const fetchData = async (dateToFetch: Date) => {
        setLoading(true);
        try {
            const dateString = format(dateToFetch, 'yyyy-MM-dd');
            const data = await getEscalaDoDia(dateString);
            setEscala(data);
        } catch (error) {
            console.error(error);
            toast.error("Erro ao carregar escala.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (date) fetchData(date);
    }, [date]);

    const handleItemClick = (item: EscalaDoDiaItem) => {
        setSelectedItem(item);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setTimeout(() => setSelectedItem(null), 300);
    };

    const handleDateSelect = (newDate: Date | undefined) => {
        setDate(newDate ? startOfDay(newDate) : undefined);
    };

    return (
        <div className="p-4 space-y-8 max-w-[1600px] mx-auto bg-white min-h-screen">

            {/* Header */}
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

                {/* SIDEBAR: Navegação */}
                <div className="space-y-6">
                    <div className="border border-gray-100 rounded-2xl p-4 shadow-sm bg-white">
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 pl-2">Calendário</h2>
                        <Calendar
                            mode="single"
                            selected={date}
                            onSelect={handleDateSelect} // Lembre de usar o handler do passo 1
                            locale={ptBR}
                            className="p-0"
                            classNames={{
                                head_cell: "text-gray-400 font-medium text-[0.8rem] w-9",
                                cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-transparent",
                                day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-gray-50 rounded-full transition-colors",
                                day_selected: "!bg-[#e30613] !text-white hover:!bg-[#e30613] focus:!bg-[#e30613]",
                                selected: "!bg-[#e30613] !text-white",
                                day_today: "text-[#e30613] font-bold ring-1 ring-[#e30613] ring-inset",
                            }}
                        />
                    </div>

                    {/* Card Resumo Financeiro Minimalista */}
                    {date && escala.length > 0 && (
                        <div className="border border-gray-100 rounded-2xl p-6 shadow-sm bg-gray-50/50 relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1 h-full bg-[#e30613]" />
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total do Dia</p>
                            <div className="text-2xl font-bold text-gray-900">
                                {escala.reduce((acc, curr) => acc + parseFloat(curr.financeiro_estimado.total_dia), 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </div>
                            <p className="text-sm text-gray-500 mt-2 flex items-center gap-1">
                                <span className="font-bold text-gray-800">{escala.length}</span> promotoras ativas
                            </p>
                        </div>
                    )}
                </div>

                {/* CONTENT: Lista */}
                <div className="space-y-6">
                    {/* Toolbar */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-[#e30613]/10 flex items-center justify-center text-[#e30613]">
                                <CalendarIcon size={20} />
                            </div>
                            <h2 className="text-xl font-bold text-gray-800">Escala de Trabalho</h2>
                        </div>

                        <div className="flex items-center gap-3">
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
                            <Button variant="outline" size="icon" onClick={() => date && fetchData(date)} className="border-gray-200 text-gray-500 hover:text-[#e30613] hover:border-[#e30613]">
                                <RefreshCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                            </Button>
                        </div>
                    </div>

                    {/* Conteúdo */}
                    <div className="min-h-[400px]">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-300">
                                <Loader2 className="h-8 w-8 animate-spin mb-3 text-[#e30613]" />
                                <p className="text-sm font-medium">Carregando dados...</p>
                            </div>
                        ) : escala.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-80 rounded-2xl bg-gray-50 border border-dashed border-gray-200">
                                <div className="h-12 w-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                                    <CalendarIcon className="text-gray-300" />
                                </div>
                                <h3 className="text-gray-900 font-medium">Agenda Livre</h3>
                                <p className="text-gray-400 text-sm mt-1">Nenhum evento agendado para esta data.</p>
                            </div>
                        ) : (
                            viewMode === 'table' ? (
                                <EscalaTable items={escala} onRowClick={handleItemClick} />
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {escala.map((item, index) => (
                                        <EscalaCard
                                            key={`${item.promotora.id}-${index}`}
                                            item={item}
                                            onClick={() => handleItemClick(item)}
                                        />
                                    ))}
                                </div>
                            )
                        )}
                    </div>
                </div>
            </div>

            <DetalheDiariaModal isOpen={isModalOpen} onClose={handleCloseModal} data={selectedItem} />
        </div>
    );
};