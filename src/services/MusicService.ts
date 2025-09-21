/**
 * Servicio Musical para CodificaChile
 * Proporciona sonidos musicales y efectos de audio para mejorar la experiencia de programación
 */
class MusicService {
  private audioContext: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.3;
  private currentTheme: 'pentatonic' | 'mayor' | 'blues' | 'electronico' = 'pentatonic';
  
  // Escalas musicales para diferentes tipos de código
  private scales = {
    pentatonic: [261.63, 293.66, 329.63, 392.00, 440.00], // C, D, E, G, A
    mayor: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88], // C Major
    blues: [261.63, 311.13, 349.23, 369.99, 392.00, 466.16], // C Blues
    electronico: [130.81, 146.83, 164.81, 174.61, 196.00, 220.00, 246.94] // Lower octave
  };

  constructor() {
    this.initializeAudio();
  }

  private initializeAudio(): void {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.warn('Audio no soportado en este navegador');
      this.enabled = false;
    }
  }

  private playTone(frequency: number, duration: number = 200, type: OscillatorType = 'sine'): void {
    if (!this.enabled || !this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    oscillator.type = type;

    // Envelope para suavizar el sonido
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(this.volume, this.audioContext.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration / 1000);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration / 1000);
  }

  private playChord(frequencies: number[], duration: number = 300): void {
    frequencies.forEach(freq => {
      this.playTone(freq, duration, 'sine');
    });
  }

  private playArpeggio(frequencies: number[], noteLength: number = 100): void {
    frequencies.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, noteLength, 'triangle');
      }, index * noteLength);
    });
  }

  // Sonidos para eventos de código
  public playFileOpen(): void {
    const scale = this.scales[this.currentTheme];
    this.playArpeggio([scale[0], scale[2], scale[4]], 150);
  }

  public playFileSave(): void {
    const scale = this.scales[this.currentTheme];
    this.playChord([scale[0], scale[2], scale[4]], 400);
  }

  public playNewFile(): void {
    const scale = this.scales[this.currentTheme];
    this.playArpeggio([scale[4], scale[2], scale[0]], 120);
  }

  public playError(): void {
    // Sonido disonante para errores
    this.playTone(185, 200, 'sawtooth');
    setTimeout(() => this.playTone(165, 300, 'sawtooth'), 100);
  }

  public playSuccess(): void {
    const scale = this.scales[this.currentTheme];
    this.playArpeggio([scale[0], scale[2], scale[4], scale[6] || scale[4] * 1.5], 100);
  }

  public playLineNavigation(lineNumber: number): void {
    const scale = this.scales[this.currentTheme];
    const noteIndex = (lineNumber - 1) % scale.length;
    this.playTone(scale[noteIndex], 80, 'triangle');
  }

  public playIndentation(level: number): void {
    const scale = this.scales[this.currentTheme];
    const baseFreq = scale[0];
    const freq = baseFreq * Math.pow(1.2, Math.min(level, 4));
    this.playTone(freq, 60, 'square');
  }

  public playFunctionFound(functionName: string): void {
    // Melodía ascendente para funciones
    const scale = this.scales[this.currentTheme];
    const melody = [scale[0], scale[1], scale[2], scale[4]];
    this.playArpeggio(melody, 80);
  }

  public playAutoComplete(): void {
    const scale = this.scales[this.currentTheme];
    this.playTone(scale[2], 100, 'sine');
    setTimeout(() => this.playTone(scale[4], 100, 'sine'), 50);
  }

  public playTerminalCommand(): void {
    this.playTone(440, 50, 'square');
  }

  public playTerminalOutput(): void {
    const scale = this.scales[this.currentTheme];
    this.playTone(scale[1], 80, 'triangle');
  }

  public playKeyPress(): void {
    if (Math.random() > 0.7) { // Solo ocasionalmente para no saturar
      this.playTone(800 + Math.random() * 200, 30, 'sine');
    }
  }

  public playStartup(): void {
    // Melodía de bienvenida
    const scale = this.scales[this.currentTheme];
    const welcomeMelody = [scale[0], scale[2], scale[4], scale[0] * 2];
    
    welcomeMelody.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 300, 'sine');
      }, index * 200);
    });

    // Acorde final
    setTimeout(() => {
      this.playChord([scale[0], scale[2], scale[4]], 800);
    }, welcomeMelody.length * 200);
  }

  public playCodeStructure(structureType: 'function' | 'class' | 'if' | 'loop' | 'comment'): void {
    const scale = this.scales[this.currentTheme];
    
    switch (structureType) {
      case 'function':
        this.playArpeggio([scale[0], scale[2], scale[4]], 60);
        break;
      case 'class':
        this.playChord([scale[0], scale[2], scale[4]], 200);
        break;
      case 'if':
        this.playTone(scale[1], 100, 'triangle');
        setTimeout(() => this.playTone(scale[3] || scale[2], 100, 'triangle'), 80);
        break;
      case 'loop':
        // Sonido repetitivo para loops
        for (let i = 0; i < 3; i++) {
          setTimeout(() => this.playTone(scale[2], 50, 'square'), i * 60);
        }
        break;
      case 'comment':
        this.playTone(scale[4] * 0.5, 150, 'sine'); // Tono más suave
        break;
    }
  }

  public playRhythm(beats: number = 4): void {
    // Ritmo de fondo para mantener concentración
    const beatInterval = 600; // BPM aproximado de 100
    
    for (let i = 0; i < beats; i++) {
      setTimeout(() => {
        if (i % 4 === 0) {
          this.playTone(100, 50, 'square'); // Beat fuerte
        } else {
          this.playTone(150, 30, 'triangle'); // Beat suave
        }
      }, i * beatInterval);
    }
  }

  public playAmbientDrone(): void {
    // Drone ambiental para concentración
    if (!this.enabled || !this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    const filter = this.audioContext.createBiquadFilter();

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(55, this.audioContext.currentTime); // A1
    oscillator.type = 'sine';
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, this.audioContext.currentTime);

    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.05, this.audioContext.currentTime + 2);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 10);
  }

  // Configuración
  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public setTheme(theme: 'pentatonic' | 'mayor' | 'blues' | 'electronico'): void {
    this.currentTheme = theme;
  }

  public getCurrentTheme(): string {
    return this.currentTheme;
  }

  public getAvailableThemes(): string[] {
    return Object.keys(this.scales);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  // Método para crear música procedimental basada en el código
  public playCodeAsMusic(code: string): void {
    const lines = code.split('\n');
    const scale = this.scales[this.currentTheme];
    
    lines.forEach((line, index) => {
      if (line.trim()) {
        const lineLength = line.trim().length;
        const indentLevel = line.length - line.replace(/^\s+/, '').length;
        const noteIndex = (lineLength + indentLevel) % scale.length;
        const frequency = scale[noteIndex];
        
        setTimeout(() => {
          this.playTone(frequency, 100 + indentLevel * 20, 'sine');
        }, index * 200);
      }
    });
  }

  // Efectos especiales
  public playGlitch(): void {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        const freq = 200 + Math.random() * 400;
        this.playTone(freq, 30, 'sawtooth');
      }, i * 20);
    }
  }

  public playWhisper(): void {
    // Sonido muy suave para comentarios o sugerencias
    this.playTone(1000 + Math.random() * 500, 200, 'sine');
  }

  // Métodos adicionales para integración con reconocimiento de voz
  public setScale(scaleType: string): void {
    const validScales = ['pentatonic', 'mayor', 'blues', 'electronico'];
    if (validScales.includes(scaleType)) {
      this.currentTheme = scaleType as 'pentatonic' | 'mayor' | 'blues' | 'electronico';
    }
  }

  public playNoteSequence(notes: string[]): void {
    // Conversión simple de notas como 'C4', 'E4', 'G4' a frecuencias
    const noteFrequencies: { [key: string]: number } = {
      'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23,
      'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
      'C5': 523.25, 'D5': 587.33, 'E5': 659.25
    };

    const frequencies = notes.map(note => noteFrequencies[note] || 440);
    this.playArpeggio(frequencies, 120);
  }

  public getCurrentScale(): number[] {
    return this.scales[this.currentTheme];
  }

  public getAllScales(): string[] {
    return Object.keys(this.scales);
  }
}

export default MusicService;