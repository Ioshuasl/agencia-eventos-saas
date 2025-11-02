import { type FornecedorInterface } from "../../../../types/Fornecedor/FornecedorInterface"; //
// Importa o ícone para o menu de ações rápidas
import { PencilIcon, TrashIcon, MoreVertical } from "lucide-react"; //

// Imports do shadcn/ui
// TODO: Ajuste os caminhos de importação
import { Button } from '../../../../components/ui/Button';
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

// Define as propriedades que o componente espera receber
interface FornecedorListProps {
  fornecedores: FornecedorInterface[]; //
  onEdit: (fornecedor: FornecedorInterface) => void; //
  onDelete: (id: number) => void; //
}

const FornecedorList = ({ fornecedores, onEdit, onDelete }: FornecedorListProps) => { //
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">CNPJ</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Telefone</th>
              {/* Coluna de Ações Rápidas */}
              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {fornecedores.length > 0 ? ( //
              fornecedores.map((fornecedor) => ( //
                // ContextMenu envolve a linha para clique direito
                <ContextMenu key={fornecedor.id}> 
                  <ContextMenuTrigger asChild>
                    <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu"> 
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{fornecedor.nome}</td> 
                      <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.cnpj}</td> 
                      <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.telefone}</td> 
                      
                      {/* Coluna de Ação Rápida com DropdownMenu */}
                      <td className="px-6 py-4 text-sm text-right font-medium"> 
                         <DropdownMenu>
                           <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                               <MoreVertical className="w-5 h-5" />
                               <span className="sr-only">Abrir menu</span>
                             </Button>
                           </DropdownMenuTrigger>
                           <DropdownMenuContent align="end" className="w-48 bg-white border-gray-300">
                              {/* Item Editar */}
                              <DropdownMenuItem 
                                className="cursor-pointer group"
                                onSelect={() => onEdit(fornecedor)} // Chama onEdit no clique
                              >
                                <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                <span>Editar</span>
                              </DropdownMenuItem>
                              
                              <DropdownMenuSeparator />

                              {/* Item Excluir */}
                              <DropdownMenuItem 
                                className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                                onSelect={(e) => {
                                  e.preventDefault(); 
                                  onDelete(fornecedor.id); // Chama onDelete no clique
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

                  {/* Conteúdo do Context Menu (igual ao Dropdown) */}
                  <ContextMenuContent className="w-48 bg-white border-gray-300"> 
                    <ContextMenuItem 
                      className="cursor-pointer group"
                      onSelect={() => onEdit(fornecedor)} 
                    >
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                      <span>Editar</span>
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem 
                      className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                      onSelect={(e) => {
                        e.preventDefault(); 
                        onDelete(fornecedor.id); 
                      }}
                    >
                      <TrashIcon className="mr-2 h-4 w-4" />
                      <span>Excluir</span>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              ))
            ) : (
              <tr> 
                {/* O colSpan aqui deve ser 4 (Nome, CNPJ, Telefone, Ações) */}
                <td colSpan={4} className="px-6 py-12 text-center text-sm text-gray-500"> 
                  Nenhum fornecedor encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FornecedorList;