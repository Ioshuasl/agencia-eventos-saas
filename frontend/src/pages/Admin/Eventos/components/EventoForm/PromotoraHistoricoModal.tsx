import React, { useMemo, useEffect } from 'react';
import { 
  X, FileText, Clock, DollarSign, 
  CheckCircle2, AlertCircle, Wallet, 
  TrendingUp, TrendingDown, Calendar
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Button } from '@/components/ui/Button';
import { cn } from "@/lib/utils";
import { type EventoPromotoraDetalheInterface, type RespostaFormularioInterface } from '@/types/Evento/EventoInterface';

// --- Helpers ---
const formatCurrency = (value: string | number | null | undefined) => {
  const numericValue = typeof value === 'string' ? parseFloat(value) : value;
  if (numericValue === null || numericValue === undefined || isNaN(numericValue)) return "R$ 0,00";
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(numericValue);
};

const formatDate = (isoString: string | null | undefined) => {
  if (!isoString) return '---';
  try { return format(new Date(isoString), "dd/MM/yyyy", { locale: ptBR }); } catch { return '---'; }
};

const formatTime = (isoString: string | null | undefined) => {
  if (!isoString) return '--:--';
  try { return format(new Date(isoString), 'HH:mm'); } catch { return '--:--'; }
};

const formatSimpleTime = (timeStr: string | null | undefined) => timeStr ? timeStr.substring(0, 5) : '--:--';

interface PromotoraHistoricoModalProps {
  isOpen: boolean;
  onClose: () => void;
  detalhe: EventoPromotoraDetalheInterface | null;
  onViewRespostas: (respostas: RespostaFormularioInterface[]) => void;
}

const PromotoraHistoricoModal: React.FC<PromotoraHistoricoModalProps> = ({ 
  isOpen, 
  onClose, 
  detalhe,
  onViewRespostas
}) => {
  
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) {
        window.addEventListener('keydown', handleEsc);
        document.body.style.overflow = 'hidden';
    }
    return () => { 
        window.removeEventListener('keydown', handleEsc);
        document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const totais = useMemo(() => {
    if (!detalhe) return { cache: 0, gastos: 0, descontos: 0, final: 0, dias: 0, ajustesCount: 0 };

    let cache = 0;
    let gastos = 0;
    let descontos = 0;
    let ajustesCount = 0;

    detalhe.diarias.forEach(diaria => {
      cache += Number(diaria.cache_dia) || 0;
      diaria.ajustes.forEach(ajuste => {
        ajustesCount++;
        const valor = Number(ajuste.valor) || 0;
        if (ajuste.tipo === 'gasto_extra') gastos += valor;
        else if (ajuste.tipo === 'desconto') descontos += valor;
      });
    });

    return {
      cache,
      gastos,
      descontos,
      final: cache + gastos - descontos,
      dias: detalhe.diarias.length,
      ajustesCount
    };
  }, [detalhe]);

  if (!isOpen || !detalhe) return null;

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white w-full max-w-6xl h-[100dvh] sm:h-[90vh] rounded-none sm:rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* HEADER */}
        <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 sm:gap-4">
             <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-red-50 text-[#e30613] border border-red-100 flex items-center justify-center shadow-sm shrink-0">
                <FileText size={20} className="sm:w-6 sm:h-6" />
             </div>
             <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight">Relatório de Execução</h2>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="hidden sm:inline text-xs font-semibold text-gray-500 uppercase tracking-wide">Promotora:</span>
                    <span className="text-sm font-bold text-[#e30613]">{detalhe.promotora.nome}</span>
                </div>
             </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="p-2 text-gray-400 hover:text-[#e30613] hover:bg-red-50 rounded-full transition-all"
          >
            <X size={24} />
          </button>
        </div>

        {/* BODY (Split Layout) */}
        <div className="flex flex-col lg:flex-row flex-1 overflow-hidden bg-slate-50">
           
           {/* ESQUERDA: LISTA DE DIÁRIAS */}
           <div className="flex-1 overflow-y-auto p-4 lg:p-6 custom-scrollbar pb-24 lg:pb-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Clock size={14}/> Histórico Diário ({totais.dias} dias)
                </h4>
              </div>

              {detalhe.diarias.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400 border-2 border-dashed border-gray-200 rounded-3xl bg-white/50">
                   <AlertCircle size={32} className="mb-2 opacity-50"/>
                   <p className="text-sm font-medium">Nenhum registro de execução encontrado.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {detalhe.diarias.map((diaria) => {
                    const cacheBase = Number(diaria.cache_dia) || 0;
                    const totalAjustes = diaria.ajustes.reduce((acc, ajuste) => {
                       const valor = Number(ajuste.valor) || 0;
                       return ajuste.tipo === 'desconto' ? acc - valor : acc + valor;
                    }, 0);
                    const totalPagar = cacheBase + totalAjustes;

                    return (
                      <div key={diaria.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md hover:border-[#e30613]/20 transition-all group">
                         
                         {/* Header do Card */}
                         <div className="bg-slate-50/50 px-4 py-3 border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                               <div className="flex items-center gap-1.5 bg-white border border-gray-200 text-gray-700 font-bold text-xs rounded-lg px-2.5 py-1 shadow-sm">
                                  <Calendar size={12} className="text-[#e30613]" />
                                  {formatDate(diaria.data_trabalho)}
                               </div>
                               <span className="text-[10px] sm:text-xs text-gray-400 font-medium hidden sm:inline-block">
                                  Escala: {formatSimpleTime(diaria.horario_inicio_previsto)} - {formatSimpleTime(diaria.horario_fim_previsto)}
                               </span>
                            </div>
                            {diaria.respostas_formulario.length > 0 && (
                               <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 hover:text-blue-700 rounded-lg px-2" onClick={() => onViewRespostas(diaria.respostas_formulario)}>
                                  <FileText size={12} className="mr-1.5"/> Checklist
                               </Button>
                            )}
                         </div>

                         <div className="p-4 space-y-4">
                            {/* Grid de Informações */}
                            <div className="flex gap-4">
                                {/* Ponto Real */}
                                <div className="flex-1">
                                    <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <CheckCircle2 size={10}/> Ponto Realizado
                                    </h5>
                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-slate-50 p-1.5 rounded-lg border border-slate-100 text-center">
                                            <span className="block text-[9px] text-gray-400 uppercase font-bold">Entrada</span>
                                            <span className="font-bold text-gray-800 text-xs sm:text-sm">{formatTime(diaria.horario_entrada)}</span>
                                        </div>
                                        <div className="flex-1 bg-slate-50 p-1.5 rounded-lg border border-slate-100 text-center">
                                            <span className="block text-[9px] text-gray-400 uppercase font-bold">Saída</span>
                                            <span className="font-bold text-gray-800 text-xs sm:text-sm">{formatTime(diaria.horario_saida)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Financeiro do Dia */}
                                <div className="flex-1">
                                    <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <DollarSign size={10}/> Total Dia
                                    </h5>
                                    <div className="bg-white p-1.5 rounded-lg border border-[#e30613]/10 flex items-center justify-center h-[50px] shadow-sm relative overflow-hidden">
                                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#e30613]"></div>
                                        <span className="font-black text-gray-900 text-lg">{formatCurrency(totalPagar)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Detalhes Financeiros (Ajustes) */}
                            {diaria.ajustes.length > 0 && (
                                <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-100/60">
                                    <h6 className="text-[9px] font-bold text-yellow-800 uppercase mb-1.5 flex items-center gap-1">
                                        <AlertCircle size={10} /> Ajustes & Extras
                                    </h6>
                                    <div className="space-y-1">
                                        {diaria.ajustes.map(ajuste => (
                                            <div key={ajuste.id} className="flex justify-between items-center text-xs">
                                                <span className={cn("font-medium flex items-center gap-1.5", ajuste.tipo === 'gasto_extra' ? "text-blue-700" : "text-red-600")}>
                                                    {ajuste.tipo === 'gasto_extra' ? <TrendingUp size={10}/> : <TrendingDown size={10}/>}
                                                    {ajuste.descricao}
                                                </span>
                                                <span className={cn("font-bold", ajuste.tipo === 'gasto_extra' ? "text-blue-700" : "text-red-600")}>
                                                    {ajuste.tipo === 'gasto_extra' ? '+' : '-'}{formatCurrency(ajuste.valor)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                         </div>
                      </div>
                    );
                  })}
                </div>
              )}
           </div>

           {/* DIREITA: RESUMO FINANCEIRO (Painel Lateral) */}
           <div className="w-full lg:w-[380px] bg-white border-t lg:border-t-0 lg:border-l border-gray-100 flex flex-col shadow-[0_-4px_15px_-3px_rgba(0,0,0,0.05)] lg:shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)] z-20 shrink-0 max-h-[45vh] lg:max-h-full">
              
              <div className="p-4 lg:p-6 border-b border-gray-100 hidden lg:block">
                 <h4 className="text-base font-bold text-gray-900 flex items-center gap-2 mb-1">
                    <Wallet className="text-[#e30613]" size={18} />
                    Resumo Financeiro
                 </h4>
                 <p className="text-xs text-gray-500 font-medium">Consolidado final para pagamento.</p>
              </div>

              {/* Conteúdo Scrollável no Desktop E Mobile */}
              <div className="p-4 lg:p-6 space-y-4 lg:space-y-6 flex-1 overflow-y-auto custom-scrollbar">
                 
                 {/* Detalhes (Visíveis sempre) */}
                 <div className="space-y-4 lg:space-y-6">
                     <div className="group">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Cachês ({totais.dias} dias)</span>
                            <div className="h-px flex-1 bg-gray-100 mx-3"></div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 group-hover:border-gray-200 transition-colors">
                           <span className="text-gray-900 font-bold text-lg">{formatCurrency(totais.cache)}</span>
                           <span className="text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded border border-green-100">BASE</span>
                        </div>
                     </div>

                     <div className="grid grid-cols-2 gap-3">
                         <div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">Extras</span>
                            <div className="flex flex-col justify-center p-3 bg-blue-50/50 rounded-xl border border-blue-100 text-blue-700 h-20">
                               <span className="font-black text-lg mb-0.5">+ {formatCurrency(totais.gastos)}</span>
                               <div className="flex items-center gap-1 opacity-50">
                                  <TrendingUp size={12} />
                                  <span className="text-[9px] font-bold uppercase">Reembolso</span>
                               </div>
                            </div>
                         </div>

                         <div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">Descontos</span>
                            <div className="flex flex-col justify-center p-3 bg-red-50/50 rounded-xl border border-red-100 text-red-700 h-20">
                               <span className="font-black text-lg mb-0.5">- {formatCurrency(totais.descontos)}</span>
                               <div className="flex items-center gap-1 opacity-50">
                                  <TrendingDown size={12} />
                                  <span className="text-[9px] font-bold uppercase">Faltas</span>
                               </div>
                            </div>
                         </div>
                     </div>

                     <div className="relative py-2 hidden lg:block">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t-2 border-dashed border-gray-100"></div>
                        </div>
                     </div>
                 </div>

                 {/* Total Final */}
                 <div className="bg-[#e30613] rounded-xl lg:rounded-2xl p-4 lg:p-6 text-center shadow-lg lg:shadow-xl shadow-red-100 relative overflow-hidden flex items-center justify-between lg:block">
                    <div className="absolute top-0 right-0 p-4 opacity-10 hidden lg:block">
                        <DollarSign size={80} className="text-white transform rotate-12" />
                    </div>
                    
                    <div className="text-left lg:text-center">
                        <span className="relative z-10 text-white/80 text-[10px] uppercase font-bold tracking-wider block lg:mb-1">Líquido a Pagar</span>
                        <div className="lg:hidden text-white/60 text-[10px] mt-0.5 font-medium">
                            {totais.dias} diárias • {totais.ajustesCount} ajustes
                        </div>
                    </div>
                    
                    <span className="relative z-10 text-2xl lg:text-4xl font-black text-white block tracking-tight">{formatCurrency(totais.final)}</span>
                 </div>
                 
              </div>

              {/* Footer - Apenas Desktop */}
              <div className="p-4 border-t border-gray-100 bg-gray-50 hidden lg:block">
                 <Button type="button" variant="outline" onClick={onClose} className="w-full h-10 rounded-xl text-xs font-bold uppercase tracking-wider border-gray-300 text-gray-600 hover:bg-white hover:text-[#e30613] hover:border-[#e30613] shadow-sm">
                    Fechar
                 </Button>
              </div>

           </div>

        </div>

      </div>
    </div>
  );
};

export default PromotoraHistoricoModal;