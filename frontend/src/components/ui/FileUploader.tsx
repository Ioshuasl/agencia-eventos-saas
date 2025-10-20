import React, { useState, useRef, useEffect } from 'react';

// --- Ícones SVG para a UI ---
const UploadCloudIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto h-12 w-12 text-gray-400">
    <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path>
    <path d="M12 12v9"></path>
    <path d="m16 16-4-4-4 4"></path>
  </svg>
);

const FileIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 flex-shrink-0 text-gray-400">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
    </svg>
);

const XIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

// --- Tipos para as props do componente ---
interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  maxFileSizeMB?: number;
  initialFiles?: File[];
}

/**
 * Formata o tamanho de um arquivo de bytes para KB, MB, etc.
 * @param bytes O tamanho do arquivo em bytes.
 * @returns Uma string formatada.
 */
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};


// --- Componente Principal ---
const FileUploader: React.FC<FileUploaderProps> = ({
  onFilesSelected,
  accept = "image/*",
  multiple = true,
  maxFiles = 10,
  maxFileSizeMB = 5,
  initialFiles = [],
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>(initialFiles);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const maxSizeBytes = maxFileSizeMB * 1024 * 1024;

  useEffect(() => {
    onFilesSelected(selectedFiles);
  }, [selectedFiles, onFilesSelected]);

  const handleFileValidation = (file: File): boolean => {
    if (file.size > maxSizeBytes) {
      setErrorMessage(`O arquivo "${file.name}" excede o tamanho máximo de ${maxFileSizeMB}MB.`);
      return false;
    }
    return true;
  };

  const addFiles = (newFiles: File[]) => {
    setErrorMessage(null);
    const validFiles = Array.from(newFiles).filter(handleFileValidation);
    
    if (validFiles.length < newFiles.length) {
      // Algum arquivo foi inválido, a mensagem de erro já foi definida
      return;
    }

    const combined = [...selectedFiles, ...validFiles];
    if (maxFiles && combined.length > maxFiles) {
      setErrorMessage(`Você pode selecionar no máximo ${maxFiles} arquivos.`);
      return;
    }
    
    setSelectedFiles(combined);
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      addFiles(Array.from(event.target.files));
    }
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setSelectedFiles(prevFiles => prevFiles.filter((_, index) => index !== indexToRemove));
    setErrorMessage(null);
  };

  const handleDragEvents = (e: React.DragEvent<HTMLDivElement>, dragState: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(dragState);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e, false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files));
      e.dataTransfer.clearData();
    }
  };

  const triggerFileSelect = () => fileInputRef.current?.click();

  return (
    <div className="w-full max-w-lg mx-auto">
      <div
        className={`flex justify-center rounded-lg border-2 border-dashed border-gray-300 px-6 py-10 transition-colors duration-200 ${isDragging ? 'border-indigo-600 bg-indigo-50' : ''}`}
        onDragEnter={(e) => handleDragEvents(e, true)}
        onDragLeave={(e) => handleDragEvents(e, false)}
        onDragOver={(e) => handleDragEvents(e, true)}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
      >
        <div className="text-center">
          <UploadCloudIcon />
          <div className="mt-4 flex text-sm leading-6 text-gray-600">
            <label
              htmlFor="file-upload"
              className="relative cursor-pointer rounded-md bg-white font-semibold text-indigo-600 focus-within:outline-none focus-within:ring-2 focus-within:ring-indigo-600 focus-within:ring-offset-2 hover:text-indigo-500"
            >
              <span>Selecione os arquivos</span>
              <input 
                ref={fileInputRef}
                id="file-upload" 
                name="file-upload" 
                type="file" 
                className="sr-only" 
                multiple={multiple}
                accept={accept}
                onChange={handleFileChange}
              />
            </label>
            <p className="pl-1">ou arraste e solte aqui</p>
          </div>
          <p className="text-xs leading-5 text-gray-600">
            {accept.includes('image') ? 'Imagens' : 'Arquivos'} até {maxFileSizeMB}MB cada. Máx: {maxFiles}.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="mt-3 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {errorMessage}
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-medium text-gray-700">Arquivos Selecionados:</h3>
          <ul role="list" className="mt-2 divide-y divide-gray-200 rounded-md border border-gray-200">
            {selectedFiles.map((file, index) => (
              <li key={index} className="flex items-center justify-between py-3 pl-3 pr-4 text-sm">
                <div className="flex w-0 flex-1 items-center">
                  <FileIcon />
                  <span className="ml-2 w-0 flex-1 truncate">{file.name}</span>
                </div>
                <div className="ml-4 flex-shrink-0 flex items-center space-x-4">
                  <span className="text-gray-500">{formatFileSize(file.size)}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(index)}
                    className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <span className="sr-only">Remover arquivo</span>
                    <XIcon />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
