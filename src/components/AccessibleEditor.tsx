import React, { forwardRef, useImperativeHandle, useState, useEffect, useRef, useCallback } from 'react';
import VoiceService from '../services/VoiceService';

interface AccessibleEditorProps {
  content: string;
  language: string;
  onContentChange: (content: string) => void;
  voiceService: VoiceService;
  isVoiceEnabled: boolean;
  announceMessage: (message: string) => void;
  onToggleVoiceRecognition?: () => boolean;
}

interface AccessibleEditorRef {
  getCurrentLine: () => string | null;
  showFunctionList: () => void;
  showGoToLine: () => void;
  goToNextError: () => boolean;
  focus: () => void;
  insertText: (text: string) => void;
}

const AccessibleEditor = forwardRef<AccessibleEditorRef, AccessibleEditorProps>(
  ({ content, language, onContentChange, voiceService, isVoiceEnabled, announceMessage, onToggleVoiceRecognition }, ref) => {
    const [currentLine, setCurrentLine] = useState(1);
    const [currentColumn, setCurrentColumn] = useState(1);
    const [errors, setErrors] = useState<Array<{line: number, message: string}>>([]);
    const [showGoToLineDialog, setShowGoToLineDialog] = useState(false);
    const [showFunctionDialog, setShowFunctionDialog] = useState(false);
    const [functions, setFunctions] = useState<Array<{name: string, line: number}>>([]);
    
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const goToLineInputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({
      getCurrentLine: () => {
        if (!textareaRef.current) return null;
        const lines = content.split('\n');
        return lines[currentLine - 1] || null;
      },
      showFunctionList: () => {
        extractFunctions();
        setShowFunctionDialog(true);
      },
      showGoToLine: () => {
        setShowGoToLineDialog(true);
      },
      goToNextError: () => {
        const nextError = errors.find(error => error.line > currentLine);
        if (nextError) {
          goToLine(nextError.line);
          if (isVoiceEnabled) {
            voiceService.speakError(nextError.message, nextError.line);
          }
          return true;
        }
        return false;
      },
      focus: () => {
        textareaRef.current?.focus();
      },
      insertText: (text: string) => {
        if (!textareaRef.current) return;
        
        const textarea = textareaRef.current;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        
        // Insertar texto en la posición del cursor
        const newContent = content.substring(0, start) + text + content.substring(end);
        
        // Actualizar el contenido
        onContentChange(newContent);
        
        // Mover el cursor al final del texto insertado
        setTimeout(() => {
          if (textarea) {
            const newPosition = start + text.length;
            textarea.setSelectionRange(newPosition, newPosition);
            textarea.focus();
          }
        }, 10);
        
        // Anunciar el texto insertado
        if (isVoiceEnabled && announceMessage) {
          announceMessage(`Texto insertado: ${text}`);
        }
      }
    }));

    useEffect(() => {
      extractFunctions();
      validateCode();
    }, [content, language]);

    const extractFunctions = () => {
      const lines = content.split('\n');
      const foundFunctions: Array<{name: string, line: number}> = [];

      lines.forEach((line, index) => {
        if (language === 'python') {
          const match = line.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/);
          if (match) {
            foundFunctions.push({ name: match[1], line: index + 1 });
          }
        } else if (language === 'javascript') {
          const functionMatch = line.match(/function\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/);
          const arrowMatch = line.match(/const\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*\(/);
          
          if (functionMatch) {
            foundFunctions.push({ name: functionMatch[1], line: index + 1 });
          } else if (arrowMatch) {
            foundFunctions.push({ name: arrowMatch[1], line: index + 1 });
          }
        }
      });

      setFunctions(foundFunctions);
    };

    const validateCode = useCallback(() => {
      // Validación básica de sintaxis
      const lines = content.split('\n');
      const foundErrors: Array<{line: number, message: string}> = [];

      lines.forEach((line, index) => {
        const lineNum = index + 1;
        const trimmedLine = line.trim();

        if (language === 'python') {
          // Verificar indentación inconsistente
          if (trimmedLine && !line.startsWith(' ') && !line.startsWith('\t')) {
            if (line !== line.trimStart() && line.trimStart() !== trimmedLine) {
              foundErrors.push({
                line: lineNum,
                message: 'Indentación inconsistente'
              });
            }
          }

          // Verificar paréntesis desbalanceados
          const openParens = (line.match(/\(/g) || []).length;
          const closeParens = (line.match(/\)/g) || []).length;
          if (openParens !== closeParens) {
            foundErrors.push({
              line: lineNum,
              message: 'Paréntesis desbalanceados'
            });
          }
        }
      });

      setErrors(foundErrors);
    }, []);

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const newContent = e.target.value;
      onContentChange(newContent);
      updateCursorPosition();
    };

    const updateCursorPosition = () => {
      if (!textareaRef.current) return;

      const textarea = textareaRef.current;
      const cursorPosition = textarea.selectionStart;
      const textBeforeCursor = content.substring(0, cursorPosition);
      const lines = textBeforeCursor.split('\n');
      
      const newLine = lines.length;
      const newColumn = lines[lines.length - 1].length + 1;
      
      setCurrentLine(newLine);
      setCurrentColumn(newColumn);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdKey = isMac ? e.metaKey : e.ctrlKey;

      // Ctrl/Cmd + Espacio: Activar reconocimiento de voz
      if (cmdKey && e.key === ' ' && isVoiceEnabled) {
        e.preventDefault();
        if (onToggleVoiceRecognition) {
          const wasStarted = onToggleVoiceRecognition();
          if (wasStarted) {
            announceMessage('Micrófono activado. Habla ahora.');
          } else {
            announceMessage('Micrófono desactivado.');
          }
        } else {
          announceMessage('Servicio de reconocimiento de voz no disponible. Verifica los permisos del micrófono.');
        }
        return;
      }

      // Ctrl/Cmd + / : Comentar/descomentar línea
      if (cmdKey && e.key === '/') {
        e.preventDefault();
        toggleComment();
      }

      // Ctrl/Cmd + D : Duplicar línea
      if (cmdKey && e.key === 'd') {
        e.preventDefault();
        duplicateLine();
      }

      // Tab : Indentación
      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
          unindentSelection();
        } else {
          indentSelection();
        }
      }

      // Enter : Auto-indentación
      if (e.key === 'Enter') {
        e.preventDefault();
        autoIndentNewLine();
      }

      // Anunciar navegación
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        setTimeout(() => {
          if (isVoiceEnabled) {
            const currentLineContent = getCurrentLineContent();
            const indent = getLineIndentation(currentLineContent);
            voiceService.speakLine(currentLine, currentLineContent, indent);
          }
        }, 50);
      }
    };

    const getCurrentLineContent = (): string => {
      const lines = content.split('\n');
      return lines[currentLine - 1] || '';
    };

    const getLineIndentation = (line: string): number => {
      return line.length - line.trimStart().length;
    };

    const toggleComment = () => {
      if (!textareaRef.current) return;

      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      const lines = content.split('\n');
      const startLine = content.substring(0, start).split('\n').length - 1;
      const endLine = content.substring(0, end).split('\n').length - 1;

      const commentChar = language === 'python' ? '#' : '//';
      
      let newContent = content;
      let offset = 0;

      for (let i = startLine; i <= endLine; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();
        
        if (trimmedLine.startsWith(commentChar)) {
          // Descomentar
          const commentIndex = line.indexOf(commentChar);
          lines[i] = line.substring(0, commentIndex) + line.substring(commentIndex + commentChar.length + 1);
          offset -= commentChar.length + 1;
        } else if (trimmedLine) {
          // Comentar
          const indentMatch = line.match(/^(\s*)/);
          const indent = indentMatch ? indentMatch[1] : '';
          lines[i] = indent + commentChar + ' ' + line.substring(indent.length);
          offset += commentChar.length + 1;
        }
      }

      newContent = lines.join('\n');
      onContentChange(newContent);
      
      if (isVoiceEnabled) {
        announceMessage('Comentario alternado');
      }
    };

    const duplicateLine = () => {
      const lines = content.split('\n');
      const currentLineContent = lines[currentLine - 1];
      lines.splice(currentLine, 0, currentLineContent);
      
      const newContent = lines.join('\n');
      onContentChange(newContent);
      
      if (isVoiceEnabled) {
        announceMessage('Línea duplicada');
      }
    };

    const indentSelection = () => {
      if (!textareaRef.current) return;

      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      const beforeSelection = content.substring(0, start);
      const selection = content.substring(start, end);
      const afterSelection = content.substring(end);
      
      const indentedSelection = selection.split('\n').map(line => '    ' + line).join('\n');
      const newContent = beforeSelection + indentedSelection + afterSelection;
      
      onContentChange(newContent);
      
      if (isVoiceEnabled) {
        announceMessage('Indentado');
      }
    };

    const unindentSelection = () => {
      if (!textareaRef.current) return;

      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      const beforeSelection = content.substring(0, start);
      const selection = content.substring(start, end);
      const afterSelection = content.substring(end);
      
      const unindentedSelection = selection.split('\n').map(line => {
        if (line.startsWith('    ')) {
          return line.substring(4);
        } else if (line.startsWith('\t')) {
          return line.substring(1);
        }
        return line;
      }).join('\n');
      
      const newContent = beforeSelection + unindentedSelection + afterSelection;
      onContentChange(newContent);
      
      if (isVoiceEnabled) {
        announceMessage('Desindentado');
      }
    };

    const autoIndentNewLine = () => {
      if (!textareaRef.current) return;

      const textarea = textareaRef.current;
      const cursorPosition = textarea.selectionStart;
      
      const beforeCursor = content.substring(0, cursorPosition);
      const afterCursor = content.substring(cursorPosition);
      
      const lines = beforeCursor.split('\n');
      const currentLineContent = lines[lines.length - 1];
      const indentMatch = currentLineContent.match(/^(\s*)/);
      const currentIndent = indentMatch ? indentMatch[1] : '';
      
      // Aumentar indentación si la línea termina con :
      const shouldIncreaseIndent = currentLineContent.trim().endsWith(':');
      const newIndent = shouldIncreaseIndent ? currentIndent + '    ' : currentIndent;
      
      const newContent = beforeCursor + '\n' + newIndent + afterCursor;
      onContentChange(newContent);
      
      // Actualizar posición del cursor
      setTimeout(() => {
        if (textareaRef.current) {
          const newPosition = cursorPosition + 1 + newIndent.length;
          textareaRef.current.setSelectionRange(newPosition, newPosition);
          updateCursorPosition();
        }
      }, 0);
    };

    const goToLine = (lineNumber: number) => {
      if (!textareaRef.current) return;

      const lines = content.split('\n');
      if (lineNumber < 1 || lineNumber > lines.length) {
        announceMessage(`Línea ${lineNumber} no existe`);
        return;
      }

      let position = 0;
      for (let i = 0; i < lineNumber - 1; i++) {
        position += lines[i].length + 1; // +1 for newline
      }

      textareaRef.current.setSelectionRange(position, position);
      textareaRef.current.focus();
      updateCursorPosition();
      
      if (isVoiceEnabled) {
        const lineContent = lines[lineNumber - 1];
        voiceService.speakLine(lineNumber, lineContent);
      }
    };

    const handleGoToLineSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!goToLineInputRef.current) return;

      const lineNumber = parseInt(goToLineInputRef.current.value);
      if (!isNaN(lineNumber)) {
        goToLine(lineNumber);
        setShowGoToLineDialog(false);
      }
    };

    const handleFunctionSelect = (func: {name: string, line: number}) => {
      goToLine(func.line);
      setShowFunctionDialog(false);
      
      if (isVoiceEnabled) {
        voiceService.speakFunction(func.name);
      }
    };

    return (
      <div className="accessible-editor">
        <div className="editor-status" aria-live="polite">
          Línea {currentLine}, Columna {currentColumn}
          {errors.length > 0 && ` - ${errors.length} errores`}
        </div>

        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleContentChange}
          onKeyDown={handleKeyDown}
          onSelect={updateCursorPosition}
          onClick={updateCursorPosition}
          className="code-textarea"
          aria-label={`Editor de código ${language}`}
          aria-describedby="editor-help"
          spellCheck={false}
          autoComplete="off"
          wrap="off"
        />

        <div id="editor-help" className="sr-only">
          Use Ctrl+/ para comentar, Tab para indentar, Ctrl+D para duplicar línea.
          Use las flechas arriba y abajo para navegar y escuchar cada línea.
        </div>

        {showGoToLineDialog && (
          <div className="modal-overlay" onClick={() => setShowGoToLineDialog(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <h2>Ir a línea</h2>
              <form onSubmit={handleGoToLineSubmit}>
                <input
                  ref={goToLineInputRef}
                  type="number"
                  min="1"
                  max={content.split('\n').length}
                  placeholder="Número de línea"
                  autoFocus
                />
                <div>
                  <button type="submit">Ir</button>
                  <button type="button" onClick={() => setShowGoToLineDialog(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showFunctionDialog && (
          <div className="modal-overlay" onClick={() => setShowFunctionDialog(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <h2>Funciones en el archivo</h2>
              {functions.length === 0 ? (
                <p>No se encontraron funciones</p>
              ) : (
                <ul>
                  {functions.map((func, index) => (
                    <li key={index}>
                      <button
                        onClick={() => handleFunctionSelect(func)}
                        className="function-button"
                      >
                        {func.name} (línea {func.line})
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button onClick={() => setShowFunctionDialog(false)}>
                Cerrar
              </button>
            </div>
          </div>
        )}

        {errors.length > 0 && (
          <div className="error-panel" role="region" aria-label="Errores de código">
            <h3>Errores detectados:</h3>
            <ul>
              {errors.map((error, index) => (
                <li key={index} className="error-item">
                  <button
                    onClick={() => goToLine(error.line)}
                    className="error-link"
                  >
                    Línea {error.line}: {error.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }
);

AccessibleEditor.displayName = 'AccessibleEditor';

export default AccessibleEditor;