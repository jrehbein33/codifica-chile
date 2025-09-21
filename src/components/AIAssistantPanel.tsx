import React, { useState, useEffect, useRef } from 'react';
import { AIAssistantService, AssistantMessage } from '../services/AIAssistantService';
import './AIAssistantPanel.css';
import './AIAssistantVoice.css';

interface AIAssistantPanelProps {
  aiAssistant: AIAssistantService;
  isVoiceEnabled: boolean;
  onVoiceCommand?: (command: string) => void;
}

export const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({
  aiAssistant,
  isVoiceEnabled,
  onVoiceCommand
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isMinimized, setIsMinimized] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<'happy' | 'excited' | 'thoughtful' | 'encouraging' | 'playful'>('happy');
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Cargar mensajes iniciales
    const initialMessages = aiAssistant.getRecentMessages(10);
    setMessages(initialMessages);

    // Actualizar mensajes cada 2 segundos
    const interval = setInterval(() => {
      const latestMessages = aiAssistant.getRecentMessages(10);
      if (latestMessages.length !== messages.length) {
        setMessages(latestMessages);
        if (latestMessages.length > 0) {
          setCurrentEmotion(latestMessages[latestMessages.length - 1].emotion);
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [aiAssistant, messages.length]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleUserMessage = async (text: string) => {
    if (!text.trim()) return;

    setIsTyping(true);
    setUserInput('');

    // Simular respuesta del asistente
    setTimeout(() => {
      const response = aiAssistant.askAssistant(text);
      setIsTyping(false);
      
      // El nuevo mensaje aparecerá en el próximo ciclo de actualización
    }, 1000 + Math.random() * 1000);
  };

  const getAvatarEmoji = (emotion: string): string => {
    switch (emotion) {
      case 'happy': return '😊';
      case 'excited': return '🤩';
      case 'thoughtful': return '🤔';
      case 'encouraging': return '💪';
      case 'playful': return '😄';
      default: return '🤖';
    }
  };

  const getMessageIcon = (type: string): string => {
    switch (type) {
      case 'advice': return '💡';
      case 'motivation': return '⭐';
      case 'celebration': return '🎉';
      case 'question': return '❓';
      case 'humor': return '😄';
      case 'tip': return '💡';
      default: return '💬';
    }
  };

  const quickActions = [
    { label: 'Motivación', command: 'Dame motivación', icon: '💪' },
    { label: 'Consejo', command: 'Dame un consejo', icon: '💡' },
    { label: 'Chiste', command: 'Cuéntame un chiste', icon: '😄' },
    { label: 'Ayuda', command: 'Necesito ayuda', icon: '🤝' },
  ];

  if (isMinimized) {
    return (
      <div className="ai-assistant-minimized" onClick={() => setIsMinimized(false)}>
        <div className="ai-avatar-mini">
          <span className="avatar-emoji">{getAvatarEmoji(currentEmotion)}</span>
          <div className="pulse-ring"></div>
        </div>
        <span className="assistant-name">Asistente IA</span>
        {messages.length > 0 && (
          <div className="message-count">{messages.filter(m => m.priority === 'high').length}</div>
        )}
      </div>
    );
  }

  return (
    <div className="ai-assistant-panel">
      {/* Header del asistente */}
      <div className="ai-assistant-header">
        <div className="ai-avatar">
          <span className="avatar-emoji">{getAvatarEmoji(currentEmotion)}</span>
          <div className="status-indicator active"></div>
        </div>
        <div className="assistant-info">
          <h3>Asistente IA 🤖</h3>
          <p className="status-text">
            {isSpeaking ? '🗣️ Hablando...' : isTyping ? 'Escribiendo...' : 'En línea y listo para ayudar'}
          </p>
        </div>
        <div className="assistant-controls">
          <button 
            className="quick-actions-btn"
            onClick={() => setShowQuickActions(!showQuickActions)}
            title="Acciones rápidas"
          >
            ⚡
          </button>
          <button 
            className="minimize-btn"
            onClick={() => setIsMinimized(true)}
            title="Minimizar"
          >
            −
          </button>
        </div>
      </div>

      {/* Acciones rápidas */}
      {showQuickActions && (
        <div className="quick-actions">
          {quickActions.map((action, index) => (
            <button
              key={index}
              className="quick-action-btn"
              onClick={() => {
                handleUserMessage(action.command);
                setShowQuickActions(false);
              }}
            >
              <span className="action-icon">{action.icon}</span>
              <span className="action-label">{action.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Chat de mensajes */}
      <div className="ai-chat-container">
        <div className="ai-messages">
          {messages.map((message) => (
            <div 
              key={message.id} 
              className={`ai-message ${message.type} priority-${message.priority}`}
            >
              <div className="message-header">
                <span className="message-icon">{getMessageIcon(message.type)}</span>
                <span className="message-time">
                  {new Date(message.timestamp).toLocaleTimeString('es-CL', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </span>
              </div>
              <div className="message-text">{message.text}</div>
              <div className="message-emotion">
                <span className="emotion-indicator">{getAvatarEmoji(message.emotion)}</span>
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="ai-message typing">
              <div className="message-header">
                <span className="message-icon">🤖</span>
                <span className="message-time">Ahora</span>
              </div>
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input del usuario */}
      <div className="ai-input-container">
        <div className="input-wrapper">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleUserMessage(userInput);
              }
            }}
            placeholder="Pregúntame algo o pide ayuda... 💬"
            className="ai-input"
            disabled={isTyping}
          />
          <button
            className="send-btn"
            onClick={() => handleUserMessage(userInput)}
            disabled={!userInput.trim() || isTyping}
          >
            <span className="send-icon">💬</span>
          </button>
          {isVoiceEnabled && (
            <button
              className={`voice-btn ${isSpeaking ? 'speaking' : ''}`}
              onClick={() => {
                setIsSpeaking(true);
                onVoiceCommand?.('start-conversation');
                setTimeout(() => setIsSpeaking(false), 3000);
              }}
              title="Iniciar conversación por voz"
            >
              <span className="voice-icon">{isSpeaking ? '🗣️' : '🎤'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Stats del asistente */}
      <div className="ai-stats">
        <div className="stat-item">
          <span className="stat-icon">💻</span>
          <span className="stat-label">Líneas analizadas</span>
          <span className="stat-value">{aiAssistant.getStats().codeLines}</span>
        </div>
        <div className="stat-item">
          <span className="stat-icon">⏱️</span>
          <span className="stat-label">Tiempo de sesión</span>
          <span className="stat-value">
            {Math.floor(aiAssistant.getStats().sessionTime / 60000)}m
          </span>
        </div>
        <div className="stat-item">
          <span className="stat-icon">🎯</span>
          <span className="stat-label">Consejos dados</span>
          <span className="stat-value">{messages.filter(m => m.type === 'advice').length}</span>
        </div>
      </div>
    </div>
  );
};