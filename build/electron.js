const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');

let mainWindow;

function createWindow() {
  // Crear la ventana principal con configuraciones de accesibilidad
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
      // Habilitar accesibilidad
      accessibleTitle: 'CodificaChile - Editor Accesible',
      additionalArguments: ['--force-enable-accessibility']
    },
    // Configuraciones para mejor accesibilidad
    titleBarStyle: 'default',
    show: false, // No mostrar hasta que esté listo
    icon: path.join(__dirname, 'icon.png')
  });

  // Cargar la aplicación
  const startUrl = isDev 
    ? 'http://localhost:3000' 
    : `file://${path.join(__dirname, '../build/index.html')}`;
  
  mainWindow.loadURL(startUrl);

  // Mostrar cuando esté listo para evitar flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // Enfocar para lectores de pantalla
    mainWindow.focus();
  });

  // DevTools en desarrollo
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  // Configurar menú accesible
  createAccessibleMenu();

  // Habilitar accesibilidad
  app.setAccessibilitySupportEnabled(true);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createAccessibleMenu() {
  const template = [
    {
      label: 'Archivo',
      submenu: [
        {
          label: 'Nuevo',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.send('menu-new-file');
          }
        },
        {
          label: 'Abrir',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            mainWindow.webContents.send('menu-open-file');
          }
        },
        {
          label: 'Guardar',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            mainWindow.webContents.send('menu-save-file');
          }
        },
        { type: 'separator' },
        {
          label: 'Salir',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Deshacer' },
        { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' },
        { role: 'selectall', label: 'Seleccionar Todo' }
      ]
    },
    {
      label: 'Navegación',
      submenu: [
        {
          label: 'Ir a Función',
          accelerator: 'CmdOrCtrl+Shift+F',
          click: () => {
            mainWindow.webContents.send('navigate-to-function');
          }
        },
        {
          label: 'Ir a Línea',
          accelerator: 'CmdOrCtrl+G',
          click: () => {
            mainWindow.webContents.send('navigate-to-line');
          }
        },
        {
          label: 'Siguiente Error',
          accelerator: 'F8',
          click: () => {
            mainWindow.webContents.send('navigate-next-error');
          }
        }
      ]
    },
    {
      label: 'Accesibilidad',
      submenu: [
        {
          label: 'Activar/Desactivar Lectura',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            mainWindow.webContents.send('toggle-speech');
          }
        },
        {
          label: 'Leer Línea Actual',
          accelerator: 'CmdOrCtrl+L',
          click: () => {
            mainWindow.webContents.send('read-current-line');
          }
        },
        {
          label: 'Configuración de Voz',
          click: () => {
            mainWindow.webContents.send('open-voice-settings');
          }
        }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Atajos de Teclado',
          click: () => {
            mainWindow.webContents.send('show-shortcuts');
          }
        },
        {
          label: 'Acerca de CodificaChile',
          click: () => {
            mainWindow.webContents.send('show-about');
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// Evento cuando la aplicación está lista
app.whenReady().then(createWindow);

// Salir cuando todas las ventanas estén cerradas
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Activar aplicación en macOS
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handlers IPC para diálogos de archivos
const { dialog } = require('electron');
const fs = require('fs');

ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Archivos Python', extensions: ['py'] },
      { name: 'Archivos JavaScript', extensions: ['js', 'ts', 'tsx', 'jsx'] },
      { name: 'Archivos de código', extensions: ['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'cpp', 'c', 'h'] },
      { name: 'Todos los archivos', extensions: ['*'] }
    ]
  });
  return result;
});

ipcMain.handle('save-file-dialog', async (event, defaultName) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName,
    filters: [
      { name: 'Archivos Python', extensions: ['py'] },
      { name: 'Archivos JavaScript', extensions: ['js', 'ts'] },
      { name: 'Todos los archivos', extensions: ['*'] }
    ]
  });
  return result;
});

ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return content;
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('write-file', async (event, filePath, content) => {
  try {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  } catch (error) {
    throw error;
  }
});