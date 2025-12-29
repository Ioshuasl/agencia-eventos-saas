import { useState } from 'react';
import { type PromotoraInterface as BasePromotoraInterface } from "../../../../types/Promotora/PromotoraInterface";
import { type AvaliacaoInterface } from "../../../../types/Avaliacao/AvaliacaoInterface";
import { SituacaoPromotoraEnum } from "../../../../enum/SituacaoPromotoraEnum"; 
import { Rating } from 'react-simple-star-rating';
import { 
  PencilIcon, 
  TrashIcon, 
  MoreVertical, 
  LayoutGrid, 
  List, 
  User, 
  MapPin 
} from "lucide-react"; 

// Imports do shadcn/ui e utils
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

// Interfaces
interface EnderecoInterface {
  cidade: string;
  estado: string;
}

type PromotoraComAvaliacoes = BasePromotoraInterface & {
  avaliacoes?: AvaliacaoInterface[];
  foto_url: string | null;
  endereco: EnderecoInterface;
  // 'situacao' já vem de BasePromotoraInterface
};

interface PromotoraListProps {
  promotoras: PromotoraComAvaliacoes[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}

// Componente Helper para a Badge de Situação
const SituacaoBadge = ({ situacao }: { situacao: SituacaoPromotoraEnum }) => {
  const isAtivo = situacao === SituacaoPromotoraEnum.ATIVO;
  
  return (
    <span className={cn(
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border shadow-sm",
      isAtivo 
        ? "bg-green-50 text-green-700 border-green-200" 
        : "bg-red-50 text-red-700 border-red-200"
    )}>
      <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5", isAtivo ? "bg-green-500" : "bg-red-500")} />
      {isAtivo ? "Ativo" : "Inativo"}
    </span>
  );
};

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

      {/* --- MODO LISTA (TABELA) --- */}
      {view === 'list' && (
        <div className="bg-white shadow-lg rounded-lg overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Foto</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Nome</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th> {/* Coluna Nova */}
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Telefone</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Localização</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Avaliação</th>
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
                          <tr 
                            className="hover:bg-gray-50 transition-colors duration-150 cursor-pointer group"
                            onClick={() => onEdit(promotora.id)}
                          > 
                            {/* Foto */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center">
                                {promotora.foto_url ? (
                                  <img src={promotora.foto_url} alt={promotora.nome} className="w-full h-full object-cover" />
                                ) : (
                                  <User className="w-5 h-5 text-gray-400" />
                                )}
                              </div>
                            </td>
                            
                            {/* Nome */}
                            <td className="px-6 py-4 text-sm font-medium text-gray-900">{promotora.nome}</td> 
                            
                            {/* Status (Novo) */}
                            <td className="px-6 py-4 whitespace-nowrap">
                                <SituacaoBadge situacao={promotora.situacao} />
                            </td>

                            {/* Telefone */}
                            <td className="px-6 py-4 text-sm text-gray-500">{promotora.telefone}</td> 
                            
                            {/* Localização */}
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {promotora.endereco ? (
                                <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-gray-400" />
                                    {promotora.endereco.cidade} - {promotora.endereco.estado}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-400 italic">N/A</span>
                              )}
                            </td>

                            {/* Avaliação */}
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {mediaNotas ? (
                                <div className="flex items-center space-x-1" title={`Média: ${mediaNotas.toFixed(1)}`}>
                                  <Rating
                                    initialValue={mediaNotas}
                                    readonly
                                    size={16}
                                    fillColor="#e30613"
                                    emptyColor="#e5e7eb"
                                    allowFraction
                                    SVGclassName="inline-block"
                                  />
                                  <span className="text-xs font-semibold text-gray-700">
                                    ({mediaNotas.toFixed(1).replace('.', ',')})
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-gray-400 italic">Não avaliada</span>
                              )}
                            </td>
                            
                            {/* Ações */}
                            <td 
                              className="px-6 py-4 text-sm text-right font-medium"
                              onClick={(e) => e.stopPropagation()} 
                            > 
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full">
                                    <MoreVertical className="w-5 h-5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-300 shadow-lg">
                                  <DropdownMenuItem 
                                    className="cursor-pointer"
                                    onSelect={() => onEdit(promotora.id)}
                                  >
                                    <PencilIcon className="mr-2 h-4 w-4 text-gray-500" />
                                    <span>Editar</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50" 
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

                        {/* Context Menu (Clique direito) */}
                        <ContextMenuContent className="w-48"> 
                          <ContextMenuItem className="cursor-pointer" onSelect={() => onEdit(promotora.id)}>
                            <PencilIcon className="mr-2 h-4 w-4 text-gray-500" />
                            <span>Editar</span>
                          </ContextMenuItem>
                          <ContextMenuSeparator />
                          <ContextMenuItem className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}>
                            <TrashIcon className="mr-2 h-4 w-4" />
                            <span>Excluir</span>
                          </ContextMenuItem>
                        </ContextMenuContent>
                      </ContextMenu>
                    )
                  })
                ) : (
                  <tr> 
                    <td colSpan={7} className="px-6 py-16 text-center text-sm text-gray-500"> 
                      Nenhuma promotora encontrada com os filtros atuais.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODO GRADE (GRID) --- */}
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
                    <div 
                      className="relative bg-white shadow-sm hover:shadow-lg border border-gray-200 rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 group"
                      onClick={() => onEdit(promotora.id)}
                    >
                      
                      {/* Badge de Status Flutuante */}
                      <div className="absolute top-3 left-3 z-10">
                        <SituacaoBadge situacao={promotora.situacao} />
                      </div>

                      {/* Menu de Ações Flutuante */}
                      <div 
                        className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-white/90 text-gray-600 hover:text-gray-900 shadow-sm backdrop-blur-sm">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem className="cursor-pointer" onSelect={() => onEdit(promotora.id)}>
                              <PencilIcon className="mr-2 h-4 w-4 text-gray-500" />
                              <span>Editar</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}>
                              <TrashIcon className="mr-2 h-4 w-4" />
                              <span>Excluir</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Imagem do Card */}
                      <div className="h-56 w-full bg-gray-100 flex items-center justify-center border-b border-gray-100">
                        {promotora.foto_url ? (
                          <img src={promotora.foto_url} alt={promotora.nome} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <User className="w-16 h-16 text-gray-300" />
                        )}
                      </div>

                      {/* Conteúdo do Card */}
                      <div className="p-5 flex-1 flex flex-col">
                        <div className="mb-3">
                            <h3 className="text-lg font-bold text-gray-900 truncate">{promotora.nome}</h3>
                            <p className="text-sm text-gray-500">@{promotora.username}</p>
                        </div>
                        
                        {/* Avaliação */}
                        <div className="mb-4">
                            {mediaNotas ? (
                            <div className="flex items-center space-x-1" title={`Média: ${mediaNotas.toFixed(1)}`}>
                                <Rating
                                initialValue={mediaNotas}
                                readonly
                                size={18}
                                fillColor="#e30613"
                                emptyColor="#e5e7eb"
                                allowFraction
                                SVGclassName="inline-block"
                                />
                                <span className="text-xs font-semibold text-gray-700 ml-1">
                                {mediaNotas.toFixed(1).replace('.', ',')}
                                </span>
                            </div>
                            ) : (
                            <span className="text-xs text-gray-400 italic flex items-center gap-1">
                                <Rating initialValue={0} readonly size={18} emptyColor="#e5e7eb" />
                                Sem avaliação
                            </span>
                            )}
                        </div>

                        {/* Outras Infos (Rodapé do Card) */}
                        <div className="mt-auto pt-4 border-t border-gray-100 space-y-2">
                           <p className="flex items-center text-sm text-gray-600 truncate">
                             <MapPin className="w-4 h-4 mr-2 text-gray-400 shrink-0" />
                             {promotora.endereco ? (
                                <span title={`${promotora.endereco.cidade} - ${promotora.endereco.estado}`}>
                                    {promotora.endereco.cidade} - {promotora.endereco.estado}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-400 italic">Endereço não informado</span>
                              )}
                           </p>
                           <div className="flex justify-between items-center text-xs text-gray-500 mt-2">
                                <span>CPF: {promotora.cpf}</span>
                                <span>{promotora.telefone}</span>
                           </div>
                        </div>
                      </div>
                    </div>
                  </ContextMenuTrigger>
                  
                  {/* Context Menu (Clique Direito no Card) */}
                  <ContextMenuContent className="w-48">
                    <ContextMenuItem className="cursor-pointer" onSelect={() => onEdit(promotora.id)}>
                      <PencilIcon className="mr-2 h-4 w-4 text-gray-500" />
                      <span>Editar</span>
                    </ContextMenuItem>
                    <ContextMenuSeparator />
                    <ContextMenuItem className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50" onSelect={(e) => { e.preventDefault(); onDelete(promotora.id); }}>
                      <TrashIcon className="mr-2 h-4 w-4" />
                      <span>Excluir</span>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              )
            })
          ) : (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                <User className="w-12 h-12 text-gray-300 mb-2" />
                <p>Nenhuma promotora encontrada.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default PromotoraList;