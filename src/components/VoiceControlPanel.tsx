import React, { useState, useEffect, useRef } from 'react';
import { SpeechRecognitionService, VoiceCommand } from '../services/SpeechRecognitionService';

interface VoiceControlPanelProps {
  speechService: SpeechRecognitionService;
  onClose: () => void;
  onCodeInsert: (code: string) => void;
  onCommand: (command: string, params: any) => void;
}

export const VoiceControlPanel: React.FC<VoiceControlPanelProps> = ({
  speechService,
  onClose,
  onCodeInsert,
  onCommand
}) => {
  const [isListening, setIsListening] = useState(false);
  const [lastRecognized, setLastRecognized] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [isSupported, setIsSupported] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState('es-CL');
  const [codingLanguage, setCodingLanguage] = useState<'python' | 'javascript'>('python');
  const [showCommands, setShowCommands] = useState(false);
  const [recentCommands, setRecentCommands] = useState<string[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsSupported(speechService.getSupportStatus());
    
    // Configurar callbacks del servicio de reconocimiento
    speechService.onResult((text: string, conf: number) => {
      setLastRecognized(text);
      setConfidence(conf);
      
      // Convertir habla a código si es necesario
      const code = speechService.convertSpeechToCode(text, codingLanguage);
      if (code !== text.toLowerCase()) {
        onCodeInsert(code);
      } else {
        onCodeInsert(text);
      }
    });

    speechService.onCommand((command: string, params: any) => {
      console.log('Comando ejecutado:', command, params);
      setRecentCommands(prev => [command, ...prev.slice(0, 4)]);
      onCommand(command, params);
      
      // Si es un comando que genera código, insertarlo
      if (params.template) {
        let code = params.template;
        Object.keys(params).forEach(key => {
          if (key !== 'template') {
            code = code.replace(`{${key}}`, params[key]);
          }
        });
        onCodeInsert(code);
      }
    });

    speechService.onStateChange((listening: boolean) => {
      setIsListening(listening);
    });

    // Configurar idioma inicial
    speechService.setLanguage(currentLanguage);

    // Enfocar el panel al abrirlo
    if (panelRef.current) {
      panelRef.current.focus();
    }
  }, [speechService, codingLanguage, currentLanguage, onCodeInsert, onCommand]);

  const toggleListening = () => {
    const newState = speechService.toggleListening();
    setIsListening(newState);
  };

  const handleLanguageChange = (language: string) => {
    setCurrentLanguage(language);
    speechService.setLanguage(language);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === ' ' && e.ctrlKey) {
      e.preventDefault();
      toggleListening();
    }
  };

  const checkMicrophonePermissions = async () => {
    try {
      console.log('🎙️ Verificando permisos del micrófono...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('✅ Permisos del micrófono concedidos');
      
      // Cerrar el stream inmediatamente
      stream.getTracks().forEach(track => track.stop());
      
      alert('✅ Permisos del micrófono: CONCEDIDOS\nEl reconocimiento de voz debería funcionar.');
    } catch (error) {
      console.error('❌ Error con permisos del micrófono:', error);
      let errorMessage = '❌ No se pueden obtener permisos del micrófono.\n\n';
      
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage += 'Causa: Permisos denegados por el usuario.\nSolución: Permite el acceso al micrófono en la configuración del navegador.';
        } else if (error.name === 'NotFoundError') {
          errorMessage += 'Causa: No se encontró micrófono.\nSolución: Conecta un micrófono y recarga la página.';
        } else {
          errorMessage += `Causa: ${error.message}`;
        }
      }
      
      alert(errorMessage);
    }
  };

  const getAvailableCommands = (): VoiceCommand[] => {
    return speechService.getAvailableCommands();
  };

  const getStatusColor = () => {
    if (!isSupported) return '#dc3545';
    if (isListening) return '#28a745';
    return '#6c757d';
  };

  const getStatusText = () => {
    if (!isSupported) return 'No soportado';
    if (isListening) return 'Escuchando...';
    return 'Inactivo';
  };

  if (!isSupported) {
    return (
      <div
        ref={panelRef}
        className="voice-control-panel"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: '#1e1e1e',
          border: '2px solid #dc3545',
          borderRadius: '8px',
          padding: '20px',
          color: '#ffffff',
          zIndex: 1000,
          minWidth: '400px',
          maxWidth: '600px'
        }}
        role="dialog"
        aria-label="Panel de Control de Voz"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: 0, color: '#dc3545' }}>🎤 Control de Voz</h3>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              fontSize: '20px',
              cursor: 'pointer'
            }}
            aria-label="Cerrar panel"
          >
            ✕
          </button>
        </div>
        
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <p style={{ color: '#dc3545', fontSize: '18px' }}>
            ❌ Reconocimiento de voz no soportado
          </p>
          <p style={{ color: '#999', fontSize: '14px' }}>
            Tu navegador no soporta la Web Speech API.
            <br />
            Prueba con Chrome, Edge o Safari más recientes.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={panelRef}
      className="voice-control-panel"
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        backgroundColor: '#1e1e1e',
        border: '2px solid #007acc',
        borderRadius: '8px',
        padding: '20px',
        color: '#ffffff',
        zIndex: 1000,
        minWidth: '500px',
        maxWidth: '700px',
        maxHeight: '80vh',
        overflow: 'auto'
      }}
      role="dialog"
      aria-label="Panel de Control de Voz"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          🎤 Control de Voz
          <span
            style={{
              display: 'inline-block',
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: getStatusColor()
            }}
            aria-label={`Estado: ${getStatusText()}`}
          />
        </h3>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#ffffff',
            fontSize: '20px',
            cursor: 'pointer'
          }}
          aria-label="Cerrar panel"
        >
          ✕
        </button>
      </div>

      {/* Estado actual */}
      <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#2d2d2d', borderRadius: '5px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 'bold' }}>Estado:</span>
          <span style={{ color: getStatusColor() }}>{getStatusText()}</span>
        </div>
        {lastRecognized && (
          <div style={{ marginTop: '10px' }}>
            <div style={{ fontSize: '12px', color: '#999' }}>Último reconocido:</div>
            <div style={{ fontFamily: 'monospace', color: '#50fa7b' }}>
              "{lastRecognized}" (confianza: {Math.round(confidence * 100)}%)
            </div>
          </div>
        )}
      </div>

      {/* Controles principales */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
        <button
          onClick={toggleListening}
          style={{
            padding: '15px',
            backgroundColor: isListening ? '#dc3545' : '#28a745',
            border: 'none',
            borderRadius: '5px',
            color: '#ffffff',
            fontSize: '16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
          aria-label={isListening ? 'Detener reconocimiento' : 'Iniciar reconocimiento'}
        >
          {isListening ? '⏹️ Detener' : '🎤 Iniciar'}
        </button>

        <button
          onClick={checkMicrophonePermissions}
          style={{
            padding: '15px',
            backgroundColor: '#ff6b35',
            border: 'none',
            borderRadius: '5px',
            color: '#ffffff',
            fontSize: '16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
          aria-label="Verificar permisos del micrófono"
        >
          🎙️ Verificar Micrófono
        </button>
      </div>

      {/* Botones de prueba */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '20px' }}>
        <button
          onClick={() => {
            console.log('🧪 Probando comando: "motivación"');
            speechService.testCommand('motivación');
          }}
          style={{
            padding: '10px',
            backgroundColor: '#17a2b8',
            border: 'none',
            borderRadius: '5px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer'
          }}
          aria-label="Probar comando de motivación"
        >
          🧪 Test: Motivación
        </button>
        
        <button
          onClick={() => {
            console.log('🧪 Probando comando: "asistente"');
            speechService.testCommand('asistente');
          }}
          style={{
            padding: '10px',
            backgroundColor: '#17a2b8',
            border: 'none',
            borderRadius: '5px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer'
          }}
          aria-label="Probar comando asistente"
        >
          🧪 Test: Asistente
        </button>

        <button
          onClick={() => speechService.listCommands()}
          style={{
            padding: '10px',
            backgroundColor: '#6f42c1',
            border: 'none',
            borderRadius: '5px',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer'
          }}
          aria-label="Listar comandos en consola"
        >
          📋 Ver Comandos
        </button>
      </div>

      {/* Botón para mostrar comandos */}
      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={() => setShowCommands(!showCommands)}
          style={{
            padding: '15px',
            backgroundColor: '#6f42c1',
            border: 'none',
            borderRadius: '5px',
            color: '#ffffff',
            fontSize: '16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            width: '100%'
          }}
          aria-label="Mostrar comandos disponibles"
        >
          📝 Comandos
        </button>
      </div>

      {/* Configuración */}
      <div style={{ marginBottom: '20px' }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#007acc' }}>⚙️ Configuración</h4>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px' }}>
              Idioma de reconocimiento:
            </label>
            <select
              value={currentLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                backgroundColor: '#2d2d2d',
                border: '1px solid #555',
                borderRadius: '3px',
                color: '#ffffff'
              }}
            >
              <option value="es-CL">Español (Chile)</option>
              <option value="es-ES">Español (España)</option>
              <option value="es-MX">Español (México)</option>
              <option value="en-US">English (US)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontSize: '14px' }}>
              Lenguaje de programación:
            </label>
            <select
              value={codingLanguage}
              onChange={(e) => setCodingLanguage(e.target.value as 'python' | 'javascript')}
              style={{
                width: '100%',
                padding: '8px',
                backgroundColor: '#2d2d2d',
                border: '1px solid #555',
                borderRadius: '3px',
                color: '#ffffff'
              }}
            >
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
            </select>
          </div>
        </div>
      </div>

      {/* Comandos recientes */}
      {recentCommands.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#007acc' }}>🕒 Comandos Recientes</h4>
          <div style={{ fontSize: '12px' }}>
            {recentCommands.map((cmd, index) => (
              <div
                key={index}
                style={{
                  padding: '5px 10px',
                  backgroundColor: '#2d2d2d',
                  marginBottom: '2px',
                  borderRadius: '3px',
                  fontFamily: 'monospace'
                }}
              >
                {cmd}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lista de comandos disponibles */}
      {showCommands && (
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 15px 0', color: '#007acc' }}>📋 Comandos Disponibles</h4>
          <div style={{ maxHeight: '200px', overflow: 'auto' }}>
            {getAvailableCommands().map((cmd, index) => (
              <div
                key={index}
                style={{
                  padding: '10px',
                  backgroundColor: '#2d2d2d',
                  marginBottom: '5px',
                  borderRadius: '3px',
                  fontSize: '12px'
                }}
              >
                <div style={{ fontWeight: 'bold', color: '#50fa7b' }}>
                  {cmd.description}
                </div>
                <div style={{ color: '#999', fontFamily: 'monospace', marginTop: '2px' }}>
                  Patrón: {cmd.pattern.source}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Instrucciones */}
      <div style={{ fontSize: '12px', color: '#999', borderTop: '1px solid #444', paddingTop: '15px' }}>
        <strong>💡 Instrucciones:</strong>
        <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
          <li>Usa <code>Ctrl+Espacio</code> para activar/desactivar rápidamente</li>
          <li>Di comandos como "función saludar" o "variable nombre igual juan"</li>
          <li>También puedes dictar código directamente</li>
          <li>Presiona <code>Escape</code> para cerrar este panel</li>
        </ul>
      </div>
    </div>
  );
};