import React from 'react';

interface StatusBarProps {
  currentFile: string | null;
  language: string;
  voiceEnabled: boolean;
}

const StatusBar: React.FC<StatusBarProps> = ({
  currentFile,
  language,
  voiceEnabled
}) => {
  return (
    <div className="status-bar" role="status" aria-live="polite">
      <div className="status-left">
        <span className="file-info">
          {currentFile ? (
            <>
              📄 {currentFile} ({language})
            </>
          ) : (
            'Sin archivo abierto'
          )}
        </span>
      </div>
      
      <div className="status-center">
        <span className="app-info">
          CodificaChile - Editor Accesible
        </span>
      </div>
      
      <div className="status-right">
        <span className={`voice-status ${voiceEnabled ? 'enabled' : 'disabled'}`}>
          {voiceEnabled ? '🔊 Voz: ON' : '🔇 Voz: OFF'}
        </span>
        <span className="accessibility-info">
          ♿ Accesible
        </span>
      </div>
    </div>
  );
};

export default StatusBar;