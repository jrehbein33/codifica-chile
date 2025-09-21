import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Configurar accesibilidad global
const configureAccessibility = () => {
  // Configurar síntesis de voz si está disponible
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel(); // Limpiar cualquier voz pendiente
    
    // Configurar voz en español chileno
    const setChileanVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const chileanVoice = voices.find(voice => 
        voice.lang === 'es-CL' || 
        (voice.lang.startsWith('es') && voice.name.toLowerCase().includes('chile'))
      ) || voices.find(voice => voice.lang.startsWith('es'));
      
      if (chileanVoice) {
        (window as any).preferredVoice = chileanVoice;
        console.log('Voz configurada:', chileanVoice.name);
      }
    };
    
    // Configurar voz cuando estén disponibles
    if (window.speechSynthesis.getVoices().length > 0) {
      setChileanVoice();
    } else {
      window.speechSynthesis.onvoiceschanged = setChileanVoice;
    }
  }
  
  // Configurar eventos de teclado globales para accesibilidad
  document.addEventListener('keydown', (event) => {
    // Alt + ? para mostrar ayuda de atajos
    if (event.altKey && event.key === '?') {
      event.preventDefault();
      (window as any).showKeyboardShortcuts?.();
    }
    
    // Escape para cancelar síntesis de voz
    if (event.key === 'Escape') {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  });
  
  // Anunciar eventos importantes
  window.addEventListener('error', (event) => {
    const message = `Error en la aplicación: ${event.message}`;
    console.error(message);
    (window as any).announceToScreenReader?.(message);
  });
};

// Inicializar accesibilidad
configureAccessibility();

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Anunciar que la aplicación está lista
setTimeout(() => {
  (window as any).announceToScreenReader?.('CodificaChile iniciado correctamente. Use Alt + ? para ver atajos de teclado.');
}, 2000);