import { type FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { 
  PencilIcon, 
  TrashIcon, 
  FileText, 
  ListChecks, 
} from "lucide-react";

interface FormularioListProps {
  formularios: FormularioInterface[];
  onEdit: (formulario: FormularioInterface) => void;
  onDelete: (id: number) => void;
}

const FormularioList = ({ formularios, onEdit, onDelete }: FormularioListProps) => {

  if (formularios.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-xl border border-dashed border-gray-300 text-center">
            <div className="bg-gray-50 p-3 rounded-full mb-3">
                <FileText className="w-6 h-6 text-gray-400" />
            </div>
            <h3 className="text-sm font-medium text-gray-900">Nenhum formulário cadastrado</h3>
            <p className="mt-1 text-sm text-gray-500">Crie um novo modelo para começar.</p>
        </div>
    );
  }

  return (
    <div className="space-y-3">
      
      {/* HEADER DESKTOP */}
      <div className="hidden md:grid md:grid-cols-12 gap-4 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
         <div className="col-span-5">Tipo de Evento</div>
         <div className="col-span-3">Campos Configurados</div>
         <div className="col-span-2">Status</div>
         <div className="col-span-2 text-right">Ações</div>
      </div>

      {/* LISTA */}
      <div className="flex flex-col gap-3">
        {formularios.map((formulario) => (
          <div 
            key={formulario.id} 
            onClick={() => onEdit(formulario)}
            className="group relative bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:border-[#e30613]/30 transition-all duration-200 cursor-pointer"
          >
             <div className="grid grid-cols-1 md:grid-cols-12 gap-y-3 md:gap-4 items-center">
                
                {/* 1. Identificação */}
                <div className="md:col-span-5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-100 shrink-0 flex items-center justify-center text-[#e30613]">
                      <FileText size={20} />
                    </div>
                    <div className="flex flex-col min-w-0">
                        <h3 className="font-bold text-gray-900 group-hover:text-[#e30613] transition-colors truncate text-base">
                          {formulario.tipo_evento?.nome || "Sem Tipo Definido"}
                        </h3>
                    </div>
                </div>

                {/* 2. Quantidade de Campos */}
                <div className="md:col-span-3 flex items-center gap-2 text-sm text-gray-600">
                    <ListChecks className="w-4 h-4 text-gray-400" />
                    <span className="font-medium">
                        {formulario.campos?.length || 0} {formulario.campos?.length === 1 ? 'campo' : 'campos'}
                    </span>
                </div>

                {/* 3. Status */}
                <div className="md:col-span-2 flex items-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                        Ativo
                    </span>
                </div>

                {/* 4. Ações */}
                <div className="md:col-span-2 flex items-center justify-end gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 mt-2 md:mt-0">
                    <button 
                        onClick={(e) => { e.stopPropagation(); onEdit(formulario); }}
                        className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Editar"
                    >
                        <PencilIcon size={16} />
                    </button>
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDelete(formulario.id); }}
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

export default FormularioList;