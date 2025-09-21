import React from 'react';

interface KeyboardShortcutsProps {
  onClose: () => void;
}

const KeyboardShortcuts: React.FC<KeyboardShortcutsProps> = ({ onClose }) => {
  const shortcuts = [
    {
      category: 'Navegación',
      items: [
        { key: 'Ctrl/Cmd + N', description: 'Nuevo archivo' },
        { key: 'Ctrl/Cmd + O', description: 'Abrir archivo' },
        { key: 'Ctrl/Cmd + S', description: 'Guardar archivo' },
        { key: 'Ctrl/Cmd + G', description: 'Ir a línea' },
        { key: 'Ctrl/Cmd + Shift + F', description: 'Buscar funciones' },
        { key: 'F8', description: 'Siguiente error' }
      ]
    },
    {
      category: 'Edición',
      items: [
        { key: 'Ctrl/Cmd + /', description: 'Comentar/descomentar línea' },
        { key: 'Ctrl/Cmd + D', description: 'Duplicar línea' },
        { key: 'Tab', description: 'Indentar selección' },
        { key: 'Shift + Tab', description: 'Desindentar selección' },
        { key: 'Enter', description: 'Nueva línea con auto-indentación' }
      ]
    },
    {
      category: 'Accesibilidad',
      items: [
        { key: 'Ctrl/Cmd + Shift + R', description: 'Activar/desactivar síntesis de voz' },
        { key: 'Ctrl/Cmd + L', description: 'Leer línea actual' },
        { key: 'Alt + ?', description: 'Mostrar esta ayuda' },
        { key: 'Escape', description: 'Cancelar síntesis de voz' },
        { key: '↑/↓', description: 'Navegar y escuchar líneas' }
      ]
    },
    {
      category: 'Terminal',
      items: [
        { key: '↑/↓', description: 'Historial de comandos' },
        { key: 'Tab', description: 'Autocompletar comando' },
        { key: 'Ctrl + C', description: 'Cancelar comando' }
      ]
    }
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content shortcuts-modal" onClick={e => e.stopPropagation()}>
        <header>
          <h2>Atajos de Teclado - CodificaChile</h2>
          <button 
            onClick={onClose}
            aria-label="Cerrar ayuda"
            className="close-button"
          >
            ✕
          </button>
        </header>

        <div className="shortcuts-content">
          {shortcuts.map((category, categoryIndex) => (
            <section key={categoryIndex} className="shortcut-category">
              <h3>{category.category}</h3>
              <dl className="shortcut-list">
                {category.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="shortcut-item">
                    <dt className="shortcut-key">
                      <kbd>{item.key}</kbd>
                    </dt>
                    <dd className="shortcut-description">
                      {item.description}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <footer className="shortcuts-footer">
          <p>
            <strong>Consejo:</strong> Use las flechas arriba y abajo para navegar por el código 
            y escuchar cada línea. La aplicación anunciará la estructura y errores automáticamente.
          </p>
          <button onClick={onClose} className="close-footer-button">
            Cerrar (Escape)
          </button>
        </footer>
      </div>
    </div>
  );
};

export default KeyboardShortcuts;