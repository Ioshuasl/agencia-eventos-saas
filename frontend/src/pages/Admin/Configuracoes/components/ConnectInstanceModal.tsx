import { useEffect, useState } from 'react';
import { toast } from 'sonner'; // 👈 [MUDANÇA] Sonner
import { QrCode, RefreshCcw, Loader2, CheckCircle } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/Button';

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
    if (!SERVER_URL || !API_KEY) {
      setError("Variáveis de ambiente não configuradas.");
      return;
    }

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

      // 1. VERIFICAÇÃO: Instância já conectada
      if ('instance' in data && (data as EvolutionConnectedResponse).instance) {
        const state = (data as EvolutionConnectedResponse).instance.state;
        
        if (state === 'open') {
          // 👇 [MUDANÇA] Sonner
          toast.success("Instância Conectada", {
            description: `A instância "${instancia.nome_api}" já está pronta para uso!`
          });
          onClose(); // Fecha o modal automaticamente
          return;
        }
      }

      // 2. VERIFICAÇÃO: QR Code retornado
      if ('base64' in data && (data as EvolutionQRCodeResponse).base64) {
        const base64Data = (data as EvolutionQRCodeResponse).base64!;
        const src = base64Data.startsWith('data:') 
          ? base64Data 
          : `data:image/png;base64,${base64Data}`;
        
        setQrCodeBase64(src);
      } else {
        // Fallback caso não venha nem 'instance' nem 'base64'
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[400px] bg-white flex flex-col items-center text-center">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 justify-center">
            <QrCode className="w-5 h-5 text-[#e30613]" />
            Conectar WhatsApp
          </DialogTitle>
          <DialogDescription>
            {isLoading 
              ? "Verificando status da conexão..." 
              : `Escaneie o QR Code para conectar ${instancia?.nome_api}.`
            }
          </DialogDescription>
        </DialogHeader>

        <div className="my-6 flex justify-center items-center w-64 h-64 bg-gray-100 rounded-lg border border-gray-200 overflow-hidden relative">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#e30613]" />
              <span className="text-xs">Aguarde...</span>
            </div>
          ) : error ? (
            <div className="p-4 text-red-500 text-sm">
              <p>{error}</p>
              <Button variant="outline" size="sm" onClick={handleConnect} className="mt-2">
                Tentar Novamente
              </Button>
            </div>
          ) : qrCodeBase64 ? (
            <img 
              src={qrCodeBase64} 
              alt="QR Code WhatsApp" 
              className="w-full h-full object-contain" 
            />
          ) : (
            <div className="flex flex-col items-center text-gray-400">
                <CheckCircle className="w-8 h-8 mb-2 text-green-500 opacity-50"/>
                <p className="text-sm">Verificando...</p>
            </div>
          )}
        </div>

        <div className="w-full flex justify-center">
            <Button 
                variant="outline" 
                onClick={handleConnect} 
                disabled={isLoading}
                className="gap-2"
            >
                <RefreshCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Atualizar Status
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConnectInstanceModal;