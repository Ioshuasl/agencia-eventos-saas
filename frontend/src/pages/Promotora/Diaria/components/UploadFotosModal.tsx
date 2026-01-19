import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { 
  X, 
  Image as ImageIcon, 
  Camera, 
  ChevronLeft, 
  ChevronRight, 
  Trash2, 
  Send,
  Maximize2
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { LoadingButton } from '@/components/ui/LoadingButton';

// Services
import { getFotosEvento, type FotoEventoResponse } from '@/api/Promotora/promotoraService';
import { uploadFotosEvento } from '@/api/Evento/eventoFotoService';

interface UploadFotosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  eventoId: number;
}

const UploadFotosModal: React.FC<UploadFotosModalProps> = ({ isOpen, onClose, onSuccess, eventoId }) => {
  // Dados
  const [fotosExistentes, setFotosExistentes] = useState<FotoEventoResponse[]>([]);
  const [novasFotos, setNovasFotos] = useState<File[]>([]);
  const [previewsNovas, setPreviewsNovas] = useState<string[]>([]);
  
  // Estados UI
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState<number | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Carregar fotos
  useEffect(() => {
    if (isOpen && eventoId) {
      carregarFotos();
    } else {
      limparEstado();
    }
  }, [isOpen, eventoId]);

  // Atalhos de teclado para o carrossel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (carouselIndex === null) return;
      if (e.key === 'ArrowLeft') navigateCarousel('prev');
      if (e.key === 'ArrowRight') navigateCarousel('next');
      if (e.key === 'Escape') setCarouselIndex(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [carouselIndex, fotosExistentes]);

  const limparEstado = () => {
    setNovasFotos([]);
    setPreviewsNovas([]);
    setCarouselIndex(null);
  };

  const carregarFotos = async () => {
    try {
      setIsLoading(true);
      const dados = await getFotosEvento(eventoId);
      setFotosExistentes(dados);
    } catch (error) {
      console.error(error);
      toast.error("Erro ao carregar galeria.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const arquivos = Array.from(e.target.files);
      
      if (novasFotos.length + arquivos.length > 15) {
        toast.warning("Máximo de 15 fotos por vez.");
        return;
      }

      setNovasFotos(prev => [...prev, ...arquivos]);
      const novosPreviews = arquivos.map(file => URL.createObjectURL(file));
      setPreviewsNovas(prev => [...prev, ...novosPreviews]);
    }
  };

  const removeNovaFoto = (index: number) => {
    setNovasFotos(prev => prev.filter((_, i) => i !== index));
    setPreviewsNovas(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (novasFotos.length === 0) return;

    try {
      setIsUploading(true);
      await uploadFotosEvento(eventoId, novasFotos); 
      
      toast.success("Fotos enviadas!");
      limparEstado();
      await carregarFotos();
      onSuccess();
    } catch (error) {
      toast.error("Falha ao enviar fotos.");
    } finally {
      setIsUploading(false);
    }
  };

  const navigateCarousel = (direction: 'prev' | 'next') => {
    if (carouselIndex === null) return;
    const total = fotosExistentes.length;
    
    if (direction === 'prev') {
      setCarouselIndex(carouselIndex === 0 ? total - 1 : carouselIndex - 1);
    } else {
      setCarouselIndex(carouselIndex === total - 1 ? 0 : carouselIndex + 1);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-full h-[100dvh] sm:h-[85vh] sm:max-w-5xl p-0 bg-gray-50 border-0 sm:border sm:rounded-3xl flex flex-col overflow-hidden">
        
        {/* --- HEADER --- */}
        <div className="bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between shrink-0 shadow-sm z-20">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Galeria do Evento</h2>
            <p className="text-xs font-medium text-gray-500 mt-0.5">
              {isLoading ? "Atualizando..." : `${fotosExistentes.length} fotos publicadas`}
            </p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200 transition-colors active:scale-95">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* --- CONTENT AREA --- */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* 1. Área de Upload (Staging) - Só aparece se tiver arquivos selecionados */}
          {novasFotos.length > 0 && (
            <div className="bg-white rounded-2xl p-5 shadow-lg border-2 border-[#e30613]/10 animate-in slide-in-from-top-4 duration-300">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#e30613] animate-pulse" />
                  Prontas para enviar ({novasFotos.length})
                </h3>
                <span className="text-xs text-gray-400 font-medium">Toque para remover</span>
              </div>
              
              <div className="flex gap-3 overflow-x-auto pb-4 snap-x hide-scrollbar">
                {previewsNovas.map((url, idx) => (
                  <div key={idx} className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden border border-gray-200 snap-center shadow-sm group">
                    <img src={url} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                       <Trash2 className="w-6 h-6 text-white" />
                    </div>
                    <button 
                      onClick={() => removeNovaFoto(idx)}
                      className="absolute inset-0 w-full h-full z-10" // Botão invisível full size para mobile
                    />
                  </div>
                ))}
                
                {/* Botão Adicionar Mais ao Lote */}
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 shrink-0 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:text-[#e30613] hover:border-[#e30613] hover:bg-red-50 transition-all gap-1"
                >
                  <Camera className="w-6 h-6" />
                  <span className="text-[10px] font-bold uppercase">Mais</span>
                </button>
              </div>

              <LoadingButton 
                onClick={handleUpload} 
                isLoading={isUploading}
                className="w-full h-12 bg-[#e30613] hover:bg-[#c40510] text-white font-bold rounded-xl shadow-md shadow-red-500/20 flex items-center justify-center gap-2"
              >
                {isUploading ? "Enviando..." : <><Send className="w-4 h-4" /> Enviar Todas</>}
              </LoadingButton>
            </div>
          )}

          {/* 2. Grid da Galeria */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-pulse">
              {[1,2,3,4].map(i => <div key={i} className="aspect-[3/4] bg-gray-200 rounded-2xl" />)}
            </div>
          ) : fotosExistentes.length === 0 && novasFotos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center opacity-80">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4 shadow-inner">
                <ImageIcon className="w-8 h-8 text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Galeria Vazia</h3>
              <p className="text-sm text-gray-500 max-w-[220px] mx-auto leading-relaxed mt-2">
                Use o botão abaixo para adicionar as primeiras fotos deste evento.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {fotosExistentes.map((foto, index) => (
                <div 
                  key={foto.id} 
                  onClick={() => setCarouselIndex(index)}
                  className="relative aspect-[3/4] group cursor-zoom-in rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all bg-gray-100"
                >
                  <img 
                    src={foto.url_foto} 
                    alt="Evento" 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    loading="lazy"
                  />
                  {/* Overlay Gradiente */}
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                    <p className="text-[10px] text-white/90 font-medium">
                      {new Date(foto.data_upload).toLocaleDateString()}
                    </p>
                  </div>
                  {/* Ícone de Zoom no Hover */}
                  <div className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm">
                    <Maximize2 className="w-3 h-3" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* --- FOOTER ACTION --- */}
        <div className="p-4 sm:p-5 bg-white border-t border-gray-100 shrink-0 pb-safe z-20">
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileChange}
            multiple 
            accept="image/*"
            className="hidden" 
          />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-14 bg-gray-900 hover:bg-black text-white font-bold text-lg rounded-2xl flex items-center justify-center gap-3 shadow-xl active:scale-[0.98] transition-transform"
          >
            <Camera className="w-6 h-6" /> 
            {fotosExistentes.length === 0 ? "Adicionar Primeira Foto" : "Adicionar Fotos"}
          </button>
        </div>

        {/* --- LIGHTBOX (CARROSSEL) --- */}
        {carouselIndex !== null && fotosExistentes[carouselIndex] && (
          <div className="fixed inset-0 z-[60] bg-black animate-in fade-in duration-300 flex flex-col">
            
            {/* Lightbox Header */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-gradient-to-b from-black/80 to-transparent pb-10">
               <div className="flex flex-col">
                 <span className="text-white font-bold text-lg">
                   {carouselIndex + 1} <span className="text-white/50 text-sm font-normal">/ {fotosExistentes.length}</span>
                 </span>
                 <span className="text-white/60 text-xs">
                   {new Date(fotosExistentes[carouselIndex].data_upload).toLocaleDateString()}
                 </span>
               </div>
               <button 
                 onClick={() => setCarouselIndex(null)}
                 className="p-3 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20 transition-colors"
               >
                 <X className="w-6 h-6" />
               </button>
            </div>

            {/* Imagem Central */}
            <div className="flex-1 flex items-center justify-center relative overflow-hidden">
               {/* Nav Esquerda */}
               <div className="absolute left-0 top-0 bottom-0 w-1/4 z-10 flex items-center justify-start pl-4 opacity-0 hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => { e.stopPropagation(); navigateCarousel('prev'); }}
                    className="p-3 bg-black/50 text-white rounded-full hover:bg-black/80 backdrop-blur-sm"
                  >
                    <ChevronLeft className="w-8 h-8" />
                  </button>
               </div>

               <img 
                 key={carouselIndex}
                 src={fotosExistentes[carouselIndex].url_foto} 
                 alt="Full view" 
                 className="w-full h-full object-contain animate-in zoom-in-95 duration-300"
               />

               {/* Nav Direita */}
               <div className="absolute right-0 top-0 bottom-0 w-1/4 z-10 flex items-center justify-end pr-4 opacity-0 hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => { e.stopPropagation(); navigateCarousel('next'); }}
                    className="p-3 bg-black/50 text-white rounded-full hover:bg-black/80 backdrop-blur-sm"
                  >
                    <ChevronRight className="w-8 h-8" />
                  </button>
               </div>
            </div>

            {/* Footer Lightbox (Controles Mobile) */}
            <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-6 sm:hidden z-50">
               <button 
                 onClick={() => navigateCarousel('prev')}
                 className="p-4 bg-white/10 backdrop-blur-md text-white rounded-full active:bg-white/20"
               >
                 <ChevronLeft className="w-6 h-6" />
               </button>
               <button 
                 onClick={() => navigateCarousel('next')}
                 className="p-4 bg-white/10 backdrop-blur-md text-white rounded-full active:bg-white/20"
               >
                 <ChevronRight className="w-6 h-6" />
               </button>
            </div>
          </div>
        )}

      </DialogContent>
    </Dialog>
  );
};

export default UploadFotosModal;