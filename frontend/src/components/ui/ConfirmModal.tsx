import React from 'react';
import { Button } from './Button';

interface ConfirmModalProps {
  isOpen: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  message,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[9999] pointer-events-auto">
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full transform transition-transform duration-300 ease-out scale-100 opacity-100"
      >
        <h3 className="text-lg font-semibold text-gray-800">Confirmar Ação</h3>
        <p className="text-gray-600 mt-4">{message}</p>
        <div className="flex justify-end mt-6 space-x-4">
          <Button 
            onClick={onCancel} 
            variant="default" 
            className="px-4 py-2 cursor-pointer border border-gray-300 hover:bg-gray-200 shadow-lg"
            type="button" // Garante que não submeta formulários
          >
            Cancelar
          </Button>
          <Button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-500 text-white hover:bg-red-600 cursor-pointer"
            type="button"
          >
            Confirmar
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;