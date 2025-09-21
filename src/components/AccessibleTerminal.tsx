import React, { useState, useRef, useEffect } from 'react';
import VoiceService from '../services/VoiceService';

interface AccessibleTerminalProps {
  voiceService: VoiceService;
  isVoiceEnabled: boolean;
  announceMessage: (message: string) => void;
}

const AccessibleTerminal: React.FC<AccessibleTerminalProps> = ({
  voiceService,
  isVoiceEnabled,
  announceMessage
}) => {
  const [command, setCommand] = useState('');
  const [output, setOutput] = useState<string[]>([
    'CodificaChile Terminal Accesible v1.0',
    'Escriba "help" para ver comandos disponibles.',
    ''
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isVisible, setIsVisible] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  const executeCommand = (cmd: string) => {
    const trimmedCmd = cmd.trim().toLowerCase();
    
    // Agregar comando al historial
    if (trimmedCmd && !history.includes(trimmedCmd)) {
      setHistory(prev => [...prev, trimmedCmd]);
    }
    
    // Mostrar comando ejecutado
    const newOutput = [...output, `$ ${cmd}`];
    
    // Ejecutar comando
    switch (trimmedCmd) {
      case 'help':
        newOutput.push('Comandos disponibles:');
        newOutput.push('  help - Mostrar esta ayuda');
        newOutput.push('  clear - Limpiar terminal');
        newOutput.push('  date - Mostrar fecha actual');
        newOutput.push('  python --version - Versión de Python');
        newOutput.push('  node --version - Versión de Node.js');
        newOutput.push('  pwd - Directorio actual');
        newOutput.push('  ls - Listar archivos');
        newOutput.push('  echo [texto] - Mostrar texto');
        newOutput.push('  calc [expresión] - Calculadora básica');
        break;
        
      case 'clear':
        setOutput(['Terminal limpiado.', '']);
        if (isVoiceEnabled) {
          voiceService.speak('Terminal limpiado');
        }
        return;
        
      case 'date':
        newOutput.push(new Date().toLocaleString('es-CL'));
        break;
        
      case 'python --version':
      case 'python -v':
        newOutput.push('Python 3.9.0 (simulado)');
        break;
        
      case 'node --version':
      case 'node -v':
        newOutput.push('v16.0.0 (simulado)');
        break;
        
      case 'pwd':
        newOutput.push('/home/usuario/codifica-chile');
        break;
        
      case 'ls':
        newOutput.push('archivo1.py  archivo2.js  main.py');
        break;
        
      default:
        if (trimmedCmd.startsWith('echo ')) {
          const text = cmd.substring(5);
          newOutput.push(text);
        } else if (trimmedCmd.startsWith('calc ')) {
          const expression = cmd.substring(5);
          try {
            // Evaluación básica segura
            const result = evaluateExpression(expression);
            newOutput.push(`= ${result}`);
          } catch (error) {
            newOutput.push('Error: Expresión matemática inválida');
          }
        } else if (trimmedCmd === '') {
          // Comando vacío, no hacer nada
        } else {
          newOutput.push(`Comando no reconocido: ${cmd}`);
          newOutput.push('Escriba "help" para ver comandos disponibles.');
        }
        break;
    }
    
    newOutput.push('');
    setOutput(newOutput);
    
    // Anunciar resultado si es necesario
    if (isVoiceEnabled && newOutput.length > output.length + 2) {
      const result = newOutput[newOutput.length - 2];
      if (result.trim()) {
        voiceService.speak(result);
      }
    }
  };

  const evaluateExpression = (expr: string): number => {
    // Evaluación segura de expresiones matemáticas básicas
    const cleanExpr = expr.replace(/[^0-9+\-*/().\s]/g, '');
    if (!cleanExpr) throw new Error('Expresión vacía');
    
    // Usar Function constructor de forma segura para evaluación matemática
    const result = Function(`"use strict"; return (${cleanExpr})`)();
    
    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('Resultado inválido');
    }
    
    return result;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (command.trim()) {
      executeCommand(command);
      setCommand('');
      setHistoryIndex(-1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        if (history.length > 0) {
          const newIndex = historyIndex === -1 
            ? history.length - 1 
            : Math.max(0, historyIndex - 1);
          setHistoryIndex(newIndex);
          setCommand(history[newIndex]);
          
          if (isVoiceEnabled) {
            voiceService.speak(`Historial: ${history[newIndex]}`);
          }
        }
        break;
        
      case 'ArrowDown':
        e.preventDefault();
        if (historyIndex >= 0) {
          const newIndex = historyIndex + 1;
          if (newIndex >= history.length) {
            setHistoryIndex(-1);
            setCommand('');
            if (isVoiceEnabled) {
              voiceService.speak('Línea de comando vacía');
            }
          } else {
            setHistoryIndex(newIndex);
            setCommand(history[newIndex]);
            if (isVoiceEnabled) {
              voiceService.speak(`Historial: ${history[newIndex]}`);
            }
          }
        }
        break;
        
      case 'Tab':
        e.preventDefault();
        // Auto-completado básico
        const commands = ['help', 'clear', 'date', 'python', 'node', 'pwd', 'ls', 'echo', 'calc'];
        const matches = commands.filter(cmd => cmd.startsWith(command.toLowerCase()));
        if (matches.length === 1) {
          setCommand(matches[0] + ' ');
          if (isVoiceEnabled) {
            voiceService.speak(`Autocompletado: ${matches[0]}`);
          }
        } else if (matches.length > 1) {
          if (isVoiceEnabled) {
            voiceService.speak(`${matches.length} coincidencias: ${matches.join(', ')}`);
          }
        }
        break;
    }
  };

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
    if (!isVisible && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    
    announceMessage(isVisible ? 'Terminal oculto' : 'Terminal visible');
  };

  return (
    <div className={`terminal-container ${isVisible ? 'visible' : 'collapsed'}`}>
      <div className="terminal-header">
        <button 
          onClick={toggleVisibility}
          aria-expanded={isVisible}
          aria-controls="terminal-content"
          className="terminal-toggle"
        >
          {isVisible ? '🔽' : '🔼'} Terminal
        </button>
      </div>
      
      {isVisible && (
        <div id="terminal-content" className="terminal-content">
          <div 
            ref={outputRef}
            className="terminal-output"
            role="log"
            aria-live="polite"
            aria-label="Salida del terminal"
          >
            {output.map((line, index) => (
              <div key={index} className="terminal-line">
                {line}
              </div>
            ))}
          </div>
          
          <form onSubmit={handleSubmit} className="terminal-input-form">
            <label htmlFor="terminal-input" className="sr-only">
              Entrada de comando
            </label>
            <div className="input-line">
              <span className="prompt" aria-hidden="true">$ </span>
              <input
                ref={inputRef}
                id="terminal-input"
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={handleKeyDown}
                className="terminal-input"
                placeholder="Escriba un comando..."
                autoComplete="off"
                aria-describedby="terminal-help"
              />
            </div>
          </form>
          
          <div id="terminal-help" className="sr-only">
            Use las flechas arriba y abajo para navegar por el historial.
            Presione Tab para autocompletar comandos.
            Escriba "help" para ver comandos disponibles.
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessibleTerminal;