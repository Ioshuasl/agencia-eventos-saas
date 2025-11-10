import { 
  type RespostaFormularioInterface 
} from '@/types/Evento/EventoInterface'; // Caminho correto, pois a interface está em EventoInterface.ts

import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
// --- (1) IMPORTS ADICIONADOS ---
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { Check, X, FileText } from 'lucide-react';
// ------------------------------

interface RespostasFormularioModalProps {
  isOpen: boolean;
  onClose: () => void;
  respostas: RespostaFormularioInterface[];
}

// --- (2) HELPER DE FORMATAÇÃO DE DATA ---
const formatarDataResposta = (valor: string) => {
  try {
    // A resposta é salva como 'YYYY-MM-DD'
    const [ano, mes, dia] = valor.split('-');
    const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
    return data.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch (e) {
    return valor; // Retorna o valor original se a formatação falhar
  }
};
// ------------------------------------

/**
 * Componente Helper para renderizar a resposta com base no tipo
 * [REFATORADO]
 */
const RenderResposta = ({ resposta }: { resposta: RespostaFormularioInterface }) => {
  const { resposta: valor, campo } = resposta;
  
  // Garante que 'tipo' seja um TipoCampoEnum, com 'texto' como padrão
  const tipo = (campo?.tipo_campo as TipoCampoEnum) || TipoCampoEnum.Texto; 

  switch (tipo) {
    
    // --- LÓGICA DE BOOLEANO CORRIGIDA ---
    // O formulário agora salva 'sim' ou 'nao'
    case TipoCampoEnum.Booleano:
      const isSim = valor === 'sim';
      return (
        <Badge 
          variant={isSim ? 'default' : 'destructive'}
          className={`flex items-center w-fit ${isSim ? 'bg-green-600' : 'bg-red-600'}`}
        >
          {isSim ? <Check className="w-4 h-4 mr-1" /> : <X className="w-4 h-4 mr-1" />}
          {isSim ? 'Sim' : 'Não'}
        </Badge>
      );
    
    // --- LÓGICA DE ARQUIVO CORRIGIDA ---
    // O formulário salva apenas o NOME do arquivo, não a URL.
    // Exibir um link seria incorreto.
    case TipoCampoEnum.Arquivo:
      return (
        <div className="flex items-center text-sm text-gray-900">
          <FileText className="w-4 h-4 mr-2 text-gray-500" />
          <span>{valor || '(Nenhum arquivo enviado)'}</span>
        </div>
      );
    
    // --- LÓGICA DE DATA ADICIONADA ---
    case TipoCampoEnum.Data:
      return <span className="text-sm text-gray-900">{formatarDataResposta(valor)}</span>;

    // --- Casos padrão (Texto, Email, Numero, Selecao) ---
    case TipoCampoEnum.Numero:
    case TipoCampoEnum.Texto:
    case TipoCampoEnum.Email:
    case TipoCampoEnum.Selecao:
    default:
      return <span className="text-sm text-gray-900">{valor}</span>;
  }
};

const RespostasFormularioModal = ({ 
  isOpen, 
  onClose, 
  respostas 
}: RespostasFormularioModalProps) => {
  
  // Remove duplicatas (lógica mantida)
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
              <div key={resposta.id} className="border-b pb-3 last:border-b-0">
                <label className="block text-base font-semibold text-gray-800 mb-2">
                  {/* Adiciona verificação caso 'campo' não venha */}
                  {resposta.campo?.label || 'Campo desconhecido'}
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