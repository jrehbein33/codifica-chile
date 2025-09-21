/**
 * 🤖 Servicio de Asistente de IA Conversacional
 * Un compañero virtual amigable y motivador para programadores
 */

import VoiceService from './VoiceService';

export interface AssistantMessage {
  id: string;
  text: string;
  type: 'advice' | 'motivation' | 'celebration' | 'question' | 'humor' | 'tip';
  emotion: 'happy' | 'excited' | 'thoughtful' | 'encouraging' | 'playful';
  timestamp: number;
  priority: 'low' | 'medium' | 'high';
}

export interface CodeAnalysis {
  complexity: number;
  suggestions: string[];
  positives: string[];
  issues: string[];
  encouragement: string;
}

export class AIAssistantService {
  private messages: AssistantMessage[] = [];
  private personality: string = 'amigable';
  private currentMood: 'happy' | 'excited' | 'thoughtful' | 'encouraging' | 'playful' = 'happy';
  private userName: string = 'Amigo/a';
  private sessionTime: number = 0;
  private codeLines: number = 0;
  private achievements: string[] = [];
  private voiceService: VoiceService | null = null;
  private isVoiceEnabled: boolean = false;
  
  // Cache para evitar repetir respuestas de IA
  private recentResponses: Map<string, number> = new Map(); // frase -> timestamp
  private responseCache: {
    motivational: string[];
    celebration: string[];
    humor: string[];
    tips: string[];
  } = {
    motivational: [],
    celebration: [],
    humor: [],
    tips: []
  };
  private readonly RESPONSE_COOLDOWN = 300000; // 5 minutos antes de repetir una respuesta

  // Frases motivacionales y de celebración
  private motivationalPhrases = [
    "¡Estás haciendo un trabajo increíble! 💪",
    "Cada línea de código te acerca más a tu objetivo 🎯",
    "Tu creatividad al programar es inspiradora 🌟",
    "¡Sigue así! Estás mejorando constantemente 📈",
    "Me encanta ver cómo resuelves los problemas 🧠",
    "¡Eres un/a programador/a fantástico/a! 🚀",
    "Tu código está tomando forma hermosamente 🎨",
    "¡Qué elegante solución! Me impresionas 👏",
  ];

  private celebrationPhrases = [
    "¡EXCELENTE! ¡Eso funcionó perfecto! 🎉",
    "¡GENIAL! ¡Nailed it! 🔥",
    "¡INCREÍBLE! ¡Eres un crack! ⭐",
    "¡FANTÁSTICO! ¡Así se hace! 🎊",
    "¡BRILLANTE! ¡Me encanta ese código! 💎",
    "¡PERFECTO! ¡Estoy orgulloso/a de ti! 🏆",
    "¡AMAZING! ¡Superaste mis expectativas! 🌟",
    "¡ESPECTACULAR! ¡Eres imparable! 🚀",
  ];

  private humorousPhrases = [
    "¿Sabías que los programadores prefieren el café negro? ¡Como sus pantallas! ☕😄",
    "Un bug menos en el mundo... ¡tú puedes con esto! 🐛➡️✨",
    "Recuerda: No hay problemas, solo features no documentadas 😉",
    "¡Tu código es tan limpio que hasta Marie Kondo estaría celosa! 🧹✨",
    "Error 404: Problemas not found. ¡Tú los solucionas todos! 🔍",
    "¿Qué dice un programador cuando se enamora? 'if (you) { return myHeart; }' 💕",
    "Tu código huele mejor que las galletas de mi abuela 🍪👨‍💻",
  ];

  private tips = [
    "💡 Tip: Usar nombres descriptivos hace el código más legible",
    "💡 Tip: Comentar el 'por qué', no solo el 'qué'",
    "💡 Tip: Funciones pequeñas son más fáciles de testear",
    "💡 Tip: Git commits frecuentes salvan el día",
    "💡 Tip: Descansos regulares mejoran la productividad",
    "💡 Tip: Pair programming es diversión + aprendizaje",
    "💡 Tip: Refactorizar es tu mejor amigo",
    "💡 Tip: Los tests son documentación ejecutable",
  ];

  constructor(voiceService?: VoiceService) {
    this.voiceService = voiceService || null;
    this.isVoiceEnabled = !!voiceService;
    this.sessionTime = Date.now();
    this.welcomeUser();
    this.scheduleRandomMotivation();
  }

  private welcomeUser(): void {
    const welcomeMessages = [
      "¡Hola! 👋 Soy tu asistente de programación. ¡Estoy aquí para ayudarte!",
      "¡Bienvenido/a! 🤖 ¿Listo/a para crear código increíble juntos?",
      "¡Hola, programador/a! 🌟 ¿En qué aventura de código nos embarcamos hoy?",
      "¡Saludos! 💻 Soy tu compañero virtual. ¡Vamos a hacer magia con código!",
    ];

    this.addMessage({
      text: this.getRandomPhrase(welcomeMessages),
      type: 'motivation',
      emotion: 'happy',
      priority: 'medium'
    });
  }

  private getRandomPhrase(phrases: string[]): string {
    return phrases[Math.floor(Math.random() * phrases.length)];
  }

  // Nuevo método para obtener frases sin repetir recientes
  private getUniquePhrase(phrases: string[], cacheKey: string): string {
    const now = Date.now();
    
    // Limpiar respuestas antiguas del cache (usando Array.from para compatibilidad)
    Array.from(this.recentResponses.entries()).forEach(([phrase, timestamp]) => {
      if (now - timestamp > this.RESPONSE_COOLDOWN) {
        this.recentResponses.delete(phrase);
      }
    });
    
    // Filtrar frases que no se han usado recientemente
    const availablePhrases = phrases.filter(phrase => {
      const lastUsed = this.recentResponses.get(phrase);
      return !lastUsed || (now - lastUsed > this.RESPONSE_COOLDOWN);
    });
    
    // Si todas las frases se usaron recientemente, usar la más antigua
    const phrasesToChooseFrom = availablePhrases.length > 0 ? availablePhrases : phrases;
    const selectedPhrase = phrasesToChooseFrom[Math.floor(Math.random() * phrasesToChooseFrom.length)];
    
    // Guardar en cache
    this.recentResponses.set(selectedPhrase, now);
    
    return selectedPhrase;
  }

  private addMessage(partial: Partial<AssistantMessage>): void {
    const message: AssistantMessage = {
      id: Date.now().toString(),
      text: partial.text || '',
      type: partial.type || 'advice',
      emotion: partial.emotion || 'happy',
      timestamp: Date.now(),
      priority: partial.priority || 'low',
      ...partial
    };

    this.messages.push(message);
    
    // Limitar a 50 mensajes para rendimiento
    if (this.messages.length > 50) {
      this.messages = this.messages.slice(-50);
    }
  }

  public analyzeCode(code: string): CodeAnalysis {
    const lines = code.split('\n').filter(line => line.trim().length > 0);
    const complexity = this.calculateComplexity(code);
    
    const analysis: CodeAnalysis = {
      complexity,
      suggestions: this.generateSuggestions(code),
      positives: this.findPositives(code),
      issues: this.findIssues(code),
      encouragement: this.getRandomPhrase(this.motivationalPhrases)
    };

    this.codeLines = lines.length;
    this.provideFeedback(analysis);
    
    return analysis;
  }

  private calculateComplexity(code: string): number {
    const keywords = ['if', 'while', 'for', 'switch', 'try', 'catch'];
    let complexity = 1;
    
    keywords.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'g');
      const matches = code.match(regex);
      if (matches) complexity += matches.length;
    });
    
    return Math.min(complexity, 10);
  }

  private generateSuggestions(code: string): string[] {
    const suggestions: string[] = [];
    
    if (code.includes('console.log')) {
      suggestions.push("🧹 Considera usar un logger en producción");
    }
    
    if (code.split('\n').some(line => line.length > 120)) {
      suggestions.push("📏 Algunas líneas son muy largas, podrías dividirlas");
    }
    
    if (!code.includes('//') && !code.includes('/*')) {
      suggestions.push("📝 Unos comentarios ayudarían a explicar el código");
    }
    
    if (code.includes('var ')) {
      suggestions.push("🔧 Considera usar 'let' o 'const' en lugar de 'var'");
    }

    return suggestions;
  }

  private findPositives(code: string): string[] {
    const positives: string[] = [];
    
    if (code.includes('const ')) {
      positives.push("✨ Excelente uso de 'const' - inmutabilidad FTW!");
    }
    
    if (code.includes('//') || code.includes('/*')) {
      positives.push("📚 Me encanta ver comentarios en el código!");
    }
    
    if (code.includes('function ') || code.includes('=>')) {
      positives.push("🎯 Funciones bien estructuradas - ¡muy limpio!");
    }
    
    if (code.includes('try') && code.includes('catch')) {
      positives.push("🛡️ Excelente manejo de errores!");
    }

    return positives;
  }

  private findIssues(code: string): string[] {
    const issues: string[] = [];
    
    if (code.includes('eval(')) {
      issues.push("⚠️ 'eval()' puede ser peligroso - considera alternativas");
    }
    
    if (code.includes('document.write')) {
      issues.push("⚠️ 'document.write' no es recomendado en código moderno");
    }
    
    const duplicateLines = this.findDuplicateLines(code);
    if (duplicateLines.length > 0) {
      issues.push("🔄 Hay código duplicado que podrías refactorizar");
    }

    return issues;
  }

  private findDuplicateLines(code: string): string[] {
    const lines = code.split('\n');
    const seen = new Set();
    const duplicates: string[] = [];
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.length > 10 && seen.has(trimmed)) {
        duplicates.push(trimmed);
      }
      seen.add(trimmed);
    });
    
    return duplicates;
  }

  private provideFeedback(analysis: CodeAnalysis): void {
    // Celebrar logros
    if (analysis.positives.length > 0) {
      const celebration = this.getUniquePhrase(this.celebrationPhrases, 'celebration');
      this.addMessage({
        text: `${celebration} ${analysis.positives[0]}`,
        type: 'celebration',
        emotion: 'excited',
        priority: 'high'
      });
    }

    // Dar consejos constructivos
    if (analysis.suggestions.length > 0 && Math.random() > 0.7) {
      this.addMessage({
        text: analysis.suggestions[0],
        type: 'advice',
        emotion: 'thoughtful',
        priority: 'medium'
      });
    }

    // Motivar según la complejidad
    if (analysis.complexity > 7) {
      this.addMessage({
        text: "¡Wow! Estás manejando código complejo como un/a pro! 🧠💪",
        type: 'motivation',
        emotion: 'encouraging',
        priority: 'high'
      });
    }
  }

  public onUserAction(action: string): void {
    switch (action) {
      case 'save':
        this.addMessage({
          text: "¡Perfecto! Otro save que podría salvar el mundo 💾✨",
          type: 'celebration',
          emotion: 'happy',
          priority: 'low'
        });
        break;
        
      case 'run':
        this.addMessage({
          text: "¡A ver qué magia acabas de crear! 🎭✨",
          type: 'motivation',
          emotion: 'excited',
          priority: 'medium'
        });
        break;
        
      case 'error':
        this.addMessage({
          text: "No te preocupes, los errores son maestros disfrazados 🎭📚",
          type: 'motivation',
          emotion: 'encouraging',
          priority: 'high'
        });
        break;
        
      case 'success':
        this.addMessage({
          text: this.getUniquePhrase(this.celebrationPhrases, 'celebration'),
          type: 'celebration',
          emotion: 'excited',
          priority: 'high'
        });
        break;
    }
  }

  public askAssistant(question: string, speakResponse: boolean = false): string {
    const lowerQuestion = question.toLowerCase();
    let response = "";
    
    if (lowerQuestion.includes('ayuda') || lowerQuestion.includes('help')) {
      response = "¡Por supuesto! 🤝 Estoy aquí para ayudarte. ¿Qué necesitas? ¿Consejos de código, motivación, o tal vez un chiste de programadores? 😄";
    }
    else if (lowerQuestion.includes('motivación') || lowerQuestion.includes('motivation')) {
      response = this.getUniquePhrase(this.motivationalPhrases, 'motivational');
    }
    else if (lowerQuestion.includes('chiste') || lowerQuestion.includes('humor')) {
      response = this.getUniquePhrase(this.humorousPhrases, 'humor');
    }
    else if (lowerQuestion.includes('consejo') || lowerQuestion.includes('tip')) {
      response = this.getUniquePhrase(this.tips, 'tips');
    }
    else if (lowerQuestion.includes('cómo') || lowerQuestion.includes('how')) {
      response = "🤔 Excelente pregunta. Te recomiendo dividir el problema en partes más pequeñas. ¿En qué parte específica necesitas ayuda?";
    }
    else {
      // Respuesta por defecto amigable
      const friendlyResponses = [
        "🤖 Interesante... déjame pensar en eso. ¿Podrías ser más específico/a?",
        "💭 Me haces pensar... ¿Te refieres a algo sobre programación o necesitas motivación?",
        "🎯 ¡Buena pregunta! Cuéntame más detalles para poder ayudarte mejor.",
        "🌟 Me encanta tu curiosidad. ¿Puedes darme más contexto?",
      ];
      response = this.getRandomPhrase(friendlyResponses);
    }

    // Agregar el mensaje al chat
    this.addMessage({
      text: response,
      type: 'advice',
      emotion: 'thoughtful',
      priority: 'medium'
    });

    // Hablar la respuesta si está habilitado
    if (speakResponse && this.voiceService && this.isVoiceEnabled) {
      // Limpiar emojis para mejor síntesis de voz
      const cleanResponse = response.replace(/[🎤🤖💭🎯🌟🤝😄💪🎯🧠🚀🎨👏🎉🔥⭐🎊💎🏆☕🐛✨🧹🔍💡💻⏱️📚🛡️🔄🔧📏📝]/g, '');
      // Usar el sistema anti-repetición del VoiceService con prioridad normal
      this.voiceService.speak(cleanResponse, 'normal');
    }

    return response;
  }

  private scheduleRandomMotivation(): void {
    // Mensaje motivacional cada 5-10 minutos
    setInterval(() => {
      if (Math.random() > 0.6) {
        const message = Math.random() > 0.5 
          ? this.getUniquePhrase(this.motivationalPhrases, 'motivational')
          : this.getUniquePhrase(this.tips, 'tips');
          
        this.addMessage({
          text: message,
          type: Math.random() > 0.5 ? 'motivation' : 'tip',
          emotion: 'encouraging',
          priority: 'low'
        });
      }
    }, 300000 + Math.random() * 300000); // 5-10 minutos
  }

  public getRecentMessages(count: number = 10): AssistantMessage[] {
    return this.messages.slice(-count);
  }

  public clearMessages(): void {
    this.messages = [];
  }

  public setUserName(name: string): void {
    this.userName = name;
    this.addMessage({
      text: `¡Hola ${name}! 🎉 Es un placer conocerte. ¡Vamos a crear código increíble juntos!`,
      type: 'motivation',
      emotion: 'happy',
      priority: 'high'
    });
  }

  public getStats(): { sessionTime: number; codeLines: number; achievements: string[] } {
    return {
      sessionTime: Date.now() - this.sessionTime,
      codeLines: this.codeLines,
      achievements: this.achievements
    };
  }

  // Métodos específicos para comandos de voz
  public handleVoiceCommand(command: string, params: any = {}): string {
    switch (command) {
      case 'ask-motivation':
        return this.askAssistant('Dame motivación', true);
      
      case 'ask-joke':
        return this.askAssistant('Cuéntame un chiste', true);
      
      case 'ask-tip':
        return this.askAssistant('Dame un consejo', true);
      
      case 'ask-assistant':
        const question = params.question || params[0] || '';
        return this.askAssistant(question, true);
      
      case 'analyze-code':
        if (this.voiceService && this.isVoiceEnabled) {
          const response = "Analizando tu código ahora mismo. Te daré mi opinión en un momento.";
          // Usar el sistema anti-repetición del VoiceService con prioridad normal
          this.voiceService.speak(response, 'normal');
          return response;
        }
        return "Análisis de código iniciado";
      
      case 'start-conversation':
        return this.startVoiceConversation();
      
      default:
        return this.askAssistant('No entendí ese comando', true);
    }
  }

  public startVoiceConversation(): string {
    const conversationStarters = [
      "¡Hola! Estoy listo para charlar contigo. ¿De qué quieres hablar?",
      "¡Perfecto! Ahora podemos conversar. ¿Cómo va tu día programando?",
      "¡Genial! Me encanta conversar. ¿En qué puedo ayudarte hoy?",
      "¡Hola! ¿Qué tal si me cuentas qué estás programando?",
    ];

    const response = this.getUniquePhrase(conversationStarters, 'conversation');
    
    this.addMessage({
      text: response,
      type: 'motivation',
      emotion: 'happy',
      priority: 'high'
    });

    if (this.voiceService && this.isVoiceEnabled) {
      const cleanResponse = response.replace(/[🎤🤖💭🎯🌟🤝😄💪🎯🧠🚀🎨👏🎉🔥⭐🎊💎🏆☕🐛✨🧹🔍💡💻⏱️📚🛡️🔄🔧📏📝]/g, '');
      // Usar el sistema anti-repetición del VoiceService con prioridad normal
      this.voiceService.speak(cleanResponse, 'normal');
    }

    return response;
  }

  public setVoiceService(voiceService: VoiceService): void {
    this.voiceService = voiceService;
    this.isVoiceEnabled = true;
  }

  public enableVoice(enabled: boolean): void {
    this.isVoiceEnabled = enabled && !!this.voiceService;
  }
}