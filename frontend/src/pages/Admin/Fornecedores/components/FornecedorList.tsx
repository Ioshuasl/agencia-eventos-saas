// src/pages/Admin/Fornecedores/components/FornecedorList.tsx

import { type FornecedorInterface as BaseFornecedorInterface } from "../../../../types/Fornecedor/FornecedorInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { Rating } from 'react-simple-star-rating';
import { 
  PencilIcon, 
  TrashIcon, 
  MoreVertical, 
  MapPin, 
  Tag,
  Star // <--- Importado
} from "lucide-react"; 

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
import { type CategoriaFornecedor } from "@/api/Fornecedor/CategoriaService";

// Estende a interface base
type FornecedorExpandido = BaseFornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
  endereco: {
    cidade: string;
    estado: string;
  };
  categoria?: CategoriaFornecedor; 
};

interface FornecedorListProps {
  fornecedores: FornecedorExpandido[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}

const FornecedorList = ({ fornecedores, onEdit, onDelete }: FornecedorListProps) => { 
  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden border border-gray-100">
      <div className="overflow-x-auto">
        <table className="min-w-full table-auto divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {/* --- 1. COLUNA AVALIAÇÃO (AGORA A PRIMEIRA) --- */}
              <th className="px-6 py-3 text-left w-[100px]">
                 {/* Ícone de estrela no cabeçalho */}
                 <div className="flex items-center" title="Avaliação Média">
                    <Star className="w-4 h-4 text-[#e30613]" fill="#e30613" />
                 </div>
              </th>

              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Nome</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">CNPJ</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Telefone</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Categoria</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Localização</th>
              
              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {fornecedores.length > 0 ? ( 
              fornecedores.map((fornecedor) => { 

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
                        className="hover:bg-gray-50 transition-colors duration-200 cursor-pointer group"
                        onClick={() => onEdit(fornecedor.id)} 
                      > 
                        
                        {/* --- 1. CÉLULA AVALIAÇÃO --- */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {mediaNotas ? (
                            <div className="flex items-center gap-1.5">
                              {/* Texto com a cor #e30613 */}
                              <span className="text-sm font-bold text-[#e30613]">
                                {mediaNotas.toFixed(1).replace('.', ',')}
                              </span>
                              
                              <Rating
                                initialValue={mediaNotas}
                                readonly
                                size={14}
                                fillColor="#e30613" 
                                emptyColor="#e5e7eb"
                                allowFraction
                                SVGclassName="inline-block"
                              />
                            </div>
                          ) : (
                            <span className="text-xs text-gray-300 italic">N/A</span>
                          )}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {fornecedor.nome}
                        </td> 
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {fornecedor.cnpj}
                        </td> 
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {fornecedor.telefone}
                        </td> 

                        {/* Categoria */}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {fornecedor.categoria ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                              <Tag className="w-3 h-3 mr-1 text-gray-500" />
                              {fornecedor.categoria.nome}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        
                        {/* Localização */}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {fornecedor.endereco ? (
                            <div className="flex items-center">
                              <MapPin className="w-4 h-4 mr-1 text-gray-400 shrink-0" />
                              <span>{fornecedor.endereco.cidade}</span>
                              <span className="mx-1 text-gray-300">/</span>
                              <span>{fornecedor.endereco.estado}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400 italic">N/A</span>
                          )}
                        </td>
                        
                        {/* Ações */}
                        <td 
                          className="px-6 py-4 text-sm text-right font-medium"
                          onClick={(e) => e.stopPropagation()} 
                        > 
                           <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <Button variant="ghost" size="icon" className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full">
                                 <MoreVertical className="w-4 h-4" />
                               </Button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-300 shadow-lg">
                                <DropdownMenuItem 
                                  className="cursor-pointer"
                                  onSelect={() => onEdit(fornecedor.id)}
                                >
                                  <PencilIcon className="mr-2 h-4 w-4 text-gray-500" />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50" 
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

                    {/* Context Menu (Clique direito) */}
                    <ContextMenuContent className="w-48"> 
                      <ContextMenuItem 
                        className="cursor-pointer"
                        onSelect={() => onEdit(fornecedor.id)} 
                      >
                        <PencilIcon className="mr-2 h-4 w-4 text-gray-500" />
                        <span>Editar</span>
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem 
                        className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50" 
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
                <td colSpan={7} className="px-6 py-16 text-center text-sm text-gray-500 bg-gray-50/50"> 
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="p-3 bg-gray-100 rounded-full">
                      <Tag className="w-6 h-6 text-gray-400" />
                    </div>
                    <p>Nenhum fornecedor encontrado.</p>
                  </div>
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