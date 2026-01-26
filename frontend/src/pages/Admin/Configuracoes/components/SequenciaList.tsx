import { type SequenciaInterface } from '@/types/Sequencia/SequenciaInterface';
import { Pencil, Trash, Hash, ShieldAlert } from "lucide-react"; 

interface SequenciaListProps {
  sequencias: SequenciaInterface[];
  onEdit: (sequencia: SequenciaInterface) => void;
  onDelete: (nome: string) => void;
}

const SequenciaList = ({ sequencias, onEdit, onDelete }: SequenciaListProps) => {
  if (sequencias.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
        <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
          <Hash className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-gray-500 font-medium">Nenhuma sequência configurada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sequencias.map((sequencia) => {
        const isSystem = sequencia.nome === 'evento';

        return (
          <div 
            key={sequencia.nome}
            onClick={() => onEdit(sequencia)}
            className="group relative bg-white border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all cursor-pointer"
          >
            {/* Esquerda: Identificação */}
            <div className="flex items-center gap-4 min-w-[200px]">
               {/* ... (Conteúdo Ícone + Texto mantido igual) ... */}
               <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${isSystem ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
                  <Hash className="w-6 h-6" />
               </div>
               <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-bold text-gray-800 leading-tight">{sequencia.nome}</h4>
                    {isSystem && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 uppercase tracking-wide"><ShieldAlert className="w-3 h-3" /> Sistema</span>}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Identificador único para registros.</p>
               </div>
            </div>

            {/* Centro: Próximo Valor (Agora alinhado à esquerda no mobile para fluxo natural) */}
            <div className="flex flex-row md:flex-col items-center md:items-center justify-between md:justify-center gap-2 flex-1 border-t border-b md:border-0 border-gray-50 py-3 md:py-0">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest md:text-center">
                Próximo ID
              </span>
              <div className="font-mono text-xl font-bold text-gray-900 bg-gray-50 px-3 py-1 rounded-lg border border-gray-100">
                #{sequencia.proximo_valor}
              </div>
            </div>

            {/* Direita: Ações (Responsivo: Full width e justificado no mobile) */}
            <div className="flex items-center justify-end gap-2 md:pl-4 md:border-l md:border-gray-100 pt-2 md:pt-0">
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(sequencia); }}
                className="flex-1 md:flex-none flex items-center justify-center p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-gray-100 md:border-0"
                title="Editar Valor"
              >
                <Pencil className="w-5 h-5 md:mr-0 mr-2" />
                <span className="md:hidden text-sm font-medium">Editar</span>
              </button>

              {!isSystem && (
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(sequencia.nome); }}
                  className="flex-1 md:flex-none flex items-center justify-center p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-gray-100 md:border-0"
                  title="Excluir Sequência"
                >
                  <Trash className="w-5 h-5 md:mr-0 mr-2" />
                  <span className="md:hidden text-sm font-medium">Excluir</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SequenciaList;