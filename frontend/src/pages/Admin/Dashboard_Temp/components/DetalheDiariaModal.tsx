import React from 'react';
import { type EscalaDoDiaItem } from '@/types/Dashboard/DashboardInterface';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DollarSign, Building, Phone, Clock, MapPin, Camera, Receipt } from 'lucide-react'; // Novos ícones

interface DetalheDiariaModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: EscalaDoDiaItem | null;
}

export const DetalheDiariaModal: React.FC<DetalheDiariaModalProps> = ({ isOpen, onClose, data }) => {
  if (!data) return null;
  const { promotora, evento_contexto, escala_planejada, financeiro_estimado, execucao_ponto } = data;
  
  const formatMoney = (val: string | number) => Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '--:--';
    if (timeStr.includes('T')) {
        return new Date(timeStr).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return timeStr.substring(0, 5);
  };

  const getMapLink = (coords: string) => {
    const cleanCoords = coords.replace(/\s/g, '');
    return `https://www.google.com/maps?q=${cleanCoords}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] lg:max-w-3xl bg-white p-0 overflow-hidden border-none shadow-2xl max-h-[90vh] flex flex-col">
        
        <div className="h-2 bg-[#e30613]" />
        
        <div className="px-6 pb-6 pt-4 max-h-[85vh] overflow-y-auto">
          <DialogHeader className="mb-6">
            <DialogTitle className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[#e30613] uppercase tracking-widest">Detalhes da Diária</span>
              <span className="text-xl text-gray-900">{evento_contexto.cliente}</span>
            </DialogTitle>
          </DialogHeader>

          {/* Perfil */}
          <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl mb-6 border border-gray-100">
            <div className="h-16 w-16 rounded-full bg-white p-1 shadow-sm border border-gray-100 flex-shrink-0">
              <img src={promotora.foto || ''} alt="" className="h-full w-full rounded-full object-cover bg-gray-200" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 text-lg">{promotora.nome}</h3>
              <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                <span className="flex items-center gap-1"><Phone size={14}/> {promotora.telefone}</span>
                <span className="flex items-center gap-1"><Building size={14}/> {evento_contexto.tipo}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Esquerda: Ponto e Fotos */}
            <div className="space-y-4">
               <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-2">
                 <Clock size={16} className="text-gray-400" /> Controle de Ponto
               </h4>
               
               <div className="space-y-3">
                 <div className="flex justify-between text-sm">
                   <span className="text-gray-500">Entrada Prevista</span>
                   <span className="font-medium text-gray-900">{formatTime(escala_planejada.entrada_prevista)}</span>
                 </div>
                 <div className="flex justify-between text-sm">
                   <span className="text-gray-500">Saída Prevista</span>
                   <span className="font-medium text-gray-900">{formatTime(escala_planejada.saida_prevista)}</span>
                 </div>
               </div>

               <div className="pt-2">
                 <p className="text-xs font-bold text-gray-400 uppercase mb-2">Histórico de Registros</p>
                 {execucao_ponto.length > 0 ? (
                    <div className="space-y-3 border-l border-gray-200 ml-1 pl-3 py-1">
                      {execucao_ponto.map((p, i) => (
                        <div key={i} className="text-sm group">
                          <p className="font-medium text-gray-800 flex items-center justify-between">
                            <span>{p.tipo} <span className="text-gray-400 font-normal">às {formatTime(p.hora)}</span></span>
                          </p>
                          
                          <div className="mt-1 flex items-center gap-2 flex-wrap">
                            <p className="text-xs text-gray-400 truncate font-mono max-w-[100px]" title={p.localizacao}>
                              {p.localizacao}
                            </p>
                            
                            {p.localizacao && (
                              <a href={getMapLink(p.localizacao)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] hover:bg-gray-200">
                                <MapPin size={10} /> Mapa
                              </a>
                            )}

                            {/* --- EXIBE LINK PARA FOTO SE HOUVER --- */}
                            {p.foto_evidencia && (
                                <a href={p.foto_evidencia} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] hover:bg-blue-100 font-medium">
                                    <Camera size={10} /> Ver Foto
                                </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                 ) : (
                   <div className="bg-gray-50 p-3 rounded-lg text-center text-xs text-gray-400 italic">
                     Nenhum registro encontrado.
                   </div>
                 )}
               </div>
            </div>

            {/* Direita: Financeiro e Comprovantes */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-2">
                 <DollarSign size={16} className="text-gray-400" /> Financeiro
               </h4>
               
               <div className="space-y-2">
                  <div className="flex justify-between text-sm py-1">
                    <span className="text-gray-500">Cachê Base</span>
                    <span className="text-gray-900">{formatMoney(financeiro_estimado.cache_base)}</span>
                  </div>
                  
                  {financeiro_estimado.detalhe_ajustes.map((aj, idx) => (
                    <div key={idx} className="flex flex-col text-sm py-2 bg-gray-50 px-2 rounded border border-gray-100 mb-1">
                      <div className="flex justify-between">
                        <span className={`${aj.tipo === 'gasto_extra' ? 'text-green-600' : 'text-[#e30613]'} flex items-center gap-1`}>
                            {aj.tipo === 'gasto_extra' ? '+' : '-'} {aj.descricao}
                        </span>
                        <span className="font-medium">{formatMoney(aj.valor)}</span>
                      </div>
                      
                      {/* --- EXIBE LINK PARA COMPROVANTE SE HOUVER --- */}
                      {aj.comprovante && (
                          <div className="mt-1 flex justify-end">
                              <a href={aj.comprovante} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[10px] text-blue-600 hover:underline">
                                  <Receipt size={10} /> Ver Comprovante
                              </a>
                          </div>
                      )}
                    </div>
                  ))}

                  <div className="mt-4 pt-3 border-t border-dashed border-gray-200 flex justify-between items-center">
                    <span className="font-bold text-gray-900">Total Líquido</span>
                    <span className="text-xl font-bold text-[#e30613]">{formatMoney(financeiro_estimado.total_dia)}</span>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};