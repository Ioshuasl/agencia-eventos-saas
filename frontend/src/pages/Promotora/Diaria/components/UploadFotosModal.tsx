import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { 
  X, 
  Image as ImageIcon, 
  Loader2, 
  Camera, 
  ChevronLeft, 
  ChevronRight, 
  Send,
  Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Services

import { getFotosEvento, type FotoEventoResponse } from '@/api/Promotora/promotoraService';
import { uploadFotosEvento } from '@/api/Evento/eventoFotoService';

interface UploadFotosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  eventoId: number;
}

// Cores da Marca
const RED_BG = "bg-[#e30613]";
const RED_TEXT = "text-[#e30613]";
const RED_SHADOW = "shadow-[#e30613]/20";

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

  // Carregar fotos ao abrir
  useEffect(() => {
    if (isOpen && eventoId) {
      carregarFotos();
    } else {
      limparEstado();
    }
  }, [isOpen, eventoId]);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-in fade-in duration-200">
      
      {/* Container Principal (Estilo Card/Drawer) */}
      <div className="bg-white w-full sm:max-w-2xl h-[90vh] sm:h-[85vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-300 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-white shrink-0 z-10">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Galeria</h2>
            <p className="text-gray-400 text-xs font-medium">Fotos do evento</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-3 bg-gray-50 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scroll Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-white">
          
          {/* 1. Área de Upload (Staging) - Aparece quando seleciona fotos */}
          {novasFotos.length > 0 && (
            <div className="bg-white border-2 border-red-100 rounded-[2rem] p-5 shadow-sm animate-in slide-in-from-top-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-black text-gray-900 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  Para Enviar ({novasFotos.length})
                </h3>
                <button onClick={limparEstado} className="text-[10px] font-bold text-red-400 uppercase hover:text-red-600">Cancelar</button>
              </div>
              
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x hide-scrollbar">
                {previewsNovas.map((url, idx) => (
                  <div key={idx} className="relative w-20 h-20 shrink-0 rounded-2xl overflow-hidden border border-gray-100 snap-center shadow-sm">
                    <img src={url} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeNovaFoto(idx)}
                      className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                    >
                       <X className="text-white w-6 h-6" />
                    </button>
                  </div>
                ))}
                
                {/* Botão + Pequeno */}
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 shrink-0 rounded-2xl border-2 border-dashed border-red-200 flex flex-col items-center justify-center text-red-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Plus size={24} />
                </button>
              </div>

              <button 
                onClick={handleUpload} 
                disabled={isUploading}
                className={cn(
                  "w-full h-14 mt-4 text-white font-black rounded-2xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all text-sm uppercase tracking-widest",
                  RED_BG, RED_SHADOW
                )}
              >
                {isUploading ? <Loader2 className="animate-spin" /> : <><Send size={18} /> Confirmar Envio</>}
              </button>
            </div>
          )}

          {/* 2. Botão Principal de Adicionar (Se não estiver enviando) */}
          {novasFotos.length === 0 && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-200 rounded-[2rem] h-32 flex flex-col items-center justify-center cursor-pointer active:bg-gray-50 transition-colors group"
            >
               <input type="file" ref={fileInputRef} onChange={handleFileChange} multiple accept="image/*" className="hidden" />
               <div className="bg-red-50 p-3 rounded-full mb-2 group-hover:scale-110 transition-transform">
                  <Camera size={24} className={RED_TEXT} />
               </div>
               <span className="text-xs font-bold text-gray-400 group-hover:text-[#e30613] uppercase tracking-wider">Adicionar Novas Fotos</span>
            </div>
          )}

          {/* 3. Grid de Fotos Salvas */}
          <div>
            <h3 className="text-sm font-black text-gray-900 mb-4 uppercase tracking-wider">Galeria Salva ({fotosExistentes.length})</h3>
            
            {isLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 text-gray-300 animate-spin" /></div>
            ) : fotosExistentes.length === 0 ? (
              <div className="text-center py-10 bg-gray-50 rounded-[2rem]">
                <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-gray-400">Nenhuma foto encontrada.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {fotosExistentes.map((foto, index) => (
                  <div 
                    key={foto.id} 
                    onClick={() => setCarouselIndex(index)}
                    className="relative aspect-square rounded-2xl overflow-hidden shadow-sm bg-gray-100 cursor-zoom-in active:scale-95 transition-transform"
                  >
                    <img 
                      src={foto.url_foto} 
                      alt="Evento" 
                      className="w-full h-full object-cover" 
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* --- LIGHTBOX (OVERLAY PRETO) --- */}
        {carouselIndex !== null && fotosExistentes[carouselIndex] && (
          <div className="absolute inset-0 z-50 bg-black animate-in fade-in duration-300 flex flex-col">
            
            {/* Header Lightbox */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent">
               <div>
                 <p className="text-white font-black text-lg">{carouselIndex + 1} / {fotosExistentes.length}</p>
                 <p className="text-white/60 text-[10px] font-bold uppercase">
                   {new Date(fotosExistentes[carouselIndex].data_upload).toLocaleDateString()}
                 </p>
               </div>
               <button 
                 onClick={() => setCarouselIndex(null)}
                 className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white active:bg-white/30"
               >
                 <X size={24} />
               </button>
            </div>

            {/* Imagem */}
            <div className="flex-1 flex items-center justify-center relative w-full h-full overflow-hidden">
               {/* Nav Esquerda */}
               <div 
                 onClick={(e) => { e.stopPropagation(); navigateCarousel('prev'); }}
                 className="absolute left-0 top-0 bottom-0 w-1/4 z-20 flex items-center justify-start pl-4 opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
               >
                  <div className="p-3 bg-black/50 text-white rounded-full backdrop-blur-sm"><ChevronLeft size={32} /></div>
               </div>

               <img 
                 key={carouselIndex}
                 src={fotosExistentes[carouselIndex].url_foto} 
                 alt="Full view" 
                 className="w-full h-full object-contain animate-in zoom-in-95 duration-300"
               />

               {/* Nav Direita */}
               <div 
                 onClick={(e) => { e.stopPropagation(); navigateCarousel('next'); }}
                 className="absolute right-0 top-0 bottom-0 w-1/4 z-20 flex items-center justify-end pr-4 opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
               >
                  <div className="p-3 bg-black/50 text-white rounded-full backdrop-blur-sm"><ChevronRight size={32} /></div>
               </div>
            </div>

            {/* Footer Lightbox (Mobile Controls) */}
            <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-8 sm:hidden z-20 pointer-events-none">
               <button 
                 onClick={() => navigateCarousel('prev')}
                 className="p-4 bg-white/10 backdrop-blur-md text-white rounded-full active:bg-white/20 pointer-events-auto"
               >
                 <ChevronLeft size={24} />
               </button>
               <button 
                 onClick={() => navigateCarousel('next')}
                 className="p-4 bg-white/10 backdrop-blur-md text-white rounded-full active:bg-white/20 pointer-events-auto"
               >
                 <ChevronRight size={24} />
               </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default UploadFotosModal;