import { useEffect, useState, useMemo } from 'react';
import { CalendarDays, AlertCircle, UserCheck, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { format, startOfDay, isSameDay } from 'date-fns';

// Serviços e Tipos
import { getEscalaDoDia, getFinanceiroFuturo } from '@/api/Dashboard/DashboardService';
import { type EscalaDoDiaItem, type LancamentoFuturoItem } from '@/types/Dashboard/DashboardInterface';
import { StatCard } from './components/DomainCards';
import { formatMoney } from '@/utils/helper';
import { EscalaSection } from './components/EscalaSection';
import { FinanceiroSection } from './components/FinanceiroSection';
import { CustomCalendar, CustomModal } from './components/BaseComponents';
import { DetalheDiariaModal } from './components/DetalheDiariaModal';

export const DashboardPage = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // --- STATE ---
  const [escala, setEscala] = useState<EscalaDoDiaItem[]>([]);
  const [financeiro, setFinanceiro] = useState<LancamentoFuturoItem[]>([]);
  
  // --- MODALS STATE ---
  const [modalOpen, setModalOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [selectedDiaria, setSelectedDiaria] = useState<EscalaDoDiaItem | null>(null);

  // --- DATA FETCHING ---
  useEffect(() => {
    const dataStr = format(selectedDate, 'yyyy-MM-dd');
    getEscalaDoDia(dataStr).then(setEscala).catch(console.error);
    getFinanceiroFuturo(dataStr).then(setFinanceiro).catch(console.error);
  }, [selectedDate]);

  // --- ORDENAÇÃO DA ESCALA (Lógica Nova) ---
  const sortedEscala = useMemo(() => {
    return [...escala].sort((a, b) => {
      // Função auxiliar para extrair "HH:mm" comparável
      const getTimeVal = (timeStr: string | null | undefined) => {
        if (!timeStr) return '23:59'; // Joga nulos para o final
        
        if (timeStr.includes('T')) {
          // Extrai hora local de data ISO
          const d = new Date(timeStr);
          const h = String(d.getHours()).padStart(2, '0');
          const m = String(d.getMinutes()).padStart(2, '0');
          return `${h}:${m}`;
        }
        // Assume formato "HH:mm:ss", pega "HH:mm"
        return timeStr.substring(0, 5);
      };

      const timeA = getTimeVal(a.escala_planejada.entrada_prevista);
      const timeB = getTimeVal(b.escala_planejada.entrada_prevista);

      // Compara strings ("09:00" vem antes de "10:00")
      return timeA.localeCompare(timeB);
    });
  }, [escala]);

  // --- BUSINESS LOGIC (Financeiro) ---
  const { atrasadosLista, hojeLista, qtdAtrasados, receitaTotal, despesaTotal } = useMemo(() => {
    const _atrasados: LancamentoFuturoItem[] = [];
    const _hoje: LancamentoFuturoItem[] = [];
    let _receita = 0;
    let _despesa = 0;
    const hojeData = startOfDay(new Date());

    financeiro.forEach(item => {
      const valor = Number(item.valor);
      const vencimento = item.vencimento ? new Date(item.vencimento) : null;
      const isAtrasado = item.is_atrasado || item.status === 'atrasado';
      const venceHoje = vencimento ? isSameDay(vencimento, hojeData) : false;

      if (isAtrasado) _atrasados.push(item);
      else if (venceHoje) _hoje.push(item);

      if (item.tipo === 'receber') _receita += valor;
      else if (item.tipo === 'pagar') _despesa += valor;
    });

    return { atrasadosLista: _atrasados, hojeLista: _hoje, qtdAtrasados: _atrasados.length, receitaTotal: _receita, despesaTotal: _despesa };
  }, [financeiro]);

  // --- HANDLERS ---
  const handleCardClick = (item: EscalaDoDiaItem) => {
    setSelectedDiaria(item);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-900 pb-20 md:pb-8">
      <title>Dashboard</title>
      <div className="w-full max-w-[1600px] mx-auto p-4 md:p-8">
        
        {/* Header Mobile */}
        <div className="md:hidden flex items-center justify-between mb-6">
          <h1 className="text-xl font-black text-slate-800">Dashboard</h1>
          <button onClick={() => setCalendarModalOpen(true)} className="p-2 bg-white border border-slate-100 rounded-xl shadow-sm">
            <CalendarDays size={20} className="text-blue-600" />
          </button>
        </div>

        {/* 1. Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={UserCheck} label="Staff Hoje" value={escala.length.toString()} subLabel="Alocados" color="bg-blue-600" />
          <StatCard icon={AlertCircle} label="Atrasados" value={qtdAtrasados.toString()} subLabel="Pendências" color="bg-rose-500" />
          <StatCard icon={ArrowUpRight} label="Receita Total" value={formatMoney(receitaTotal)} trend="Previsto" color="bg-emerald-500" />
          <StatCard icon={ArrowDownRight} label="Pagar Total" value={formatMoney(despesaTotal)} trend="Previsto" color="bg-amber-500" />
        </div>

        {/* 2. Main Layout Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          
          {/* Coluna Esquerda: Escala */}
          <div className="xl:col-span-4 space-y-6 order-2 xl:order-1">
            <EscalaSection 
              escala={sortedEscala} // <--- Passando a lista ORDENADA aqui
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onOpenCalendar={() => setCalendarModalOpen(true)}
              onCardClick={handleCardClick}
            />
          </div>

          {/* Coluna Direita: Financeiro */}
          <div className="xl:col-span-8 space-y-6 order-1 xl:order-2">
            <FinanceiroSection 
              atrasados={atrasadosLista} 
              hoje={hojeLista} 
            />
          </div>
        </div>
      </div>

      {/* --- MODAIS GLOBAIS --- */}
      
      <CustomModal isOpen={calendarModalOpen} onClose={() => setCalendarModalOpen(false)} className="max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="inline-flex p-3 bg-blue-50 text-blue-600 rounded-2xl mb-3"><CalendarDays size={28} /></div>
          <h3 className="text-xl font-black text-slate-800">Calendário</h3>
          <p className="text-sm text-slate-400">Selecione uma data para visualizar a escala</p>
        </div>
        <CustomCalendar 
          selectedDate={selectedDate} 
          onSelect={(d) => { setSelectedDate(d); setCalendarModalOpen(false); }} 
        />
        <button onClick={() => { setSelectedDate(new Date()); setCalendarModalOpen(false); }} className="w-full mt-6 py-3 rounded-xl bg-slate-50 text-blue-600 font-bold text-sm hover:bg-blue-50 transition-colors">
          Voltar para Hoje
        </button>
      </CustomModal>

      <DetalheDiariaModal 
        isOpen={modalOpen} 
        onClose={() => setModalOpen(false)} 
        data={selectedDiaria}
      />

    </div>
  );
};