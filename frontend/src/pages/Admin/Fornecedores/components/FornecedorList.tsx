// src/pages/Admin/Fornecedores/components/FornecedorList.tsx (Refatorado)

import { type FornecedorInterface as BaseFornecedorInterface } from "../../../../types/Fornecedor/FornecedorInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { Rating } from 'react-simple-star-rating';
// 1. Importa o ícone de localização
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

// 2. Define o tipo de fornecedor que este componente espera, incluindo o endereço
type FornecedorComAvaliacoes = BaseFornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: { // Garante que o endereço está na interface
    cidade: string;
    estado: string;
  }
};

// 3. Atualiza as props para usar o novo tipo
interface FornecedorListProps {
  fornecedores: FornecedorComAvaliacoes[];
  onEdit: (fornecedor: FornecedorComAvaliacoes) => void;
  onDelete: (id: number) => void;
}

const FornecedorList = ({ fornecedores, onEdit, onDelete }: FornecedorListProps) => { 
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">CNPJ</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Telefone</th>
              
              {/* 4. Nova coluna de Localização */}
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Localização</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Avaliação Média</th>

              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {fornecedores.length > 0 ? ( 
              fornecedores.map((fornecedor) => { 

                // Lógica para calcular a média (mantida)
                const avaliacoes = fornecedor.avaliacoes || [];
                let mediaNotas: number | null = null;
                if (avaliacoes.length > 0) {
                  const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
                  mediaNotas = totalNotas / avaliacoes.length;
                }

                return (
                  <ContextMenu key={fornecedor.id}> 
                    <ContextMenuTrigger asChild>
                      <tr 
                        className="hover:bg-gray-50 transition-all duration-200 cursor-pointer"
                        onClick={() => onEdit(fornecedor)} // Ação de clique na linha
                      > 
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{fornecedor.nome}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.cnpj}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.telefone}</td> 
                        
                        {/* 5. Célula para exibir a Localização */}
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {fornecedor.endereco ? (
                            <span className="flex items-center">
                              <MapPin className="w-4 h-4 mr-1 text-gray-400 shrink-0" />
                              {fornecedor.endereco.cidade} - {fornecedor.endereco.estado}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 italic">N/A</span>
                          )}
                        </td>
                        
                        {/* Célula para exibir as estrelas (mantida) */}
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {mediaNotas ? (
                            <div className="flex items-center space-x-1" title={`Média: ${mediaNotas.toFixed(1)}`}>
                              <Rating
                                initialValue={mediaNotas}
                                readonly
                                size={16}
                                fillColor="#e30613" 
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

                        {/* 6. Corrige o bug de clique na célula de ações */}
                        <td 
                          className="px-6 py-4 text-sm text-right font-medium"
                          onClick={(e) => e.stopPropagation()} // Impede o clique da linha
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
                                  onSelect={() => onEdit(fornecedor)}
                                >
                                  <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                                  onSelect={(e) => {
                                    e.preventDefault(); 
                                    onDelete(fornecedor.id);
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

                    {/* Conteúdo do Context Menu (mantido) */}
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
                )
              })
            ) : (
              <tr> 
                {/* 7. Atualiza o colSpan para 7 */}
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500"> 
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