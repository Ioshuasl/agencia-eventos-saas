import { useState, useEffect, useMemo } from 'react';
import { X, Search, CalendarClock, Calendar, Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getEventosList, type EventoListItem } from '@/api/Evento/eventoService';

interface EventoSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  // 👇 CORREÇÃO AQUI: Mudamos de (id: number) para (evento: EventoListItem)
  onSelect: (evento: EventoListItem) => void;
}

export const EventoSelectionModal = ({ 
    isOpen, 
    onClose, 
    onSelect 
}: EventoSelectionModalProps) => {
    const [search, setSearch] = useState('');
    const [events, setEvents] = useState<EventoListItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasLoaded, setHasLoaded] = useState(false);

    useEffect(() => {
        if (isOpen && !hasLoaded) {
            const fetchEvents = async () => {
                setIsLoading(true);
                try {
                    const data = await getEventosList();
                    setEvents(data);
                    setHasLoaded(true);
                } catch (error) {
                    console.error(error);
                    toast.error("Erro ao carregar lista de eventos.");
                } finally {
                    setIsLoading(false);
                }
            };
            fetchEvents();
        }
    }, [isOpen, hasLoaded]);

    const filteredOptions = useMemo(() => {
        const lowerSearch = search.toLowerCase();
        return events.filter(evt => {
            const codigo = evt.codigo?.toLowerCase() || '';
            const cliente = evt.cliente.nome_fantasia.toLowerCase();
            const tipo = evt.tipo_evento?.nome?.toLowerCase() || '';
            
            return codigo.includes(lowerSearch) || 
                   cliente.includes(lowerSearch) || 
                   tipo.includes(lowerSearch);
        });
    }, [events, search]);

    if (!isOpen) return null;

    const formatDate = (dateStr: string | null) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('pt-BR');
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
             <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose} />
             
             <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <CalendarClock className="w-5 h-5 text-[#e30613]" />
                        Selecionar Evento
                    </h3>
                    <button onClick={onClose} className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-4 bg-gray-50 border-b border-gray-100">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input 
                            autoFocus
                            type="text"
                            placeholder="Buscar por código, cliente..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#e30613] outline-none transition-all"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 custom-scrollbar bg-slate-50/50">
                    {isLoading ? (
                        <div className="py-12 flex flex-col items-center justify-center text-gray-400 gap-3">
                            <Loader2 className="w-8 h-8 animate-spin text-[#e30613]" />
                            <span className="text-xs font-medium">Carregando eventos...</span>
                        </div>
                    ) : filteredOptions.length === 0 ? (
                        <div className="py-12 text-center flex flex-col items-center gap-2 text-gray-400">
                            <Calendar className="w-10 h-10 opacity-20" />
                            <span className="text-sm font-medium">Nenhum evento encontrado.</span>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {filteredOptions.map((evt) => (
                                <button
                                    key={evt.id}
                                    // 👇 CORREÇÃO AQUI: Passamos o objeto 'evt' inteiro
                                    onClick={() => onSelect(evt)}
                                    className="w-full text-left p-3 rounded-xl bg-white border border-gray-100 shadow-sm hover:border-[#e30613]/30 hover:shadow-md hover:ring-1 hover:ring-[#e30613]/20 transition-all flex items-center justify-between group"
                                >
                                    <div className="flex flex-col gap-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-wider bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200">
                                                {evt.codigo || 'S/ COD'}
                                            </span>
                                            <span className="text-xs font-medium text-gray-400 truncate">
                                                {evt.tipo_evento?.nome || 'Tipo não def.'}
                                            </span>
                                        </div>
                                        <span className="font-bold text-gray-800 text-sm truncate pr-2">
                                            {evt.cliente.nome_fantasia}
                                        </span>
                                        {evt.data_inicio && (
                                            <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                                                <Calendar size={10} />
                                                <span>{formatDate(evt.data_inicio)}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="h-8 w-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-[#e30613] group-hover:text-white transition-colors shrink-0">
                                        <Plus className="h-5 w-5" />
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                
                <div className="p-3 border-t border-gray-100 text-xs text-center text-gray-400 bg-white">
                    {filteredOptions.length} evento(s) encontrado(s)
                </div>
             </div>
        </div>
    );
};