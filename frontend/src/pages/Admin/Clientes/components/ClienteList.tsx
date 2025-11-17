import { type ClienteInterface as BaseClienteInterface } from "../../../../types/Cliente/ClienteInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
// 2. Importa o componente de estrelas e o novo ícone
import { Rating } from 'react-simple-star-rating';
import { PencilIcon, TrashIcon, MoreVertical, MapPin } from "lucide-react"; 

// Imports do shadcn/ui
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

// --- (INÍCIO DA REFATORAÇÃO) ---
// 3. Define o tipo de cliente que este componente espera
type ClienteComAvaliacoes = BaseClienteInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: { // Garante que o endereço está na interface
    cidade: string;
    estado: string;
  }
};

// 4. Atualiza as props para usar o novo tipo
interface ClienteListProps {
  clientes: ClienteComAvaliacoes[];
  onEdit: (cliente: ClienteComAvaliacoes) => void;
  onDelete: (id: number) => void;
}
// --- (FIM DA REFATORAÇÃO) ---

const ClienteList = ({ clientes, onEdit, onDelete }: ClienteListProps) => {
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome Fantasia</th> 
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">CNPJ</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Representante</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Telefone</th>
              
              {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Localização</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Avaliação Média</th>
              {/* --- (FIM DA REFATORAÇÃO) --- */}
              
              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {clientes.length > 0 ? (
              clientes.map((cliente) => {
                
                // ... (Lógica de média de notas mantida) ...
                const avaliacoes = cliente.avaliacoes || [];
                let mediaNotas: number | null = null;
                if (avaliacoes.length > 0) {
                  const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
                  mediaNotas = totalNotas / avaliacoes.length;
                }

                return (
                  <ContextMenu key={cliente.id}> 
                    <ContextMenuTrigger asChild>
                      <tr 
                        className="hover:bg-gray-50 transition-all duration-200 cursor-pointer"
                        onClick={() => onEdit(cliente)} // <-- Seu onClick na linha
                      > 
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{cliente.nome_fantasia}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{cliente.cnpj}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{cliente.representante}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{cliente.telefone_empresa}</td> 
                        
                        {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                        {/* 7. Nova coluna de Localização */}
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {cliente.endereco ? (
                            <span className="flex items-center">
                              <MapPin className="w-4 h-4 mr-1 text-gray-400 shrink-0" />
                              {cliente.endereco.cidade} - {cliente.endereco.estado}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 italic">N/A</span>
                          )}
                        </td>
                        {/* --- (FIM DA REFATORAÇÃO) --- */}

                        <td className="px-6 py-4 text-sm text-gray-500">
                          {mediaNotas ? (
                            <div className="flex items-center space-x-1" title={`Média: ${mediaNotas.toFixed(1)}`}>
                              <Rating
                                initialValue={mediaNotas}
                                readonly
                                size={16}
                                fillColor="#e30613" // Cor da marca
                                emptyColor="#d1d5db"
                                allowFraction
                                SVGclassName="inline-block"
                              />
                              <span className="text-xs font-medium text-gray-700">
                                ({mediaNotas.toFixed(1).replace('.', ',')})
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400 italic">Não avaliado</span>
                          )}
                        </td>
                        
                        {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                        {/* 8. Adiciona stopPropagation para corrigir bug de clique */}
                        <td 
                          className="px-6 py-4 text-sm text-right font-medium"
                          onClick={(e) => e.stopPropagation()}
                        > 
                        {/* --- (FIM DA REFATORAÇÃO) --- */}
                           <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <Button variant="ghost" size="icon" className="text-gray-500 hover:text-gray-600 data-[state=open]:bg-gray-100">
                                 <MoreVertical className="w-5 h-5" />
                               </Button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end" className="w-48 bg-white border-gray-300">
                                <DropdownMenuItem 
                                  className="cursor-pointer group"
                                  onSelect={() => onEdit(cliente)} 
                                >
                                  <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                                  onSelect={(e) => {
                                    e.preventDefault(); 
                                    onDelete(cliente.id);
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

                    {/* (Conteúdo do Context Menu - Sem alterações) */}
                    <ContextMenuContent className="w-48 bg-white border-gray-300"> 
                      <ContextMenuItem 
                        className="cursor-pointer group"
                        onSelect={() => onEdit(cliente)} 
                      >
                        <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                        <span>Editar</span>
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem 
                        className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                        onSelect={(e) => {
                          e.preventDefault(); 
                          onDelete(cliente.id); 
                        }}
                      >
                        <TrashIcon className="mr-2 h-4 w-4" />
                        <span>Excluir</span>
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                )
              })
            ) : (
              <tr> 
                {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                {/* 9. Atualiza o colSpan para 7 */}
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500"> 
                {/* --- (FIM DA REFATORAÇÃO) --- */}
                  Nenhum cliente encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ClienteList;