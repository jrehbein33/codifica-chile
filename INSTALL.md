# Guía de Instalación Rápida - CodificaChile

## ⚡ Instalación Express (macOS)

### 1. Instalar Node.js con Homebrew
```bash
# Instalar Homebrew
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Instalar Node.js
brew install node
```

### 2. Configurar el Proyecto
```bash
# Navegar al directorio
cd /Users/jrehbein/Documents/app_amistosa

# Instalar dependencias
npm install
```

### 3. Ejecutar la Aplicación
```bash
# Modo web (navegador)
npm start

# O modo desktop (Electron) - en otra terminal
npm run electron-dev
```

## 🚨 Si Node.js no está instalado

### Opción 1: Descarga Directa
1. Ve a [nodejs.org](https://nodejs.org)
2. Descarga "LTS" (versión estable)
3. Ejecuta el instalador
4. Reinicia tu terminal

### Opción 2: Usando nvm (recomendado para desarrolladores)
```bash
# Instalar nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Reiniciar terminal y luego:
nvm install --lts
nvm use --lts
```

## ✅ Verificar Instalación
```bash
node --version    # Debería mostrar v18.x.x o superior
npm --version     # Debería mostrar 9.x.x o superior
```

## 🎯 Primer Uso

1. **Abrir la aplicación**: `npm start` o `npm run electron-dev`
2. **Crear archivo**: `Ctrl/Cmd + N`
3. **Activar voz**: `Ctrl/Cmd + Shift + R`
4. **Ver ayuda**: `Alt + ?`

## 📞 ¿Problemas?

- **Error "comando no encontrado"**: Node.js no está en el PATH, reinstalar
- **Error "módulo no encontrado"**: Ejecutar `npm install` nuevamente
- **Aplicación no carga**: Verificar que no haya otros procesos usando el puerto 3000

¡Listo para programar de forma accesible! 🚀