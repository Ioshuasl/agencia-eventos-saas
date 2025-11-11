// src/pages/Admin/Formularios/components/FormularioList.tsx (Atualizado)

import { type FormularioInterface } from '@/types/Formulario/FormularioInterface';
import { PencilIcon, TrashIcon, MoreVertical } from "lucide-react";
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// --- (1) ADICIONADO: Imports do ContextMenu ---
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
// ------------------------------------------

interface FormularioListProps {
  formularios: FormularioInterface[];
  onEdit: (formulario: FormularioInterface) => void;
  onDelete: (id: number) => void;
  isLoading: boolean;
}

const FormularioList = ({ formularios, onEdit, onDelete, isLoading }: FormularioListProps) => {

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          {/* ... (thead mantido) ... */}
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Título</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Tipo de Evento</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nº de Campos</th>
              <th className="relative px-6 py-3 text-right">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">
                  Carregando formulários...
                </td>
              </tr>
            ) : formularios.length > 0 ? (
              formularios.map((formulario) => (
                
                // --- (2) ADICIONADO: Wrapper do ContextMenu ---
                <ContextMenu key={formulario.id}>
                  <ContextMenuTrigger asChild>
                    {/* A linha da tabela agora é o 'gatilho' do menu */}
                    <tr 
                      className="hover:bg-gray-50 transition-all duration-200 data-[state=open]:bg-gray-100"
                    >
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formulario.id}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {formulario.titulo}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        <Badge variant="default">
                          {formulario.tipo_evento?.nome}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {formulario.campos?.length || 0}
                      </td>
                      <td className="px-6 py-4 text-sm text-right font-medium">
                        {/* O DropdownMenu (3 pontos) foi mantido */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                              <MoreVertical className="w-5 h-5" />
                              <span className="sr-only">Abrir menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 bg-white">
                            <DropdownMenuItem
                              className="cursor-pointer group p-2 focus:bg-[#e30613]/10 focus:text-[#e30613]"
                              onSelect={() => onEdit(formulario)}
                            >
                              <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-[#e30613] group-focus:text-[#e30613]" />
                              <span className="text-gray-700 group-hover:text-[#e30613] group-focus:text-[#e30613]">Editar</span>
                            </DropdownMenuItem>
                            
                            <DropdownMenuItem
                              className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50 p-2"
                              onSelect={(e) => {
                                e.preventDefault();
                                onDelete(formulario.id);
                              }}
                            >
                              <TrashIcon className="mr-2 h-4 w-4" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  </ContextMenuTrigger>

                  {/* --- (3) ADICIONADO: Conteúdo do ContextMenu --- */}
                  <ContextMenuContent className="w-48 bg-white">
                    <ContextMenuItem
                      className="cursor-pointer group p-2 focus:bg-[#e30613]/10 focus:text-[#e30613]"
                      onSelect={() => onEdit(formulario)}
                    >
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-[#e30613] group-focus:text-[#e30613]" />
                      <span className="text-gray-700 group-hover:text-[#e30613] group-focus:text-[#e30613]">Editar</span>
                    </ContextMenuItem>
                    
                    <ContextMenuItem
                      className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50 p-2"
                      onSelect={(e) => {
                        e.preventDefault();
                        onDelete(formulario.id);
                      }}
                    >
                      <TrashIcon className="mr-2 h-4 w-4" />
                      <span>Excluir</span>
                    </ContextMenuItem>
                  </ContextMenuContent>
                  {/* ------------------------------------------- */}
                </ContextMenu>
                // --- Fim do Wrapper ---

              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500">
                  Nenhum formulário (template) encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FormularioList;