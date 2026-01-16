import { useState } from 'react';
import {
  PlusCircleIcon,
  CalendarIcon,
  TrashIcon,
  CheckCircleIcon,
  UserIcon,
  DownloadIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Camera,
  XIcon,
  ImageOff
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

import { type EventoFotoInterface } from '@/types/Evento/EventoFotoInterface';
import { type PaginationInfo } from '@/api/Evento/eventoService';
import {
  deleteFotosEvento,
  deleteFotoEvento,
  downloadFoto,
  downloadFotosSelecionadasZip,
  downloadTodasFotosEventoZip
} from '@/api/Evento/eventoFotoService';

import { Button } from '@/components/ui/Button';
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import UploadFotosModal from '../Fotos/UploadFotosModal';
import { cn } from "@/lib/utils";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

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

  // Animações
  const fadeIn = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 } };
  
  const handleSuccessUpload = () => { setIsModalOpen(false); onRefresh(); };
  
  const handleSelectFoto = (fotoId: number, isSelected: boolean) => {
    if (isSelected) {
      setSelectedFotoIds(prev => prev.includes(fotoId) ? prev : [...prev, fotoId]);
    } else {
      setSelectedFotoIds(prev => prev.filter(id => id !== fotoId));
    }
  };

  const clearSelection = () => setSelectedFotoIds([]);

  const handleDeleteSelected = async () => {
    if (selectedFotoIds.length === 0) return;
    // Usar toast com promise ou confirmação visual seria melhor, mas manteremos o window.confirm por simplicidade lógica atual
    if (!window.confirm(`Tem certeza que deseja excluir ${selectedFotoIds.length} foto(s)?`)) return;
    
    setIsDeleting(true);
    try {
      const result = await deleteFotosEvento(selectedFotoIds);
      toast.success('Fotos excluídas', { description: result.message || `${selectedFotoIds.length} foto(s) foram removidas.` });
      setSelectedFotoIds([]);
      onRefresh();
    } catch (error: any) {
      toast.error('Erro ao excluir', { description: error.response?.data?.message || 'Falha ao remover fotos.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteSingleFoto = async (fotoId: number) => {
    if (!window.confirm(`Excluir esta foto permanentemente?`)) return;
    setIsDeleting(true);
    try {
      await deleteFotoEvento(fotoId);
      toast.success('Foto removida');
      setSelectedFotoIds(prev => prev.filter(id => id !== fotoId));
      onRefresh();
    } catch (error: any) {
       toast.error('Erro ao excluir', { description: error.response?.data?.message });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadSingle = async (foto: EventoFotoInterface) => {
    setIsDownloading(true);
    try {
      const fallbackFilename = foto.url_foto.split('/').pop() || `foto-${foto.id}`;
      await downloadFoto(foto.id, fallbackFilename);
      toast.success('Download iniciado');
    } catch (error: any) {
      toast.error('Erro no download', { description: error.message });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadSelected = async () => {
    if (selectedFotoIds.length === 0) return;
    setIsDownloading(true);
    try {
      await downloadFotosSelecionadasZip(selectedFotoIds);
      toast.success('Gerando ZIP', { description: 'O download começará em instantes.' });
    } catch (error: any) {
      toast.error('Erro no download', { description: error.message });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadAll = async () => {
    const totalItems = pagination?.totalItems ?? fotos.length;
    if (totalItems === 0) return;
    setIsDownloading(true);
    try {
      await downloadTodasFotosEventoZip(eventoId);
      toast.success('Gerando ZIP Completo', { description: 'Isso pode levar alguns segundos.' });
    } catch (error: any) {
      toast.error('Erro no download', { description: error.message });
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

  const hasPhotos = (pagination?.totalItems ?? fotos.length) > 0;

  return (
    <div className="space-y-6">
      
      {/* --- HEADER DA GALERIA --- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800 leading-tight">Galeria de Fotos</h3>
            <p className="text-xs text-gray-500">Registre a execução visual do evento.</p>
          </div>
          {pagination && (
            <Badge variant="secondary" className="ml-2 bg-gray-100 text-gray-600">
              {pagination.totalItems} fotos
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
           {hasPhotos && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadAll}
              disabled={isDownloading || isDeleting}
              className="hidden sm:flex border-gray-200 text-gray-600 hover:text-[#e30613] hover:border-[#e30613]"
            >
              <DownloadIcon className="w-4 h-4 mr-2" />
              Baixar Todas
            </Button>
           )}
           <Button
             onClick={() => setIsModalOpen(true)}
             disabled={isDeleting || isDownloading}
             size="sm"
             className="bg-[#e30613] text-white hover:bg-[#c90511] shadow-sm"
           >
             <PlusCircleIcon className="w-4 h-4 mr-2" />
             Adicionar Fotos
           </Button>
        </div>
      </div>

      {/* --- BARRA DE SELEÇÃO (CONDICIONAL) --- */}
      <AnimatePresence>
        {selectedFotoIds.length > 0 && (
          <motion.div 
            {...fadeIn}
            className="sticky top-4 z-10 bg-[#e30613] text-white p-3 rounded-lg shadow-lg flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 pl-2">
              <CheckCircleIcon className="w-5 h-5" />
              <span className="font-medium text-sm">{selectedFotoIds.length} foto(s) selecionada(s)</span>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={handleDownloadSelected}
                disabled={isDownloading}
                className="text-white hover:bg-white/20 hover:text-white border border-white/30 h-8"
              >
                <DownloadIcon className="w-4 h-4 mr-2" /> Baixar
              </Button>
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={handleDeleteSelected}
                disabled={isDeleting}
                className="text-white hover:bg-white/20 hover:text-white border border-white/30 h-8"
              >
                <TrashIcon className="w-4 h-4 mr-2" /> Excluir
              </Button>
              <div className="w-px h-6 bg-white/20 mx-1" />
              <Button 
                size="icon" 
                variant="ghost" 
                onClick={clearSelection}
                className="text-white hover:bg-white/20 h-8 w-8 rounded-full"
                title="Limpar seleção"
              >
                <XIcon className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- GRADE DE FOTOS --- */}
      {!hasPhotos ? (
        <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
          <div className="p-4 bg-white rounded-full shadow-sm mb-4">
            <ImageOff className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-gray-900 font-medium">Nenhuma foto encontrada</h3>
          <p className="text-sm text-gray-500 max-w-xs text-center mt-1 mb-6">
            Este evento ainda não possui registros fotográficos. Adicione fotos para documentar a execução.
          </p>
          <Button variant="outline" onClick={() => setIsModalOpen(true)} className="border-gray-300">
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Enviar Primeiras Fotos
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {fotos.map((foto) => {
            const isSelected = selectedFotoIds.includes(foto.id);
            return (
              <ContextMenu key={foto.id}>
                <ContextMenuTrigger asChild>
                  <motion.div
                    layout
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }}
                    className={cn(
                      "group relative aspect-square rounded-xl overflow-hidden cursor-pointer shadow-sm border border-gray-200 bg-gray-100 transition-all duration-200",
                      isSelected ? "ring-4 ring-[#e30613]/30 border-[#e30613]" : "hover:shadow-md hover:border-gray-300"
                    )}
                    onClick={() => handleSelectFoto(foto.id, !isSelected)}
                  >
                    {/* Checkbox Overlay */}
                    <div className="absolute top-2 left-2 z-20">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => handleSelectFoto(foto.id, !!checked)}
                        onClick={(e) => e.stopPropagation()}
                        className={cn(
                          "h-5 w-5 border-2 shadow-sm transition-all",
                          isSelected 
                            ? "bg-[#e30613] border-[#e30613] text-white" 
                            : "bg-white/80 border-gray-400 opacity-0 group-hover:opacity-100"
                        )}
                      />
                    </div>

                    {/* Imagem */}
                    <img
                      src={foto.url_foto} 
                      alt={`Foto do evento ${eventoId}`}
                      className={cn(
                        "w-full h-full object-cover transition-transform duration-500",
                        isSelected ? "scale-95" : "group-hover:scale-110"
                      )}
                      loading="lazy"
                    />

                    {/* Overlay de Informações (Hover) */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 pt-8 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end">
                      <div className="flex items-center text-white/90 text-[10px] font-medium mb-0.5">
                        <CalendarIcon className="w-3 h-3 mr-1.5 opacity-70" />
                        {format(new Date(foto.data_upload), 'dd/MM/yyyy HH:mm')}
                      </div>
                      {foto.promotora?.nome && (
                        <div className="flex items-center text-white text-xs font-semibold truncate">
                          <UserIcon className="w-3 h-3 mr-1.5 opacity-70" />
                          <span className="truncate">{foto.promotora.nome}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-52">
                   <ContextMenuItem onClick={() => handleDownloadSingle(foto)}>
                      <DownloadIcon className="mr-2 h-4 w-4" /> Baixar original
                   </ContextMenuItem>
                   <ContextMenuSeparator />
                   <ContextMenuItem 
                      onClick={() => handleDeleteSingleFoto(foto.id)}
                      className="text-red-600 focus:text-red-700 focus:bg-red-50"
                   >
                      <TrashIcon className="mr-2 h-4 w-4" /> Excluir permanentemente
                   </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })}
        </div>
      )}

      {/* --- PAGINAÇÃO --- */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 pt-6 border-t border-gray-100 mt-6">
          <Button
            variant="outline"
            size="icon"
            onClick={() => handlePageChange(pagination.currentPage - 1)}
            disabled={pagination.currentPage <= 1 || isDownloading || isDeleting || isRefreshing}
            className="h-9 w-9 border-gray-200 hover:border-[#e30613] hover:text-[#e30613] hover:bg-white"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </Button>

          <span className="text-sm font-medium text-gray-600">
            Página <span className="text-gray-900 font-bold">{pagination.currentPage}</span> de {pagination.totalPages}
          </span>

          <Button
            variant="outline"
            size="icon"
            onClick={() => handlePageChange(pagination.currentPage + 1)}
            disabled={pagination.currentPage >= pagination.totalPages || isDownloading || isDeleting || isRefreshing}
            className="h-9 w-9 border-gray-200 hover:border-[#e30613] hover:text-[#e30613] hover:bg-white"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Modal Upload */}
      {isModalOpen && (
        <UploadFotosModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={handleSuccessUpload}
          eventoId={eventoId}
        />
      )}
    </div>
  );
};

export default FotosTab;