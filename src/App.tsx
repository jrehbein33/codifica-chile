import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import AccessibleEditor from './components/AccessibleEditor';
import FileExplorer from './components/FileExplorer';
import AccessibleTerminal from './components/AccessibleTerminal';
import VoiceService from './services/VoiceService';
import MusicService from './services/MusicService';
import { SpeechRecognitionService } from './services/SpeechRecognitionService';
import { SelfImprovementService } from './services/SelfImprovementService';
import { AIAssistantService } from './services/AIAssistantService';
import KeyboardShortcuts from './components/KeyboardShortcuts';
import StatusBar from './components/StatusBar';
import MusicControlPanel from './components/MusicControlPanel';
import { VoiceControlPanel } from './components/VoiceControlPanel';
import SelfImprovementPanel from './components/SelfImprovementPanel';
import { AIAssistantPanel } from './components/AIAssistantPanel';

interface AppState {
  currentFile: string | null;
  files: FileItem[];
  isVoiceEnabled: boolean;
  isVoiceListening: boolean;
  currentLanguage: string;
  showShortcuts: boolean;
  showMusicPanel: boolean;
  showVoicePanel: boolean;
  showFooter: boolean;
  showSelfImprovement: boolean;
}

interface FileItem {
  name: string;
  path: string;
  content: string;
  language: string;
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    currentFile: null,
    files: [],
    isVoiceEnabled: true,
    isVoiceListening: false,
    currentLanguage: 'python',
    showShortcuts: false,
    showMusicPanel: false,
    showVoicePanel: false,
    showFooter: false,
    showSelfImprovement: false
  });

  const voiceService = useRef(new VoiceService());
  const musicService = useRef(new MusicService());
  const speechRecognitionService = useRef(new SpeechRecognitionService());
  const selfImprovementService = useRef(new SelfImprovementService(musicService.current));
  const aiAssistantService = useRef(new AIAssistantService(voiceService.current));
  const editorRef = useRef<any>(null);

  useEffect(() => {
    // Configurar eventos de Electron
    const { ipcRenderer } = window.require?.('electron') || {};
    
    if (ipcRenderer) {
      // Eventos del menú
      ipcRenderer.on('menu-new-file', handleNewFile);
      ipcRenderer.on('menu-open-file', handleOpenFile);
      ipcRenderer.on('menu-save-file', handleSaveFile);
      ipcRenderer.on('toggle-speech', toggleVoice);
      ipcRenderer.on('read-current-line', readCurrentLine);
      ipcRenderer.on('show-shortcuts', () => setState(prev => ({ ...prev, showShortcuts: true })));
      ipcRenderer.on('navigate-to-function', navigateToFunction);
      ipcRenderer.on('navigate-to-line', navigateToLine);
      ipcRenderer.on('navigate-next-error', navigateToNextError);

      return () => {
        ipcRenderer.removeAllListeners('menu-new-file');
        ipcRenderer.removeAllListeners('menu-open-file');
        ipcRenderer.removeAllListeners('menu-save-file');
        ipcRenderer.removeAllListeners('toggle-speech');
        ipcRenderer.removeAllListeners('read-current-line');
        ipcRenderer.removeAllListeners('show-shortcuts');
        ipcRenderer.removeAllListeners('navigate-to-function');
        ipcRenderer.removeAllListeners('navigate-to-line');
        ipcRenderer.removeAllListeners('navigate-next-error');
      };
    }

    // Configurar atajos de teclado
    const handleKeyDown = (event: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdKey = isMac ? event.metaKey : event.ctrlKey;

      // Ctrl/Cmd + Shift + R: Toggle voz
      if (cmdKey && event.shiftKey && event.key === 'R') {
        event.preventDefault();
        toggleVoice();
      }

      // Ctrl/Cmd + L: Leer línea actual
      if (cmdKey && event.key === 'l') {
        event.preventDefault();
        readCurrentLine();
      }

      // Alt + ?: Mostrar atajos
      if (event.altKey && event.key === '?') {
        event.preventDefault();
        setState(prev => ({ ...prev, showShortcuts: true }));
      }

      // F8: Siguiente error
      if (event.key === 'F8') {
        event.preventDefault();
        navigateToNextError();
      }

      // Ctrl/Cmd + M: Panel musical
      if (cmdKey && event.key === 'm') {
        event.preventDefault();
        setState(prev => ({ ...prev, showMusicPanel: !prev.showMusicPanel }));
      }

      // Ctrl/Cmd + Shift + V: Panel de reconocimiento de voz
      if (cmdKey && event.shiftKey && event.key === 'V') {
        event.preventDefault();
        toggleVoicePanel();
      }

      // Ctrl/Cmd + Shift + I: Panel de auto-mejora (IA)
      if (cmdKey && event.shiftKey && event.key === 'I') {
        event.preventDefault();
        setState(prev => ({ ...prev, showSelfImprovement: !prev.showSelfImprovement }));
      }

      // Ctrl/Cmd + Espacio: Toggle reconocimiento de voz continuo
      if (cmdKey && event.key === ' ') {
        event.preventDefault();
        const isListening = speechRecognitionService.current.toggleListening();
        announceImportant(isListening ? 'Reconocimiento de voz continuo activado' : 'Reconocimiento de voz desactivado');
      }

      // Escape: Detener reconocimiento de voz continuo si está activo
      if (event.key === 'Escape' && state.isVoiceListening) {
        speechRecognitionService.current.stopContinuousListening();
        stopAllVoice();
        announceImportant('Reconocimiento de voz continuo detenido');
      }

      // Ctrl/Cmd + Shift + Q: Limpiar cache de voz
      if (cmdKey && event.shiftKey && event.key === 'Q') {
        event.preventDefault();
        clearVoiceCache();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Efecto específico para inicializar el servicio de reconocimiento de voz
  useEffect(() => {
    console.log('🔧 Configurando servicio de reconocimiento de voz...');
    
    const speechService = speechRecognitionService.current;
    
    // Verificar si el servicio está soportado
    const isSupported = speechService.getSupportStatus();
    console.log(`📊 Estado de soporte: ${isSupported ? 'Soportado' : 'No soportado'}`);
    
    if (!isSupported) {
      console.warn('⚠️ Web Speech API no está disponible en este navegador');
      return;
    }

    // Configurar callbacks del servicio
    speechService.onResult((text: string, confidence: number) => {
      console.log(`🎯 Texto reconocido: "${text}" (confianza: ${confidence})`);
      announceQuiet(`Reconocido: ${text}`);
    });

    speechService.onCommand((command: string, params: any) => {
      console.log(`⚡ Comando ejecutado: ${command}`, params);
      handleVoiceCommand(command, params);
    });

    speechService.onStateChange((listening: boolean) => {
      console.log(`🔄 Estado de reconocimiento: ${listening ? 'Escuchando' : 'Inactivo'}`);
      setState(prev => ({ ...prev, isVoiceListening: listening }));
    });

    console.log('✅ Servicio de reconocimiento configurado correctamente');
    
    // Activar reconocimiento de voz continuo automáticamente después de un breve delay
    setTimeout(() => {
      console.log('🎤 Activando reconocimiento de voz continuo global...');
      speechService.startContinuousListening();
      announceImportant('Reconocimiento de voz continuo activado. El micrófono se mantendrá encendido para comandos de voz.');
    }, 2000);
  }, []);

  // Efecto para crear archivo por defecto al inicio
  useEffect(() => {
    // Crear archivo por defecto si no hay archivos
    if (state.files.length === 0) {
      console.log('📄 Creando archivo por defecto...');
      const fileName = 'bienvenida.py';
      const newFile: FileItem = {
        name: fileName,
        path: fileName,
        content: '# ¡Bienvenido a CodificaChile!\n# Editor de código accesible con reconocimiento de voz y música\n\nprint("¡Hola! Bienvenido a CodificaChile 🎵💻")\nprint("Este es un editor accesible para personas no videntes")\nprint("Con reconocimiento de voz y efectos musicales")\n\n# Puedes usar comandos de voz como:\n# - "función saludar" para crear funciones\n# - "imprimir hola mundo" para añadir prints\n# - "variable x igual 5" para crear variables\n\ndef saludar(nombre):\n    """Función de ejemplo que saluda a una persona"""\n    mensaje = f"¡Hola {nombre}! 🎵"\n    print(mensaje)\n    return mensaje\n\n# Ejemplo de uso\nif __name__ == "__main__":\n    saludar("Programador")\n    print("¡Comienza a programar con tu voz!")\n',
        language: 'python'
      };

      setState(prev => ({
        ...prev,
        files: [newFile],
        currentFile: fileName
      }));
      
      // Anunciar bienvenida
      setTimeout(() => {
        announceMessage('Archivo de bienvenida cargado. ¡Comienza a programar con tu voz!');
      }, 1000);
    }
  }, [state.files.length]);

  const handleNewFile = () => {
    const fileName = `nuevo_archivo_${state.files.length + 1}.py`;
    const newFile: FileItem = {
      name: fileName,
      path: fileName,
      content: '# Nuevo archivo Python\n# CodificaChile - Editor Accesible Musical\n\ndef main():\n    print("¡Hola, mundo musical!")\n    # Aquí puedes escribir tu código\n\nif __name__ == "__main__":\n    main()\n',
      language: 'python'
    };

    setState(prev => ({
      ...prev,
      files: [...prev.files, newFile],
      currentFile: fileName
    }));

    // Efectos musicales
    musicService.current.playNewFile();
    voiceService.current.speakMusically(`Nuevo archivo creado: ${fileName}`, 'ascendente');
    announceMessage(`Nuevo archivo creado: ${fileName}`);
  };

  const handleOpenFile = async () => {
    try {
      const electron = window.require?.('electron');
      if (!electron || !electron.ipcRenderer) {
        announceMessage('Funcionalidad de abrir archivo no disponible en modo web');
        return;
      }

      const result = await electron.ipcRenderer.invoke('open-file-dialog');

      if (!result.canceled && result.filePaths.length > 0) {
        const filePath = result.filePaths[0];
        const content = await electron.ipcRenderer.invoke('read-file', filePath);
        const path = window.require?.('path');
        
        if (path) {
          const fileName = path.basename(filePath);
          const extension = path.extname(filePath);
          
          const language = extension === '.py' ? 'python' : 
                          (extension === '.js' || extension === '.ts') ? 'javascript' : 'text';

          const newFile: FileItem = {
            name: fileName,
            path: filePath,
            content,
            language
          };

          setState(prev => ({
            ...prev,
            files: [...prev.files.filter(f => f.path !== filePath), newFile],
            currentFile: fileName,
            currentLanguage: language
          }));

          announceMessage(`Archivo abierto: ${fileName}`);
        }
      }
    } catch (error) {
      announceMessage('Error al abrir archivo');
      console.error('Error opening file:', error);
    }
  };

    const handleSaveFile = async () => {
    if (!state.currentFile) {
      announceMessage('No hay archivo abierto para guardar');
      return;
    }

    const currentFileData = state.files.find(f => f.name === state.currentFile);
    if (!currentFileData) return;

    try {
      const electron = window.require?.('electron');
      if (electron && electron.ipcRenderer && currentFileData.path) {
        // Guardar archivo existente
        await electron.ipcRenderer.invoke('write-file', currentFileData.path, currentFileData.content);
        announceMessage(`Archivo guardado: ${currentFileData.name}`);
        aiAssistantService.current.onUserAction('save');
      } else {
        // Fallback para modo web - usar download
        const blob = new Blob([currentFileData.content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = currentFileData.name;
        a.click();
        URL.revokeObjectURL(url);
        announceMessage(`Archivo descargado: ${currentFileData.name}`);
        aiAssistantService.current.onUserAction('save');
      }
    } catch (error) {
      announceMessage('Error al guardar archivo');
      console.error('Error saving file:', error);
    }
  };

  const toggleVoice = () => {
    const newVoiceState = !state.isVoiceEnabled;
    setState(prev => ({ ...prev, isVoiceEnabled: newVoiceState }));
    voiceService.current.setEnabled(newVoiceState);
    
    const message = newVoiceState ? 'Voz activada' : 'Voz desactivada';
    announceMessage(message);
    
    if (newVoiceState) {
      voiceService.current.speak(message);
    }
  };

  const readCurrentLine = () => {
    if (editorRef.current && state.isVoiceEnabled) {
      const currentLine = editorRef.current.getCurrentLine();
      if (currentLine) {
        voiceService.current.speak(`Línea actual: ${currentLine}`);
      } else {
        voiceService.current.speak('No se pudo obtener la línea actual');
      }
    }
  };

  const navigateToFunction = () => {
    if (editorRef.current) {
      editorRef.current.showFunctionList();
      announceMessage('Navegando a funciones disponibles');
    }
  };

  const navigateToLine = () => {
    if (editorRef.current) {
      editorRef.current.showGoToLine();
      announceMessage('Ir a línea específica');
    }
  };

  const navigateToNextError = () => {
    if (editorRef.current) {
      const moved = editorRef.current.goToNextError();
      if (moved) {
        announceMessage('Navegando al siguiente error');
      } else {
        announceMessage('No hay más errores');
      }
    }
  };

  const announceMessage = (message: string, priority: 'low' | 'normal' | 'high' = 'normal', force: boolean = false) => {
    // Filtrar mensajes vacíos o muy cortos
    if (!message || message.trim().length < 2) {
      return;
    }

    // Anunciar a lectores de pantalla
    (window as any).announceToScreenReader?.(message);
    
    // También usar síntesis de voz si está habilitada
    if (state.isVoiceEnabled) {
      if (force) {
        voiceService.current.speakForced(message);
      } else {
        voiceService.current.speak(message, priority);
      }
    }
  };

  // Funciones de anuncio especializadas
  const announceImportant = (message: string) => {
    announceMessage(message, 'high', true);
  };

  const announceQuiet = (message: string) => {
    announceMessage(message, 'low');
  };

  const stopAllVoice = () => {
    voiceService.current.stopSpeaking();
  };

  const clearVoiceCache = () => {
    voiceService.current.clearRecentMessages();
    announceMessage('Cache de voz limpiado', 'normal', true);
  };

  // Funciones de reconocimiento de voz
  const handleVoiceCommand = (command: string, params: any) => {
    console.log('Ejecutando comando de voz:', command, params);
    
    switch (command) {
      case 'new-file':
        handleNewFile();
        break;
      case 'open-file':
        handleOpenFile();
        break;
      case 'save-file':
        handleSaveFile();
        break;
      case 'goto-line':
        if (params.line && editorRef.current) {
          editorRef.current.goToLine(params.line);
          announceMessage(`Navegando a línea ${params.line}`);
        }
        break;
      case 'search':
        if (params.query && editorRef.current) {
          editorRef.current.search(params.query);
          announceMessage(`Buscando: ${params.query}`);
        }
        break;
      case 'comment-line':
        if (editorRef.current) {
          editorRef.current.toggleComment();
          announceMessage('Línea comentada/descomentada');
        }
        break;
      case 'change-scale':
        if (params.scale) {
          const scaleMap: { [key: string]: string } = {
            'pentatónica': 'pentatonic',
            'mayor': 'major',
            'blues': 'blues',
            'electrónica': 'electronic'
          };
          const scale = scaleMap[params.scale] || params.scale;
          musicService.current.setScale(scale);
          announceMessage(`Escala cambiada a ${params.scale}`);
        }
        break;
      case 'enable-music':
        musicService.current.setEnabled(true);
        announceMessage('Modo musical activado');
        break;
      case 'disable-music':
        musicService.current.setEnabled(false);
        announceMessage('Modo musical desactivado');
        break;
      
      // Comandos del Asistente de IA
      case 'ask-assistant':
      case 'ask-motivation':
      case 'ask-joke':
      case 'ask-tip':
      case 'analyze-code':
      case 'start-conversation':
        console.log(`🤖 Procesando comando del asistente: ${command}`);
        try {
          const response = aiAssistantService.current.handleVoiceCommand(command, params);
          console.log(`🎯 Respuesta del asistente: ${response}`);
          announceMessage(`Asistente: ${response}`);
          
          // También hacer que el asistente hable la respuesta
          if (voiceService.current) {
            voiceService.current.speakMusically(response, 'ascendente');
          }
        } catch (error) {
          console.error('❌ Error en comando del asistente:', error);
          announceMessage('Error al procesar comando del asistente');
        }
        break;
      
      default:
        console.log('Comando no reconocido:', command);
    }
  };

  const handleCodeInsert = (code: string) => {
    if (editorRef.current) {
      editorRef.current.insertText(code);
      
      // Efectos musicales al insertar código
      musicService.current.playNoteSequence(['C4', 'E4', 'G4']);
      announceMessage(`Código insertado: ${code.substring(0, 50)}${code.length > 50 ? '...' : ''}`);
    }
  };

  const toggleVoicePanel = () => {
    setState(prev => ({ ...prev, showVoicePanel: !prev.showVoicePanel }));
  };

  const handleFileSelect = (file: FileItem) => {
    setState(prev => ({
      ...prev,
      currentFile: file.name,
      currentLanguage: file.language
    }));
    announceMessage(`Archivo seleccionado: ${file.name}`);
  };

  const handleContentChange = (content: string) => {
    if (state.currentFile) {
      setState(prev => ({
        ...prev,
        files: prev.files.map(file =>
          file.name === state.currentFile
            ? { ...file, content }
            : file
        )
      }));

      // El asistente analiza el código en tiempo real
      if (content.trim().length > 10) {
        aiAssistantService.current.analyzeCode(content);
      }
    }
  };

  const currentFileData = state.files.find(f => f.name === state.currentFile);

  return (
    <div className="App high-contrast" role="application" aria-label="CodificaChile Editor">
      {/* Header principal mejorado */}
      <header className="app-header">
        <div className="header-left">
          <div className="app-title">
            <span className="app-logo">🎵💻</span>
            <span>CodificaChile</span>
          </div>
          
          <div className="file-info">
            <div className="current-file">
              {currentFileData ? (
                <>📄 {currentFileData.name} ({state.currentLanguage})</>
              ) : (
                <>📝 Sin archivo abierto</>
              )}
            </div>
            <div className="file-stats">
              {state.files.length} archivo{state.files.length !== 1 ? 's' : ''} abierto{state.files.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>

        <div className="header-controls">
          {/* Indicador de estado de voz global */}
          <div className={`voice-indicator ${state.isVoiceListening ? 'listening' : 'idle'}`}>
            <span className="voice-icon">{state.isVoiceListening ? '🔴' : '⚪'}</span>
            <span className="voice-status">
              {state.isVoiceListening ? 'Escuchando' : 'Voz inactiva'}
            </span>
          </div>
          
          <button
            className={`control-button voice-toggle ${state.isVoiceListening ? 'listening' : ''}`}
            onClick={() => speechRecognitionService.current.toggleListening()}
            aria-label={`${state.isVoiceListening ? 'Desactivar' : 'Activar'} reconocimiento de voz`}
            title={`${state.isVoiceListening ? 'Desactivar' : 'Activar'} Reconocimiento de Voz (Ctrl+Espacio)`}
          >
            {state.isVoiceListening ? '🔴' : '🎤'}
          </button>
          
          <button
            className={`control-button ${state.isVoiceEnabled ? 'active' : ''}`}
            onClick={toggleVoice}
            aria-pressed={state.isVoiceEnabled ? 'true' : 'false'}
            aria-label={`${state.isVoiceEnabled ? 'Desactivar' : 'Activar'} síntesis de voz`}
            title="Síntesis de Voz"
          >
            {state.isVoiceEnabled ? '🔊' : '🔇'}
          </button>
          
          <button
            className="control-button"
            onClick={() => setState(prev => ({ ...prev, showMusicPanel: true }))}
            aria-label="Abrir panel de control musical"
            title="Panel Musical (Ctrl+M)"
          >
            🎵
          </button>
          
          <button
            className="control-button"
            onClick={toggleVoicePanel}
            aria-label="Abrir panel de control de voz"
            title="Reconocimiento de Voz (Ctrl+Shift+V)"
          >
            🎤
          </button>
          
          <button
            className={`control-button ${state.showSelfImprovement ? 'active' : ''}`}
            onClick={() => setState(prev => ({ ...prev, showSelfImprovement: !prev.showSelfImprovement }))}
            aria-label={state.showSelfImprovement ? "Ocultar auto-mejora" : "Mostrar auto-mejora"}
            title="Auto-mejora de la App (Ctrl+Shift+I)"
          >
            🤖⚡
          </button>
          
          <button
            className="control-button"
            onClick={() => setState(prev => ({ ...prev, showFooter: !prev.showFooter }))}
            aria-label={state.showFooter ? "Ocultar información" : "Mostrar información"}
            title="Información de la App"
          >
            ℹ️
          </button>
          
          <button
            className="control-button"
            onClick={() => setState(prev => ({ ...prev, showShortcuts: true }))}
            aria-label="Mostrar atajos de teclado"
            title="Atajos (Alt+?)"
          >
            ⌨️
          </button>
        </div>
      </header>

      <div className="app-main-content">
        <div className="editor-container">
          <aside className="sidebar" role="complementary" aria-label="Explorador de archivos">
            <FileExplorer
              files={state.files}
              currentFile={state.currentFile}
              onFileSelect={handleFileSelect}
              onNewFile={handleNewFile}
            />
          </aside>

          <main className="main-editor" role="main">
            <div className="editor-content" id="main-editor">
              <AccessibleEditor
                ref={editorRef}
                content={currentFileData?.content || ''}
                language={state.currentLanguage}
                onContentChange={handleContentChange}
                voiceService={voiceService.current}
                isVoiceEnabled={state.isVoiceEnabled}
                announceMessage={announceMessage}
                onToggleVoiceRecognition={() => speechRecognitionService.current.toggleListening()}
              />
            </div>

            <AccessibleTerminal
              voiceService={voiceService.current}
              isVoiceEnabled={state.isVoiceEnabled}
              announceMessage={announceMessage}
            />
          </main>
        </div>

        <StatusBar
          currentFile={state.currentFile}
          language={state.currentLanguage}
          voiceEnabled={state.isVoiceEnabled}
        />
      </div>

      {state.showFooter && (
        <footer className="app-footer-modal" role="contentinfo" aria-label="Información de la aplicación">
          <div className="footer-modal-content">
            <div className="footer-modal-header">
              <h2>App Amistosa - Información</h2>
              <button 
                className="close-button"
                onClick={() => setState(prev => ({ ...prev, showFooter: false }))}
                aria-label="Cerrar información"
              >
                ✕
              </button>
            </div>
            
            <div className="footer-content">
              <div className="footer-section about">
                <h3>App Amistosa</h3>
                <p className="footer-text">
                  Aplicación de programación accesible para personas no videntes con tecnología de voz y música.
                </p>
                <div className="footer-features">
                  <span className="feature-tag">Voz</span>
                  <span className="feature-tag">Música</span>
                  <span className="feature-tag">Accesible</span>
                  <span className="feature-tag">Open Source</span>
                </div>
              </div>

              <div className="footer-section features">
                <h3>Características</h3>
                <div className="footer-links">
                  <span className="footer-link" tabIndex={0}>Compatible con lectores de pantalla</span>
                  <span className="footer-link" tabIndex={0}>Comandos de voz en español</span>
                  <span className="footer-link" tabIndex={0}>Editor de código accesible</span>
                  <span className="footer-link" tabIndex={0}>Terminal integrado</span>
                </div>
              </div>
            </div>

            <div className="footer-bottom">
              <p>
                Hecho con <span className="heart" aria-label="amor">❤️</span> para la inclusión digital
                <span aria-hidden="true">•</span>
                2024 Chile
              </p>
            </div>
          </div>
        </footer>
      )}

      {state.showShortcuts && (
        <KeyboardShortcuts
          onClose={() => setState(prev => ({ ...prev, showShortcuts: false }))}
        />
      )}

      {state.showMusicPanel && (
        <MusicControlPanel
          musicService={musicService.current}
          voiceService={voiceService.current}
          onClose={() => setState(prev => ({ ...prev, showMusicPanel: false }))}
        />
      )}

      {state.showVoicePanel && (
        <VoiceControlPanel
          speechService={speechRecognitionService.current}
          onClose={() => setState(prev => ({ ...prev, showVoicePanel: false }))}
          onCodeInsert={handleCodeInsert}
          onCommand={handleVoiceCommand}
        />
      )}

      {state.showSelfImprovement && (
        <SelfImprovementPanel
          improvementService={selfImprovementService.current}
          announceMessage={announceMessage}
        />
      )}

      <AIAssistantPanel
        aiAssistant={aiAssistantService.current}
        isVoiceEnabled={state.isVoiceEnabled}
        onVoiceCommand={(command) => handleVoiceCommand(command, {})}
      />
    </div>
  );
};

export default App;