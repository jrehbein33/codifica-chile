import React, { useState, useEffect } from 'react';
import MusicService from '../services/MusicService';
import VoiceService from '../services/VoiceService';

interface MusicControlPanelProps {
  musicService: MusicService;
  voiceService: VoiceService;
  onClose: () => void;
}

const MusicControlPanel: React.FC<MusicControlPanelProps> = ({
  musicService,
  voiceService,
  onClose
}) => {
  const [musicEnabled, setMusicEnabled] = useState(musicService.isEnabled());
  const [musicVolume, setMusicVolume] = useState(musicService.getVolume());
  const [currentTheme, setCurrentTheme] = useState(musicService.getCurrentTheme());
  const [musicalVoice, setMusicalVoice] = useState(voiceService.isMusicalMode());
  const [ambientMode, setAmbientMode] = useState(false);

  const themes = musicService.getAvailableThemes();

  useEffect(() => {
    musicService.setEnabled(musicEnabled);
  }, [musicEnabled, musicService]);

  useEffect(() => {
    musicService.setVolume(musicVolume);
  }, [musicVolume, musicService]);

  useEffect(() => {
    musicService.setTheme(currentTheme as any);
  }, [currentTheme, musicService]);

  useEffect(() => {
    voiceService.setMusicalMode(musicalVoice);
  }, [musicalVoice, voiceService]);

  const handleTestSound = () => {
    musicService.playStartup();
    voiceService.speakMusically('Probando sonidos musicales de CodificaChile', 'onda');
  };

  const handlePlayCodeAsMusic = () => {
    const sampleCode = `def saludar(nombre):
    print(f"¡Hola, {nombre}!")
    return "Saludo completado"

class Programador:
    def __init__(self, nombre):
        self.nombre = nombre
    
    def codificar(self):
        print("Programando música...")`;
    
    musicService.playCodeAsMusic(sampleCode);
    voiceService.speakMusically('Convirtiendo código a música', 'ascendente');
  };

  const handleAmbientToggle = () => {
    if (!ambientMode) {
      musicService.playAmbientDrone();
      voiceService.speak('Modo ambiental activado');
    } else {
      voiceService.speak('Modo ambiental desactivado');
    }
    setAmbientMode(!ambientMode);
  };

  const playThemeDemo = (theme: string) => {
    musicService.setTheme(theme as any);
    musicService.playSuccess();
    voiceService.speak(`Tema musical: ${theme}`);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content music-panel" onClick={e => e.stopPropagation()}>
        <header className="music-panel-header">
          <h2>🎵 Panel de Control Musical</h2>
          <button 
            onClick={onClose}
            aria-label="Cerrar panel musical"
            className="close-button"
          >
            ✕
          </button>
        </header>

        <div className="music-controls">
          
          {/* Control principal de música */}
          <section className="control-section">
            <h3>🎶 Audio Musical</h3>
            <div className="control-group">
              <label className="switch-label">
                <input
                  type="checkbox"
                  checked={musicEnabled}
                  onChange={(e) => setMusicEnabled(e.target.checked)}
                  aria-describedby="music-enabled-help"
                />
                <span className="switch-text">
                  {musicEnabled ? 'Música Activada' : 'Música Desactivada'}
                </span>
              </label>
              <p id="music-enabled-help" className="help-text">
                Activa sonidos musicales para eventos de programación
              </p>
            </div>

            <div className="control-group">
              <label htmlFor="music-volume">
                🔊 Volumen Musical: {Math.round(musicVolume * 100)}%
              </label>
              <input
                id="music-volume"
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={musicVolume}
                onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                aria-describedby="volume-help"
              />
              <p id="volume-help" className="help-text">
                Controla el volumen de los efectos musicales
              </p>
            </div>
          </section>

          {/* Temas musicales */}
          <section className="control-section">
            <h3>🎼 Temas Musicales</h3>
            <div className="theme-grid">
              {themes.map(theme => (
                <button
                  key={theme}
                  className={`theme-button ${theme === currentTheme ? 'active' : ''}`}
                  onClick={() => {
                    setCurrentTheme(theme);
                    playThemeDemo(theme);
                  }}
                  aria-pressed={theme === currentTheme}
                >
                  {theme === 'pentatonic' && '🎋 Pentatónica'}
                  {theme === 'mayor' && '☀️ Mayor'}
                  {theme === 'blues' && '🎺 Blues'}
                  {theme === 'electronico' && '🔊 Electrónico'}
                </button>
              ))}
            </div>
            <p className="help-text">
              Cada tema usa una escala musical diferente para los sonidos
            </p>
          </section>

          {/* Voz musical */}
          <section className="control-section">
            <h3>🎤 Voz Musical</h3>
            <div className="control-group">
              <label className="switch-label">
                <input
                  type="checkbox"
                  checked={musicalVoice}
                  onChange={(e) => setMusicalVoice(e.target.checked)}
                  aria-describedby="musical-voice-help"
                />
                <span className="switch-text">
                  {musicalVoice ? 'Voz Musical Activada' : 'Voz Normal'}
                </span>
              </label>
              <p id="musical-voice-help" className="help-text">
                La voz cambia de tono según el tipo de contenido
              </p>
            </div>
          </section>

          {/* Modo ambiental */}
          <section className="control-section">
            <h3>🌊 Ambiente Sonoro</h3>
            <div className="control-group">
              <label className="switch-label">
                <input
                  type="checkbox"
                  checked={ambientMode}
                  onChange={handleAmbientToggle}
                  aria-describedby="ambient-help"
                />
                <span className="switch-text">
                  {ambientMode ? 'Ambiente Activado' : 'Ambiente Desactivado'}
                </span>
              </label>
              <p id="ambient-help" className="help-text">
                Sonido de fondo suave para concentración
              </p>
            </div>
          </section>

          {/* Pruebas y demos */}
          <section className="control-section">
            <h3>🎵 Pruebas de Sonido</h3>
            <div className="test-buttons">
              <button 
                onClick={handleTestSound}
                className="test-button"
                aria-describedby="test-sound-help"
              >
                🎶 Probar Sonidos
              </button>
              <button 
                onClick={handlePlayCodeAsMusic}
                className="test-button"
                aria-describedby="code-music-help"
              >
                🎼 Código como Música
              </button>
              <button 
                onClick={() => {
                  musicService.playRhythm(8);
                  voiceService.speakWithRhythm('Ritmo de programación activado', 'normal');
                }}
                className="test-button"
                aria-describedby="rhythm-help"
              >
                🥁 Ritmo de Fondo
              </button>
            </div>
            <div className="help-texts">
              <p id="test-sound-help" className="help-text">
                Reproduce melodía de bienvenida y voz musical
              </p>
              <p id="code-music-help" className="help-text">
                Convierte código de ejemplo en música
              </p>
              <p id="rhythm-help" className="help-text">
                Reproduce un ritmo de fondo para mantener concentración
              </p>
            </div>
          </section>

          {/* Configuraciones avanzadas */}
          <section className="control-section">
            <h3>⚙️ Configuración Avanzada</h3>
            <div className="advanced-controls">
              <div className="control-group">
                <label>
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        voiceService.speak('Anuncios automáticos de estructura activados');
                      }
                    }}
                  />
                  Anunciar estructura musical del código
                </label>
              </div>
              <div className="control-group">
                <label>
                  <input
                    type="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        voiceService.speak('Sonidos de teclas activados');
                      }
                    }}
                  />
                  Sonidos suaves al escribir
                </label>
              </div>
            </div>
          </section>
        </div>

        <footer className="music-panel-footer">
          <p className="footer-info">
            🎵 <strong>CodificaChile Musical</strong> - Programación con armonía
          </p>
          <div className="footer-buttons">
            <button 
              onClick={() => {
                voiceService.playWelcomeSong();
                setTimeout(() => musicService.playStartup(), 1000);
              }}
              className="welcome-button"
            >
              🎶 Bienvenida Musical
            </button>
            <button onClick={onClose} className="close-footer-button">
              Cerrar Panel
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default MusicControlPanel;