import React from 'react';
import { MoreVertical, Phone, Video } from 'lucide-react';
import type { VariableDef } from '@/constants/NotificationVariables';

interface WhatsAppPreviewProps {
  content: string;
  variables: VariableDef[];
}

const WhatsAppPreview: React.FC<WhatsAppPreviewProps> = ({ content, variables = [] }) => {
  
  const parseContent = (text: string) => {
    if (!text) return '<span class="text-gray-400 italic">Sua mensagem aparecerá aqui...</span>';
    let result = text;

    // 1. Substituir Variáveis por Chips visuais
    variables.forEach(v => {
      const safeKey = v.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`{{${safeKey}}}`, 'g');
      
      // Estilo de chip para fácil identificação visual no preview
      result = result.replace(regex, 
        `<span class="inline-flex items-center bg-blue-50 text-blue-600 px-1.5 rounded-[4px] text-[11px] font-semibold mx-0.5 border border-blue-100 select-none align-middle tracking-wide">
           ${v.label}
         </span>`
      );
    });

    // 2. Formatação do WhatsApp
    result = result
      .replace(/\*(.*?)\*/g, '<strong>$1</strong>')
      .replace(/_(.*?)_/g, '<em>$1</em>')
      .replace(/~(.*?)~/g, '<del>$1</del>')
      .replace(/```(.*?)```/gs, '<code class="block bg-gray-100 p-1 rounded font-mono text-xs my-1 border border-gray-200">$1</code>')
      .replace(/\n/g, '<br />');

    return result;
  };

  const now = new Date();
  const timeStr = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;

  // Background padrão do WhatsApp (Doodles) em Base64 para não depender de link externo
  const doodleBackground = `data:image/svg+xml,%3Csvg width='400' height='400' viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23d1d7db' fill-opacity='0.4' fill-rule='evenodd'%3E%3Cpath d='M200 200h200v200H200zM0 0h200v200H0z'/%3E%3C/g%3E%3C/svg%3E`;

  return (
    <div className="w-full mx-auto bg-[#efeae2] rounded-[30px] overflow-hidden border-[6px] border-gray-800 shadow-2xl h-[600px] flex flex-col font-sans relative">
      
      {/* Notch Fake (Estética de Celular) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-gray-800 rounded-b-xl z-20"></div>

      {/* WhatsApp Header */}
      <div className="bg-[#008069] pt-8 pb-3 px-4 flex items-center justify-between text-white shadow-sm z-10">
        <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/20 flex-shrink-0 flex items-center justify-center overflow-hidden backdrop-blur-sm">
                <span className="text-sm font-bold">O</span>
            </div>
            <div className="flex-1 leading-tight cursor-default">
            <p className="font-bold text-[15px] truncate max-w-[120px]">Oppus System</p>
            <p className="text-[11px] opacity-90 truncate">visto por último hoje às {timeStr}</p>
            </div>
        </div>
        <div className="flex items-center gap-4 text-white/90">
            <Video className="w-5 h-5" />
            <Phone className="w-4 h-4" />
            <MoreVertical className="w-4 h-4" />
        </div>
      </div>

      {/* Chat Area */}
      <div 
        className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto custom-scrollbar"
        style={{ backgroundImage: `url("${doodleBackground}")`, backgroundSize: '300px' }}
      >
        <div className="flex justify-center my-2">
            <span className="bg-[#e4ebf5] text-gray-600 text-[10px] font-medium px-2 py-1 rounded-lg shadow-sm border border-white/50">
                Hoje
            </span>
        </div>

        {/* Balão de Mensagem */}
        <div className="bg-white rounded-lg rounded-tl-none p-1.5 pl-2 pb-5 max-w-[85%] self-start shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] relative group animate-in slide-in-from-left-2 duration-300">
          {/* Seta do balão (CSS puro) */}
          <div className="absolute top-0 -left-[8px]">
             <svg viewBox="0 0 8 13" width="8" height="13" fill="white">
                <path d="M-2.28812e-07 0L8 0L8 13L-2.28812e-07 0Z"></path>
             </svg>
          </div>
          
          <div 
            className="text-[14px] text-[#111b21] break-words leading-[1.35] whitespace-pre-wrap px-1 pt-1"
            dangerouslySetInnerHTML={{ __html: parseContent(content) }}
          />
          
          {/* Metadata (Hora e Check) */}
          <div className="absolute bottom-1 right-1.5 flex items-end gap-0.5 select-none">
            <span className="text-[10px] text-gray-500 font-medium tracking-tight">{timeStr}</span>
          </div>
        </div>
      </div>

      {/* Input Fake Footer */}
      <div className="bg-[#f0f2f5] px-2 py-2 flex items-center gap-2 border-t border-[#d1d7db]">
        <div className="bg-white flex-1 rounded-2xl px-4 py-2.5 text-[14px] text-gray-400 shadow-sm border border-white flex items-center justify-between">
          <span>Mensagem</span>
        </div>
        <div className="bg-[#00a884] w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm hover:bg-[#008f72] transition-colors cursor-default">
           <div className="ml-0.5">
             <svg viewBox="0 0 24 24" height="24" width="24" preserveAspectRatio="xMidYMid meet" fill="currentColor">
                <path d="M1.101,21.757L23.8,12.028L1.101,2.3l0.011,7.912l13.623,1.816L1.112,13.845 L1.101,21.757z"></path>
             </svg>
           </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppPreview;