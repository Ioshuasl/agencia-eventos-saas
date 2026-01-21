import { useState } from 'react';
import { type PromotoraInterface as BasePromotoraInterface } from "../../../../types/Promotora/PromotoraInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { type PerfilPromotoraInterface } from '@/types/Promotora/PerfilPromotoraInterface';
import { SituacaoPromotoraEnum } from "../../../../enum/SituacaoPromotoraEnum";
import { 
  PencilIcon, 
  TrashIcon, 
  MapPin, 
  User, 
  Star,
  Instagram,
  Phone,
  PlusCircle,
  Check,
  X
} from "lucide-react"; 
import { cn } from "@/lib/utils";

// Interfaces Auxiliares
interface EnderecoInterface {
  cidade: string;
  estado: string;
}

type PromotoraComAvaliacoes = BasePromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  foto_url: string | null;
  endereco: EnderecoInterface;
  perfis?: PerfilPromotoraInterface[];
};

interface PromotoraListProps {
  promotoras: PromotoraComAvaliacoes[];
  todosPerfis: PerfilPromotoraInterface[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onQuickUpdate: (id: number, data: { situacao?: SituacaoPromotoraEnum, perfis?: number[] }) => void;
}

// Helper para cor da nota
const getRatingColor = (score: number) => {
    if (score >= 4.5) return "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (score >= 4.0) return "bg-green-100 text-green-700 border-green-200";
    if (score >= 3.0) return "bg-yellow-50 text-yellow-700 border-yellow-200";
    return "bg-red-50 text-red-700 border-red-200";
};

const PromotoraList = ({ promotoras, todosPerfis, onEdit, onDelete, onQuickUpdate }: PromotoraListProps) => {
  // Estado para controlar qual dropdown de perfil está aberto
  const [openProfileDropdownId, setOpenProfileDropdownId] = useState<number | null>(null);
  
  if (promotoras.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-xl border border-dashed border-gray-300 text-center">
            <div className="bg-gray-50 p-3 rounded-full mb-3">
                <User className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">Nenhuma promotora encontrada</h3>
            <p className="mt-1 text-sm text-gray-500">Tente ajustar os filtros ou cadastre uma nova promotora.</p>
        </div>
    );
  }

  // Lógica para adicionar/remover perfil
  const handleToggleProfile = (promotora: PromotoraComAvaliacoes, perfilId: number) => {
    const currentIds = promotora.perfis?.map(p => p.id) || [];
    let newIds: number[];
    if (currentIds.includes(perfilId)) {
        newIds = currentIds.filter(id => id !== perfilId);
    } else {
        newIds = [...currentIds, perfilId];
    }
    onQuickUpdate(promotora.id, { perfis: newIds });
  };

  return (
    <div className="space-y-3">
      
      {/* Backdrop transparente para fechar dropdowns ao clicar fora */}
      {openProfileDropdownId !== null && (
        <div 
            className="fixed inset-0 z-10 bg-transparent" 
            onClick={() => setOpenProfileDropdownId(null)}
        />
      )}

      {/* HEADER DESKTOP */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
         <div className="col-span-4">Promotora</div>
         <div className="col-span-3">Status / Perfis</div>
         <div className="col-span-2">Localização</div>
         <div className="col-span-2">Avaliação</div>
         <div className="col-span-1 text-right">Ações</div>
      </div>

      {/* LISTA DE CARDS */}
      <div className="flex flex-col gap-3">
        {promotoras.map((promotora) => {
            const media = (promotora.avaliacoes?.reduce((a, b) => a + b.nota, 0) || 0) / (promotora.avaliacoes?.length || 1);
            const hasAvaliacoes = promotora.avaliacoes && promotora.avaliacoes.length > 0;
            const isDropdownOpen = openProfileDropdownId === promotora.id;

            return (
              <div 
                key={promotora.id} 
                onClick={() => onEdit(promotora.id)} // <--- CLIQUE NA ROW
                className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-200 cursor-pointer"
              >
                 <div className="grid grid-cols-1 md:grid-cols-12 gap-y-3 md:gap-4 items-center">
                    
                    {/* 1. Promotora Info */}
                    <div className="md:col-span-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center">
                          {promotora.foto_url ? (
                            <img src={promotora.foto_url} alt={promotora.nome} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                            <h3 className="font-semibold text-gray-900 group-hover:text-[#e30613] transition-colors truncate text-base">
                              {promotora.nome}
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                               {promotora.instagram && (
                                 <span className="flex items-center gap-1 truncate hover:text-[#e30613]">
                                   <Instagram size={10} /> {promotora.instagram}
                                 </span>
                               )}
                               <span className="flex items-center gap-1 truncate">
                                 <Phone size={10} /> {promotora.telefone}
                               </span>
                            </div>
                        </div>
                    </div>

                    {/* 2. Status & Perfis (QUICK EDIT) */}
                    {/* onClick stopPropagation impede abrir o modal ao clicar nestes controles */}
                    <div className="md:col-span-3 flex flex-col justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                         
                         {/* Status Select (Nativo) */}
                         <div className="relative w-fit">
                            <select
                                value={promotora.situacao}
                                onChange={(e) => onQuickUpdate(promotora.id, { situacao: e.target.value as SituacaoPromotoraEnum })}
                                className={cn(
                                    "appearance-none cursor-pointer text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border outline-none focus:ring-2 focus:ring-offset-1 focus:ring-gray-200",
                                    promotora.situacao === SituacaoPromotoraEnum.ATIVO 
                                        ? "bg-green-50 text-green-700 border-green-200" 
                                        : "bg-red-50 text-red-700 border-red-200"
                                )}
                            >
                                <option value={SituacaoPromotoraEnum.ATIVO}>Ativo</option>
                                <option value={SituacaoPromotoraEnum.INATIVO}>Inativo</option>
                            </select>
                         </div>
                         
                         {/* Perfis Tags & Dropdown Toggle */}
                         <div className="relative">
                             <div onClick={() => setOpenProfileDropdownId(isDropdownOpen ? null : promotora.id)} className="flex flex-wrap gap-1 items-center">
                                {promotora.perfis && promotora.perfis.length > 0 ? (
                                    promotora.perfis.slice(0, 2).map(p => (
                                        <span key={p.id} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded border border-gray-200 truncate max-w-[80px]">
                                            {p.nome}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-[10px] text-gray-400 italic">Sem perfil</span>
                                )}
                                
                                {promotora.perfis && promotora.perfis.length > 2 && (
                                    <span className="text-[10px] bg-gray-50 text-gray-500 px-1 py-0.5 rounded">+{promotora.perfis.length - 2}</span>
                                )}

                                {/* Botão para abrir Dropdown */}
                                <button
                                    onClick={() => setOpenProfileDropdownId(isDropdownOpen ? null : promotora.id)}
                                    className="ml-1 text-gray-400 hover:text-[#e30613] hover:bg-red-50 rounded-full p-0.5 transition-colors"
                                    title="Gerenciar Perfis"
                                >
                                    <PlusCircle size={14} />
                                </button>
                             </div>

                             {/* DROPDOWN CUSTOMIZADO LEVE */}
                             {isDropdownOpen && (
                                <div className="absolute top-full left-0 mt-1 w-56 max-h-60 overflow-y-auto bg-white border border-gray-200 shadow-xl rounded-lg z-20 p-1 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-100">
                                    <div className="flex justify-between items-center px-2 py-1.5 border-b border-gray-100 mb-1">
                                        <span className="text-xs font-bold text-gray-700">Selecione Perfis</span>
                                        <button onClick={() => setOpenProfileDropdownId(null)} className="text-gray-400 hover:text-gray-600"><X size={12}/></button>
                                    </div>
                                    {todosPerfis.map(perfil => {
                                        const isSelected = promotora.perfis?.some(p => p.id === perfil.id);
                                        return (
                                            <button
                                                key={perfil.id}
                                                onClick={() => handleToggleProfile(promotora, perfil.id)}
                                                className={cn(
                                                    "text-left px-2 py-1.5 text-xs rounded-md flex items-center justify-between transition-colors",
                                                    isSelected ? "bg-red-50 text-red-700 font-medium" : "hover:bg-gray-50 text-gray-600"
                                                )}
                                            >
                                                {perfil.nome}
                                                {isSelected && <Check size={12} />}
                                            </button>
                                        )
                                    })}
                                    {todosPerfis.length === 0 && <span className="p-2 text-xs text-gray-400 text-center">Nenhum perfil cadastrado.</span>}
                                </div>
                             )}
                         </div>
                    </div>

                    {/* 3. Localização */}
                    <div className="md:col-span-2 flex items-center">
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            {promotora.endereco ? (
                                <span className="truncate text-xs md:text-sm">{promotora.endereco.cidade} - {promotora.endereco.estado}</span>
                            ) : (
                                <span className="text-gray-400 italic text-xs">N/A</span>
                            )}
                        </div>
                    </div>

                    {/* 4. Avaliação */}
                    <div className="md:col-span-2 flex items-center">
                        {hasAvaliacoes ? (
                            <div className={cn(
                                "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold shadow-sm transition-colors",
                                getRatingColor(media)
                            )}>
                                <Star className="w-3.5 h-3.5 fill-current" />
                                <span>{media.toFixed(1)}</span>
                                <span className="text-[9px] font-normal opacity-70 ml-0.5">({promotora.avaliacoes!.length})</span>
                            </div>
                        ) : (
                            <span className="text-xs text-gray-400 italic bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                Sem avaliação
                            </span>
                        )}
                    </div>

                    {/* 5. Ações */}
                    <div className="md:col-span-1 flex items-center justify-end gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 mt-2 md:mt-0" onClick={(e) => e.stopPropagation()}>
                        <button 
                            onClick={() => onEdit(promotora.id)}
                            className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                            title="Editar"
                        >
                            <PencilIcon size={16} />
                        </button>
                        
                        <button 
                            onClick={() => onDelete(promotora.id)}
                            className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                            title="Excluir"
                        >
                            <TrashIcon size={16} />
                        </button>
                    </div>

                 </div>
              </div>
            );
        })}
      </div>
    </div>
  );
};

export default PromotoraList;