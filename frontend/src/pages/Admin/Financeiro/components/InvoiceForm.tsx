import React, { useState, useEffect } from 'react';
import { 
  X, Receipt, DollarSign, Calendar, 
  CheckCircle2, Search, Link as LinkIcon 
} from 'lucide-react';

// 👇 Importação do Modal de Seleção
import { EventoSelectionModal } from './EventoSelectionModal';

export interface InvoiceInterface {
  id: string;
  numero: string;
  serie: string;
  valor: number;
  dataEmissao: string;
  type: 'NFSE' | 'NFE';
  status: 'Emitida' | 'Pendente' | 'Cancelada';
  observacao?: string;
  fileLink?: string;
  eventId?: string;
  eventTitle?: string;
  eventCode?: string;
}

interface EventOption {
  id: string;
  title: string;
  code: string;
}

interface InvoiceFormProps {
  invoice?: InvoiceInterface | null;
  events: EventOption[];
  onClose: () => void;
  onSave: (eventId: string, invoice: InvoiceInterface) => void;
}

export const InvoiceForm: React.FC<InvoiceFormProps> = ({ 
  invoice, events, onClose, onSave 
}) => {
  const [formData, setFormData] = useState<Partial<InvoiceInterface>>({
    numero: '',
    serie: '1',
    valor: 0,
    dataEmissao: new Date().toISOString().split('T')[0],
    type: 'NFSE',
    status: 'Emitida',
    observacao: '',
    fileLink: ''
  });

  const [selectedEventId, setSelectedEventId] = useState<string>('');
  // 👇 Controle do Modal de Eventos
  const [isEventoModalOpen, setIsEventoModalOpen] = useState(false);

  useEffect(() => {
    if (invoice) {
      setFormData({
        numero: invoice.numero,
        serie: invoice.serie,
        valor: invoice.valor,
        dataEmissao: invoice.dataEmissao,
        type: invoice.type,
        status: invoice.status,
        observacao: invoice.observacao,
        fileLink: invoice.fileLink
      });
      if (invoice.eventId) {
        setSelectedEventId(invoice.eventId);
      }
    }
  }, [invoice]);

  const handleChange = (field: keyof InvoiceInterface, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // 👇 Handler para seleção via Modal
  const handleEventoSelected = (id: number) => {
    setSelectedEventId(String(id));
    setIsEventoModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedEventId || !formData.numero || !formData.valor) {
      alert("Por favor, selecione o evento e preencha os dados obrigatórios.");
      return;
    }

    const finalInvoice: InvoiceInterface = {
      ...formData as InvoiceInterface,
      id: invoice?.id || Math.random().toString(36).substr(2, 9),
      eventId: selectedEventId
    };

    onSave(selectedEventId, finalInvoice);
  };

  // Helper para mostrar o nome do evento selecionado
  const selectedEventLabel = events.find(e => e.id === selectedEventId)?.title;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-end bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-lg h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Receipt size={20} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">
                {invoice ? 'Editar Nota Fiscal' : 'Nova Nota Fiscal'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">Gestão de documentos fiscais.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar bg-slate-50/30">
          
          {/* 1. Seleção de Evento (Via Modal) */}
          <div className="space-y-3">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
              Vincular ao Evento / Projeto *
            </label>
            
            <div 
                onClick={() => setIsEventoModalOpen(true)}
                className="group relative w-full flex items-center cursor-pointer"
            >
                <div className="absolute left-4 text-slate-400 group-hover:text-indigo-500 transition-colors">
                  <Search size={16} />
                </div>
                <div className={`w-full pl-11 pr-4 py-3 bg-white border rounded-2xl text-sm font-semibold transition-all flex items-center justify-between
                    ${selectedEventId ? 'border-indigo-200 text-slate-800' : 'border-slate-200 text-slate-400'}
                    group-hover:border-indigo-300 group-hover:shadow-sm
                `}>
                    <span>
                        {selectedEventId 
                            ? selectedEventLabel || "Evento selecionado (ID não encontrado)"
                            : "Clique para buscar um evento..."}
                    </span>
                    {selectedEventId && <CheckCircle2 size={16} className="text-indigo-600"/>}
                </div>
            </div>
          </div>

          <div className="h-px bg-slate-200/60"></div>

          {/* 2. Tipo de Nota */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-wider ml-1">Modelo do Documento</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200 rounded-xl">
              {(['NFSE', 'NFE'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleChange('type', t)}
                  className={`py-2.5 rounded-lg text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2
                    ${formData.type === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {t === 'NFSE' ? 'NFS-e (Serviço)' : 'NF-e (Produto)'}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Dados Principais */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Número *</label>
              <input 
                required
                type="text" 
                value={formData.numero}
                placeholder="000000"
                onChange={(e) => handleChange('numero', e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Série</label>
              <input 
                type="text" 
                value={formData.serie}
                onChange={(e) => handleChange('serie', e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Valor (R$) *</label>
              <div className="relative">
                <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  required
                  type="number" 
                  step="0.01"
                  value={formData.valor || ''}
                  placeholder="0,00"
                  onChange={(e) => handleChange('valor', parseFloat(e.target.value))}
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-black text-indigo-600 focus:ring-2 focus:ring-indigo-500 outline-none" 
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Emissão</label>
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="date" 
                  value={formData.dataEmissao}
                  onChange={(e) => handleChange('dataEmissao', e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none text-slate-600" 
                />
              </div>
            </div>
          </div>

          {/* 4. Status e Link */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Status da Nota</label>
            <div className="grid grid-cols-3 gap-3">
               {['Emitida', 'Pendente', 'Cancelada'].map((st) => (
                   <button
                    key={st}
                    type="button"
                    onClick={() => handleChange('status', st)}
                    className={`
                        py-2 rounded-xl text-[10px] font-bold uppercase border transition-all
                        ${formData.status === st && st === 'Emitida' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : ''}
                        ${formData.status === st && st === 'Pendente' ? 'bg-amber-50 border-amber-200 text-amber-700' : ''}
                        ${formData.status === st && st === 'Cancelada' ? 'bg-rose-50 border-rose-200 text-rose-700' : ''}
                        ${formData.status !== st ? 'bg-white border-slate-200 text-slate-400 hover:border-slate-300' : ''}
                    `}
                   >
                       {st}
                   </button>
               ))}
            </div>
          </div>

          <div>
             <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Link do Arquivo (PDF/XML)</label>
             <div className="relative">
                <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="url"
                  value={formData.fileLink || ''}
                  onChange={(e) => handleChange('fileLink', e.target.value)}
                  placeholder="https://..."
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-blue-600 underline-offset-2 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
             </div>
          </div>

          {/* 5. Observação */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Observações</label>
            <textarea 
              rows={3}
              value={formData.observacao || ''}
              onChange={(e) => handleChange('observacao', e.target.value)}
              placeholder="Detalhes adicionais sobre esta nota..."
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-slate-100 bg-white flex items-center justify-end gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-all">Cancelar</button>
          <button 
            type="submit" 
            onClick={handleSubmit}
            className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2 active:scale-95"
          >
            <CheckCircle2 size={18} /> {invoice ? 'Salvar Alterações' : 'Registrar Nota'}
          </button>
        </div>
      </div>

      {/* 👇 MODAL DE SELEÇÃO DE EVENTO (Chamado pelo campo de busca) */}
      <EventoSelectionModal 
        isOpen={isEventoModalOpen}
        onClose={() => setIsEventoModalOpen(false)}
        // Adaptador simples: converte {id:string} para {id:number} para o componente modal
        options={events.map(e => ({ id: Number(e.id), nome: e.title }))}
        onSelect={handleEventoSelected}
      />
    </div>
  );
};