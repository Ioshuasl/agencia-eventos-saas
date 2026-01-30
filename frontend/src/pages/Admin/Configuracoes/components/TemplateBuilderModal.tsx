import React, { useState, useEffect, useRef } from 'react';
import { 
  Bold, Italic, Strikethrough, 
  Smile, MessageSquare, X, Info, Plus, FileJson, Smartphone,
  RotateCcw, RotateCw, Loader2, CheckCircle2, Cloud,
  Wand2, Copy, Search, RefreshCw
} from 'lucide-react';
import WhatsAppPreview from './WhatsAppPreview';
import ConfirmModal from '@/components/ui/ConfirmModal';
import type { VariableDef } from '@/constants/NotificationVariables';
import { toast } from 'sonner';

interface TemplateBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (content: string) => void;
  onAutoSave?: (content: string) => Promise<boolean>;
  initialContent: string;
  templateName: string;
  variables: VariableDef[];
}

const COMMON_EMOJIS = [
  '👋', '✅', '⚠️', '🚨', '💰', '📅', '🕒', '📍', '💳', '🎉', '🤝', '⭐', '💬', '🚀', '⏳',
  '❤️', '✨', '🔥', '👍', '🙏', '😊', '💡', '🔔', '🛒', '🛍️', '🎁', '🎈', '📧', '📞', '🏠', '🛑'
];

const TemplateBuilderModal: React.FC<TemplateBuilderModalProps> = ({ 
  isOpen, 
  onClose, 
  onAutoSave,
  initialContent,
  templateName,
  variables = []
}) => {
  // --- Estados de Conteúdo e UI ---
  const [content, setContent] = useState('');
  const [showRaw, setShowRaw] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // --- Estado do Modal de Confirmação (Reset) ---
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // --- Estados de Histórico (Undo/Redo) ---
  const [history, setHistory] = useState<string[]>([]);
  const [historyStep, setHistoryStep] = useState(0);

  // --- Estados de Auto-Save ---
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  // Refs
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Timers
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const isUndoRedoAction = useRef(false);

  // Inicialização
  useEffect(() => {
    if (isOpen) {
      const initialText = initialContent || '';
      setContent(initialText);
      setHistory([initialText]);
      setHistoryStep(0);
      setSaveStatus('idle');
      setLastSavedAt(null);
      setSearchTerm('');
      setIsResetModalOpen(false);
    }
  }, [isOpen, initialContent]);

  // Fechar Emoji Picker ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  // --- Lógica de Auto-Save ---
  useEffect(() => {
    if (!onAutoSave || !isOpen) return;

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    if (saveStatus === 'saved') setSaveStatus('idle');

    autoSaveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        const success = await onAutoSave(content);
        if (success) {
            setSaveStatus('saved');
            setLastSavedAt(new Date());
        } else {
            setSaveStatus('error');
        }
      } catch (error) {
        setSaveStatus('error');
      }
    }, 2500);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [content, onAutoSave, isOpen]);

  // --- Lógica de Histórico ---
  const pushToHistory = (newContent: string) => {
    const historyUpToNow = history.slice(0, historyStep + 1);
    const newHistory = [...historyUpToNow, newContent];
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyStep > 0) {
      isUndoRedoAction.current = true;
      const previousContent = history[historyStep - 1];
      setContent(previousContent);
      setHistoryStep(historyStep - 1);
      setTimeout(() => { isUndoRedoAction.current = false; }, 100);
    }
  };

  const handleRedo = () => {
    if (historyStep < history.length - 1) {
      isUndoRedoAction.current = true;
      const nextContent = history[historyStep + 1];
      setContent(nextContent);
      setHistoryStep(historyStep + 1);
      setTimeout(() => { isUndoRedoAction.current = false; }, 100);
    }
  };

  // --- Ações da Toolbar ---

  // 1. Abre o modal
  const handleResetClick = () => {
    setIsResetModalOpen(true);
  };

  // 2. Executa o reset (Confirmado)
  const confirmResetAction = () => {
    const original = initialContent || '';
    setContent(original);
    pushToHistory(original);
    setIsResetModalOpen(false);
    toast.info("Conteúdo restaurado para o original.");
    
    // Força um auto-save imediato para garantir que o reset persista no banco
    if (onAutoSave) {
        onAutoSave(original).then(() => {
            setSaveStatus('saved');
            setLastSavedAt(new Date());
        });
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    toast.success("Copiado para a área de transferência!");
  };

  const handleSanitize = () => {
    let newText = content;
    newText = newText.replace(/\s+/g, ' ');
    newText = newText.replace(/\*\s+([^*]+?)\s+\*/g, '*$1*');
    newText = newText.replace(/_\s+([^_]+?)\s+_/g, '_$1_');
    
    if (newText !== content) {
        setContent(newText);
        pushToHistory(newText);
        toast.success("Texto formatado e limpo automaticamente!");
    } else {
        toast.info("O texto já está otimizado.");
    }
  };

  // --- Manipulação de Texto ---
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setContent(newText);

    if (!isUndoRedoAction.current) {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            pushToHistory(newText);
        }, 600);
    }
  };

  const insertAtCursor = (textToInsert: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      const newContent = content + textToInsert;
      setContent(newContent);
      pushToHistory(newContent);
      return;
    }
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const beforeText = content.substring(0, start);
    const afterText = content.substring(end);
    
    const newContent = `${beforeText}${textToInsert}${afterText}`;
    setContent(newContent);
    pushToHistory(newContent);
    
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + textToInsert.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleInsertVariable = (key: string) => insertAtCursor(` {{${key}}} `);
  const handleInsertEmoji = (emoji: string) => {
    insertAtCursor(emoji);
    setShowEmojiPicker(false);
  };

  const handleFormat = (symbol: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    
    let textToInsert = '';
    if (selectedText) textToInsert = `${symbol}${selectedText}${symbol}`;
    else textToInsert = `${symbol}texto${symbol}`;
    
    const beforeText = content.substring(0, start);
    const afterText = content.substring(end);
    const newContent = `${beforeText}${textToInsert}${afterText}`;
    
    setContent(newContent);
    pushToHistory(newContent);

    setTimeout(() => {
        textarea.focus();
        if(selectedText) {
            textarea.setSelectionRange(start, start + textToInsert.length);
        } else {
            textarea.setSelectionRange(start + symbol.length, start + symbol.length + 5); 
        }
    }, 0);
  };

  // --- Atalhos de Teclado ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'z') {
                e.preventDefault();
                if (e.shiftKey) handleRedo();
                else handleUndo();
            }
            if (e.key === 'y') {
                e.preventDefault();
                handleRedo();
            }
            if (e.key === 'Escape') {
                // Se o modal de confirmação estiver aberto, não fecha o builder
                if (!isResetModalOpen) onClose();
            }
        }
    };

    if (isOpen) {
        window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, history, historyStep, onClose, isResetModalOpen]); 

  const rawString = content.replace(/\n/g, '\\n');
  const canUndo = historyStep > 0;
  const canRedo = historyStep < history.length - 1;

  const getLastSavedText = () => {
    if (!lastSavedAt) return '';
    return lastSavedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const filteredVariables = variables.filter(v => 
    v.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
    v.key.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-0 lg:p-4 font-sans">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="relative bg-white w-full h-full lg:h-[90vh] max-w-7xl rounded-none lg:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 ring-1 ring-gray-900/5">
        
        {/* Header */}
        <div className="px-4 lg:px-6 py-3 lg:py-4 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-20 shrink-0">
            <div className="flex items-center gap-3 lg:gap-4">
                <div className="bg-green-100 p-2 rounded-xl text-green-700 hidden sm:block">
                    <MessageSquare className="w-5 h-5 lg:w-6 lg:h-6" />
                </div>
                <div>
                    <h2 className="text-lg lg:text-xl font-bold text-gray-900 leading-tight">Editor de Notificação</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-medium px-2 py-0.5 bg-gray-100 text-gray-600 rounded-md border border-gray-200 hidden sm:inline-block">WhatsApp</span>
                      <span className="text-xs text-gray-500 font-medium uppercase tracking-wide sm:border-l sm:border-gray-300 sm:pl-2 truncate max-w-[200px] lg:max-w-none">{templateName}</span>
                    </div>
                </div>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors" title="Fechar (Esc)">
                <X className="w-6 h-6" />
            </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row bg-gray-50/50 relative">
            
            {/* Left Column: Editor */}
            <div className="flex-1 flex flex-col p-4 lg:p-6 overflow-y-auto scrollbar-hide order-1 lg:order-1">
                <div className="bg-white rounded-xl lg:rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col flex-1 min-h-[300px] lg:min-h-[400px]">
                    
                    {/* Toolbar */}
                    <div className="bg-gray-50 px-3 lg:px-4 py-2 lg:py-3 border-b border-gray-200 flex flex-wrap justify-between items-center gap-2">
                        <div className="flex items-center gap-2 lg:gap-3 flex-wrap">
                            
                            {/* Formatação */}
                            <div className="flex bg-white rounded-lg border border-gray-200 p-1 shadow-sm items-center">
                                <button onClick={() => handleFormat('*')} className="p-1.5 lg:p-2 hover:bg-gray-100 rounded-md text-gray-700 transition-colors" title="Negrito (Ctrl+B)"><Bold className="w-3.5 h-3.5 lg:w-4 lg:h-4"/></button>
                                <button onClick={() => handleFormat('_')} className="p-1.5 lg:p-2 hover:bg-gray-100 rounded-md text-gray-700 transition-colors" title="Itálico (Ctrl+I)"><Italic className="w-3.5 h-3.5 lg:w-4 lg:h-4"/></button>
                                <button onClick={() => handleFormat('~')} className="p-1.5 lg:p-2 hover:bg-gray-100 rounded-md text-gray-700 transition-colors hidden sm:inline-flex"><Strikethrough className="w-3.5 h-3.5 lg:w-4 lg:h-4"/></button>
                            </div>

                            {/* Emojis */}
                            <div className="relative" ref={emojiPickerRef}>
                                <button 
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)} 
                                    className={`flex items-center gap-1.5 lg:gap-2 px-2 lg:px-3 py-1.5 lg:py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 shadow-sm transition-all ${showEmojiPicker ? 'ring-2 ring-green-500/20 border-green-500 text-green-700' : 'hover:bg-gray-50'}`}
                                >
                                    <Smile className="w-4 h-4" /> <span className="hidden sm:inline">Emojis</span>
                                </button>
                                {showEmojiPicker && (
                                    <div className="absolute left-0 top-full mt-2 z-50 bg-white border border-gray-200 rounded-xl shadow-xl w-64 lg:w-72 p-3 lg:p-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <div className="grid grid-cols-6 gap-1 lg:gap-2">
                                            {COMMON_EMOJIS.map(emoji => (
                                                <button key={emoji} onClick={() => handleInsertEmoji(emoji)} className="w-8 h-8 hover:bg-gray-100 rounded-lg text-lg flex items-center justify-center transition-colors">{emoji}</button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                             <div className="w-px h-5 bg-gray-300 mx-1 hidden sm:block" />

                            {/* Ferramentas de Produtividade */}
                            <div className="flex bg-white rounded-lg border border-gray-200 p-1 shadow-sm items-center">
                                <button 
                                    onClick={handleSanitize} 
                                    className="p-1.5 lg:p-2 hover:bg-purple-50 hover:text-purple-600 rounded-md text-gray-700 transition-colors" 
                                    title="Auto-corrigir formatação"
                                >
                                    <Wand2 className="w-3.5 h-3.5 lg:w-4 lg:h-4"/>
                                </button>
                                <button 
                                    onClick={handleCopy} 
                                    className="p-1.5 lg:p-2 hover:bg-blue-50 hover:text-blue-600 rounded-md text-gray-700 transition-colors" 
                                    title="Copiar texto"
                                >
                                    <Copy className="w-3.5 h-3.5 lg:w-4 lg:h-4"/>
                                </button>
                                <button 
                                    onClick={handleResetClick} // Agora chama a função que abre o modal
                                    className="p-1.5 lg:p-2 hover:bg-red-50 hover:text-red-600 rounded-md text-gray-700 transition-colors" 
                                    title="Restaurar original"
                                >
                                    <RefreshCw className="w-3.5 h-3.5 lg:w-4 lg:h-4"/>
                                </button>
                            </div>
                        </div>

                        {/* Undo/Redo */}
                        <div className="flex items-center gap-2 ml-auto">
                            <div className="flex bg-white rounded-lg border border-gray-200 p-1 shadow-sm items-center">
                                <button 
                                    onClick={handleUndo} 
                                    disabled={!canUndo}
                                    className={`p-1.5 lg:p-2 rounded-md transition-colors ${canUndo ? 'text-gray-700 hover:bg-gray-100' : 'text-gray-300 cursor-not-allowed'}`}
                                    title="Desfazer (Ctrl+Z)"
                                >
                                    <RotateCcw className="w-3.5 h-3.5 lg:w-4 lg:h-4"/>
                                </button>
                                <button 
                                    onClick={handleRedo}
                                    disabled={!canRedo} 
                                    className={`p-1.5 lg:p-2 rounded-md transition-colors ${canRedo ? 'text-gray-700 hover:bg-gray-100' : 'text-gray-300 cursor-not-allowed'}`}
                                    title="Refazer (Ctrl+Y)"
                                >
                                    <RotateCw className="w-3.5 h-3.5 lg:w-4 lg:h-4"/>
                                </button>
                            </div>
                             <button 
                                onClick={() => setShowRaw(!showRaw)} 
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${showRaw ? 'bg-orange-50 text-orange-700 border-orange-200' : 'text-gray-500 border-transparent hover:bg-gray-100'} hidden sm:flex`}
                            >
                                <FileJson className="w-3.5 h-3.5" />
                                <span>{showRaw ? 'Visual' : 'JSON'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Text Area */}
                    {showRaw ? (
                        <div className="flex-1 p-4 bg-slate-900 text-green-400 font-mono text-xs overflow-auto whitespace-pre-wrap leading-relaxed shadow-inner scrollbar-hide">
                            {rawString}
                        </div>
                    ) : (
                        <textarea 
                            ref={textareaRef} 
                            className="flex-1 w-full p-4 lg:p-6 text-gray-800 text-sm lg:text-base resize-none outline-none leading-relaxed font-sans placeholder:text-gray-300 scrollbar-hide" 
                            value={content} 
                            onChange={handleContentChange} 
                            placeholder="Olá! Escreva sua mensagem aqui..." 
                            autoFocus
                        />
                    )}

                    {/* Footer Status */}
                    <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-400 flex justify-between items-center shrink-0">
                        <div className="flex items-center gap-2 min-h-[20px]">
                            {saveStatus === 'saving' && (
                                <span className="flex items-center gap-1.5 text-blue-600 font-medium animate-pulse">
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    Salvando...
                                </span>
                            )}
                            {saveStatus === 'saved' && (
                                <span className="flex items-center gap-1.5 text-emerald-600 font-medium transition-all duration-500">
                                    <Cloud className="w-3 h-3" />
                                    Salvo às {getLastSavedText()}
                                </span>
                            )}
                            {saveStatus === 'error' && (
                                <span className="flex items-center gap-1.5 text-red-500 font-medium">
                                    Erro ao salvar
                                </span>
                            )}
                            {saveStatus === 'idle' && lastSavedAt && (
                                <span className="flex items-center gap-1.5 text-gray-400">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Salvo às {getLastSavedText()}
                                </span>
                            )}
                            {saveStatus === 'idle' && !lastSavedAt && (
                                <span className="text-gray-400 italic">As alterações são salvas automaticamente</span>
                            )}
                        </div>

                        <div className="flex gap-4">
                           <span>{content.length} caracteres</span>
                        </div>
                    </div>
                </div>

                {/* Variáveis */}
                <div className="mt-4 lg:mt-6 shrink-0 flex flex-col h-full overflow-hidden">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                            Variáveis Disponíveis
                        </h3>
                        <div className="relative group">
                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500 transition-colors">
                                <Search className="w-3.5 h-3.5" />
                            </div>
                            <input 
                                type="text" 
                                placeholder="Filtrar..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-32 focus:w-48 transition-all"
                            />
                        </div>
                    </div>
                    
                    {filteredVariables.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 lg:gap-3 overflow-y-auto pr-1 scrollbar-hide pb-2">
                            {filteredVariables.map(v => (
                                <button 
                                  key={v.key} 
                                  onClick={() => handleInsertVariable(v.key)} 
                                  className="group flex flex-col items-start p-2.5 lg:p-3 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm active:scale-[0.99] transition-all text-left relative overflow-hidden" 
                                >
                                    <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity hidden lg:block">
                                        <Plus className="w-4 h-4 text-blue-500" />
                                    </div>
                                    <span className="font-semibold text-xs lg:text-sm text-gray-800 flex items-center gap-1.5 truncate w-full">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                                        {v.label}
                                    </span>
                                    <code className="text-[10px] text-gray-500 mt-1 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 truncate max-w-full">
                                        {`{{${v.key}}}`}
                                    </code>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3 flex items-center gap-3 text-yellow-800 text-sm">
                            <Info className="w-5 h-5 shrink-0" />
                            <p>{variables.length > 0 ? 'Nenhuma variável encontrada.' : 'Sem variáveis para este tipo.'}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Preview */}
            <div className="w-full lg:w-[450px] bg-white border-t lg:border-l lg:border-t-0 border-gray-200 flex flex-col shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05),0_-2px_4px_-1px_rgba(0,0,0,0.03)] lg:shadow-xl z-10 order-2 lg:order-2 h-[480px] lg:h-auto shrink-0">
                <div className="p-3 lg:p-4 bg-gray-50/80 border-b border-gray-100 shrink-0">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-gray-500" />
                        Pré-visualização
                    </h3>
                </div>

                <div className="flex-1 bg-gray-100 p-2 lg:p-4 overflow-hidden flex items-center justify-center relative">
                    <div className="w-full h-full max-h-full relative">
                        <WhatsAppPreview content={content} variables={variables} />
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* Modal de Confirmação para Reset */}
      <ConfirmModal 
        isOpen={isResetModalOpen}
        onCancel={() => setIsResetModalOpen(false)}
        onConfirm={confirmResetAction}
        title="Restaurar Template Original"
        message="Tem certeza que deseja descartar todas as alterações e voltar para o texto inicial? Esta ação não pode ser desfeita via histórico."
        confirmLabel="Sim, Restaurar"
        cancelLabel="Cancelar"
        variant="danger"
      />
    </div>
  );
};

export default TemplateBuilderModal;