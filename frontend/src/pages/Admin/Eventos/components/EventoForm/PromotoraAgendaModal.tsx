import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Calendar, ChevronLeft, ChevronRight, 
  Trash2, ArrowRight, Copy, DollarSign, 
  Clock, CheckSquare, Repeat, CheckCircle2
} from 'lucide-react';
import { useWatch, type Control, type UseFormSetValue } from "react-hook-form";
import { format, addMonths, subMonths, getDaysInMonth, startOfMonth, getDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { cn } from "@/lib/utils";
import type { EventoFormData } from "@/schemas/EventoSchema";
import { MaskedInput } from "@/components/ui/MaskedInput";
import { Button } from '@/components/ui/Button';

interface DiariaItem {
  data_trabalho: string;
  cache_dia: number | null;
  horario_inicio_previsto: string;
  horario_fim_previsto: string;
  permite_intervalo: boolean;
  tempo_intervalo_minutos: number | null;
}

interface PromotoraAgendaModalProps {
  isOpen: boolean;
  onClose: () => void;
  control: Control<EventoFormData>;
  setValue: UseFormSetValue<EventoFormData>;
  parentIndex: number;
  promotoraName: string;
  promotoraPhoto?: string;
}

const PromotoraAgendaModal: React.FC<PromotoraAgendaModalProps> = ({ 
  isOpen, onClose, control, setValue, parentIndex, promotoraName, promotoraPhoto
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null); // Feedback visual de ação

  const initialDiarias = useWatch({
    control,
    name: `promotoras.${parentIndex}.diarias`
  }) || [];

  const [localDiarias, setLocalDiarias] = useState<DiariaItem[]>([]);

  useEffect(() => {
    if (isOpen) {
      setLocalDiarias(JSON.parse(JSON.stringify(initialDiarias)));
    }
  }, [isOpen, initialDiarias]);

  // Limpa feedback após 3 segundos
  useEffect(() => {
    if (feedbackMsg) {
      const timer = setTimeout(() => setFeedbackMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [feedbackMsg]);

  if (!isOpen) return null;

  // --- Actions ---

  const updateDiariaField = (index: number, field: keyof DiariaItem, value: any) => {
    setLocalDiarias(prev => {
      const newArr = [...prev];
      newArr[index] = { ...newArr[index], [field]: value };
      return newArr;
    });
  };

  const removeDiaria = (index: number) => {
    setLocalDiarias(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveToForm = () => {
    setValue(`promotoras.${parentIndex}.diarias`, localDiarias, { shouldDirty: true, shouldValidate: true });
    onClose();
  };

  // --- Lógica de Replicação Avançada ---

  // 1. Replicar para TODOS (Existente)
  const handleReplicateToAll = (indexSource: number) => {
    const source = localDiarias[indexSource];
    if (!source) return;

    setLocalDiarias(prev => prev.map((item, idx) => {
      if (idx === indexSource) return item;
      return {
        ...item,
        cache_dia: source.cache_dia,
        horario_inicio_previsto: source.horario_inicio_previsto,
        horario_fim_previsto: source.horario_fim_previsto,
        permite_intervalo: source.permite_intervalo,
        tempo_intervalo_minutos: source.tempo_intervalo_minutos
      };
    }));
    setFeedbackMsg(`Valores replicados para todos os ${localDiarias.length} dias!`);
  };

  // 2. Replicar por DIA DA SEMANA (Novo)
  const handleReplicateWeekday = (indexSource: number) => {
    const source = localDiarias[indexSource];
    if (!source) return;

    // Descobre qual o dia da semana do item de origem (0 = Domingo, 1 = Segunda...)
    const sourceDate = parseISO(source.data_trabalho);
    const sourceDayOfWeek = getDay(sourceDate);
    const weekDayName = format(sourceDate, 'EEEE', { locale: ptBR });

    let count = 0;

    setLocalDiarias(prev => prev.map((item, idx) => {
      if (idx === indexSource) return item; // Pula o próprio item

      const currentItemDate = parseISO(item.data_trabalho);
      const currentDayOfWeek = getDay(currentItemDate);

      // Se for o mesmo dia da semana, copia
      if (currentDayOfWeek === sourceDayOfWeek) {
        count++;
        return {
          ...item,
          cache_dia: source.cache_dia,
          horario_inicio_previsto: source.horario_inicio_previsto,
          horario_fim_previsto: source.horario_fim_previsto,
          permite_intervalo: source.permite_intervalo,
          tempo_intervalo_minutos: source.tempo_intervalo_minutos
        };
      }
      return item;
    }));

    setFeedbackMsg(`Aplicado para todas as ${weekDayName}s (${count} dias afetados)`);
  };

  // --- Totals Calculation ---
  const totalCache = useMemo(() => {
    return localDiarias.reduce((acc, item) => acc + (Number(item.cache_dia) || 0), 0);
  }, [localDiarias]);

  // --- Calendar Logic ---
  const daysInMonth = getDaysInMonth(currentDate);
  const firstDayOfWeek = getDay(startOfMonth(currentDate));
  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const toggleDate = (day: number) => {
    const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateStr = format(dateObj, 'yyyy-MM-dd');
    const existingIndex = localDiarias.findIndex(d => d.data_trabalho && d.data_trabalho.startsWith(dateStr));

    if (existingIndex >= 0) {
      removeDiaria(existingIndex);
    } else {
      const lastDiaria = localDiarias.length > 0 ? localDiarias[localDiarias.length - 1] : null;
      const newItem: DiariaItem = {
        data_trabalho: new Date(dateObj).toISOString(),
        cache_dia: lastDiaria?.cache_dia ?? null,
        horario_inicio_previsto: lastDiaria?.horario_inicio_previsto || '08:00',
        horario_fim_previsto: lastDiaria?.horario_fim_previsto || '18:00',
        permite_intervalo: lastDiaria?.permite_intervalo ?? true,
        tempo_intervalo_minutos: lastDiaria?.tempo_intervalo_minutos ?? 60,
      };
      setLocalDiarias(prev => [...prev, newItem]);
    }
  };

  const sortedDiariasMap = localDiarias.map((item, index) => {
     let dateObj: Date | null = null;
     try { dateObj = item.data_trabalho ? parseISO(item.data_trabalho) : null; } catch (e) { dateObj = null; }
     return { item, index, dateObj };
  }).sort((a, b) => {
     if (!a.dateObj) return 1;
     if (!b.dateObj) return -1;
     return a.dateObj.getTime() - b.dateObj.getTime();
  });

  return (
    <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      
      <div className="bg-white w-full max-w-7xl h-[100dvh] sm:h-[90vh] sm:rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
        
        {/* HEADER */}
        <div className="px-4 sm:px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between shrink-0 relative">
          
          {/* Feedback Flutuante (Toast style) */}
          {feedbackMsg && (
             <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg flex items-center gap-2 animate-in slide-in-from-top-2 fade-in">
                <CheckCircle2 size={14} className="text-green-400" />
                {feedbackMsg}
             </div>
          )}

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-red-50 border border-red-100 overflow-hidden flex items-center justify-center text-sm sm:text-lg font-bold uppercase text-[#e30613] shrink-0">
              {promotoraPhoto ? (
                <img src={promotoraPhoto} alt="" className="w-full h-full object-cover" />
              ) : (
                (promotoraName || '?').charAt(0)
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold leading-tight truncate max-w-[200px] sm:max-w-md text-gray-900">
                {promotoraName || 'Sem Nome'}
              </h3>
              
              <div className="flex items-center gap-3 mt-1">
                 <div className="flex items-center gap-1.5 bg-green-50 px-2 py-0.5 rounded-md border border-green-100">
                    <DollarSign size={10} className="text-green-700" />
                    <span className="text-[10px] font-bold text-green-800 uppercase tracking-wide">
                        Total: {totalCache.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                 </div>
                 <span className="text-gray-400 text-[10px] hidden sm:inline-block">| {localDiarias.length} diárias</span>
              </div>
            </div>
          </div>
          
          <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-[#e30613] hover:bg-red-50 rounded-full transition-all shrink-0">
            <X size={20} />
          </button>
        </div>

        {/* CONTEÚDO */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-slate-50">
          
          {/* ESQUERDA: Calendário */}
          <div className="w-full lg:w-[45%] p-4 border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto shrink-0 bg-white lg:bg-slate-50">
            <div className="flex items-center justify-between mb-4 bg-white lg:bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                <button type="button" onClick={handlePrevMonth} className="p-2 text-slate-400 hover:bg-slate-50 hover:text-[#e30613] rounded-lg transition-colors"><ChevronLeft size={20} /></button>
                <span className="text-sm font-black uppercase text-slate-800 tracking-wide select-none">
                  {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
                </span>
                <button type="button" onClick={handleNextMonth} className="p-2 text-slate-400 hover:bg-slate-50 hover:text-[#e30613] rounded-lg transition-colors"><ChevronRight size={20} /></button>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => (
                <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase py-1">{d}</div>
              ))}
              {Array.from({ length: firstDayOfWeek }).map((_, i) => <div key={`empty-${i}`} className="aspect-square" />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                const dateStr = format(dateObj, 'yyyy-MM-dd');
                const diariaFound = localDiarias.find(d => d.data_trabalho && d.data_trabalho.startsWith(dateStr));
                const isSelected = !!diariaFound;
                const isZeroValue = isSelected && (!diariaFound.cache_dia || diariaFound.cache_dia === 0);

                return (
                  <button 
                    type="button" 
                    key={day} 
                    onClick={() => toggleDate(day)} 
                    className={cn(
                      "aspect-square sm:aspect-auto sm:h-24 rounded-lg sm:rounded-xl border transition-all flex flex-col items-center sm:items-start justify-center sm:justify-start p-1 sm:p-2 relative group",
                      isSelected 
                        ? "bg-[#e30613] border-[#e30613] text-white shadow-md z-10" 
                        : "bg-white border-slate-100 hover:border-[#e30613]/50 hover:shadow-sm text-slate-700",
                      isZeroValue && isSelected && "ring-2 ring-yellow-400 border-yellow-400"
                    )}
                  >
                    <span className={cn("text-sm sm:text-base font-bold", isSelected ? "text-white" : "text-slate-700")}>{day}</span>
                    
                    {isSelected && (
                      <div className="mt-auto w-full hidden sm:block space-y-0.5 animate-in slide-in-from-bottom-1 duration-200">
                         <div className="flex items-center gap-1 opacity-90">
                            <Clock size={10} />
                            <span className="text-[10px] font-medium leading-none">{diariaFound?.horario_inicio_previsto?.substring(0,5)}</span>
                         </div>
                         <div className="flex items-center gap-1 opacity-90">
                            <DollarSign size={10} />
                            <span className="text-[10px] font-medium leading-none">{Number(diariaFound?.cache_dia || 0).toLocaleString('pt-BR')}</span>
                         </div>
                      </div>
                    )}
                    {isSelected && <div className={cn("sm:hidden w-1.5 h-1.5 rounded-full mt-1", isZeroValue ? "bg-yellow-300" : "bg-white")} />}
                  </button>
                );
              })}
            </div>
            
            <div className="mt-4 flex items-center justify-center lg:justify-start gap-4">
                <div className="flex items-center gap-1.5">
                   <div className="w-2 h-2 rounded-full bg-[#e30613]"></div>
                   <span className="text-[10px] text-gray-400">Selecionado</span>
                </div>
                <div className="flex items-center gap-1.5">
                   <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                   <span className="text-[10px] text-gray-400">Sem Valor (R$ 0)</span>
                </div>
            </div>
          </div>

          {/* DIREITA: Lista de Edição */}
          <div className="w-full lg:w-[55%] flex-1 bg-white flex flex-col border-l border-slate-200 overflow-hidden">
             
             {/* Sticky Toolbar */}
             <div className="px-4 sm:px-6 py-3 border-b border-gray-100 bg-white/95 backdrop-blur z-10 sticky top-0 shadow-sm shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
                  <CheckSquare size={16} className="text-[#e30613]" />
                  Configurar Dias ({localDiarias.length})
                </h4>
             </div>

             <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50 pb-24 lg:pb-6 custom-scrollbar">
                {sortedDiariasMap.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-300 space-y-3 py-10">
                    <Calendar size={48} className="opacity-20" />
                    <p className="text-sm font-medium text-center px-6">
                      Selecione dias no calendário para configurar.
                    </p>
                  </div>
                ) : (
                  sortedDiariasMap.map(({ item, index, dateObj }) => (
                      <div key={index} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm relative group hover:border-[#e30613]/30 transition-colors">
                         
                         {/* Header do Card */}
                         <div className="flex items-start justify-between mb-4 pb-3 border-b border-slate-50">
                            <div className="flex items-center gap-3">
                               <div className="bg-red-50 text-[#e30613] w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 border border-red-100">
                                  <span className="text-[9px] font-black uppercase leading-none">
                                     {dateObj ? format(dateObj, 'MMM', { locale: ptBR }).replace('.', '') : ''}
                                  </span>
                                  <span className="text-base font-black leading-none mt-0.5">
                                     {dateObj ? format(dateObj, 'dd') : ''}
                                  </span>
                               </div>
                               <div>
                                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
                                    {dateObj ? format(dateObj, 'EEEE', { locale: ptBR }) : '-'}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-medium">Horário & Cachê</span>
                               </div>
                            </div>
                            
                            {/* AÇÕES AVANÇADAS DO CARD */}
                            <div className="flex items-center gap-1">
                               {/* Botão de Replicar Padrão (Semana) */}
                               <button 
                                  type="button" 
                                  onClick={() => handleReplicateWeekday(index)}
                                  className="h-8 px-2 flex items-center gap-1.5 text-[10px] font-bold uppercase text-blue-600 hover:bg-blue-50 rounded-lg border border-transparent hover:border-blue-100 transition-all"
                                  title={`Copiar para todas as ${dateObj ? format(dateObj, 'EEEE', { locale: ptBR }) : '...'}s`}
                               >
                                  <Repeat size={14} />
                                  <span className="hidden sm:inline">Rep. {dateObj ? format(dateObj, 'EEE', { locale: ptBR }) : 'Dia'}</span>
                               </button>

                               {/* Botão de Replicar Tudo */}
                               <button 
                                  type="button" 
                                  onClick={() => handleReplicateToAll(index)} 
                                  className="h-8 w-8 flex items-center justify-center text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                  title="Copiar para TODOS os dias da lista"
                               >
                                  <Copy size={14} />
                               </button>

                               {/* Deletar */}
                               <button 
                                  type="button" 
                                  onClick={() => removeDiaria(index)} 
                                  className="h-8 w-8 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-1"
                               >
                                  <Trash2 size={14} />
                               </button>
                            </div>
                         </div>

                         {/* Inputs (Horários e Valor) */}
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 focus-within:border-[#e30613]/50 focus-within:bg-white transition-colors">
                               <div className="flex-1">
                                  <label className="text-[9px] text-slate-400 font-bold uppercase block mb-0.5">Entrada</label>
                                  <input 
                                     type="time" 
                                     value={item.horario_inicio_previsto}
                                     onChange={(e) => updateDiariaField(index, 'horario_inicio_previsto', e.target.value)}
                                     className="w-full bg-transparent text-sm font-bold text-slate-700 focus:outline-none p-0"
                                  />
                               </div>
                               <span className="text-slate-300 pt-3">-</span>
                               <div className="flex-1 text-right">
                                  <label className="text-[9px] text-slate-400 font-bold uppercase block mb-0.5 text-right">Saída</label>
                                  <input 
                                     type="time" 
                                     value={item.horario_fim_previsto}
                                     onChange={(e) => updateDiariaField(index, 'horario_fim_previsto', e.target.value)}
                                     className="w-full bg-transparent text-sm font-bold text-slate-700 focus:outline-none text-right p-0"
                                  />
                               </div>
                            </div>

                            <div className="relative group/input">
                               <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none group-focus-within/input:text-[#e30613]">R$</div>
                               <MaskedInput
                                 mask={Number as any}
                                 thousandsSeparator="."
                                 radix=","
                                 scale={2}
                                 value={String(item.cache_dia ?? '')}
                                 onAccept={(val) => updateDiariaField(index, 'cache_dia', val)}
                                 className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-1 focus:ring-[#e30613] focus:border-[#e30613] outline-none transition-all h-[42px]"
                                 placeholder="0,00"
                               />
                               <label className="absolute -top-1.5 left-2 px-1 bg-white text-[9px] font-bold text-slate-400 group-focus-within/input:text-[#e30613] uppercase pointer-events-none transition-colors">Cachê</label>
                            </div>
                         </div>
                         
                         {/* Intervalo */}
                         <div className="mt-3 pt-3 border-t border-slate-50 flex items-center gap-4">
                            <label className="flex items-center gap-2 cursor-pointer select-none group/chk">
                                <input 
                                  type="checkbox" 
                                  checked={item.permite_intervalo}
                                  onChange={(e) => updateDiariaField(index, 'permite_intervalo', e.target.checked)}
                                  className="accent-[#e30613] w-4 h-4 rounded-md cursor-pointer"
                                />
                                <span className="text-xs font-bold text-slate-500 group-hover/chk:text-slate-800 transition-colors">Com Intervalo</span>
                            </label>
                            {item.permite_intervalo && (
                                <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded border border-slate-100 ml-auto animate-in fade-in">
                                   <input 
                                      type="number" 
                                      value={item.tempo_intervalo_minutos || ''}
                                      onChange={(e) => updateDiariaField(index, 'tempo_intervalo_minutos', parseFloat(e.target.value))}
                                      className="w-10 bg-transparent text-xs font-bold text-center outline-none border-b border-transparent focus:border-[#e30613]"
                                   />
                                   <span className="text-[10px] text-slate-400">min</span>
                                </div>
                            )}
                         </div>
                      </div>
                  ))
                )}
             </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-4 sm:px-6 py-4 bg-white border-t border-slate-200 flex justify-between sm:justify-end items-center shrink-0 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
           <Button type="button" variant="ghost" onClick={onClose} className="mr-auto sm:mr-4 text-slate-500 hover:text-slate-800 h-10 sm:h-auto">
             Cancelar
           </Button>
           <button 
             type="button"
             onClick={handleSaveToForm} 
             className="px-6 py-2.5 sm:py-3 bg-[#e30613] text-white rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wide shadow-md shadow-red-100 hover:bg-[#c40510] hover:shadow-lg transition-all flex items-center gap-2 active:scale-95"
           >
             Salvar Escala
             <ArrowRight size={16} />
           </button>
        </div>

      </div>
    </div>
  );
};

export default PromotoraAgendaModal;