import React, { useEffect } from 'react';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import { 
  DollarSign, MapPin, Camera, Receipt, X, 
  User, Phone, CalendarClock, CheckCircle2, 
  Navigation, AlertCircle 
} from 'lucide-react';

interface DetalheDiariaModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: EscalaDoDiaItem | null;
}

export const DetalheDiariaModal: React.FC<DetalheDiariaModalProps> = ({ isOpen, onClose, data }) => {
  // Bloqueia o scroll do body quando o modal está aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen || !data) return null;

  const { promotora, evento_contexto, escala_planejada, financeiro_estimado, execucao_ponto } = data;
  
  // --- HELPERS DE FORMATAÇÃO ---
  const formatMoney = (val: string | number) => {
    return Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const formatTime = (timeStr: string | null | undefined) => {
    if (!timeStr) return '--:--';
    // Se for ISO (2026-01-20T12:00:00...), converte para hora local
    if (timeStr.includes('T')) {
      return new Date(timeStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    // Se for HH:mm:ss simples, pega os primeiros 5 caracteres
    return timeStr.substring(0, 5);
  };

  const getMapLink = (coords: string) => `https://www.google.com/maps/search/?api=1&query=${coords}`;

  // --- COMPONENTES VISUAIS INTERNOS (PUROS) ---
  const SectionTitle = ({ icon: Icon, title, colorClass }: any) => (
    <div className="flex items-center gap-3 mb-4">
      <div className={`p-2 rounded-xl ${colorClass}`}>
        <Icon size={18} />
      </div>
      <h3 className="text-base font-black text-slate-800 tracking-tight">{title}</h3>
    </div>
  );

  const InfoRow = ({ label, value, subValue }: { label: string, value: React.ReactNode, subValue?: string }) => (
    <div className="flex flex-col">
       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</span>
       <span className="text-sm font-bold text-slate-700">{value}</span>
       {subValue && <span className="text-xs text-slate-400 mt-0.5">{subValue}</span>}
    </div>
  );

  return (
    // OVERLAY (Fundo escuro fixo)
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-all duration-300">
      
      {/* Clique fora para fechar */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* CONTAINER DO MODAL */}
      <div className="relative bg-[#F8FAFC] w-full max-w-4xl max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-300">
        
        {/* HEADER */}
        <div className="bg-white px-6 py-5 md:px-8 md:py-6 border-b border-slate-100 flex items-start justify-between shrink-0">
            <div className="flex items-center gap-4 md:gap-5">
                {/* Avatar Puro */}
                <div className="h-14 w-14 md:h-16 md:w-16 rounded-full border-2 border-white shadow-lg ring-2 ring-slate-50 overflow-hidden shrink-0">
                    {promotora.foto ? (
                        <img src={promotora.foto} alt={promotora.nome} className="h-full w-full object-cover" />
                    ) : (
                        <div className="h-full w-full bg-slate-100 flex items-center justify-center text-slate-400">
                            <User size={24}/>
                        </div>
                    )}
                </div>
                
                <div>
                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3 mb-1">
                        <h2 className="text-lg md:text-xl font-black text-slate-800 tracking-tight leading-tight">
                            {promotora.nome}
                        </h2>
                        {/* Badge Puro */}
                        <span className="inline-block w-fit px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wide border border-blue-100">
                            {evento_contexto.tipo}
                        </span>
                    </div>
                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-4 text-xs md:text-sm text-slate-500 font-medium">
                        <span className="flex items-center gap-1.5"><Phone size={14} className="text-slate-400"/> {promotora.telefone}</span>
                        <span className="hidden md:inline w-1 h-1 bg-slate-300 rounded-full"/>
                        <span className="flex items-center gap-1.5 line-clamp-1"><MapPin size={14} className="text-slate-400 shrink-0"/> {evento_contexto.cliente}</span>
                    </div>
                </div>
            </div>
            
            <button 
                onClick={onClose} 
                className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 transition-colors shrink-0"
            >
                <X size={24} />
            </button>
        </div>

        {/* CORPO SCROLLÁVEL */}
        <div className="flex-1 overflow-y-auto p-5 md:p-8 custom-scrollbar">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                
                {/* COLUNA ESQUERDA: Ponto e Execução */}
                <div className="space-y-6">
                    <div className="bg-white p-5 md:p-6 rounded-[1.5rem] border border-slate-100 shadow-sm">
                        <SectionTitle icon={CalendarClock} title="Jornada de Trabalho" colorClass="bg-blue-50 text-blue-600" />
                        
                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Entrada Prevista</span>
                                <span className="text-xl font-black text-slate-700">{formatTime(escala_planejada.entrada_prevista)}</span>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Saída Prevista</span>
                                <span className="text-xl font-black text-slate-700">{formatTime(escala_planejada.saida_prevista)}</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-2">Timeline de Registros</h4>
                            
                            {execucao_ponto.length > 0 ? (
                                <div className="relative border-l-2 border-slate-100 ml-4 space-y-6 pb-2 my-2">
                                    {execucao_ponto.map((p, i) => (
                                        <div key={i} className="pl-6 relative group">
                                            {/* Bolinha da Timeline */}
                                            <div 
                                              className={`absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-white ring-2 
                                              ${p.tipo.toLowerCase().includes('entrada') ? 'bg-emerald-500 ring-emerald-100' : 'bg-slate-400 ring-slate-100'}`} 
                                            />
                                            
                                            <div className="flex justify-between items-start bg-slate-50 p-3 rounded-xl border border-slate-100/50 hover:border-blue-100 transition-colors">
                                                <div>
                                                    <p className="font-bold text-slate-800 text-sm capitalize">{p.tipo}</p>
                                                    <p className="text-xs text-slate-500 font-mono mt-0.5">{formatTime(p.hora)}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    {p.localizacao && (
                                                        <a href={getMapLink(p.localizacao)} target="_blank" rel="noopener noreferrer" className="p-1.5 bg-white border border-slate-100 text-slate-500 rounded-lg hover:text-blue-600 transition-colors" title="Ver no Mapa">
                                                            <Navigation size={14} />
                                                        </a>
                                                    )}
                                                    {p.foto_evidencia && (
                                                        <a href={p.foto_evidencia} target="_blank" rel="noopener noreferrer" className="p-1.5 bg-white border border-slate-100 text-slate-500 rounded-lg hover:text-blue-600 transition-colors" title="Ver Foto">
                                                            <Camera size={14} />
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                    <AlertCircle className="text-slate-300 mb-2" size={24} />
                                    <p className="text-sm text-slate-400 font-medium">Nenhum ponto registrado.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* COLUNA DIREITA: Financeiro */}
                <div className="space-y-6">
                    <div className="bg-white p-5 md:p-6 rounded-[1.5rem] border border-slate-100 shadow-sm h-full flex flex-col">
                        <SectionTitle icon={DollarSign} title="Resumo Financeiro" colorClass="bg-emerald-50 text-emerald-600" />

                        <div className="flex-1 space-y-4">
                            {/* Card Cachê Base */}
                            <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                <InfoRow label="Cachê Base" value={formatMoney(financeiro_estimado.cache_base)} />
                                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                                    <CheckCircle2 size={16} />
                                </div>
                            </div>

                            {/* Lista de Ajustes */}
                            <div className="pt-2">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 pl-2">Ajustes & Extras</h4>
                                <div className="space-y-2">
                                    {financeiro_estimado.detalhe_ajustes.length > 0 ? (
                                        financeiro_estimado.detalhe_ajustes.map((aj, idx) => (
                                            <div key={idx} className="flex justify-between items-center p-3 rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-sm transition-all bg-white group">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-1.5 h-1.5 rounded-full ${aj.tipo === 'gasto_extra' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                                    <span className="text-sm font-medium text-slate-700">{aj.descricao}</span>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`text-sm font-bold ${aj.tipo === 'gasto_extra' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                        {aj.tipo === 'gasto_extra' ? '+' : '-'} {formatMoney(aj.valor)}
                                                    </span>
                                                    {aj.comprovante && (
                                                        <a href={aj.comprovante} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-blue-500 transition-colors">
                                                            <Receipt size={14} />
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-slate-400 italic pl-2">Nenhum ajuste extra lançado.</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Totalizador Footer */}
                        <div className="mt-8 pt-6 border-t border-slate-100">
                            <div className="flex justify-between items-end">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Líquido Estimado</span>
                                <div className="text-right">
                                    <span className="text-3xl font-black text-slate-800 tracking-tighter">
                                        {formatMoney(financeiro_estimado.total_dia)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
      </div>
    </div>
  );
};