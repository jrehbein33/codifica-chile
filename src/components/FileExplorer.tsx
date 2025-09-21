import React from 'react';

interface FileExplorerProps {
  files: Array<{
    name: string;
    path: string;
    content: string;
    language: string;
  }>;
  currentFile: string | null;
  onFileSelect: (file: any) => void;
  onNewFile: () => void;
}

const FileExplorer: React.FC<FileExplorerProps> = ({
  files,
  currentFile,
  onFileSelect,
  onNewFile
}) => {
  return (
    <div className="file-explorer" role="navigation" aria-label="Explorador de archivos">
      <div className="file-explorer-header">
        <h2>Archivos</h2>
        <button 
          onClick={onNewFile}
          aria-label="Crear nuevo archivo"
          title="Crear nuevo archivo (Ctrl+N)"
        >
          ➕ Nuevo
        </button>
      </div>
      
      <ul className="file-tree" role="tree">
        {files.length === 0 ? (
          <li className="empty-state">
            <p>No hay archivos abiertos</p>
            <p>Presiona Ctrl+N para crear un nuevo archivo</p>
          </li>
        ) : (
          files.map((file, index) => (
            <li
              key={index}
              role="treeitem"
              className={`file-item ${file.name === currentFile ? 'selected' : ''}`}
              onClick={() => onFileSelect(file)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onFileSelect(file);
                }
              }}
              tabIndex={0}
              aria-selected={file.name === currentFile}
              aria-label={`Archivo ${file.name}, ${file.language}`}
            >
              <span className="file-icon">
                {file.language === 'python' ? '🐍' : 
                 file.language === 'javascript' ? '📜' : '📄'}
              </span>
              <span className="file-name">{file.name}</span>
              {file.name === currentFile && (
                <span className="current-indicator" aria-hidden="true">
                  ●
                </span>
              )}
            </li>
          ))
        )}
      </ul>
      
      <div className="file-stats" aria-live="polite">
        {files.length} archivo{files.length !== 1 ? 's' : ''} abierto{files.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

export default FileExplorer;