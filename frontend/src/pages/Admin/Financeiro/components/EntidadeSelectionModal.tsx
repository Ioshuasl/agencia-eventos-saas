import { Plus, Search, Users, X } from "lucide-react";
import { useState } from "react";

export const EntidadeSelectionModal = ({ 
    isOpen, onClose, title, options, onSelect 
}: { 
    isOpen: boolean; 
    onClose: () => void; 
    title: string; 
    options: { value: string; label: string }[]; 
    onSelect: (id: number) => void;
}) => {
    const [search, setSearch] = useState('');
    
    // Filtro local simples
    const filteredOptions = options.filter(opt => 
        opt.label.toLowerCase().includes(search.toLowerCase())
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
             {/* Backdrop Escuro (Z-Index maior que o Sidebar) */}
             <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={onClose} />
             
             {/* Conteúdo do Modal */}
             <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-gray-800 capitalize flex items-center gap-2">
                        <Users className="w-5 h-5 text-[#e30613]" />
                        {title}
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
                            placeholder="Buscar por nome..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#e30613] outline-none"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                    {filteredOptions.length === 0 ? (
                        <div className="py-8 text-center text-gray-400 text-sm">
                            Nenhum resultado encontrado.
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {filteredOptions.map((opt) => (
                                <button
                                    key={opt.value}
                                    onClick={() => onSelect(Number(opt.value))}
                                    className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#e30613]/90 text-sm font-medium text-gray-700 hover:text-white transition-colors flex items-center justify-between group"
                                >
                                    {opt.label}
                                    <Plus className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-3 border-t border-gray-100 text-xs text-center text-gray-400 bg-gray-50">
                    Exibindo {filteredOptions.length} registro(s)
                </div>
             </div>
        </div>
    );
};