/**
 * Servicio de síntesis de voz musical para CodificaChile
 * Proporciona funcionalidades de texto a voz optimizadas para programación con elementos musicales
 */
class VoiceService {
  private enabled: boolean = true;
  private voice: SpeechSynthesisVoice | null = null;
  private rate: number = 1.0;
  private pitch: number = 1.0;
  private volume: number = 1.0;
  private musicalMode: boolean = true;
  
  // Sistema anti-repetición
  private recentMessages: string[] = [];
  private readonly maxRecentMessages = 5;
  private lastSpeechTime = 0;
  private readonly minSpeechInterval = 1000; // 1 segundo mínimo entre anuncios
  private currentlyPlaying = false;

  constructor() {
    this.initializeVoice();
  }

  private initializeVoice(): void {
    if (!('speechSynthesis' in window)) {
      console.warn('Síntesis de voz no soportada en este navegador');
      this.enabled = false;
      return;
    }

    // Esperar a que las voces estén disponibles
    const setVoice = () => {
      const voices = speechSynthesis.getVoices();
      
      // Priorizar voces en español chileno, luego español general
      const preferredVoices = [
        voices.find(v => v.lang === 'es-CL'),
        voices.find(v => v.lang === 'es-AR'), // Español argentino como alternativa
        voices.find(v => v.lang.startsWith('es')),
        voices.find(v => v.default)
      ].filter(Boolean);

      if (preferredVoices.length > 0) {
        this.voice = preferredVoices[0] as SpeechSynthesisVoice;
        console.log('Voz configurada:', this.voice.name, this.voice.lang);
      }
    };

    if (speechSynthesis.getVoices().length > 0) {
      setVoice();
    } else {
      speechSynthesis.addEventListener('voiceschanged', setVoice);
    }
  }

  /**
   * Filtra el texto para evitar repeticiones innecesarias
   */
  private filterRepeatedText(text: string): string {
    // Normalizar el texto
    const normalizedText = text.toLowerCase().trim();
    
    // Si el mensaje es exactamente igual a uno de los recientes, ignorarlo
    if (this.recentMessages.includes(normalizedText)) {
      console.log('🔇 Mensaje repetido ignorado:', text);
      return '';
    }
    
    // Remover palabras repetidas consecutivas
    const words = text.split(' ');
    const filteredWords: string[] = [];
    let lastWord = '';
    
    for (const word of words) {
      const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
      if (cleanWord !== lastWord || filteredWords.length === 0) {
        filteredWords.push(word);
        lastWord = cleanWord;
      }
    }
    
    return filteredWords.join(' ');
  }

  /**
   * Verifica si es seguro hablar (evita sobreposición)
   */
  private canSpeak(): boolean {
    const now = Date.now();
    
    // Verificar intervalo mínimo
    if (now - this.lastSpeechTime < this.minSpeechInterval) {
      console.log('🔇 Mensaje ignorado: muy pronto desde el último');
      return false;
    }
    
    // Verificar si hay síntesis en curso
    if (this.currentlyPlaying || speechSynthesis.speaking) {
      console.log('🔇 Mensaje ignorado: síntesis en curso');
      return false;
    }
    
    return true;
  }

  /**
   * Actualiza el cache de mensajes recientes
   */
  private updateRecentMessages(text: string): void {
    const normalizedText = text.toLowerCase().trim();
    
    // Agregar al inicio del array
    this.recentMessages.unshift(normalizedText);
    
    // Mantener solo los últimos N mensajes
    if (this.recentMessages.length > this.maxRecentMessages) {
      this.recentMessages = this.recentMessages.slice(0, this.maxRecentMessages);
    }
  }

  public speak(text: string, priority: 'low' | 'normal' | 'high' = 'normal'): void {
    if (!this.enabled || !text.trim()) return;

    // Verificar si se puede hablar (evitar sobreposición)
    if (priority !== 'high' && !this.canSpeak()) {
      return;
    }

    // Filtrar repeticiones
    const filteredText = this.filterRepeatedText(text);
    if (!filteredText.trim()) {
      return; // Texto filtrado como repetición
    }

    // Cancelar si es alta prioridad
    if (priority === 'high') {
      speechSynthesis.cancel();
      this.currentlyPlaying = false;
    }

    // Actualizar cache de mensajes
    this.updateRecentMessages(filteredText);
    this.lastSpeechTime = Date.now();
    this.currentlyPlaying = true;

    const utterance = new SpeechSynthesisUtterance(this.processTextForCode(filteredText));
    
    if (this.voice) {
      utterance.voice = this.voice;
    }
    
    // Agregar variación musical al pitch según el contexto
    if (this.musicalMode) {
      utterance.pitch = this.pitch + this.getMusicalPitchVariation(filteredText);
    } else {
      utterance.pitch = this.pitch;
    }
    
    utterance.rate = this.rate;
    utterance.volume = this.volume;
    utterance.lang = 'es-CL';

    // Manejar eventos
    utterance.onstart = () => {
      console.log('🗣️ Iniciando síntesis:', filteredText.substring(0, 50));
    };

    utterance.onend = () => {
      console.log('✅ Síntesis completada');
      this.currentlyPlaying = false;
    };

    utterance.onerror = (event) => {
      console.error('❌ Error en síntesis de voz:', event.error);
      this.currentlyPlaying = false;
    };

    speechSynthesis.speak(utterance);
  }

  private getMusicalPitchVariation(text: string): number {
    // Variar el pitch según el tipo de contenido para hacerlo más musical
    if (text.includes('función') || text.includes('def ')) return 0.2;
    if (text.includes('clase') || text.includes('class ')) return 0.3;
    if (text.includes('error') || text.includes('Error')) return -0.3;
    if (text.includes('éxito') || text.includes('completado')) return 0.4;
    if (text.includes('comentario') || text.includes('#')) return -0.1;
    if (text.includes('línea')) {
      // Pitch musical basado en el número de línea
      const lineMatch = text.match(/línea (\d+)/);
      if (lineMatch) {
        const lineNumber = parseInt(lineMatch[1]);
        const musicalNote = (lineNumber % 7) * 0.05; // Escala de 7 notas
        return musicalNote - 0.15; // Centrado en 0
      }
    }
    return 0;
  }

  public speakMusically(text: string, melody: 'ascendente' | 'descendente' | 'onda' = 'onda'): void {
    if (!this.enabled || !text.trim()) return;

    const words = text.split(' ');
    const basePitch = this.pitch;
    
    words.forEach((word, index) => {
      setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(word);
        
        if (this.voice) {
          utterance.voice = this.voice;
        }
        
        // Aplicar melodía
        let pitchVariation = 0;
        const progress = index / (words.length - 1);
        
        switch (melody) {
          case 'ascendente':
            pitchVariation = progress * 0.5;
            break;
          case 'descendente':
            pitchVariation = (1 - progress) * 0.5;
            break;
          case 'onda':
            pitchVariation = Math.sin(progress * Math.PI * 2) * 0.3;
            break;
        }
        
        utterance.pitch = Math.min(2, Math.max(0, basePitch + pitchVariation));
        utterance.rate = this.rate;
        utterance.volume = this.volume;
        utterance.lang = 'es-CL';
        
        speechSynthesis.speak(utterance);
      }, index * 300); // Pausa entre palabras
    });
  }

  public speakCode(code: string, language: string = 'python'): void {
    if (!this.enabled) return;

    const processedCode = this.processCodeForSpeech(code, language);
    this.speak(processedCode, 'normal');
  }

  public speakLine(lineNumber: number, content: string, indent: number = 0): void {
    if (!this.enabled) return;

    const indentText = indent > 0 ? `con ${indent} espacios de indentación, ` : '';
    const message = `Línea ${lineNumber}, ${indentText}${this.processTextForCode(content)}`;
    this.speak(message, 'high');
  }

  public speakError(error: string, lineNumber?: number): void {
    if (!this.enabled) return;

    const lineText = lineNumber ? ` en línea ${lineNumber}` : '';
    const message = `Error${lineText}: ${error}`;
    this.speak(message, 'high');
  }

  public speakFunction(functionName: string, parameters: string[] = []): void {
    if (!this.enabled) return;

    const paramText = parameters.length > 0 
      ? ` con parámetros ${parameters.join(', ')}` 
      : ' sin parámetros';
    
    const message = `Función ${functionName}${paramText}`;
    this.speak(message, 'normal');
  }

  private processTextForCode(text: string): string {
    // Reemplazar símbolos comunes de programación con palabras
    let processed = text
      .replace(/\{/g, ' llave abierta ')
      .replace(/\}/g, ' llave cerrada ')
      .replace(/\[/g, ' corchete abierto ')
      .replace(/\]/g, ' corchete cerrado ')
      .replace(/\(/g, ' paréntesis abierto ')
      .replace(/\)/g, ' paréntesis cerrado ')
      .replace(/;/g, ' punto y coma ')
      .replace(/:/g, ' dos puntos ')
      .replace(/\./g, ' punto ')
      .replace(/,/g, ' coma ')
      .replace(/=/g, ' igual ')
      .replace(/\+/g, ' más ')
      .replace(/-/g, ' menos ')
      .replace(/\*/g, ' por ')
      .replace(/\//g, ' dividido ')
      .replace(/%/g, ' módulo ')
      .replace(/</g, ' menor que ')
      .replace(/>/g, ' mayor que ')
      .replace(/!/g, ' no ')
      .replace(/&/g, ' y ')
      .replace(/\|/g, ' o ')
      .replace(/#/g, ' comentario ')
      .replace(/_/g, ' guión bajo ');

    // Limpiar espacios múltiples
    return processed.replace(/\s+/g, ' ').trim();
  }

  private processCodeForSpeech(code: string, language: string): string {
    const lines = code.split('\n');
    const processedLines: string[] = [];

    lines.forEach((line, index) => {
      if (line.trim() === '') {
        processedLines.push('línea vacía');
        return;
      }

      const indent = line.length - line.replace(/^\s+/, '').length;
      const indentText = indent > 0 ? `indentado ${indent} espacios, ` : '';
      
      let processedLine = this.processTextForCode(line.trim());

      // Identificar patrones específicos del lenguaje
      if (language === 'python') {
        processedLine = this.processPythonSpecifics(processedLine);
      } else if (language === 'javascript') {
        processedLine = this.processJavaScriptSpecifics(processedLine);
      }

      processedLines.push(`línea ${index + 1}, ${indentText}${processedLine}`);
    });

    return processedLines.join('. ');
  }

  private processPythonSpecifics(line: string): string {
    return line
      .replace(/def\s+/g, 'definir función ')
      .replace(/class\s+/g, 'definir clase ')
      .replace(/if\s+/g, 'si ')
      .replace(/elif\s+/g, 'sino si ')
      .replace(/else\s*/g, 'sino ')
      .replace(/for\s+/g, 'para ')
      .replace(/while\s+/g, 'mientras ')
      .replace(/import\s+/g, 'importar ')
      .replace(/from\s+/g, 'desde ')
      .replace(/return\s+/g, 'retornar ')
      .replace(/print\s*/g, 'imprimir ')
      .replace(/True/g, 'verdadero')
      .replace(/False/g, 'falso')
      .replace(/None/g, 'ninguno');
  }

  private processJavaScriptSpecifics(line: string): string {
    return line
      .replace(/function\s+/g, 'función ')
      .replace(/const\s+/g, 'constante ')
      .replace(/let\s+/g, 'variable ')
      .replace(/var\s+/g, 'variable ')
      .replace(/if\s+/g, 'si ')
      .replace(/else\s+/g, 'sino ')
      .replace(/for\s+/g, 'para ')
      .replace(/while\s+/g, 'mientras ')
      .replace(/return\s+/g, 'retornar ')
      .replace(/console\.log/g, 'consola punto log')
      .replace(/true/g, 'verdadero')
      .replace(/false/g, 'falso')
      .replace(/null/g, 'nulo')
      .replace(/undefined/g, 'indefinido');
  }

  /**
   * Limpia el cache de mensajes recientes
   */
  public clearRecentMessages(): void {
    this.recentMessages = [];
    console.log('🧹 Cache de mensajes de voz limpiado');
  }

  /**
   * Fuerza el stop de cualquier síntesis en curso
   */
  public stopSpeaking(): void {
    speechSynthesis.cancel();
    this.currentlyPlaying = false;
    console.log('🛑 Síntesis de voz detenida');
  }

  /**
   * Permite override del filtro anti-repetición para mensajes importantes
   */
  public speakForced(text: string): void {
    if (!this.enabled || !text.trim()) return;
    
    this.stopSpeaking();
    
    const utterance = new SpeechSynthesisUtterance(this.processTextForCode(text));
    
    if (this.voice) {
      utterance.voice = this.voice;
    }
    
    utterance.pitch = this.pitch;
    utterance.rate = this.rate;
    utterance.volume = this.volume;
    utterance.lang = 'es-CL';

    utterance.onend = () => {
      this.currentlyPlaying = false;
    };

    utterance.onerror = () => {
      this.currentlyPlaying = false;
    };

    this.currentlyPlaying = true;
    speechSynthesis.speak(utterance);
    
    // NO actualizar el cache para mensajes forzados
    console.log('🔊 Mensaje forzado:', text.substring(0, 50));
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      speechSynthesis.cancel();
    }
  }

  public setRate(rate: number): void {
    this.rate = Math.max(0.1, Math.min(10, rate));
  }

  public setPitch(pitch: number): void {
    this.pitch = Math.max(0, Math.min(2, pitch));
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public stop(): void {
    speechSynthesis.cancel();
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    return speechSynthesis.getVoices().filter(voice => 
      voice.lang.startsWith('es')
    );
  }

  public setVoice(voice: SpeechSynthesisVoice): void {
    this.voice = voice;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMusicalMode(enabled: boolean): void {
    this.musicalMode = enabled;
  }

  public isMusicalMode(): boolean {
    return this.musicalMode;
  }

  public speakWithRhythm(text: string, tempo: 'lento' | 'normal' | 'rapido' = 'normal'): void {
    if (!this.enabled || !text.trim()) return;

    const tempoRates = {
      lento: 0.7,
      normal: 1.0,
      rapido: 1.4
    };

    const utterance = new SpeechSynthesisUtterance(this.processTextForCode(text));
    
    if (this.voice) {
      utterance.voice = this.voice;
    }
    
    utterance.rate = this.rate * tempoRates[tempo];
    utterance.pitch = this.pitch;
    utterance.volume = this.volume;
    utterance.lang = 'es-CL';

    // Agregar pausas rítmicas
    const words = text.split(' ');
    const rhythmPattern = [100, 150, 100, 200]; // Patrón rítmico básico
    
    words.forEach((word, index) => {
      setTimeout(() => {
        const wordUtterance = new SpeechSynthesisUtterance(word);
        wordUtterance.voice = this.voice;
        wordUtterance.rate = utterance.rate;
        wordUtterance.pitch = utterance.pitch;
        wordUtterance.volume = utterance.volume;
        wordUtterance.lang = 'es-CL';
        
        speechSynthesis.speak(wordUtterance);
      }, index * rhythmPattern[index % rhythmPattern.length]);
    });
  }

  public announceCodeStructureMusically(structureType: string, name: string): void {
    const announcements = {
      'function': 'Nueva función detectada',
      'class': 'Nueva clase encontrada',
      'if': 'Condición if',
      'for': 'Bucle for iniciado',
      'while': 'Bucle while iniciado',
      'comment': 'Comentario encontrado'
    };

    const melodies = {
      'function': 'ascendente',
      'class': 'onda',
      'if': 'descendente',
      'for': 'onda',
      'while': 'onda',
      'comment': 'descendente'
    } as const;

    const announcement = announcements[structureType as keyof typeof announcements] || 'Estructura detectada';
    const melody = melodies[structureType as keyof typeof melodies] || 'onda';
    
    this.speakMusically(`${announcement}: ${name}`, melody);
  }

  public playWelcomeSong(): void {
    const welcomeText = "Bienvenido a CodificaChile, tu editor musical de código";
    this.speakMusically(welcomeText, 'ascendente');
  }

  public getSettings() {
    return {
      enabled: this.enabled,
      rate: this.rate,
      pitch: this.pitch,
      volume: this.volume,
      voice: this.voice?.name || 'Default',
      musicalMode: this.musicalMode
    };
  }
}

export default VoiceService;