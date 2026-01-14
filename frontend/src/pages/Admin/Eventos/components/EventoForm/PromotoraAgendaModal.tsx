import React, { useState, useEffect } from 'react';
import { 
  X, Calendar, ChevronLeft, ChevronRight, 
  Trash2, ArrowRight, Copy, DollarSign, 
  Clock, CheckSquare
} from 'lucide-react';
import { 
  useWatch, 
  type Control, 
  type UseFormSetValue 
} from "react-hook-form";
import { format, addMonths, subMonths, getDaysInMonth, startOfMonth, getDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { cn } from "@/lib/utils";
import type { EventoFormData } from "@/schemas/EventoSchema";
import { MaskedInput } from "@/components/ui/MaskedInput";
import { Button } from '@/components/ui/Button';

// Definindo a interface para o item de diária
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

  // 1. Obtém os valores iniciais do formulário (apenas leitura inicial)
  const initialDiarias = useWatch({
    control,
    name: `promotoras.${parentIndex}.diarias`
  }) || [];

  // 2. Estado Local (Rascunho)
  const [localDiarias, setLocalDiarias] = useState<DiariaItem[]>([]);

  // Sincroniza o estado local quando o modal abre
  useEffect(() => {
    if (isOpen) {
      setLocalDiarias(JSON.parse(JSON.stringify(initialDiarias)));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // --- AÇÕES DO ESTADO LOCAL ---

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
    setValue(`promotoras.${parentIndex}.diarias`, localDiarias, { 
      shouldDirty: true, 
      shouldValidate: true 
    });
    onClose();
  };

  // --- LÓGICA DO CALENDÁRIO ---
  
  const daysInMonth = getDaysInMonth(currentDate);
  const firstDayOfWeek = getDay(startOfMonth(currentDate));

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const toggleDate = (day: number) => {
    const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateStr = format(dateObj, 'yyyy-MM-dd');

    const existingIndex = localDiarias.findIndex(d => 
      d.data_trabalho && d.data_trabalho.startsWith(dateStr)
    );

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

  const handleReplicate = (indexSource: number) => {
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
  };

  const sortedDiariasMap = localDiarias.map((item, index) => {
     let dateObj: Date | null = null;
     try {
       dateObj = item.data_trabalho ? parseISO(item.data_trabalho) : null;
     } catch (e) { dateObj = null; }
     return { item, index, dateObj };
  }).sort((a, b) => {
     if (!a.dateObj) return 1;
     if (!b.dateObj) return -1;
     return a.dateObj.getTime() - b.dateObj.getTime();
  });

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-6xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col h-[90vh] animate-in zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="px-8 py-6 bg-[#1a1a1a] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-xl bg-white/10 border border-white/20 overflow-hidden flex items-center justify-center text-xl font-bold uppercase text-white">
              {promotoraPhoto ? (
                <img src={promotoraPhoto} alt="" className="w-full h-full object-cover" />
              ) : (
                (promotoraName || '?').charAt(0)
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold">{promotoraName || 'Sem Nome'}</h3>
              <p className="text-[#e30613] text-[10px] font-black uppercase tracking-widest mt-1">Gestão de Escala Individual (Rascunho)</p>
            </div>
          </div>
          {/* CORREÇÃO: type="button" adicionado */}
          <button type="button" onClick={onClose} className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white">
            <X size={20} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          
          {/* ESQUERDA: Calendário */}
          <div className="flex-1 p-6 bg-slate-50 border-r border-slate-100 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-xs font-black text-slate-400 uppercase flex items-center gap-2">
                <Calendar size={16} /> Seleção de Datas
              </h4>
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg shadow-sm border border-slate-200">
                {/* CORREÇÃO: type="button" adicionado nas setas */}
                <button type="button" onClick={handlePrevMonth} className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-[#e30613] rounded-md transition-colors"><ChevronLeft size={16} /></button>
                <span className="text-xs font-black uppercase px-3 w-32 text-center text-slate-700 select-none">
                  {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
                </span>
                <button type="button" onClick={handleNextMonth} className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-[#e30613] rounded-md transition-colors"><ChevronRight size={16} /></button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'].map(d => (
                <div key={d} className="text-center text-[10px] font-black text-slate-300 uppercase py-2">{d}</div>
              ))}
              
              {Array.from({ length: firstDayOfWeek }).map((_, i) => <div key={`empty-${i}`} className="h-20" />)}
              
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                const dateStr = format(dateObj, 'yyyy-MM-dd');
                
                const diariaFound = localDiarias.find(d => d.data_trabalho && d.data_trabalho.startsWith(dateStr));
                const isSelected = !!diariaFound;

                return (
                  // CORREÇÃO: type="button" adicionado aqui! Este era o principal causador do bug.
                  <button 
                    type="button" 
                    key={day} 
                    onClick={() => toggleDate(day)} 
                    className={cn(
                      "h-20 rounded-xl border transition-all flex flex-col p-2 relative group text-left",
                      isSelected 
                        ? "bg-[#e30613] border-[#e30613] text-white shadow-lg shadow-red-200 z-10 scale-[1.02]" 
                        : "bg-white border-slate-200 hover:border-[#e30613]/50 hover:shadow-md"
                    )}
                  >
                    <span className={cn("text-xs font-bold", isSelected ? "text-white" : "text-slate-700")}>{day}</span>
                    {isSelected && (
                      <div className="mt-auto space-y-0.5 animate-in slide-in-from-bottom-1 duration-200">
                         <div className="flex items-center gap-1 opacity-90">
                            <Clock size={8} />
                            <span className="text-[9px] font-medium">{diariaFound?.horario_inicio_previsto?.substring(0,5)}</span>
                         </div>
                         <div className="flex items-center gap-1 opacity-90">
                            <DollarSign size={8} />
                            <span className="text-[9px] font-medium">{Number(diariaFound?.cache_dia || 0).toLocaleString('pt-BR')}</span>
                         </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            
            <p className="text-[10px] text-gray-400 mt-4 text-center">
              As alterações feitas aqui só serão salvas ao clicar em "Concluir e Salvar".
            </p>
          </div>

          {/* DIREITA: Lista de Edição */}
          <div className="w-full md:w-[450px] bg-white flex flex-col border-l border-slate-100">
             <div className="p-6 pb-2 border-b border-gray-100 flex justify-between items-center bg-white z-10">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Detalhamento ({localDiarias.length} dias)
                </h4>
             </div>

             <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
                {sortedDiariasMap.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-300 space-y-2">
                    <Calendar size={48} className="opacity-20" />
                    <p className="text-sm font-medium">Nenhum dia selecionado.</p>
                  </div>
                ) : (
                  sortedDiariasMap.map(({ item, index, dateObj }) => (
                      <div key={index} className="bg-white rounded-[1.5rem] p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-[#e30613]/20 transition-all group">
                         <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-50">
                            <div className="flex items-center gap-3">
                               <div className="bg-red-50 text-[#e30613] p-2 rounded-lg">
                                  <Calendar size={18} />
                               </div>
                               <div>
                                  <span className="text-[10px] font-black text-[#e30613] uppercase tracking-wider block">
                                    {dateObj ? format(dateObj, 'EEEE', { locale: ptBR }) : 'Data Inválida'}
                                  </span>
                                  <span className="text-sm font-black text-slate-800">
                                    {dateObj ? format(dateObj, "dd 'de' MMMM", { locale: ptBR }) : '---'}
                                  </span>
                               </div>
                            </div>
                            <div className="flex gap-1">
                               {/* CORREÇÃO: type="button" não é estritamente necessário no Button do shadcn se variant="ghost", mas é boa prática */}
                               <Button type="button" variant="ghost" size="icon" onClick={() => handleReplicate(index)} title="Replicar valores" className="h-8 w-8 text-slate-300 hover:text-blue-600 hover:bg-blue-50">
                                  <Copy size={14} />
                               </Button>
                               <Button type="button" variant="ghost" size="icon" onClick={() => removeDiaria(index)} className="h-8 w-8 text-slate-300 hover:text-red-600 hover:bg-red-50">
                                  <Trash2 size={14} />
                               </Button>
                            </div>
                         </div>

                         <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                               <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Início</label>
                                  <input 
                                     type="time" 
                                     value={item.horario_inicio_previsto}
                                     onChange={(e) => updateDiariaField(index, 'horario_inicio_previsto', e.target.value)}
                                     className="w-full pl-3 pr-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#e30613]/10 focus:border-[#e30613]"
                                  />
                               </div>
                               <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Fim</label>
                                  <input 
                                     type="time" 
                                     value={item.horario_fim_previsto}
                                     onChange={(e) => updateDiariaField(index, 'horario_fim_previsto', e.target.value)}
                                     className="w-full pl-3 pr-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#e30613]/10 focus:border-[#e30613]"
                                  />
                               </div>
                            </div>

                            <div>
                               <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1.5 block">Valor do Cachê</label>
                               <div className="relative">
                                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-green-600" size={14} />
                                  <MaskedInput
                                    label=''
                                    mask={Number as any}
                                    thousandsSeparator="."
                                    radix=","
                                    scale={2}
                                    padFractionalZeros={true}
                                    unmask={true}
                                    value={String(item.cache_dia ?? '')}
                                    onAccept={(val) => updateDiariaField(index, 'cache_dia', val)}
                                    className="w-full pl-8 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-black text-slate-800 focus:outline-none focus:ring-2 focus:ring-green-500/10 focus:border-green-500"
                                  />
                               </div>
                            </div>

                            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                               <label className="cursor-pointer flex items-center gap-2 select-none">
                                  <input 
                                    type="checkbox" 
                                    checked={item.permite_intervalo}
                                    onChange={(e) => updateDiariaField(index, 'permite_intervalo', e.target.checked)}
                                    className="hidden peer"
                                  />
                                  <div className="w-5 h-5 rounded border border-slate-300 bg-white flex items-center justify-center text-white peer-checked:bg-[#e30613] peer-checked:border-[#e30613] transition-all">
                                     <CheckSquare size={12} className="opacity-0 peer-checked:opacity-100" />
                                  </div>
                                  <span className="text-[10px] font-bold text-slate-600 uppercase">Intervalo</span>
                               </label>
                               
                               {item.permite_intervalo && (
                                  <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2">
                                     <input 
                                        type="number"
                                        placeholder="Min"
                                        value={item.tempo_intervalo_minutos || ''}
                                        onChange={(e) => updateDiariaField(index, 'tempo_intervalo_minutos', parseFloat(e.target.value) || 0)}
                                        className="w-16 py-1 px-2 text-center text-xs font-bold border border-slate-200 rounded-lg bg-white focus:border-[#e30613] outline-none"
                                     />
                                     <span className="text-[10px] text-slate-400">min</span>
                                  </div>
                               )}
                            </div>
                         </div>
                      </div>
                  ))
                )}
             </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-8 py-5 bg-white border-t border-slate-100 flex justify-end shrink-0">
           {/* CORREÇÃO: type="button" no cancelar */}
           <Button 
             type="button" 
             variant="ghost" 
             onClick={onClose} 
             className="mr-4 text-slate-500 hover:text-slate-800"
           >
             Cancelar
           </Button>
           {/* CORREÇÃO: type="button" no concluir para evitar submit duplo, embora aqui ele executa uma ação manual */}
           <button 
             type="button"
             onClick={handleSaveToForm} 
             className="px-8 py-3 bg-[#e30613] text-white rounded-full text-xs font-black uppercase tracking-widest shadow-lg shadow-red-200 hover:bg-[#c40510] hover:shadow-xl transition-all flex items-center gap-2 active:scale-95"
           >
             Concluir e Salvar <ArrowRight size={16} />
           </button>
        </div>

      </div>
    </div>
  );
};

export default PromotoraAgendaModal;