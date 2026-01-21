import { type FornecedorInterface as BaseFornecedorInterface } from "../../../../types/Fornecedor/FornecedorInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { 
  PencilIcon, 
  TrashIcon, 
  MapPin, 
  Phone, 
  Building2, 
  Star,
  Tag
} from "lucide-react"; 
import { cn } from "@/lib/utils";
import { type CategoriaFornecedor } from "@/api/Fornecedor/CategoriaService";

type FornecedorExpandido = BaseFornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
  categoria?: CategoriaFornecedor; 
};

interface FornecedorListProps {
  fornecedores: FornecedorExpandido[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}

const getRatingColor = (score: number) => {
    if (score >= 4.5) return "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (score >= 4.0) return "bg-green-100 text-green-700 border-green-200";
    if (score >= 3.0) return "bg-yellow-50 text-yellow-700 border-yellow-200";
    return "bg-red-50 text-red-700 border-red-200";
};

const FornecedorList = ({ fornecedores, onEdit, onDelete }: FornecedorListProps) => {
  
  if (fornecedores.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-xl border border-dashed border-gray-300 text-center">
            <div className="bg-gray-50 p-3 rounded-full mb-3">
                <Building2 className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">Nenhum fornecedor encontrado</h3>
            <p className="mt-1 text-sm text-gray-500">Tente ajustar os filtros ou cadastre um novo fornecedor.</p>
        </div>
    );
  }

  return (
    <div className="space-y-3">
      
      {/* HEADER DESKTOP */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
         <div className="col-span-4">Fornecedor / Categoria</div>
         <div className="col-span-3">Contato</div>
         <div className="col-span-2">Localização</div>
         <div className="col-span-2">Avaliação</div>
         <div className="col-span-1 text-right">Ações</div>
      </div>

      {/* LISTA DE CARDS */}
      <div className="flex flex-col gap-3">
        {fornecedores.map((fornecedor) => {
            const avaliacoes = fornecedor.avaliacoes || [];
            let mediaNotas: number | null = null;
            if (avaliacoes.length > 0) {
                const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
                mediaNotas = totalNotas / avaliacoes.length;
            }

            return (
              <div 
                key={fornecedor.id} 
                onClick={() => onEdit(fornecedor.id)}
                className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-200 cursor-pointer"
              >
                 <div className="grid grid-cols-1 md:grid-cols-12 gap-y-3 md:gap-4 items-center">
                    
                    {/* 1. Info e Categoria */}
                    <div className="md:col-span-4 flex flex-col justify-center">
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-gray-900 group-hover:text-[#e30613] transition-colors truncate text-base">
                              {fornecedor.nome}
                            </h3>
                        </div>
                        <div className="flex flex-wrap gap-2 items-center text-xs text-gray-500">
                           <span className="flex items-center gap-1 truncate"><Building2 size={10}/> {fornecedor.cnpj}</span>
                           {/* Exibição da Categoria */}
                           {fornecedor.categoria && (
                             <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                               <Tag className="w-3 h-3 mr-1" />
                               {fornecedor.categoria.nome}
                             </span>
                           )}
                        </div>
                    </div>

                    {/* 2. Contato (SEM REPRESENTANTE) */}
                    <div className="md:col-span-3 flex items-center md:items-start text-sm text-gray-600">
                        <div className="flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-md border border-gray-100 md:bg-transparent md:px-0 md:py-0 md:border-none">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            <span className="font-medium text-xs md:text-sm">{fornecedor.telefone || '-'}</span>
                        </div>
                    </div>

                    {/* 3. Localização */}
                    <div className="md:col-span-2 flex items-center">
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            {fornecedor.endereco ? (
                                <span className="truncate text-xs md:text-sm">{fornecedor.endereco.cidade} - {fornecedor.endereco.estado}</span>
                            ) : (
                                <span className="text-gray-400 italic text-xs">N/A</span>
                            )}
                        </div>
                    </div>

                    {/* 4. Avaliação */}
                    <div className="md:col-span-2 flex items-center">
                        {mediaNotas !== null ? (
                            <div className={cn(
                                "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold shadow-sm transition-colors",
                                getRatingColor(mediaNotas)
                            )}>
                                <Star className="w-3.5 h-3.5 fill-current" />
                                <span>{mediaNotas.toFixed(1)}</span>
                            </div>
                        ) : (
                            <span className="text-xs text-gray-400 italic bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                Sem avaliação
                            </span>
                        )}
                    </div>

                    {/* 5. Ações */}
                    <div className="md:col-span-1 flex items-center justify-end gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 mt-2 md:mt-0">
                        <button 
                            onClick={(e) => { e.stopPropagation(); onEdit(fornecedor.id); }}
                            className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                            title="Editar"
                        >
                            <PencilIcon size={16} />
                        </button>
                        
                        <button 
                            onClick={(e) => { e.stopPropagation(); onDelete(fornecedor.id); }}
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

export default FornecedorList;