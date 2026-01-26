import { useMemo } from 'react';
import { 
  Loader2, Search, FileText, ArrowUpRight, 
  Pencil, Trash2, Download 
} from 'lucide-react';
import { type NotaFiscalInterface } from '@/types/Financeiro/NotaFiscalInterface';
import { NotaFiscalStatusEnum } from '@/enum/NotaFiscalStatusEnum';

interface InvoicesListProps {
  invoices: NotaFiscalInterface[];
  isLoading: boolean;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onEdit: (invoice: NotaFiscalInterface) => void;
  onDelete: (id: number) => void;
}

const StatusBadge = ({ status }: { status: NotaFiscalStatusEnum }) => (
  <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase whitespace-nowrap ${
      status === NotaFiscalStatusEnum.Emitida ? 'bg-emerald-50 text-emerald-600' :
      status === NotaFiscalStatusEnum.Cancelada ? 'bg-rose-50 text-rose-600' :
      'bg-amber-50 text-amber-600'
  }`}>
      {status}
  </span>
);

export const InvoicesList = ({ 
  invoices, 
  isLoading, 
  searchTerm, 
  onSearchChange, 
  onEdit, 
  onDelete 
}: InvoicesListProps) => {

  // Lógica de filtro (Movida para cá para limpar o pai, mas mantendo a reatividade)
  const filteredInvoices = useMemo(() => {
    if (!searchTerm) return invoices;
    const lowerSearch = searchTerm.toLowerCase();
    
    return invoices.filter(inv => {
      const matchNota = inv.numero?.toLowerCase().includes(lowerSearch) ||
                        inv.modelo?.toLowerCase().includes(lowerSearch);
      const nomeCliente = inv.evento?.cliente?.nome_fantasia?.toLowerCase() || '';
      const codigoEvento = inv.evento?.codigo?.toLowerCase() || '';
      return matchNota || nomeCliente.includes(lowerSearch) || codigoEvento.includes(lowerSearch);
    });
  }, [invoices, searchTerm]);

  // Cálculo de totais
  const totalFaturado = useMemo(() => {
    return invoices.reduce((acc, curr) => acc + Number(curr.valor || 0), 0);
  }, [invoices]);

  return (
    <div className="space-y-6 animate-in slide-in-from-right-2 fade-in duration-300">
        
        {/* --- STATS CARDS --- */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                      {totalFaturado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </h4>
                </div>
            </div>
        </div>

        {/* --- LISTAGEM CARD ROW RESPONSIVA --- */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="px-6 md:px-8 py-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">Notas Fiscais</h3>
                  <p className="text-sm text-slate-500">Gestão de documentos fiscais.</p>
                </div>
                <div className="relative w-full md:w-auto">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Buscar..." 
                        className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full md:w-64"
                    />
                </div>
            </div>
            
            <div className="flex flex-col w-full">
                {/* Header Desktop */}
                <div className="hidden md:grid grid-cols-[1.5fr_2fr_1fr_1fr_1fr_0.5fr] gap-4 px-8 py-3 bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <div>Número</div>
                    <div>Evento / Projeto</div>
                    <div>Emissão</div>
                    <div className="text-center">Status</div>
                    <div className="text-right">Valor</div>
                    <div className="text-right"></div>
                </div>

                <div className="divide-y divide-slate-50">
                  {isLoading ? (
                      <div className="py-12 flex justify-center text-slate-400">
                          <Loader2 className="animate-spin" />
                      </div>
                  ) : filteredInvoices.length > 0 ? (
                      filteredInvoices.map((nota) => (
                          <div 
                              key={nota.id} 
                              className="group relative flex flex-col md:grid md:grid-cols-[1.5fr_2fr_1fr_1fr_1fr_0.5fr] gap-4 md:items-center p-5 md:px-8 md:py-4 bg-white hover:bg-slate-50 transition-colors"
                          >
                              {/* Mobile: Top Row */}
                              <div className="flex items-center justify-between md:block md:w-auto">
                                  <div className="flex flex-col">
                                      <span className="font-bold text-slate-700">{nota.numero || 'S/N'}</span>
                                      <span className="text-[10px] text-slate-400 uppercase">{nota.modelo} {nota.serie ? `- SÉRIE ${nota.serie}` : ''}</span>
                                  </div>
                                  <div className="md:hidden">
                                      <StatusBadge status={nota.status} />
                                  </div>
                              </div>
                              
                              <div className="text-sm text-slate-600 font-medium border-l-2 border-slate-100 pl-3 md:border-0 md:pl-0">
                                  {nota.evento ? (
                                      <div className="flex flex-col">
                                          <span className="font-bold text-xs">{nota.evento.cliente?.nome_fantasia}</span>
                                          <span className="text-[10px] text-slate-400">
                                              {nota.evento.tipo_evento?.nome} ({nota.evento.codigo || 'S/C'})
                                          </span>
                                      </div>
                                  ) : (
                                      <span className="text-slate-400 text-xs italic">Sem evento vinculado</span>
                                  )}
                              </div>

                              <div className="flex items-center gap-2 text-sm text-slate-500 md:block">
                                  <span className="md:hidden text-[10px] font-bold text-slate-400 uppercase w-16">Emissão:</span>
                                  {nota.data_emissao ? new Date(nota.data_emissao).toLocaleDateString('pt-BR') : '-'}
                              </div>

                              <div className="hidden md:flex justify-center">
                                  <StatusBadge status={nota.status} />
                              </div>

                              <div className="flex items-center justify-between md:justify-end mt-2 md:mt-0 pt-3 md:pt-0 border-t md:border-0 border-slate-100">
                                  <span className="md:hidden text-xs font-bold text-slate-400">Valor Total</span>
                                  <span className="font-bold text-slate-700 text-base md:text-sm">
                                      {Number(nota.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                  </span>
                              </div>

                              <div className="flex justify-end gap-1 md:opacity-60 md:group-hover:opacity-100 transition-opacity mt-2 md:mt-0">
                                  <button 
                                      onClick={() => onEdit(nota)}
                                      className="p-2 bg-slate-50 md:bg-transparent hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors"
                                      title="Editar"
                                  >
                                      <Pencil size={16} />
                                  </button>
                                  <button 
                                      onClick={() => onDelete(nota.id)}
                                      className="p-2 bg-slate-50 md:bg-transparent hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                                      title="Excluir"
                                  >
                                      <Trash2 size={16} />
                                  </button>
                                  {nota.url_arquivo && (
                                      <a href={nota.url_arquivo} target="_blank" rel="noreferrer" title="Baixar PDF/XML" className="p-2 bg-slate-50 md:bg-transparent hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
                                          <Download size={16} />
                                      </a>
                                  )}
                              </div>
                          </div>
                      ))
                  ) : (
                      <div className="py-12 text-center text-slate-400">
                          <p>Nenhuma nota encontrada.</p>
                      </div>
                  )}
                </div>
            </div>
        </div>
    </div>
  );
};