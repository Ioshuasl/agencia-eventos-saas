import { useState } from 'react';
import { type PromotoraInterface as BasePromotoraInterface } from "../../../../types/Promotora/PromotoraInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { Rating } from 'react-simple-star-rating';
import { PencilIcon, TrashIcon, MoreVertical, LayoutGrid, List, User, MapPin } from "lucide-react"; 

// Imports do shadcn/ui
import { Button } from '../../../../components/ui/Button';
import { cn } from "@/lib/utils";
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

// Interfaces (mantidas da refatoração anterior)
interface EnderecoInterface {
  cidade: string;
  estado: string;
}
type PromotoraComAvaliacoes = BasePromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  foto_url: string | null;
  endereco: EnderecoInterface;
};
interface PromotoraListProps {
  promotoras: PromotoraComAvaliacoes[];
  onEdit: (promotora: PromotoraComAvaliacoes) => void;
  onDelete: (id: number) => void;
}

const PromotoraList = ({ promotoras, onEdit, onDelete }: PromotoraListProps) => { 
  const [view, setView] = useState<'list' | 'grid'>('list');

  return (
    <>
      {/* Botões de alternância de visualização */}
      <div className="flex justify-end mb-4">
        <Button
          variant={view === 'list' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => setView('list')}
          className={cn(view === 'list' && "bg-[#e30613] hover:bg-[#e30613]/90")}
          aria-label="Ver em lista"
        >
          <List className="w-5 h-5" />
        </Button>
        <Button
          variant={view === 'grid' ? 'default' : 'ghost'}
          size="icon"
          onClick={() => setView('grid')}
          className={cn(view === 'grid' && "bg-[#e30613] hover:bg-[#e30613]/90")}
          aria-label="Ver em grade"
        >
          <LayoutGrid className="w-5 h-5" />
        </Button>
      </div>

      {/* Renderização condicional: Tabela */}
      {view === 'list' && (
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto divide-y divide-gray-200">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Foto</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Nome</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Telefone</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Localização</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Avaliação</th>
                  <th className="relative px-6 py-3 text-right"> 
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {promotoras.length > 0 ? ( 
                  promotoras.map((promotora) => { 
                    const avaliacoes = promotora.avaliacoes || [];
                    let mediaNotas: number | null = null;
                    if (avaliacoes.length > 0) {
                      const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
                      mediaNotas = totalNotas / avaliacoes.length;
                    }

                    return (
                      <ContextMenu key={promotora.id}> 
                        <ContextMenuTrigger asChild>
                          {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                          <tr 
                            className="hover:bg-gray-50 transition-all duration-200 cursor-pointer" // <-- Cursor alterado
                            onClick={() => onEdit(promotora)} // <-- Ação de clique na linha
                          > 
                          {/* --- (FIM DA REFATORAÇÃO) --- */}
                            
                            <td className="px-4 py-3">
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                                {promotora.foto_url ? (
                                  <img src={promotora.foto_url} alt={promotora.nome} className="w-full h-full object-cover" />
                                ) : (
                                  <User className="w-6 h-6 text-gray-400" />
                                )}
                              </div>
                            </td>
                            
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">{promotora.nome}</td> 
                            <td className="px-6 py-4 text-sm text-gray-500">{promotora.telefone}</td> 
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {promotora.endereco ? (
                                `${promotora.endereco.cidade} - ${promotora.endereco.estado}`
                              ) : (
                                <span className="text-xs text-gray-400 italic">N/A</span>
                              )}
                            </td>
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
                                <span className="text-xs text-gray-400 italic">Não avaliada</span>
                              )}
                            </td>
                            
                            {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                            <td 
                              className="px-6 py-4 text-sm text-right font-medium"
                              onClick={(e) => e.stopPropagation()} // <-- Impede o clique da linha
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
                                    onSelect={() => onEdit(promotora)}
                                  >
                                    <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                                    <span>Editar</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" 
                                    onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}
                                  >
                                    <TrashIcon className="mr-2 h-4 w-4" />
                                    <span>Excluir</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </td>
                          </tr>
                        </ContextMenuTrigger>

                        {/* Context Menu (mantido) */}
                        <ContextMenuContent className="w-48 bg-white border-gray-300"> 
                          <ContextMenuItem className="cursor-pointer group" onSelect={() => onEdit(promotora)}>
                            <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                            <span>Editar</span>
                          </ContextMenuItem>
                          <ContextMenuSeparator />
                          <ContextMenuItem className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}>
                            <TrashIcon className="mr-2 h-4 w-4" />
                            <span>Excluir</span>
                          </ContextMenuItem>
                        </ContextMenuContent>
                      </ContextMenu>
                    )
                  })
                ) : (
                  <tr> 
                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500"> 
                      Nenhuma promotora encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Renderização condicional: Grade (Grid) */}
      {view === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {promotoras.length > 0 ? (
            promotoras.map((promotora) => {
              const avaliacoes = promotora.avaliacoes || [];
              let mediaNotas: number | null = null;
              if (avaliacoes.length > 0) {
                const totalNotas = avaliacoes.reduce((acc, av) => acc + av.nota, 0);
                mediaNotas = totalNotas / avaliacoes.length;
              }

              return (
                <ContextMenu key={promotora.id}>
                  <ContextMenuTrigger asChild>
                    {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                    <div 
                      className="relative bg-white shadow-lg rounded-lg overflow-hidden flex flex-col cursor-pointer transition-all hover:shadow-xl" // <-- Cursor alterado
                      onClick={() => onEdit(promotora)} // <-- Ação de clique no card
                    >
                    {/* --- (FIM DA REFATORAÇÃO) --- */}
                      
                      {/* --- (INÍCIO DA REFATORAÇÃO) --- */}
                      <div 
                        className="absolute top-2 right-2 z-10"
                        onClick={(e) => e.stopPropagation()} // <-- Impede o clique do card
                      >
                      {/* --- (FIM DA REFATORAÇÃO) --- */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/70 text-gray-600 hover:text-gray-800 hover:bg-white data-[state=open]:bg-gray-100">
                              <MoreVertical className="w-5 h-5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 bg-white border-gray-300">
                            <DropdownMenuItem className="cursor-pointer group" onSelect={() => onEdit(promotora)}>
                              <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                              <span>Editar</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}>
                              <TrashIcon className="mr-2 h-4 w-4" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Imagem do Card */}
                      <div className="h-48 w-full bg-gray-200 flex items-center justify-center">
                        {promotora.foto_url ? (
                          <img src={promotora.foto_url} alt={promotora.nome} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-16 h-16 text-gray-400" />
                        )}
                      </div>

                      {/* Conteúdo do Card */}
                      <div className="p-4 flex-1">
                        <h3 className="text-lg font-bold text-gray-900 truncate">{promotora.nome}</h3>
                        <p className="text-sm text-gray-500 mb-2">@{promotora.username}</p>
                        
                        {/* Avaliação */}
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
                          <span className="text-xs text-gray-400 italic">Não avaliada</span>
                        )}

                        {/* Outras Infos */}
                        <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
                           <p className="flex items-center text-sm text-gray-600 truncate">
                             <MapPin className="w-4 h-4 mr-2 text-gray-400 shrink-0" />
                             {promotora.endereco ? (
                                `${promotora.endereco.cidade} - ${promotora.endereco.estado}`
                              ) : (
                                <span className="text-xs text-gray-400 italic">Endereço não informado</span>
                              )}
                           </p>
                           <p className="text-sm text-gray-600 truncate">
                             <span className="font-medium">Tel:</span> {promotora.telefone}
                           </p>
                           <p className="text-sm text-gray-600 truncate">
                             <span className="font-medium">CPF:</span> {promotora.cpf}
                           </p>
                        </div>
                      </div>
                    </div>
                  </ContextMenuTrigger>
                  
                  {/* Context Menu (mantido) */}
                  <ContextMenuContent className="w-48 bg-white border-gray-300">
                    <ContextMenuItem className="cursor-pointer group" onSelect={() => onEdit(promotora)}>
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500 group-hover:text-gray-700" />
                      <span>Editar</span>
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem className="cursor-pointer group text-red-600 focus:text-red-700 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}>
                      <TrashIcon className="mr-2 h-4 w-4" />
                      <span>Excluir</span>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              )
            })
          ) : (
            <p className="px-6 py-12 text-center text-sm text-gray-500 col-span-full">
              Nenhuma promotora encontrada.
            </p>
          )}
        </div>
      )}
    </>
  );
};

export default PromotoraList;