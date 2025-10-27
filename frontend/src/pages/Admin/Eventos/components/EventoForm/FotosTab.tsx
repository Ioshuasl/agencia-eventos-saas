import { useState } from 'react';
import { PlusCircleIcon, CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';

// Tipos e Serviços
import { type EventoFotoInterface } from '@/types/Evento/EventoFotoInterface'; //

// Componentes
import { Button } from '@/components/ui/Button';
import UploadFotosModal from '../Fotos/UploadFotosModal';

interface FotosTabProps {
  // O array de fotos vem do 'initialData.fotos'
  fotos?: EventoFotoInterface[]; 
  // O ID do evento é necessário para o upload
  eventoId: number; 
  // Função para o EventoForm recarregar os dados do evento
  onRefresh: () => void; 
}

const FotosTab = ({ fotos = [], eventoId, onRefresh }: FotosTabProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSuccess = () => {
    setIsModalOpen(false);
    onRefresh(); // Informa o EventoForm para recarregar os dados
  };

  return (
    <>
      <section className="p-6 bg-white rounded-lg shadow-md border">
        <div className="flex justify-between items-center mb-4 pb-2 border-b">
          <h3 className="text-lg font-medium text-gray-700">Galeria de Fotos do Evento</h3>
          <Button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="text-green-600 border-green-600 hover:bg-green-50 hover:text-green-700"
            variant="outline"
          >
            <PlusCircleIcon className="w-4 h-4 mr-2" />
            Adicionar Fotos
          </Button>
        </div>

        <div className="space-y-4">
          {fotos.length === 0 ? (
            <p className="text-sm text-gray-500 italic text-center py-4">
              Nenhuma foto foi enviada para este evento ainda.
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {fotos.map((foto) => (
                <div key={foto.id} className="relative group border rounded-lg overflow-hidden shadow-sm">
                  <a href={foto.url_foto} target="_blank" rel="noopener noreferrer">
                    <img
                      src={foto.url_foto} //
                      alt={`Foto do evento ${eventoId}`}
                      className="w-full h-40 object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </a>
                  <div className="absolute bottom-0 left-0 w-full bg-black bg-opacity-60 text-white p-2 text-xs">
                    <div className="flex items-center">
                      <CalendarIcon className="w-3 h-3 mr-1.5" />
                      <span>
                        {/* */}
                        {format(new Date(foto.data_upload), 'dd/MM/yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Renderização do Modal */}
      {isModalOpen && (
        <UploadFotosModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={handleSuccess}
          eventoId={eventoId}
        />
      )}
    </>
  );
};

export default FotosTab;