import React, { useMemo, useEffect } from 'react';
import { 
  X, 
  FileText, 
  Clock, 
  DollarSign, 
  CheckCircle2,
  AlertCircle,
  Wallet,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/Button';
import { cn } from "@/lib/utils";

import { 
  type EventoPromotoraDetalheInterface,
  type RespostaFormularioInterface 
} from '@/types/Evento/EventoInterface';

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
  
  // Fechar com ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Impedir scroll do body quando aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  // --- CÁLCULO FINANCEIRO ---
  const totais = useMemo(() => {
    if (!detalhe) return { cache: 0, gastos: 0, descontos: 0, final: 0, dias: 0 };

    let cache = 0;
    let gastos = 0;
    let descontos = 0;

    detalhe.diarias.forEach(diaria => {
      cache += Number(diaria.cache_dia) || 0;
      diaria.ajustes.forEach(ajuste => {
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
      dias: detalhe.diarias.length
    };
  }, [detalhe]);

  if (!isOpen || !detalhe) return null;

  return (
    // OVERLAY / BACKDROP (Cobre a tela toda)
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 md:p-6 animate-in fade-in duration-200"
      onClick={onClose} // Fecha ao clicar fora
    >
      {/* CONTAINER DO MODAL
         Aqui definimos a largura manualmente. 
         w-full + max-w-[1600px] garante que fique enorme em telas grandes.
      */}
      <div 
        className="bg-white w-full max-w-[1600px] h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()} // Impede que o clique dentro feche o modal
      >
        
        {/* HEADER */}
        <div className="px-8 py-5 border-b border-gray-100 bg-[#1a1a1a] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-5">
             <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-[#e30613] border border-white/10">
                <FileText size={24} />
             </div>
             <div>
                <h2 className="text-xl font-bold text-white leading-tight">Relatório de Execução</h2>
                <p className="text-sm text-gray-400 mt-0.5">
                   Promotora: <span className="text-white font-semibold">{detalhe.promotora.nome}</span>
                </p>
             </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/20 text-gray-400 hover:text-white transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* BODY COM LAYOUT SPLIT (LADO A LADO) */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden bg-slate-50">
           
           {/* ESQUERDA: LISTA DE DIÁRIAS (Scrollável) */}
           <div className="flex-1 overflow-y-auto p-6 md:p-8 scroll-smooth custom-scrollbar">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <Clock size={14}/> Histórico Diário ({totais.dias} dias)
                </h4>
              </div>

              {detalhe.diarias.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400 border-2 border-dashed border-gray-200 rounded-3xl bg-gray-50/50">
                   <AlertCircle size={32} className="mb-2 opacity-50"/>
                   <p className="text-sm font-medium">Nenhum registro de execução encontrado.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {detalhe.diarias.map((diaria) => {
                    const cacheBase = Number(diaria.cache_dia) || 0;
                    const totalAjustes = diaria.ajustes.reduce((acc, ajuste) => {
                       const valor = Number(ajuste.valor) || 0;
                       return ajuste.tipo === 'desconto' ? acc - valor : acc + valor;
                    }, 0);
                    const totalPagar = cacheBase + totalAjustes;

                    return (
                      <div key={diaria.id} className="bg-white rounded-[1.5rem] border border-gray-100 shadow-sm overflow-hidden hover:shadow-md hover:border-[#e30613]/20 transition-all group">
                         {/* Header da Diária */}
                         <div className="bg-gray-50/50 px-5 py-3 border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                               <Badge variant="outline" className="bg-white border-gray-200 text-gray-700 font-bold shadow-sm rounded-lg px-2.5 py-1">
                                  {formatDate(diaria.data_trabalho)}
                               </Badge>
                               <span className="text-xs text-gray-500 font-semibold flex items-center gap-1.5 bg-gray-100 px-2 py-1 rounded-md">
                                  <Clock size={12}/> {formatSimpleTime(diaria.horario_inicio_previsto)} - {formatSimpleTime(diaria.horario_fim_previsto)}
                               </span>
                            </div>
                            {diaria.respostas_formulario.length > 0 && (
                               <Button variant="ghost" size="sm" className="h-8 text-xs font-bold text-[#e30613] hover:bg-red-50 rounded-lg" onClick={() => onViewRespostas(diaria.respostas_formulario)}>
                                  <FileText size={14} className="mr-1.5"/> Ver Form.
                               </Button>
                            )}
                         </div>

                         <div className="p-5 grid grid-cols-1 gap-5">
                            {/* Ponto e Finanças em Grid interno */}
                            <div className="flex gap-4">
                                {/* Bloco Ponto */}
                                <div className="flex-1">
                                    <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <CheckCircle2 size={10}/> Ponto Real
                                    </h5>
                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
                                            <span className="block text-[9px] text-gray-400 uppercase font-bold">Entrada</span>
                                            <span className="font-bold text-gray-800 text-sm">{formatTime(diaria.horario_entrada)}</span>
                                        </div>
                                        <div className="flex-1 bg-slate-50 p-2 rounded-xl border border-slate-100 text-center">
                                            <span className="block text-[9px] text-gray-400 uppercase font-bold">Saída</span>
                                            <span className="font-bold text-gray-800 text-sm">{formatTime(diaria.horario_saida)}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Bloco Financeiro Rápido */}
                                <div className="flex-1">
                                    <h5 className="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                                        <DollarSign size={10}/> Resumo Dia
                                    </h5>
                                    <div className="bg-gray-50 p-2 rounded-xl border border-gray-100 flex items-center justify-between px-3 h-[54px]">
                                        <span className="text-xs text-gray-500 font-medium">A Receber</span>
                                        <span className="font-bold text-gray-900">{formatCurrency(totalPagar)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Detalhes Financeiros (Ajustes) */}
                            {diaria.ajustes.length > 0 && (
                                <div className="bg-yellow-50/50 rounded-xl p-3 border border-yellow-100">
                                    <h6 className="text-[9px] font-bold text-yellow-700 uppercase mb-2">Ajustes / Extras / Descontos</h6>
                                    <div className="space-y-1">
                                        {diaria.ajustes.map(ajuste => (
                                            <div key={ajuste.id} className={cn("flex justify-between text-xs", ajuste.tipo === 'gasto_extra' ? "text-blue-600" : "text-red-500")}>
                                                <span className="font-medium flex items-center gap-1">
                                                    {ajuste.tipo === 'gasto_extra' ? <TrendingUp size={10}/> : <TrendingDown size={10}/>}
                                                    {ajuste.descricao}
                                                </span>
                                                <span className="font-bold">{ajuste.tipo === 'gasto_extra' ? '+' : '-'}{formatCurrency(ajuste.valor)}</span>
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
           <div className="w-full md:w-[360px] lg:w-[420px] bg-white border-l border-gray-100 flex flex-col shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.03)] z-10 shrink-0">
              
              <div className="p-8 border-b border-gray-100">
                 <h4 className="text-base font-bold text-gray-900 flex items-center gap-2 mb-1">
                    <Wallet className="text-[#e30613]" size={20} />
                    Resumo do Fechamento
                 </h4>
                 <p className="text-xs text-gray-500 font-medium">Consolidado financeiro desta promotora.</p>
              </div>

              <div className="p-8 space-y-8 flex-1 overflow-y-auto">
                 
                 {/* Item: Cachês */}
                 <div className="space-y-2">
                    <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Cachês & Diárias</span>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 group hover:border-gray-200 transition-colors">
                       <span className="text-gray-600 text-sm font-semibold">{totais.dias} diárias registradas</span>
                       <span className="text-gray-900 font-bold text-lg">{formatCurrency(totais.cache)}</span>
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                     {/* Item: Extras */}
                     <div className="space-y-2">
                        <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest flex items-center gap-1">
                           Extras
                        </span>
                        <div className="flex flex-col justify-center p-4 bg-blue-50/50 rounded-2xl border border-blue-100 text-blue-700 h-24">
                           <span className="font-black text-xl mb-1">+ {formatCurrency(totais.gastos)}</span>
                           <span className="text-[10px] font-bold uppercase opacity-70">Reembolsos</span>
                        </div>
                     </div>

                     {/* Item: Descontos */}
                     <div className="space-y-2">
                        <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest flex items-center gap-1">
                           Descontos
                        </span>
                        <div className="flex flex-col justify-center p-4 bg-red-50/50 rounded-2xl border border-red-100 text-red-700 h-24">
                           <span className="font-black text-xl mb-1">- {formatCurrency(totais.descontos)}</span>
                           <span className="text-[10px] font-bold uppercase opacity-70">Faltas / Atrasos</span>
                        </div>
                     </div>
                 </div>

                 <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                        <div className="w-full border-t border-dashed border-gray-200"></div>
                    </div>
                    <div className="relative flex justify-center">
                        <span className="bg-white px-2 text-xs text-gray-400 font-medium uppercase">Resultado</span>
                    </div>
                 </div>

                 {/* Total Final */}
                 <div className="bg-gray-900 rounded-[2rem] p-6 text-center shadow-xl shadow-gray-200 ring-4 ring-gray-50">
                    <span className="text-gray-400 text-[10px] uppercase font-bold tracking-[0.2em] block mb-2">Valor Líquido a Pagar</span>
                    <span className="text-4xl font-black text-white block tracking-tight">{formatCurrency(totais.final)}</span>
                 </div>
                 
              </div>

              {/* Footer do Painel Direito */}
              <div className="p-6 border-t border-gray-100 bg-gray-50/50">
                 <Button type="button" variant="outline" onClick={onClose} className="w-full h-12 rounded-xl text-xs font-bold uppercase tracking-wider border-gray-300 hover:bg-white hover:text-[#e30613] hover:border-[#e30613]">
                    Fechar Relatório
                 </Button>
              </div>

           </div>

        </div>

      </div>
    </div>
  );
};

export default PromotoraHistoricoModal;