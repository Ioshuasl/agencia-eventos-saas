import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Receipt, DollarSign, Calendar, 
  CheckCircle2, Search, Link as LinkIcon, UploadCloud, FileText 
} from 'lucide-react';
import { toast } from 'sonner';

import { EventoSelectionModal } from './EventoSelectionModal';
import type { NotaFiscalInterface } from '@/types/Financeiro/NotaFiscalInterface';
import type { NotaFiscalFormData } from '@/schemas/NotaFiscalSchemas';
import { NotaFiscalModeloEnum } from '@/enum/NotaFiscalModeloEnum';
import { NotaFiscalStatusEnum } from '@/enum/NotaFiscalStatusEnum';
import type { EventoListItem } from '@/api/Evento/eventoService';

interface InvoiceFormProps {
  invoice?: NotaFiscalInterface | null;
  // events: EventOption[]; // ❌ REMOVIDO: Não precisamos mais passar lista gigante
  onClose: () => void;
  onSave: (data: NotaFiscalFormData, id?: number) => Promise<void>;
  isLoading?: boolean;
}

export const InvoiceForm: React.FC<InvoiceFormProps> = ({ 
  invoice, onClose, onSave, isLoading = false
}) => {
  const [formData, setFormData] = useState<Partial<NotaFiscalFormData>>({
    modelo: NotaFiscalModeloEnum.NFSE,
    status: NotaFiscalStatusEnum.Solicitacao,
    numero: '',
    serie: '',
    valor: 0,
    data_emissao: new Date(),
    observacao: '',
    evento_id: null,
    arquivo: null
  });

  const [existingFileUrl, setExistingFileUrl] = useState<string | null>(null);
  
  // Controle do Evento Selecionado
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [selectedEventLabel, setSelectedEventLabel] = useState<string>(""); // ✅ Novo Estado para o nome
  const [isEventoModalOpen, setIsEventoModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (invoice) {
      setFormData({
        modelo: invoice.modelo,
        status: invoice.status,
        numero: invoice.numero || '',
        serie: invoice.serie || '',
        valor: Number(invoice.valor) || 0,
        data_emissao: invoice.data_emissao ? new Date(invoice.data_emissao) : new Date(),
        observacao: invoice.observacao || '',
        evento_id: invoice.evento_id,
      });
      
      if (invoice.evento_id) {
        setSelectedEventId(invoice.evento_id);
        // Tenta montar um label inicial com o que veio da API
        if (invoice.evento) {
            const nomeCliente = invoice.evento.cliente?.nome_fantasia || 'Cliente';
            setSelectedEventLabel(`${invoice.evento.codigo} - ${nomeCliente}`);
        } else {
            setSelectedEventLabel(`Evento ID: ${invoice.evento_id}`);
        }
      }
      if (invoice.url_arquivo) setExistingFileUrl(invoice.url_arquivo);
    }
  }, [invoice]);

  const handleChange = (field: keyof NotaFiscalFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Arquivo muito grande. Máximo 10MB.");
        return;
      }
      setFormData(prev => ({ ...prev, arquivo: file }));
    }
  };

  // ✅ Handler Atualizado: Recebe o objeto completo do Modal
  const handleEventoSelected = (evento: EventoListItem) => {
    setSelectedEventId(evento.id);
    setSelectedEventLabel(`${evento.codigo || 'S/COD'} - ${evento.cliente.nome_fantasia}`);
    setFormData(prev => ({ ...prev, evento_id: evento.id }));
    setIsEventoModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.modelo || !formData.status) {
      toast.warning("Preencha os campos obrigatórios.");
      return;
    }

    try {
      const payload: NotaFiscalFormData = {
        modelo: formData.modelo!,
        status: formData.status!,
        numero: formData.numero,
        serie: formData.serie,
        valor: formData.valor,
        data_emissao: formData.data_emissao,
        observacao: formData.observacao,
        evento_id: selectedEventId,
        arquivo: formData.arquivo 
      };

      await onSave(payload, invoice?.id);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-end bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-lg h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#e30613] text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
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
          
          {/* Seleção de Evento */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
              Vincular ao Evento (Opcional)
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
                    <span className="truncate pr-2">
                        {selectedEventId 
                            ? selectedEventLabel 
                            : "Selecionar evento..."}
                    </span>
                    {selectedEventId && <CheckCircle2 size={16} className="text-indigo-600 shrink-0"/>}
                </div>
            </div>
          </div>

          <div className="h-px bg-slate-200/60"></div>

          {/* Modelo */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-wider ml-1">Modelo</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200 rounded-xl">
              {(Object.values(NotaFiscalModeloEnum)).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleChange('modelo', t)}
                  className={`py-2.5 rounded-lg text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2
                    ${formData.modelo === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {t === NotaFiscalModeloEnum.NFSE ? 'NFS-e (Serviço)' : 'NF-e (Produto)'}
                </button>
              ))}
            </div>
          </div>

          {/* Dados Principais */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Número</label>
              <input 
                type="text" 
                value={formData.numero || ''}
                placeholder="000000"
                onChange={(e) => handleChange('numero', e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Série</label>
              <input 
                type="text" 
                value={formData.serie || ''}
                onChange={(e) => handleChange('serie', e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Valor (R$)</label>
              <div className="relative">
                <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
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
                  value={formData.data_emissao ? (formData.data_emissao as Date).toISOString().split('T')[0] : ''}
                  onChange={(e) => handleChange('data_emissao', new Date(e.target.value))}
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none text-slate-600" 
                />
              </div>
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Status da Nota</label>
            <div className="grid grid-cols-3 gap-3">
               {(Object.values(NotaFiscalStatusEnum)).map((st) => (
                   <button
                    key={st}
                    type="button"
                    onClick={() => handleChange('status', st)}
                    className={`
                        py-2 rounded-xl text-[10px] font-bold uppercase border transition-all
                        ${formData.status === st && st === NotaFiscalStatusEnum.Emitida ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : ''}
                        ${formData.status === st && st === NotaFiscalStatusEnum.Solicitacao ? 'bg-amber-50 border-amber-200 text-amber-700' : ''}
                        ${formData.status === st && st === NotaFiscalStatusEnum.Cancelada ? 'bg-rose-50 border-rose-200 text-rose-700' : ''}
                        ${formData.status !== st ? 'bg-white border-slate-200 text-slate-400 hover:border-slate-300' : ''}
                    `}
                   >
                       {st.toUpperCase()}
                   </button>
               ))}
            </div>
          </div>

          {/* Upload */}
          <div>
             <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Arquivo (PDF/XML)</label>
             <div 
                className="border-2 border-dashed border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:border-indigo-300 hover:bg-slate-50 transition-all"
                onClick={() => fileInputRef.current?.click()}
             >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  accept=".pdf, .xml, image/*"
                  onChange={handleFileChange}
                />
                
                {formData.arquivo ? (
                  <div className="flex items-center gap-2 text-indigo-600">
                    <FileText size={24} />
                    <span className="text-sm font-bold truncate max-w-[200px]">{ (formData.arquivo as File).name }</span>
                    <span className="text-xs text-slate-400 bg-white px-2 py-1 rounded-full border">Novo</span>
                  </div>
                ) : existingFileUrl ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-slate-600">
                      <LinkIcon size={20} />
                      <span className="text-sm font-medium">Arquivo atual vinculado</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Clique para substituir</p>
                  </div>
                ) : (
                  <>
                    <UploadCloud size={24} className="text-slate-300 mb-2" />
                    <p className="text-xs font-bold text-slate-500">Clique para fazer upload</p>
                    <p className="text-[10px] text-slate-400">PDF, XML ou Imagem (Max 10MB)</p>
                  </>
                )}
             </div>
          </div>

          {/* Observação */}
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase mb-1.5 tracking-wider ml-1">Observações</label>
            <textarea 
              rows={3}
              value={formData.observacao || ''}
              onChange={(e) => handleChange('observacao', e.target.value)}
              placeholder="Detalhes adicionais..."
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-slate-100 bg-white flex items-center justify-end gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <button 
            type="button" 
            onClick={onClose} 
            disabled={isLoading}
            className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-100 transition-all"
          >
            Cancelar
          </button>
          <button 
            type="submit" 
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-8 py-2.5 bg-[#e30613] hover:bg-[#e30613]/90 disabled:bg-[#e30613]/70 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2 active:scale-95 disabled:scale-100"
          >
            {isLoading ? 'Salvando...' : <><CheckCircle2 size={18} /> {invoice ? 'Salvar' : 'Registrar'}</>}
          </button>
        </div>
      </div>

      <EventoSelectionModal 
        isOpen={isEventoModalOpen}
        onClose={() => setIsEventoModalOpen(false)}
        // ❌ Opções removidas daqui pois o modal busca sozinho
        onSelect={handleEventoSelected}
      />
    </div>
  );
};