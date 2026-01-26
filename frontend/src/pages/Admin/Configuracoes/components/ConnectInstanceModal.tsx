import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { QrCode, RefreshCcw, Loader2, CheckCircle, X } from 'lucide-react';

import { connectInstance, type EvolutionConnectedResponse, type EvolutionQRCodeResponse } from '@/functions/instanceConnect';
import { type InstanciaWhatsappInterface } from '@/types/Whatsapp/InstanciaWhatsappInterface';

interface ConnectInstanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  instancia: InstanciaWhatsappInterface | null;
}

const ConnectInstanceModal = ({ isOpen, onClose, instancia }: ConnectInstanceModalProps) => {
  const [qrCodeBase64, setQrCodeBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const SERVER_URL = 'https://evo.iaxionautomacao.online';
  const API_KEY = 'DF538DBF53F12D86A5DF763C54721';

  const handleConnect = async () => {
    if (!instancia) return;
    setIsLoading(true);
    setError(null);
    setQrCodeBase64(null);

    try {
        const data = await connectInstance({
            serverUrl: SERVER_URL,
            apikey: API_KEY,
            instanceName: instancia.nome_api
        });

        if (!data) {
            setError("Sem resposta da API.");
            return;
        }

        if ('instance' in data && (data as EvolutionConnectedResponse).instance) {
            const state = (data as EvolutionConnectedResponse).instance.state;
            if (state === 'open') {
                toast.success("Instância Conectada", {
                    description: `A instância "${instancia.nome_api}" já está pronta para uso!`
                });
                onClose();
                return;
            }
        }

        if ('base64' in data && (data as EvolutionQRCodeResponse).base64) {
            const base64Data = (data as EvolutionQRCodeResponse).base64!;
            const src = base64Data.startsWith('data:') 
                ? base64Data 
                : `data:image/png;base64,${base64Data}`;
            setQrCodeBase64(src);
        } else {
            setError("Não foi possível obter o QR Code.");
        }

    } catch (err) {
        console.error(err);
        setError("Erro ao conectar com a API Evolution.");
    } finally {
        setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && instancia) {
      handleConnect();
    } else {
      setQrCodeBase64(null);
      setError(null);
    }
  }, [isOpen, instancia]);

  if (!isOpen) return null;

  return (
    // Overlay do Modal
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      
      {/* Container do Modal */}
      <div className="bg-white rounded-xl shadow-xl w-full max-w-[400px] overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2 font-semibold text-gray-800">
            <QrCode className="w-5 h-5 text-[#e30613]" />
            <span>Conectar WhatsApp</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col items-center text-center">
          <p className="text-sm text-gray-600 mb-4">
            {isLoading ? "Verificando status da conexão..." : `Escaneie o QR Code para conectar ${instancia?.nome_api}.`}
          </p>
          
          <div className="my-2 flex justify-center items-center w-64 h-64 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 overflow-hidden relative">
            {isLoading ? (
              <div className="flex flex-col items-center gap-2 text-gray-500">
                <Loader2 className="w-10 h-10 animate-spin text-[#e30613]" />
                <span className="text-xs font-medium">Gerando QR Code...</span>
              </div>
            ) : error ? (
              <div className="p-4 text-red-500 text-sm">
                <p className="font-medium mb-2">{error}</p>
                <button 
                  onClick={handleConnect}
                  className="text-xs px-3 py-1.5 border border-red-200 rounded-md hover:bg-red-50 transition-colors"
                >
                  Tentar Novamente
                </button>
              </div>
            ) : qrCodeBase64 ? (
              <img 
                src={qrCodeBase64} 
                alt="QR Code WhatsApp" 
                className="w-full h-full object-contain p-2" 
              />
            ) : (
              <div className="flex flex-col items-center text-gray-400">
                  <CheckCircle className="w-8 h-8 mb-2 text-green-500 opacity-50"/>
                  <p className="text-sm">Verificando...</p>
              </div>
            )}
          </div>

          {/* Footer/Actions */}
          <div className="w-full mt-6">
              <button 
                  onClick={handleConnect} 
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-white border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
              >
                  <RefreshCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                  Atualizar Status
              </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ConnectInstanceModal;