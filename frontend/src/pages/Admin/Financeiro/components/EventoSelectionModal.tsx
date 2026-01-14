import { useState } from 'react';
import { X, Search, CalendarClock, Calendar, Plus } from 'lucide-react';

interface EventoOption {
  id: number;
  nome: string;
}

interface EventoSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  options: EventoOption[];
  onSelect: (id: number) => void;
}

export const EventoSelectionModal = ({ 
    isOpen, 
    onClose, 
    options, 
    onSelect 
}: EventoSelectionModalProps) => {
    const [search, setSearch] = useState('');
    
    // Filtro local pelo nome do evento
    const filteredOptions = options.filter(opt => 
        opt.nome.toLowerCase().includes(search.toLowerCase())
    );

    if (!isOpen) return null;

    return (
        // Z-Index 70: Acima do Sidebar (60)
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
             {/* Backdrop */}
             <div 
                className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
                onClick={onClose} 
             />
             
             {/* Card do Modal */}
             <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <CalendarClock className="w-5 h-5 text-[#e30613]" />
                        Selecionar Evento
                    </h3>
                    <button 
                        onClick={onClose} 
                        className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Barra de Busca */}
                <div className="p-4 bg-gray-50 border-b border-gray-100">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input 
                            autoFocus
                            type="text"
                            placeholder="Buscar evento por nome..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#e30613] outline-none transition-all"
                        />
                    </div>
                </div>

                {/* Lista de Eventos */}
                <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                    {filteredOptions.length === 0 ? (
                        <div className="py-8 text-center flex flex-col items-center gap-2 text-gray-400">
                            <Calendar className="w-8 h-8 opacity-20" />
                            <span className="text-sm">Nenhum evento encontrado.</span>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {filteredOptions.map((opt) => (
                                <button
                                    key={opt.id}
                                    onClick={() => onSelect(opt.id)}
                                    className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#e30613]/90 text-sm font-medium text-gray-700 hover:text-white transition-colors flex items-center justify-between group"
                                >
                                    <div className="flex flex-col">
                                        <span className="font-semibold">{opt.nome}</span>
                                        {/* Se tiver código ou data no futuro, pode por aqui */}
                                        {/* <span className="text-xs text-gray-400">Cód: {opt.id}</span> */}
                                    </div>
                                    <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-3 border-t border-gray-100 text-xs text-center text-gray-400 bg-gray-50">
                    {filteredOptions.length} evento(s) disponível(is)
                </div>
             </div>
        </div>
    );
};