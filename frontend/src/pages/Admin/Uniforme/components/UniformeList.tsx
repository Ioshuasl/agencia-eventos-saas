import { type UniformeInterface } from "../../../../types/Evento/UniformeInterface";
import { 
  PencilIcon, 
  TrashIcon, 
  Shirt, 
  Layers, 
  Footprints,
} from "lucide-react";

interface UniformeListProps {
  uniformes: UniformeInterface[];
  onEdit: (uniforme: UniformeInterface) => void;
  onDelete: (id: number) => void;
}

const UniformeList = ({ uniformes, onEdit, onDelete }: UniformeListProps) => {
  
  if (uniformes.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-xl border border-dashed border-gray-300 text-center">
            <div className="bg-gray-50 p-3 rounded-full mb-3">
                <Shirt className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">Nenhum uniforme encontrado</h3>
            <p className="mt-1 text-sm text-gray-500">Cadastre um novo padrão de uniforme para começar.</p>
        </div>
    );
  }

  return (
    <div className="space-y-3">
      
      {/* HEADER DESKTOP (Oculto no mobile) */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
         <div className="col-span-4">Identificação</div>
         <div className="col-span-3">Parte Superior / Inferior</div>
         <div className="col-span-3">Calçados / Acessórios</div>
         <div className="col-span-2 text-right">Ações</div>
      </div>

      {/* LISTA DE CARDS */}
      <div className="flex flex-col gap-3">
        {uniformes.map((uniforme) => (
          <div 
            key={uniforme.id} 
            onClick={() => onEdit(uniforme)}
            className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-200 cursor-pointer"
          >
             <div className="grid grid-cols-12 gap-y-3 md:gap-4 items-center">
                
                {/* 1. Foto e Nome (Mobile: 8 colunas | Desktop: 4 colunas) */}
                <div className="col-span-8 md:col-span-4 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center">
                      {uniforme.foto_url ? (
                        <img src={uniforme.foto_url} alt={uniforme.nome} className="w-full h-full object-cover" />
                      ) : (
                        <Shirt className="w-6 h-6 text-gray-300" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                        <h3 className="font-semibold text-gray-900 group-hover:text-[#e30613] transition-colors truncate text-sm md:text-base">
                          {uniforme.nome}
                        </h3>
                        {/* No mobile, mostramos um resumo curto se houver espaço, ou ocultamos */}
                        <span className="md:hidden text-[10px] text-gray-400 truncate">
                           Toque para editar
                        </span>
                    </div>
                </div>

                {/* 2. Peças Principais (Oculto no Mobile) */}
                <div className="hidden md:flex md:col-span-3 flex-col justify-center gap-1">
                     <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Shirt size={12} className="text-gray-400 shrink-0"/>
                        <span className="truncate">{uniforme.parte_superior || '---'}</span>
                     </div>
                     <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Layers size={12} className="text-gray-400 shrink-0"/>
                        <span className="truncate">{uniforme.parte_inferior || '---'}</span>
                     </div>
                </div>

                {/* 3. Detalhes Extras (Oculto no Mobile) */}
                <div className="hidden md:flex md:col-span-3 flex-col justify-center gap-1">
                     <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Footprints size={12} className="text-gray-400 shrink-0"/>
                        <span className="truncate">{uniforme.calcados || '---'}</span>
                     </div>
                     {uniforme.beleza_acessorios && (
                        <span className="text-[10px] text-gray-400 truncate pl-5">
                           + {uniforme.beleza_acessorios}
                        </span>
                     )}
                </div>

                {/* 4. Ações (Mobile: 4 colunas | Desktop: 2 colunas) */}
                <div className="col-span-4 md:col-span-2 flex items-center justify-end gap-2 border-l md:border-l-0 border-gray-100 pl-2 md:pl-0">
                    <button 
                        onClick={(e) => { e.stopPropagation(); onEdit(uniforme); }}
                        className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Editar"
                    >
                        <PencilIcon size={16} />
                    </button>
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDelete(uniforme.id); }}
                        className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                        title="Excluir"
                    >
                        <TrashIcon size={16} />
                    </button>
                </div>

             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UniformeList;