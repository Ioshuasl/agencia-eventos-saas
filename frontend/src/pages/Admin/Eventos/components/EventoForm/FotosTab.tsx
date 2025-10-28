import { useState } from 'react';
// Importa ícones de paginação
import { PlusCircleIcon, CalendarIcon, TrashIcon, CheckCircleIcon, UserIcon, DownloadIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

// Tipos e Serviços
import { type EventoFotoInterface } from '@/types/Evento/EventoFotoInterface'; // Ajuste o caminho
// Importa PaginationInfo do service ou types
import { type PaginationInfo } from '@/api/Evento/eventoService'; // Ajuste o caminho
import {
    deleteFotosEvento,
    deleteFotoEvento,
    downloadFoto,
    downloadFotosSelecionadasZip,
    downloadTodasFotosEventoZip
} from '@/api/Evento/eventoFotoService'; // Ajuste o caminho

// Componentes
import { Button } from '@/components/ui/Button';
import { Checkbox } from "@/components/ui/checkbox";
import UploadFotosModal from '../Fotos/UploadFotosModal'; // Ajuste o caminho
import { cn } from "@/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"; // Ajuste o caminho

// --- Interface de Props Atualizada ---
interface FotosTabProps {
  fotos?: EventoFotoInterface[];
  eventoId: number;
  onRefresh: () => void; // Mantida para refresh após upload/delete
  pagination?: PaginationInfo; // <-- Nova prop para dados de paginação
  onPageChange: (page: number) => void; // <-- Nova prop para notificar mudança de página
  isRefreshing?: boolean;
}

const FotosTab = ({
    fotos = [],
    eventoId,
    onRefresh,
    pagination, // <-- Recebe pagination
    onPageChange, // <-- Recebe onPageChange
    isRefreshing
}: FotosTabProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFotoIds, setSelectedFotoIds] = useState<number[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false); // Estado para feedback de download

  // --- Funções existentes (upload, delete, select, download - sem alterações na lógica interna) ---
  const handleSuccessUpload = () => { setIsModalOpen(false); onRefresh(); }; // Chama onRefresh para recarregar a página atual
  const handleSelectFoto = (fotoId: number, isSelected: boolean) => {
    if (isSelected) {
      setSelectedFotoIds(prev => prev.includes(fotoId) ? prev : [...prev, fotoId]);
    } else {
      setSelectedFotoIds(prev => prev.filter(id => id !== fotoId));
    }
   };
  const handleDeleteSelected = async () => {
      if (selectedFotoIds.length === 0) return;
      if (!window.confirm(`Tem certeza que deseja excluir ${selectedFotoIds.length} foto(s) selecionada(s)?`)) return;
      setIsDeleting(true);
      try {
        const result = await deleteFotosEvento(selectedFotoIds); //
        toast.success(result.message || `${selectedFotoIds.length} foto(s) excluída(s) com sucesso!`);
        setSelectedFotoIds([]);
        onRefresh(); // Chama onRefresh para recarregar a página atual
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Erro ao excluir fotos.');
      } finally {
        setIsDeleting(false);
      }
   };
  const handleDeleteSingleFoto = async (fotoId: number) => {
      if (!window.confirm(`Tem certeza que deseja excluir esta foto?`)) return;
      setIsDeleting(true);
      try {
        const result = await deleteFotoEvento(fotoId); //
        toast.success(result.message || `Foto excluída com sucesso!`);
        setSelectedFotoIds(prev => prev.filter(id => id !== fotoId));
        onRefresh(); // Chama onRefresh para recarregar a página atual
      } catch (error: any) {
         toast.error(error.response?.data?.message || 'Erro ao excluir a foto.');
      } finally {
        setIsDeleting(false);
      }
   };
  const handleDownloadSingle = async (foto: EventoFotoInterface) => {
      setIsDownloading(true);
      try {
          const fallbackFilename = foto.url_foto.split('/').pop() || `foto-${foto.id}`;
          await downloadFoto(foto.id, fallbackFilename); //
      } catch (error: any) {
          toast.error(error.message || 'Erro ao baixar a foto.');
          console.error("Erro download single:", error);
      } finally {
          setIsDownloading(false);
      }
   };
  const handleDownloadSelected = async () => {
      if (selectedFotoIds.length === 0) return;
      setIsDownloading(true);
      try {
          await downloadFotosSelecionadasZip(selectedFotoIds); //
      } catch (error: any) {
          toast.error(error.message || 'Erro ao baixar ZIP das fotos selecionadas.');
          console.error("Erro download selecionadas:", error);
      } finally {
          setIsDownloading(false);
      }
   };
  const handleDownloadAll = async () => {
      // Ajuste: Verifica o total de itens da paginação para saber se há fotos no evento
      const totalFotosNoEvento = pagination?.totalItems ?? fotos.length;
      if (totalFotosNoEvento === 0) return;

      setIsDownloading(true);
      try {
          await downloadTodasFotosEventoZip(eventoId); //
      } catch (error: any) {
          toast.error(error.message || 'Erro ao baixar ZIP de todas as fotos.');
          console.error("Erro download todas:", error);
      } finally {
          setIsDownloading(false);
      }
   };

  // --- Função para lidar com cliques nos botões de paginação ---
  const handlePageChange = (newPage: number) => {
      // Verifica se a nova página está dentro dos limites válidos
      if (pagination && newPage >= 1 && newPage <= pagination.totalPages) {
          setSelectedFotoIds([]); // Limpa seleção ao mudar de página
          onPageChange(newPage); // Chama a função passada pelo EventoForm
      }
  };

  return (
    <>
      <section className="p-6 bg-white rounded-lg shadow-md border">
        {/* --- Cabeçalho Atualizado --- */}
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4 pb-2 border-b">
          <h3 className="text-lg font-medium text-gray-700">Galeria de Fotos do Evento</h3>
          {/* Grupo de botões */}
          <div className="flex items-center space-x-2 flex-wrap">
            {/* Botão Baixar Todas */}
            <Button
              type="button" variant="outline" size="sm"
              onClick={handleDownloadAll}
              disabled={isDownloading || isDeleting || (pagination?.totalItems ?? fotos.length) === 0} // Verifica totalItems
            >
              <DownloadIcon className="w-4 h-4 mr-2" />
              {isDownloading ? 'Baixando...' : 'Baixar Todas'}
            </Button>
            {/* Botão Baixar Selecionadas (condicional) */}
            {selectedFotoIds.length > 0 && (
                <Button
                    type="button" variant="outline" size="sm"
                    onClick={handleDownloadSelected}
                    disabled={isDownloading || isDeleting}
                >
                    <DownloadIcon className="w-4 h-4 mr-2" />
                    {isDownloading ? 'Baixando...' : `Baixar ${selectedFotoIds.length} Selecionada(s)`}
                </Button>
            )}
            {/* Botão Excluir Selecionadas (condicional) */}
            {selectedFotoIds.length > 0 && (
              <Button type="button" variant="destructive" onClick={handleDeleteSelected} disabled={isDeleting || isDownloading} size="sm" >
                <TrashIcon className="w-4 h-4 mr-2" />
                {isDeleting ? 'Excluindo...' : `Excluir ${selectedFotoIds.length}`}
              </Button>
            )}
            {/* Botão Adicionar Fotos */}
            <Button type="button" onClick={() => setIsModalOpen(true)} className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700" variant="outline" size="sm" disabled={isDeleting || isDownloading} >
              <PlusCircleIcon className="w-4 h-4 mr-2" />
              Adicionar Fotos
            </Button>
          </div>
        </div>

        {/* --- Grid de Fotos --- */}
        <div className="space-y-4">
          {fotos.length === 0 && (!pagination || pagination.totalItems === 0) ? ( // Verifica se realmente não há fotos no evento
            <p className="text-sm text-gray-500 italic text-center py-4">
              Nenhuma foto foi enviada para este evento ainda.
            </p>
          ) : fotos.length === 0 && pagination && pagination.totalItems > 0 ? ( // Verifica se há fotos mas não nesta página
             <p className="text-sm text-gray-500 italic text-center py-4">
               Nenhuma foto encontrada nesta página.
             </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {fotos.map((foto) => {
                const isSelected = selectedFotoIds.includes(foto.id);
                return (
                  <ContextMenu key={foto.id}>
                    <ContextMenuTrigger asChild>
                      {/* Div principal da imagem */}
                      <div
                        className={cn(
                          "relative group border rounded-lg overflow-hidden shadow-sm cursor-pointer transition-all duration-200 aspect-square",
                          isSelected && "ring-2 ring-blue-500 ring-offset-2 scale-95"
                        )}
                        onClick={() => handleSelectFoto(foto.id, !isSelected)}
                      >
                        {/* Checkbox */}
                        <div className="absolute top-2 left-2 z-10 bg-white rounded-full p-0.5 shadow">
                          <Checkbox
                              id={`select-foto-${foto.id}`} checked={isSelected}
                              onCheckedChange={(checked) => handleSelectFoto(foto.id, !!checked)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Selecionar foto ${foto.id}`}
                          />
                        </div>
                        {/* Overlay */}
                        {isSelected && (
                            <div className="absolute inset-0 bg-black bg-opacity-10 flex items-center justify-center pointer-events-none">
                              <CheckCircleIcon className="w-8 h-8 text-white opacity-75"/>
                            </div>
                        )}
                        {/* Imagem */}
                        <a
                          href={foto.url_foto} target="_blank" rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="block w-full h-full"
                        >
                          <img
                            src={foto.url_foto} alt={`Foto ${foto.id} do evento ${eventoId}`}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            loading="lazy"
                          />
                        </a>
                        {/* Legenda Atualizada */}
                        <div className="absolute bottom-0 left-0 w-full bg-black bg-opacity-70 text-white p-2 text-xs pointer-events-none space-y-1">
                           <div className="flex items-center">
                             <CalendarIcon className="w-3 h-3 mr-1.5 flex-shrink-0" />
                             {/* */}
                             <span className="truncate">{format(new Date(foto.data_upload), 'dd/MM/yyyy HH:mm')}</span>
                           </div>
                           {/* */}
                           {foto.promotora?.nome && (
                             <div className="flex items-center">
                               <UserIcon className="w-3 h-3 mr-1.5 flex-shrink-0" />
                               {/* */}
                               <span className="truncate" title={foto.promotora.nome}>
                                 {foto.promotora.nome}
                               </span>
                             </div>
                           )}
                         </div>
                      </div>
                    </ContextMenuTrigger>
                    {/* Context Menu Atualizado */}
                    <ContextMenuContent className="w-48 bg-white">
                      {/* Item Baixar */}
                      <ContextMenuItem
                        inset
                        onSelect={() => handleDownloadSingle(foto)}
                        disabled={isDeleting || isDownloading}
                      >
                        <DownloadIcon className="mr-2 h-4 w-4" />
                        Baixar imagem
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      {/* Item Remover */}
                      <ContextMenuItem
                        inset
                        className="text-red-600 focus:text-red-700 focus:bg-red-50"
                        onSelect={(event) => {
                           event.preventDefault();
                           event.stopPropagation();
                           handleDeleteSingleFoto(foto.id);
                        }}
                        disabled={isDeleting || isDownloading}
                      >
                        <TrashIcon className="mr-2 h-4 w-4" />
                        Remover imagem
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                );
              })}
            </div>
          )}
        </div>

        {/* --- SEÇÃO: CONTROLES DE PAGINAÇÃO --- */}
        {/* Renderiza apenas se houver dados de paginação e mais de uma página */}
        {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2 mt-6 pt-4 border-t">
                {/* Botão Anterior */}
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={pagination.currentPage <= 1 || isDownloading || isDeleting || isRefreshing} // Adiciona isRefreshing
                    aria-label="Página anterior"
                >
                    <ChevronLeftIcon className="h-4 w-4" />
                </Button>

                {/* Informação da Página Atual */}
                <span className="text-sm text-gray-700">
                    Página {pagination.currentPage} de {pagination.totalPages} ({pagination.totalItems} {pagination.totalItems === 1 ? 'foto' : 'fotos'})
                </span>

                {/* Botão Próximo */}
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={pagination.currentPage >= pagination.totalPages || isDownloading || isDeleting || isRefreshing} // Adiciona isRefreshing
                    aria-label="Próxima página"
                >
                    <ChevronRightIcon className="h-4 w-4" />
                </Button>
            </div>
        )}
        {/* --- FIM DA SEÇÃO DE PAGINAÇÃO --- */}

      </section>

      {/* Modal de Upload */}
      {isModalOpen && (
        <UploadFotosModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={handleSuccessUpload}
          eventoId={eventoId}
        />
       )}
    </>
  );
};


export default FotosTab;