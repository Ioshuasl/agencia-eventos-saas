// src/pages/Admin/Formularios/components/FormularioList.tsx (Novo)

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

interface FormularioListProps {
  formularios: FormularioInterface[];
  onEdit: (formulario: FormularioInterface) => void;
  onDelete: (id: number) => void;
  isLoading: boolean;
}

const FormularioList = ({ formularios, onEdit, onDelete, isLoading }: FormularioListProps) => {
  
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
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
                <tr key={formulario.id} className="hover:bg-gray-50 transition-all duration-200">
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {formulario.id}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {formulario.titulo}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {/* Exibe o nome do Tipo de Evento (Graças ao Passo 1) */}
                    <Badge variant="default">
                      {formulario.tipo_evento?.nome}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {/* Exibe a contagem de campos (Graças ao Passo 1) */}
                    {formulario.campos?.length || 0}
                  </td>
                  <td className="px-6 py-4 text-sm text-right font-medium">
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