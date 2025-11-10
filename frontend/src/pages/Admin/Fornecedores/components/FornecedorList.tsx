// src/pages/Admin/Fornecedores/components/FornecedorList.tsx (Refatorado)

// --- (INÍCIO DA REFATORAÇÃO) ---
// 1. Importa a interface de avaliação
import { type FornecedorInterface as BaseFornecedorInterface } from "../../../../types/Fornecedor/FornecedorInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface"; // Ajuste o caminho se necessário
// 2. Importa o componente de estrelas
import { Rating } from 'react-simple-star-rating';
// --- (FIM DA REFATORAÇÃO) ---

import { PencilIcon, TrashIcon, MoreVertical } from "lucide-react"; 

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
// 3. Define o tipo de fornecedor que este componente espera
type FornecedorComAvaliacoes = BaseFornecedorInterface & {
  avaliacoes?: AvaliacaoInterface[];
};

// 4. Atualiza as props para usar o novo tipo
interface FornecedorListProps {
  fornecedores: FornecedorComAvaliacoes[];
  onEdit: (fornecedor: FornecedorComAvaliacoes) => void;
  onDelete: (id: number) => void;
}
// --- (FIM DA REFATORAÇÃO) ---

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
              
              {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
              {/* 5. Nova coluna de Avaliação */}
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Avaliação Média</th>
              {/* --- (FIM DA REFATORAÇÃO) --- */}

              <th className="relative px-6 py-3 text-right"> 
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {fornecedores.length > 0 ? ( 
              fornecedores.map((fornecedor) => { //

                // --- (INÍCIO DA REFATORAÇÃO) ---
                // 6. Lógica para calcular a média
                const avaliacoes = fornecedor.avaliacoes || [];
                let mediaNotas: number | null = null;
                if (avaliacoes.length > 0) {
                  const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
                  mediaNotas = totalNotas / avaliacoes.length;
                }
                // --- (FIM DA REFATORAÇÃO) ---

                return (
                  <ContextMenu key={fornecedor.id}> 
                    <ContextMenuTrigger asChild>
                      <tr className="hover:bg-gray-50 transition-all duration-200 cursor-context-menu"> 
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{fornecedor.nome}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.cnpj}</td> 
                        <td className="px-6 py-4 text-sm text-gray-500">{fornecedor.telefone}</td> 
                        
                        {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                        {/* 7. Célula para exibir as estrelas */}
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
                            <span className="text-xs text-gray-400 italic">Ainda não foi avaliado</span>
                          )}
                        </td>
                        {/* --- (FIM DA REFATORAÇÃO) --- */}

                        {/* (Célula de Ação com DropdownMenu - Sem alterações) */}
                        <td className="px-6 py-4 text-sm text-right font-medium"> 
                           <DropdownMenu>
                             {/* ... (DropdownMenuTrigger e Content - sem alterações) ... */}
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

                    {/* (Conteúdo do Context Menu - Sem alterações) */}
                    <ContextMenuContent className="w-48 bg-white border-gray-300"> 
                      {/* ... (ContextMenuItem - sem alterações) ... */}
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
                {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                {/* 8. Atualiza o colSpan para 5 */}
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500"> 
                {/* --- (FIM DA REFATORAÇÃO) --- */}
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