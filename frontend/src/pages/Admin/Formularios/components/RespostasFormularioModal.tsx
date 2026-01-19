import { 
  type RespostaFormularioInterface 
} from '@/types/Evento/EventoInterface';

// Utils & Enums
import { TipoCampoEnum } from '@/enum/TipoCampoEnum';
import { cn } from '@/lib/utils';

// Ícones
import { 
  CheckCircle2, 
  XCircle, 
  FileText, 
  CalendarDays, 
  AlignLeft, 
  Hash, 
  ListChecks, 
  Mail,
  ClipboardList,
  X
} from 'lucide-react';

interface RespostasFormularioModalProps {
  isOpen: boolean;
  onClose: () => void;
  respostas: RespostaFormularioInterface[];
}

// --- HELPER: Formatar Data ---
const formatarDataResposta = (valor: string) => {
  try {
    if (!valor) return '-';
    const [ano, mes, dia] = valor.split('-');
    const data = new Date(Number(ano), Number(mes) - 1, Number(dia));
    return data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  } catch (e) {
    return valor;
  }
};

// --- SUB-COMPONENTE: Renderiza o conteúdo da resposta ---
const RenderResposta = ({ resposta }: { resposta: RespostaFormularioInterface }) => {
  const { resposta: valor, campo } = resposta;
  const tipo = (campo?.tipo_campo as TipoCampoEnum) || TipoCampoEnum.Texto; 

  switch (tipo) {
    case TipoCampoEnum.Booleano: {
      const isSim = valor?.toLowerCase() === 'sim';
      return (
        <div className={cn(
          "flex items-center gap-3 p-3 rounded-xl border transition-colors",
          isSim 
            ? "bg-green-50 border-green-200 text-green-800" 
            : "bg-red-50 border-red-200 text-red-800"
        )}>
          {isSim ? <CheckCircle2 className="w-6 h-6 shrink-0" /> : <XCircle className="w-6 h-6 shrink-0" />}
          <span className="font-bold text-sm uppercase tracking-wide">{isSim ? 'Sim, confirmado' : 'Não / Negativo'}</span>
        </div>
      );
    }

    case TipoCampoEnum.Arquivo:
      return (
        <div className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-xl shadow-sm">
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Anexo</span>
            <span className="text-sm font-medium text-gray-900 truncate">{valor || 'Sem nome de arquivo'}</span>
          </div>
        </div>
      );

    case TipoCampoEnum.Data:
      return (
        <div className="flex items-center gap-2 text-gray-800 font-medium p-2 bg-gray-50 rounded-lg border border-gray-100">
          <CalendarDays className="w-5 h-5 text-gray-400" />
          {formatarDataResposta(valor)}
        </div>
      );

    case TipoCampoEnum.Numero:
      return (
        <div className="flex items-center gap-2">
          <Hash className="w-5 h-5 text-gray-400" />
          <span className="text-lg font-mono font-bold text-gray-900">{valor}</span>
        </div>
      );

    case TipoCampoEnum.Email:
      return (
        <div className="flex items-center gap-2 text-gray-800">
          <Mail className="w-5 h-5 text-gray-400" />
          <span className="underline decoration-gray-300 underline-offset-4">{valor}</span>
        </div>
      );

    case TipoCampoEnum.Selecao:
      return (
        <div className="flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-purple-500" />
          <span className="px-3 py-1 bg-purple-50 text-purple-700 font-bold text-sm rounded-md border border-purple-100">
            {valor}
          </span>
        </div>
      );

    default: // Texto e outros
      return (
        <div className="relative group">
          <AlignLeft className="w-4 h-4 text-gray-300 absolute top-1 left-0 group-hover:text-gray-400 transition-colors" />
          <p className="pl-6 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
            {valor || <span className="text-gray-400 italic">Sem resposta</span>}
          </p>
        </div>
      );
  }
};

const RespostasFormularioModal = ({ 
  isOpen, 
  onClose, 
  respostas 
}: RespostasFormularioModalProps) => {
  
  if (!isOpen) return null;

  // Filtrar duplicatas por segurança
  const respostasUnicas = Array.from(new Map(respostas.map(r => [r.id, r])).values());

  return (
    // OVERLAY FIXO
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-in fade-in duration-200">
      
      {/* CONTAINER DO MODAL (Drawer no Mobile / Modal no Desktop) */}
      <div className={cn(
        "bg-white w-full sm:max-w-lg flex flex-col shadow-2xl relative overflow-hidden",
        // Mobile: Borda arredondada em cima, slide up
        "h-[85vh] rounded-t-[2rem] animate-in slide-in-from-bottom-full duration-300",
        // Desktop: Arredondado total, fade/zoom
        "sm:h-auto sm:max-h-[80vh] sm:rounded-3xl sm:animate-in sm:zoom-in-95"
      )}>

        {/* HEADER */}
        <div className="p-6 pb-4 border-b border-gray-100 bg-white shrink-0 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <ClipboardList className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-50 px-2 py-1 rounded-md">
                Leitura
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-gray-900 mt-2">Relatório Enviado</h2>
            <p className="text-sm text-gray-500 font-medium">
              {respostasUnicas.length} respostas registradas.
            </p>
          </div>
          
          <button 
            onClick={onClose}
            className="p-2 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200 transition-colors active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* CONTENT SCROLLABLE */}
        <div className="flex-1 overflow-y-auto p-6 bg-white space-y-6">
          {respostasUnicas.length > 0 ? (
            respostasUnicas.map((resposta, index) => (
              <div key={resposta.id} className="animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: `${index * 50}ms` }}>
                
                {/* Pergunta */}
                <div className="mb-2 flex items-start gap-2">
                  <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded text-center min-w-[20px] mt-0.5">
                    {index + 1}
                  </span>
                  <label className="text-sm font-bold text-gray-900 leading-snug">
                    {resposta.campo?.label || 'Pergunta Arquivada'}
                  </label>
                </div>
                
                {/* Container da Resposta */}
                <div className="bg-gray-50/80 p-4 rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors">
                  <RenderResposta resposta={resposta} />
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center opacity-70">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-900 font-bold">Vazio</p>
              <p className="text-sm text-gray-500">Nenhuma resposta encontrada.</p>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 shrink-0 pb-safe">
          <button 
            onClick={onClose}
            className="w-full h-12 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 active:scale-[0.98] transition-all shadow-sm"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};

export default RespostasFormularioModal;