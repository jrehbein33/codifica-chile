// Declaraciones de tipos para Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onstart: ((event: Event) => void) | null;
  onend: ((event: Event) => void) | null;
  onerror: ((event: any) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
}

export interface VoiceCommand {
  pattern: RegExp;
  action: string;
  description: string;
  codeTemplate?: string;
}

export interface SpeechRecognitionConfig {
  language: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
}

export class SpeechRecognitionService {
  private recognition: SpeechRecognition | null = null;
  private isListening = false;
  private isSupported = false;
  private currentLanguage = 'es-CL';
  private onResultCallback?: (text: string, confidence: number) => void;
  private onCommandCallback?: (command: string, params: any) => void;
  private onStateChangeCallback?: (isListening: boolean) => void;
  private voiceCommands: VoiceCommand[] = [];
  
  // Control de micrófono continuo
  private shouldKeepListening = false;
  private restartTimeout: NodeJS.Timeout | null = null;
  private consecutiveErrors = 0;
  private readonly maxConsecutiveErrors = 3;

  constructor() {
    this.initializeRecognition();
    this.setupVoiceCommands();
  }

  private initializeRecognition() {
    console.log('🎤 Inicializando servicio de reconocimiento de voz...');
    
    // Verificar soporte del navegador
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error('❌ SpeechRecognition no está soportado en este navegador');
      console.log('💡 Navegadores compatibles: Chrome, Edge, Safari (con prefijo webkit)');
      this.isSupported = false;
      return;
    }

    console.log('✅ SpeechRecognition soportado');
    this.isSupported = true;
    this.recognition = new SpeechRecognition();
    
    if (!this.recognition) {
      console.error('❌ No se pudo crear instancia de SpeechRecognition');
      return;
    }
    
    console.log('✅ Instancia de SpeechRecognition creada');
    
    // Configuración
    this.recognition.lang = this.currentLanguage;
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 3;

    console.log(`🗣️ Configurado para idioma: ${this.currentLanguage}`);

    // Event listeners
    this.recognition.onstart = () => {
      this.isListening = true;
      this.consecutiveErrors = 0; // Resetear contador de errores en inicio exitoso
      this.onStateChangeCallback?.(true);
      console.log('🟢 Reconocimiento de voz iniciado');
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.onStateChangeCallback?.(false);
      console.log('🔴 Reconocimiento de voz terminado');
      
      // Reiniciar automáticamente si debe mantener escuchando
      if (this.shouldKeepListening && this.consecutiveErrors < this.maxConsecutiveErrors) {
        console.log('🔄 Reiniciando reconocimiento automáticamente...');
        this.restartTimeout = setTimeout(() => {
          this.startListening();
        }, 1000); // Esperar 1 segundo antes de reiniciar
      }
    };

    this.recognition.onerror = (event: any) => {
      console.error('❌ Error en reconocimiento de voz:', event.error);
      
      // Incrementar contador de errores consecutivos
      this.consecutiveErrors++;
      
      // Información detallada del error
      switch(event.error) {
        case 'not-allowed':
          console.error('🚫 Permisos de micrófono denegados. Por favor, permite el acceso al micrófono.');
          this.shouldKeepListening = false; // No reintentar si no hay permisos
          break;
        case 'no-speech':
          console.warn('🔇 No se detectó habla. Continuando escucha...');
          // No reintentar inmediatamente para evitar bucle
          break;
        case 'audio-capture':
          console.error('🎙️ No se pudo capturar audio. Verifica que el micrófono esté conectado.');
          break;
        case 'network':
          console.error('🌐 Error de red. Verifica tu conexión a internet.');
          break;
        default:
          console.error(`❓ Error desconocido: ${event.error}`);
      }
      
      this.isListening = false;
      this.onStateChangeCallback?.(false);
      
      // Reiniciar si es un error recuperable y no hemos superado el máximo
      if (this.shouldKeepListening && 
          this.consecutiveErrors < this.maxConsecutiveErrors &&
          event.error !== 'not-allowed' &&
          event.error !== 'no-speech') {
        
        console.log(`🔄 Reintentando en 2 segundos... (error ${this.consecutiveErrors}/${this.maxConsecutiveErrors})`);
        this.restartTimeout = setTimeout(() => {
          this.startListening();
        }, 2000);
      } else if (this.consecutiveErrors >= this.maxConsecutiveErrors) {
        console.error('❌ Demasiados errores consecutivos. Deteniendo reconocimiento automático.');
        this.shouldKeepListening = false;
      }
    };

    this.recognition.onresult = (event: SpeechRecognitionEvent) => {
      console.log('🎯 Resultado de reconocimiento recibido');
      console.log('📊 Número de resultados:', event.results.length);
      
      // Log de todos los resultados
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        console.log(`📝 Resultado ${i}: "${result[0].transcript}" (confianza: ${result[0].confidence.toFixed(2)})`);
      }
      
      this.handleSpeechResult(event);
    };
    
    console.log('✅ Event listeners configurados correctamente');
  }

  private setupVoiceCommands() {
    this.voiceCommands = [
      // Comandos de navegación
      {
        pattern: /(?:nuevo|crear)\s+archivo/i,
        action: 'new-file',
        description: 'Crear nuevo archivo'
      },
      {
        pattern: /(?:abrir|cargar)\s+archivo/i,
        action: 'open-file',
        description: 'Abrir archivo'
      },
      {
        pattern: /(?:guardar|salvar)\s+archivo/i,
        action: 'save-file',
        description: 'Guardar archivo'
      },

      // Comandos de código Python
      {
        pattern: /(?:función|def)\s+(\w+)/i,
        action: 'create-function',
        description: 'Crear función',
        codeTemplate: 'def {name}():\n    pass\n'
      },
      {
        pattern: /(?:clase|class)\s+(\w+)/i,
        action: 'create-class',
        description: 'Crear clase',
        codeTemplate: 'class {name}:\n    def __init__(self):\n        pass\n'
      },
      {
        pattern: /(?:imprimir|print)\s+(.+)/i,
        action: 'print-statement',
        description: 'Crear declaración print',
        codeTemplate: 'print("{text}")\n'
      },
      {
        pattern: /(?:variable|var)\s+(\w+)\s+(?:igual|equals)\s+(.+)/i,
        action: 'create-variable',
        description: 'Crear variable',
        codeTemplate: '{name} = {value}\n'
      },
      {
        pattern: /(?:si|if)\s+(.+)/i,
        action: 'if-statement',
        description: 'Crear condicional if',
        codeTemplate: 'if {condition}:\n    \n'
      },
      {
        pattern: /(?:para|for)\s+(\w+)\s+(?:en|in)\s+(.+)/i,
        action: 'for-loop',
        description: 'Crear bucle for',
        codeTemplate: 'for {variable} in {iterable}:\n    \n'
      },
      {
        pattern: /(?:mientras|while)\s+(.+)/i,
        action: 'while-loop',
        description: 'Crear bucle while',
        codeTemplate: 'while {condition}:\n    \n'
      },

      // Comandos de JavaScript
      {
        pattern: /(?:función|function)\s+(\w+)/i,
        action: 'js-function',
        description: 'Crear función JavaScript',
        codeTemplate: 'function {name}() {\n    \n}\n'
      },
      {
        pattern: /(?:const|constante)\s+(\w+)\s+(?:igual|equals)\s+(.+)/i,
        action: 'js-const',
        description: 'Crear constante JavaScript',
        codeTemplate: 'const {name} = {value};\n'
      },
      {
        pattern: /(?:let|variable)\s+(\w+)\s+(?:igual|equals)\s+(.+)/i,
        action: 'js-let',
        description: 'Crear variable JavaScript',
        codeTemplate: 'let {name} = {value};\n'
      },

      // Comandos de navegación en editor
      {
        pattern: /(?:ir\s+a|goto)\s+(?:línea|line)\s+(\d+)/i,
        action: 'goto-line',
        description: 'Ir a línea específica'
      },
      {
        pattern: /(?:buscar|find)\s+(.+)/i,
        action: 'search',
        description: 'Buscar texto'
      },
      {
        pattern: /(?:comentar|comment)\s+(?:línea|line)/i,
        action: 'comment-line',
        description: 'Comentar línea actual'
      },

      // Comandos musicales
      {
        pattern: /(?:cambiar|change)\s+(?:escala|scale)\s+(\w+)/i,
        action: 'change-scale',
        description: 'Cambiar escala musical'
      },
      {
        pattern: /(?:activar|enable)\s+(?:música|music)/i,
        action: 'enable-music',
        description: 'Activar modo musical'
      },
      {
        pattern: /(?:desactivar|disable)\s+(?:música|music)/i,
        action: 'disable-music',
        description: 'Desactivar modo musical'
      },

            // Comandos del Asistente IA - Simplificados y más permisivos
      {
        pattern: /(?:asistente|assistente)/i,
        action: 'ask-assistant',
        description: 'Hablar con el asistente'
      },
      {
        pattern: /(?:motivación|motivacion|motiva)/i,
        action: 'ask-motivation',
        description: 'Pedir motivación al asistente'
      },
      {
        pattern: /(?:chiste|joke|gracioso)/i,
        action: 'ask-joke',
        description: 'Pedir chiste al asistente'
      },
      {
        pattern: /(?:consejo|tip|ayuda)/i,
        action: 'ask-tip',
        description: 'Pedir consejo al asistente'
      },
      {
        pattern: /(?:analiza|analizar|revisar|código|codigo)/i,
        action: 'analyze-code',
        description: 'Pedir análisis de código al asistente'
      },
      {
        pattern: /(?:habla|hablame|conversacion|conversar)/i,
        action: 'start-conversation',
        description: 'Iniciar conversación con el asistente'
      }
    ];
  }

  private handleSpeechResult(event: SpeechRecognitionEvent) {
    const results = event.results;
    const lastResult = results[results.length - 1];
    
    if (lastResult.isFinal) {
      const transcript = lastResult[0].transcript.trim();
      const confidence = lastResult[0].confidence;
      
      console.log(`🎯 Texto reconocido: "${transcript}" (confianza: ${confidence.toFixed(2)})`);
      
      // Log adicional para debugging
      console.log('🔍 Buscando comandos de voz...');
      
      // Intentar ejecutar comando de voz
      const command = this.parseVoiceCommand(transcript);
      if (command) {
        console.log(`✅ Comando encontrado: ${command.action}`, command.params);
        this.onCommandCallback?.(command.action, command.params);
      } else {
        console.log('❌ No se encontró comando específico, tratando como texto normal');
        // Si no es un comando, tratar como texto/código normal
        this.onResultCallback?.(transcript, confidence);
      }
    }
  }

  private parseVoiceCommand(transcript: string): { action: string; params: any } | null {
    console.log(`🔍 Analizando transcript: "${transcript}"`);
    console.log(`📋 Número de comandos disponibles: ${this.voiceCommands.length}`);
    
    for (let i = 0; i < this.voiceCommands.length; i++) {
      const command = this.voiceCommands[i];
      console.log(`🔎 Probando comando ${i + 1}: ${command.description} con patrón: ${command.pattern}`);
      
      const match = transcript.match(command.pattern);
      if (match) {
        console.log(`🎯 ¡MATCH encontrado! Comando: ${command.action}`);
        console.log(`📝 Match completo:`, match);
        
        const params: any = {};
        
        // Extraer parámetros según el comando
        switch (command.action) {
          case 'create-function':
          case 'js-function':
            params.name = match[1];
            break;
          case 'create-class':
            params.name = match[1];
            break;
          case 'print-statement':
            params.text = match[1];
            break;
          case 'create-variable':
          case 'js-const':
          case 'js-let':
            params.name = match[1];
            params.value = match[2];
            break;
          case 'if-statement':
          case 'while-loop':
            params.condition = match[1];
            break;
          case 'for-loop':
            params.variable = match[1];
            params.iterable = match[2];
            break;
          case 'goto-line':
            params.line = parseInt(match[1]);
            break;
          case 'search':
            params.query = match[1];
            break;
          case 'change-scale':
            params.scale = match[1].toLowerCase();
            break;
          case 'ask-assistant':
            params.question = match[1];
            break;
        }
        
        params.template = command.codeTemplate;
        console.log(`📦 Parámetros extraídos:`, params);
        return { action: command.action, params };
      } else {
        console.log(`❌ No match para: ${command.description}`);
      }
    }
    
    console.log(`🚫 No se encontró ningún comando para: "${transcript}"`);
    return null;
  }

  public convertSpeechToCode(speech: string, language: 'python' | 'javascript' = 'python'): string {
    // Conversiones básicas de lenguaje natural a código
    let code = speech.toLowerCase();

    if (language === 'python') {
      // Conversiones para Python
      code = code
        .replace(/\bimprimir\b/g, 'print')
        .replace(/\bsi\b/g, 'if')
        .replace(/\bentonces\b/g, ':')
        .replace(/\bmientras\b/g, 'while')
        .replace(/\bpara\b/g, 'for')
        .replace(/\ben\b/g, 'in')
        .replace(/\bverdadero\b/g, 'True')
        .replace(/\bfalso\b/g, 'False')
        .replace(/\bnulo\b/g, 'None')
        .replace(/\by\b/g, 'and')
        .replace(/\bo\b/g, 'or')
        .replace(/\bno\b/g, 'not')
        .replace(/\bigual\s+a\b/g, '==')
        .replace(/\bdiferente\s+de\b/g, '!=')
        .replace(/\bmayor\s+que\b/g, '>')
        .replace(/\bmenor\s+que\b/g, '<')
        .replace(/\bmayor\s+o\s+igual\b/g, '>=')
        .replace(/\bmenor\s+o\s+igual\b/g, '<=');
    } else if (language === 'javascript') {
      // Conversiones para JavaScript
      code = code
        .replace(/\bconsola\s+log\b/g, 'console.log')
        .replace(/\bsi\b/g, 'if')
        .replace(/\bentonces\b/g, '')
        .replace(/\bmientras\b/g, 'while')
        .replace(/\bpara\b/g, 'for')
        .replace(/\bverdadero\b/g, 'true')
        .replace(/\bfalso\b/g, 'false')
        .replace(/\bnulo\b/g, 'null')
        .replace(/\by\b/g, '&&')
        .replace(/\bo\b/g, '||')
        .replace(/\bno\b/g, '!')
        .replace(/\bigual\s+a\b/g, '===')
        .replace(/\bdiferente\s+de\b/g, '!==');
    }

    return code;
  }

  public startListening() {
    console.log('🎤 Intentando iniciar reconocimiento de voz...');
    
    if (!this.isSupported || !this.recognition) {
      console.error('❌ Reconocimiento de voz no soportado o no inicializado');
      console.log('💡 Verifica que estés usando un navegador compatible (Chrome, Edge, Safari)');
      return false;
    }

    if (this.isListening) {
      console.warn('⚠️ Ya está escuchando');
      return false;
    }

    // Limpiar timeout anterior si existe
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }

    try {
      console.log('▶️ Iniciando reconocimiento...');
      this.recognition.start();
      this.shouldKeepListening = true; // Activar escucha continua
      console.log('✅ Comando de inicio enviado correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error al iniciar reconocimiento:', error);
      
      if (error instanceof Error) {
        if (error.name === 'InvalidStateError') {
          console.error('🔄 El reconocimiento ya está en proceso. Intentando detener y reiniciar...');
          this.recognition.stop();
          setTimeout(() => {
            try {
              this.recognition?.start();
            } catch (retryError) {
              console.error('❌ Error en reintento:', retryError);
            }
          }, 100);
        }
      }
      
      return false;
    }
  }

  public stopListening() {
    if (!this.recognition || !this.isListening) {
      return;
    }

    console.log('🛑 Deteniendo reconocimiento de voz...');
    this.shouldKeepListening = false; // Desactivar escucha continua
    
    // Limpiar timeout si existe
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }

    this.recognition.stop();
  }

  // Nuevo método para escucha continua
  public startContinuousListening(): boolean {
    console.log('🔄 Iniciando modo de escucha continua...');
    this.shouldKeepListening = true;
    this.consecutiveErrors = 0;
    return this.startListening();
  }

  // Método para detener escucha continua completamente
  public stopContinuousListening(): void {
    console.log('🛑 Deteniendo modo de escucha continua...');
    this.shouldKeepListening = false;
    this.stopListening();
  }

  public toggleListening(): boolean {
    if (this.isListening || this.shouldKeepListening) {
      this.stopContinuousListening();
      return false;
    } else {
      return this.startContinuousListening();
    }
  }

  public getSupportStatus(): boolean {
    return this.isSupported;
  }

  public isCurrentlyListening(): boolean {
    return this.isListening;
  }

  public isContinuousMode(): boolean {
    return this.shouldKeepListening;
  }

  public setLanguage(language: string) {
    this.currentLanguage = language;
    if (this.recognition) {
      this.recognition.lang = language;
    }
  }

  public onResult(callback: (text: string, confidence: number) => void) {
    this.onResultCallback = callback;
  }

  public onCommand(callback: (command: string, params: any) => void) {
    this.onCommandCallback = callback;
  }

  public onStateChange(callback: (isListening: boolean) => void) {
    this.onStateChangeCallback = callback;
  }

  public getAvailableCommands(): VoiceCommand[] {
    return this.voiceCommands.map(cmd => ({
      pattern: cmd.pattern,
      action: cmd.action,
      description: cmd.description
    }));
  }

  public addCustomCommand(command: VoiceCommand) {
    this.voiceCommands.push(command);
  }

  // Método para testing manual
  public testCommand(transcript: string) {
    console.log('🧪 MODO TEST - Simulando comando de voz');
    console.log(`📝 Input: "${transcript}"`);
    const command = this.parseVoiceCommand(transcript);
    if (command) {
      console.log('✅ Test exitoso:', command);
      this.onCommandCallback?.(command.action, command.params);
      return command;
    } else {
      console.log('❌ Test fallido: no se encontró comando');
      return null;
    }
  }

  // Método para listar todos los comandos disponibles
  public listCommands() {
    console.log('📋 Lista de comandos de voz disponibles:');
    this.voiceCommands.forEach((cmd, index) => {
      console.log(`${index + 1}. ${cmd.description} - Patrón: ${cmd.pattern}`);
    });
  }
}