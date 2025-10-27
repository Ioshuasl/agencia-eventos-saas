import { 
  type RespostaFormularioInterface 
} from '@/types/Evento/EventoInterface'; // Ajuste o caminho

import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge"; // (opcional, para estilo)

interface RespostasFormularioModalProps {
  isOpen: boolean;
  onClose: () => void;
  respostas: RespostaFormularioInterface[];
}

/**
 * Componente Helper para renderizar a resposta com base no tipo
 */
const RenderResposta = ({ resposta }: { resposta: RespostaFormularioInterface }) => {
  const { resposta: valor, campo } = resposta;
  const tipo = campo.tipo_campo || 'texto'; // Usa 'texto' como padrão

  switch (tipo) {
    case 'booleano':
      return (
        <Badge variant={valor === 'true' ? 'default' : 'destructive'}>
          {valor === 'true' ? 'Sim' : 'Não'}
        </Badge>
      );
    
    case 'arquivo':
      return (
        <a 
          href={valor} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="text-blue-600 underline hover:text-blue-800"
        >
          Ver arquivo
        </a>
      );
    
    case 'texto_longo':
      return (
        <pre className="text-sm text-gray-800 bg-gray-100 p-2 rounded-md whitespace-pre-wrap font-sans">
          {valor}
        </pre>
      );

    case 'numero':
      return <span className="text-sm text-gray-900 font-medium">{valor}</span>;
      
    case 'texto':
    default:
      return <span className="text-sm text-gray-900">{valor}</span>;
  }
};

const RespostasFormularioModal = ({ 
  isOpen, 
  onClose, 
  respostas 
}: RespostasFormularioModalProps) => {
  
  // Remove duplicatas (o JSON de exemplo mostra respostas duplicadas)
  const respostasUnicas = Array.from(new Map(respostas.map(r => [r.id, r])).values());

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>Respostas do Formulário</DialogTitle>
          <DialogDescription>
            Respostas enviadas pela promotora para esta diária.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {respostasUnicas.length > 0 ? (
            respostasUnicas.map((resposta) => (
              <div key={resposta.id} className="border-b pb-3">
                <label className="block text-base font-semibold text-gray-800 mb-2">
                  {resposta.campo.label}
                </label>
                <RenderResposta resposta={resposta} />
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500 italic text-center">
              Nenhuma resposta encontrada.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RespostasFormularioModal;