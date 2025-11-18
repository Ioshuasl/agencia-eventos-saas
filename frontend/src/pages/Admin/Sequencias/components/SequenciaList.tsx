import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import { PencilIcon, TrashIcon, MoreVertical } from "lucide-react"; 

// Imports do shadcn/ui para Menus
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

interface SequenciaListProps {
  sequencias: SequenciaInterface[];
  onEdit: (sequencia: SequenciaInterface) => void;
  onDelete: (nome: string) => void;
}

const SequenciaList = ({ sequencias, onEdit, onDelete }: SequenciaListProps) => {
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">
                Nome da Sequência
              </th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">
                Próximo Valor
              </th>
              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sequencias.length > 0 ? (
              sequencias.map((sequencia) => (
                <ContextMenu key={sequencia.nome}> 
                  <ContextMenuTrigger asChild>
                    <tr 
                      className="hover:bg-gray-50 transition-all duration-200 cursor-pointer"
                      // Abre a edição ao clicar na linha, igual ao ClienteList
                      onClick={() => onEdit(sequencia)} 
                    > 
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {sequencia.nome}
                        {/* Tag para a sequência 'evento' que é protegida */}
                        {sequencia.nome === 'evento' && (
                          <span className="ml-2 rounded bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                            Sistema
                          </span>
                        )}
                      </td> 
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {sequencia.proximo_valor}
                      </td> 
                      
                      {/* Célula de Ações com Dropdown (igual ao ClienteList) */}
                      <td 
                        className="px-6 py-4 text-sm text-right font-medium"
                        // Impede que o clique no botão de ações acione o onClick da linha
                        onClick={(e) => e.stopPropagation()}
                      > 
                         <DropdownMenu>
                           <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                               <MoreVertical className="w-5 h-5" />
                             </Button>
                           </DropdownMenuTrigger>
                           <DropdownMenuContent align="end" className="w-48 bg-white border-gray-300">
                              <DropdownMenuItem 
                                className="cursor-pointer group"
                                onSelect={() => onEdit(sequencia)} 
                              >
                                <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                <span>Editar</span>
                              </DropdownMenuItem>
                              
                              {/* Só permite deletar se NÃO for 'evento' */}
                              {sequencia.nome !== 'evento' && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                                    onSelect={(e) => {
                                      e.preventDefault(); 
                                      onDelete(sequencia.nome);
                                    }}
                                  >
                                    <TrashIcon className="mr-2 h-4 w-4" />
                                    <span>Excluir</span>
                                  </DropdownMenuItem>
                                </>
                              )}
                           </DropdownMenuContent>
                         </DropdownMenu>
                      </td>
                    </tr>
                  </ContextMenuTrigger>

                  {/* Menu de Contexto (clique direito) */}
                  <ContextMenuContent className="w-48 bg-white border-gray-300"> 
                    <ContextMenuItem 
                      className="cursor-pointer group"
                      onSelect={() => onEdit(sequencia)} 
                    >
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                      <span>Editar</span>
                    </ContextMenuItem>
                    
                    {/* Só permite deletar se NÃO for 'evento' */}
                    {sequencia.nome !== 'evento' && (
                      <>
                        <ContextMenuSeparator />
                        <ContextMenuItem 
                          className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                          onSelect={(e) => {
                            e.preventDefault(); 
                            onDelete(sequencia.nome); 
                          }}
                        >
                          <TrashIcon className="mr-2 h-4 w-4" />
                          <span>Excluir</span>
                        </ContextMenuItem>
                      </>
                    )}
                  </ContextMenuContent>
                </ContextMenu>
              ))
            ) : (
              // Estado Vazio (colSpan = 3)
              <tr> 
                <td colSpan={3} className="px-6 py-12 text-center text-sm text-gray-500"> 
                  Nenhuma sequência de configuração encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SequenciaList;