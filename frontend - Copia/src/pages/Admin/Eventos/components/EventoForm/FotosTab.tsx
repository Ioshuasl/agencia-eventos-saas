import { useState } from 'react';
import {
  PlusCircleIcon,
  CalendarIcon,
  TrashIcon,
  CheckCircleIcon,
  UserIcon,
  DownloadIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';

// Tipos e Serviços
import { type EventoFotoInterface } from '@/types/Evento/EventoFotoInterface';
import { type PaginationInfo } from '@/api/Evento/eventoService';
import {
  deleteFotosEvento,
  deleteFotoEvento,
  downloadFoto,
  downloadFotosSelecionadasZip,
  downloadTodasFotosEventoZip
} from '@/api/Evento/eventoFotoService';

// Componentes
import { Button } from '@/components/ui/Button';
import { Checkbox } from "@/components/ui/checkbox";
import UploadFotosModal from '../Fotos/UploadFotosModal';
import { cn } from "@/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

// --- Interface de Props (Sem alteração) ---
interface FotosTabProps {
  fotos?: EventoFotoInterface[];
  eventoId: number;
  onRefresh: () => void;
  pagination?: PaginationInfo;
  onPageChange: (page: number) => void;
  isRefreshing?: boolean;
}

const FotosTab = ({
  fotos = [],
  eventoId,
  onRefresh,
  pagination,
  onPageChange,
  isRefreshing
}: FotosTabProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFotoIds, setSelectedFotoIds] = useState<number[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // ✅ Constante de Estilo de Foco
  const focusStyle = "focus-visible:border-[#e30613] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#e30613] focus-visible:outline-none";

  // --- Funções (lógica interna sem alteração) ---
  const handleSuccessUpload = () => { setIsModalOpen(false); onRefresh(); };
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
      const result = await deleteFotosEvento(selectedFotoIds);
      toast.success(result.message || `${selectedFotoIds.length} foto(s) excluída(s) com sucesso!`);
      setSelectedFotoIds([]);
      onRefresh();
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
      const result = await deleteFotoEvento(fotoId);
      toast.success(result.message || `Foto excluída com sucesso!`);
      setSelectedFotoIds(prev => prev.filter(id => id !== fotoId));
      onRefresh();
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
      await downloadFoto(foto.id, fallbackFilename);
    } catch (error: any) {
      toast.error(error.message || 'Erro ao baixar a foto.');
    } finally {
      setIsDownloading(false);
    }
  };
  const handleDownloadSelected = async () => {
    if (selectedFotoIds.length === 0) return;
    setIsDownloading(true);
    try {
      await downloadFotosSelecionadasZip(selectedFotoIds);
    } catch (error: any) {
      toast.error(error.message || 'Erro ao baixar ZIP das fotos selecionadas.');
    } finally {
      setIsDownloading(false);
    }
  };
  const handleDownloadAll = async () => {
    const totalFotosNoEvento = pagination?.totalItems ?? fotos.length;
    if (totalFotosNoEvento === 0) return;
    setIsDownloading(true);
    try {
      await downloadTodasFotosEventoZip(eventoId);
    } catch (error: any) {
      toast.error(error.message || 'Erro ao baixar ZIP de todas as fotos.');
    } finally {
      setIsDownloading(false);
    }
  };
  const handlePageChange = (newPage: number) => {
    if (pagination && newPage >= 1 && newPage <= pagination.totalPages) {
      setSelectedFotoIds([]);
      onPageChange(newPage);
    }
  };

  return (
    <>
      <section className="p-6 bg-white rounded-lg shadow-md">
        <div className="flex flex-wrap justify-end items-center gap-2 mb-4 pb-2">

          <div className="flex items-center space-x-2 flex-wrap">

            {/* --- Ações Contextuais (Aparecem com seleção) --- */}
            {selectedFotoIds.length > 0 ? (
              <>
                {/* ✅ Ação Secundária (Contorno, cor da marca) */}
                <Button
                  type="button" variant="outline" size="sm"
                  onClick={handleDownloadSelected}
                  disabled={isDownloading || isDeleting}
                  className={cn("border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
                >
                  <DownloadIcon className="w-4 h-4 mr-2" />
                  {isDownloading ? 'Baixando...' : `Baixar ${selectedFotoIds.length} Selecionada(s)`}
                </Button>
                {/* ✅ Ação Destrutiva (Padrão 'destructive') */}
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDeleteSelected}
                  disabled={isDeleting || isDownloading}
                  size="sm"
                  className={`${cn(focusStyle)} text-black`}
                >
                  <TrashIcon className="w-4 h-4 mr-2" color='red' />
                  {isDeleting ? 'Excluindo...' : `Excluir ${selectedFotoIds.length}`}
                </Button>
              </>
            ) : (
              /* --- Ação Padrão (Sem seleção) --- */
              <Button
                type="button" variant="outline" size="sm"
                onClick={handleDownloadAll}
                disabled={isDownloading || isDeleting || (pagination?.totalItems ?? fotos.length) === 0}
                className={cn("border-[#e30613] text-[#e30613] hover:text-[#e30613] hover:bg-[#e30613]/10", focusStyle)}
              >
                <DownloadIcon className="w-4 h-4 mr-2" />
                {isDownloading ? 'Baixando...' : 'Baixar Todas'}
              </Button>
            )}

            {/* ✅ Ação Primária (Sólida, cor da marca) */}
            <Button
              type="button"
              onClick={() => setIsModalOpen(true)}
              variant="default"
              size="sm"
              disabled={isDeleting || isDownloading}
              className={cn("bg-[#e30613] text-white hover:bg-[#e30613]/90", focusStyle)}
            >
              <PlusCircleIcon className="w-4 h-4 mr-2" />
              Adicionar Fotos
            </Button>
          </div>
        </div>

        {/* --- Grid de Fotos --- */}
        <div className="space-y-4">
          {fotos.length === 0 && (!pagination || pagination.totalItems === 0) ? (
            <p className="text-sm text-gray-500 italic text-center py-4">
              Nenhuma foto foi enviada para este evento ainda.
            </p>
          ) : fotos.length === 0 && pagination && pagination.totalItems > 0 ? (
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
                      <div
                        className={cn(
                          "relative group border border-gray-300 rounded-lg overflow-hidden shadow-sm cursor-pointer transition-all duration-200 aspect-square",
                          // ✅ Anel de seleção com a cor da marca
                          isSelected && "ring-2 ring-[#e30613] ring-offset-2 scale-95"
                        )}
                        onClick={() => handleSelectFoto(foto.id, !isSelected)}
                      >
                        {/* Checkbox */}
                        {/* ✅ Div wrapper sem fundo branco, sombra ou padding */}
                        <div className="absolute top-2 left-2 z-10">
                          <Checkbox
                            id={`select-foto-${foto.id}`} checked={isSelected}
                            onCheckedChange={(checked) => handleSelectFoto(foto.id, !!checked)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Selecionar foto ${foto.id}`}

                            // ✅ Classes do Checkbox atualizadas
                            className={cn(
                              // Cor quando NÃO marcado (cinza escuro #2d2d2d)
                              // Usamos 'border-2' para destacá-lo, já que não tem mais fundo
                              "border-2 border-[#2d2d2d]",

                              // Cor quando MARCADO (verde)
                              "data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600",

                              // Estilo de foco (anel verde, para consistência)
                              "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-green-500 focus-visible:outline-none"
                            )}
                          />
                        </div>
                        {/* ✅ Overlay de seleção com a cor da marca */}
                        {isSelected && (
                          <div className="absolute inset-0 bg-[#e30613]/20 flex items-center justify-center pointer-events-none">
                            <CheckCircleIcon className="w-8 h-8 text-white opacity-75" />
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
                        {/* Legenda (Sem alteração, já é um bom design) */}
                        <div className="absolute bottom-0 left-0 w-full bg-black bg-opacity-70 text-white p-2 text-xs pointer-events-none space-y-1">
                          <div className="flex items-center">
                            <CalendarIcon className="w-3 h-3 mr-1.5 flex-shrink-0" />
                            <span className="truncate">{format(new Date(foto.data_upload), 'dd/MM/yyyy HH:mm')}</span>
                          </div>
                          {foto.promotora?.nome && (
                            <div className="flex items-center">
                              <UserIcon className="w-3 h-3 mr-1.5 flex-shrink-0" />
                              <span className="truncate" title={foto.promotora.nome}>
                                {foto.promotora.nome}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </ContextMenuTrigger>

                    {/* ✅ Context Menu com cor da marca */}
                    <ContextMenuContent className="w-48 bg-white">
                      <ContextMenuItem
                        inset
                        onSelect={() => handleDownloadSingle(foto)}
                        disabled={isDeleting || isDownloading}
                        className={cn("focus:bg-[#e30613]/10 focus:text-[#e30613]", focusStyle)} // ✅ Foco
                      >
                        <DownloadIcon className="mr-2 h-4 w-4" />
                        Baixar imagem
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        inset
                        className="text-red-600 focus:text-red-700 focus:bg-red-50" // (Mantido)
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
        {pagination && pagination.totalPages > 1 && (
          <div className="flex justify-center items-center space-x-2 mt-6 pt-4 border-t">
            {/* ✅ Botão de Paginação Estilizado */}
            <Button
              variant="outline"
              size="icon"
              onClick={() => handlePageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage <= 1 || isDownloading || isDeleting || isRefreshing}
              aria-label="Página anterior"
              className={cn("hover:border-[#e30613] hover:text-[#e30613]", focusStyle)}
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </Button>

            {/* ✅ Texto da Paginação (Cor #2d2d2d) */}
            <span className="text-sm text-[#2d2d2d] font-medium">
              Página {pagination.currentPage} de {pagination.totalPages}
            </span>

            {/* ✅ Botão de Paginação Estilizado */}
            <Button
              variant="outline"
              size="icon"
              onClick={() => handlePageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage >= pagination.totalPages || isDownloading || isDeleting || isRefreshing}
              aria-label="Próxima página"
              className={cn("hover:border-[#e30613] hover:text-[#e30613]", focusStyle)}
            >
              <ChevronRightIcon className="h-4 w-4" />
            </Button>
          </div>
        )}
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