import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'primary'; // Opção para mudar a cor do botão (Vermelho ou Azul/Padrão)
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title = "Confirmar Ação",
  message = "Tem certeza que deseja prosseguir com esta ação? Isto não poderá ser desfeito.",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
  variant = 'danger',
}) => {
  
  // Fecha ao pressionar ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onCancel]);

  // Bloqueia scroll do body
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onCancel} // Fecha ao clicar fora
    >
      <div
        onClick={(e) => e.stopPropagation()} // Evita fechar ao clicar dentro
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100"
        role="dialog"
        aria-modal="true"
      >
        {/* Header com Ícone */}
        <div className="p-6 pb-0 flex flex-col items-center text-center">
          <div className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center mb-4",
            variant === 'danger' ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"
          )}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          
          <h3 className="text-xl font-bold text-gray-900 leading-tight">
            {title}
          </h3>
          
          <p className="mt-2 text-sm text-gray-500 leading-relaxed">
            {message}
          </p>
        </div>

        {/* Botão Fechar Absoluto (Canto Superior) */}
        <button 
          onClick={onCancel}
          className="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X size={20} />
        </button>

        {/* Footer de Ações */}
        <div className="p-6 mt-2 grid grid-cols-2 gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 hover:text-gray-900 transition-colors text-sm"
          >
            {cancelLabel}
          </button>
          
          <button
            onClick={onConfirm}
            className={cn(
              "px-4 py-2.5 rounded-xl text-white font-medium shadow-lg transition-all active:scale-95 text-sm",
              variant === 'danger' 
                ? "bg-red-600 hover:bg-red-700 shadow-red-100" 
                : "bg-[#e30613] hover:bg-[#c90511] shadow-red-100"
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;