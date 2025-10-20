import { type UsuarioInterface } from "../../../../types/Usuario/UsuarioInterface"; //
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

interface UsuarioListProps {
  usuarios: UsuarioInterface[]; //
  onEdit: (usuario: UsuarioInterface) => void; //
  onDelete: (id: number) => void; //
}

const UsuarioList = ({ usuarios, onEdit, onDelete }: UsuarioListProps) => { //
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Username</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">CPF</th>
              {/* Coluna de Ações Rápidas */}
              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {usuarios.length > 0 ? ( //
              usuarios.map((usuario) => ( //
                // ContextMenu envolve a linha para clique direito
                <ContextMenu key={usuario.id}> 
                  <ContextMenuTrigger asChild>
                    <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu"> 
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{usuario.nome}</td> 
                      <td className="px-6 py-4 text-sm text-gray-500">{usuario.username}</td> 
                      <td className="px-6 py-4 text-sm text-gray-500">{usuario.email}</td> 
                      <td className="px-6 py-4 text-sm text-gray-500">{usuario.cpf || 'N/A'}</td> 
                      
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
                                onSelect={() => onEdit(usuario)} // Chama onEdit no clique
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
                                  onDelete(usuario.id); // Chama onDelete no clique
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
                      onSelect={() => onEdit(usuario)} 
                    >
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                      <span>Editar</span>
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem 
                      className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                      onSelect={(e) => {
                        e.preventDefault(); 
                        onDelete(usuario.id); 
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
                {/* O colSpan aqui deve ser 5 (Nome, Username, Email, CPF, Ações) */}
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500"> 
                  Nenhum usuário encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsuarioList;