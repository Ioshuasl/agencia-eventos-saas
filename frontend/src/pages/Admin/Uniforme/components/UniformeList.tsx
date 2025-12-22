import { type UniformeInterface } from "../../../../types/Evento/UniformeInterface";
import { PencilIcon, TrashIcon, MoreVertical, Shirt } from "lucide-react";
import { Button } from '@/components/ui/Button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface UniformeListProps {
  uniformes: UniformeInterface[];
  onEdit: (uniforme: UniformeInterface) => void;
  onDelete: (id: number) => void;
}

const UniformeList = ({ uniformes, onEdit, onDelete }: UniformeListProps) => {
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Preview</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Nome</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase">Peças (Superior/Inferior)</th>
              <th className="relative px-6 py-3 text-right"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {uniformes.length > 0 ? (
              uniformes.map((uniforme) => (
                <ContextMenu key={uniforme.id}>
                  <ContextMenuTrigger asChild>
                    <tr 
                      className="hover:bg-gray-50 transition-all cursor-pointer"
                      onClick={() => onEdit(uniforme)}
                    >
                      <td className="px-6 py-4">
                        {uniforme.foto_url ? (
                          <img src={uniforme.foto_url} alt={uniforme.nome} className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
                            <Shirt className="w-5 h-5" />
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{uniforme.nome}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {uniforme.parte_superior || 'N/A'} / {uniforme.parte_inferior || 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-sm text-right font-medium" onClick={(e) => e.stopPropagation()}>
                         <DropdownMenu>
                           <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="text-gray-500">
                               <MoreVertical className="w-5 h-5" />
                             </Button>
                           </DropdownMenuTrigger>
                           <DropdownMenuContent align="end" className="w-48 bg-white border-gray-300">
                              <DropdownMenuItem onSelect={() => onEdit(uniforme)}>
                                <PencilIcon className="mr-2 h-4 w-4" /> Editar
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-red-600 focus:text-red-700" 
                                onSelect={() => onDelete(uniforme.id)}
                              >
                                <TrashIcon className="mr-2 h-4 w-4" /> Excluir
                              </DropdownMenuItem>
                           </DropdownMenuContent>
                         </DropdownMenu>
                      </td>
                    </tr>
                  </ContextMenuTrigger>
                  <ContextMenuContent className="w-48 bg-white border-gray-300">
                    <ContextMenuItem onSelect={() => onEdit(uniforme)}>
                      <PencilIcon className="mr-2 h-4 w-4" /> Editar
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem className="text-red-600" onSelect={() => onDelete(uniforme.id)}>
                      <TrashIcon className="mr-2 h-4 w-4" /> Excluir
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-500">Nenhum uniforme encontrado.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UniformeList;