/**
 * Parser de expresiones matemáticas seguro
 * Reemplaza el uso de eval() por un parser controlado
 */

interface Token {
  type: 'number' | 'operator' | 'parenthesis';
  value: string;
}

export class SafeMathEvaluator {
  private operators = {
    '+': { precedence: 1, fn: (a: number, b: number) => a + b },
    '-': { precedence: 1, fn: (a: number, b: number) => a - b },
    '*': { precedence: 2, fn: (a: number, b: number) => a * b },
    '/': { precedence: 2, fn: (a: number, b: number) => a / b },
    '^': { precedence: 3, fn: (a: number, b: number) => Math.pow(a, b) },
    '%': { precedence: 2, fn: (a: number, b: number) => a % b }
  };

  private functions = {
    'sin': Math.sin,
    'cos': Math.cos,
    'tan': Math.tan,
    'sqrt': Math.sqrt,
    'abs': Math.abs,
    'floor': Math.floor,
    'ceil': Math.ceil,
    'round': Math.round,
    'log': Math.log,
    'exp': Math.exp,
    'pi': () => Math.PI,
    'e': () => Math.E
  };

  /**
   * Evalúa una expresión matemática de forma segura
   */
  public evaluate(expression: string): number {
    try {
      // Limpiar y validar la expresión
      const cleanExpression = this.sanitizeExpression(expression);
      
      // Tokenizar
      const tokens = this.tokenize(cleanExpression);
      
      // Convertir a notación polaca inversa (RPN)
      const rpn = this.toRPN(tokens);
      
      // Evaluar RPN
      return this.evaluateRPN(rpn);
    } catch (error) {
      throw new Error(`Error evaluando expresión: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  /**
   * Limpia y valida la expresión
   */
  private sanitizeExpression(expr: string): string {
    // Remover espacios y convertir a minúsculas
    let clean = expr.replace(/\s+/g, '').toLowerCase();
    
    // Reemplazar constantes
    clean = clean.replace(/pi/g, Math.PI.toString());
    clean = clean.replace(/e(?![a-z])/g, Math.E.toString());
    
    // Validar caracteres permitidos
    if (!/^[0-9+\-*/^().,a-z]+$/.test(clean)) {
      throw new Error('Caracteres no permitidos en la expresión');
    }

    return clean;
  }

  /**
   * Convierte la expresión en tokens
   */
  private tokenize(expression: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;
    
    while (i < expression.length) {
      const char = expression[i];
      
      if (/\d/.test(char) || char === '.') {
        // Número
        let num = '';
        while (i < expression.length && (/\d/.test(expression[i]) || expression[i] === '.')) {
          num += expression[i];
          i++;
        }
        tokens.push({ type: 'number', value: num });
      } else if (char in this.operators) {
        // Operador
        tokens.push({ type: 'operator', value: char });
        i++;
      } else if (char === '(' || char === ')') {
        // Paréntesis
        tokens.push({ type: 'parenthesis', value: char });
        i++;
      } else if (/[a-z]/.test(char)) {
        // Función
        let func = '';
        while (i < expression.length && /[a-z]/.test(expression[i])) {
          func += expression[i];
          i++;
        }
        if (func in this.functions) {
          tokens.push({ type: 'operator', value: func });
        } else {
          throw new Error(`Función desconocida: ${func}`);
        }
      } else {
        throw new Error(`Carácter inesperado: ${char}`);
      }
    }
    
    return tokens;
  }

  /**
   * Convierte tokens a notación polaca inversa usando el algoritmo Shunting Yard
   */
  private toRPN(tokens: Token[]): Token[] {
    const output: Token[] = [];
    const operators: Token[] = [];
    
    for (const token of tokens) {
      if (token.type === 'number') {
        output.push(token);
      } else if (token.type === 'operator') {
        if (token.value in this.functions) {
          operators.push(token);
        } else {
          const op = this.operators[token.value as keyof typeof this.operators];
          while (
            operators.length > 0 &&
            operators[operators.length - 1].type === 'operator' &&
            operators[operators.length - 1].value !== '(' &&
            this.getOperatorPrecedence(operators[operators.length - 1].value) >= op.precedence
          ) {
            output.push(operators.pop()!);
          }
          operators.push(token);
        }
      } else if (token.value === '(') {
        operators.push(token);
      } else if (token.value === ')') {
        while (operators.length > 0 && operators[operators.length - 1].value !== '(') {
          output.push(operators.pop()!);
        }
        if (operators.length === 0) {
          throw new Error('Paréntesis desbalanceados');
        }
        operators.pop(); // Remover '('
        
        // Si hay una función esperando
        if (operators.length > 0 && 
            operators[operators.length - 1].type === 'operator' &&
            operators[operators.length - 1].value in this.functions) {
          output.push(operators.pop()!);
        }
      }
    }
    
    while (operators.length > 0) {
      const op = operators.pop()!;
      if (op.value === '(' || op.value === ')') {
        throw new Error('Paréntesis desbalanceados');
      }
      output.push(op);
    }
    
    return output;
  }

  /**
   * Evalúa expresión en notación polaca inversa
   */
  private evaluateRPN(tokens: Token[]): number {
    const stack: number[] = [];
    
    for (const token of tokens) {
      if (token.type === 'number') {
        const num = parseFloat(token.value);
        if (isNaN(num)) {
          throw new Error(`Número inválido: ${token.value}`);
        }
        stack.push(num);
      } else if (token.type === 'operator') {
        if (token.value in this.functions) {
          // Función unaria
          if (stack.length < 1) {
            throw new Error(`Función ${token.value} requiere un argumento`);
          }
          const arg = stack.pop()!;
          const func = this.functions[token.value as keyof typeof this.functions];
          const result = func(arg);
          if (!isFinite(result)) {
            throw new Error(`Resultado inválido para ${token.value}(${arg})`);
          }
          stack.push(result);
        } else {
          // Operador binario
          if (stack.length < 2) {
            throw new Error(`Operador ${token.value} requiere dos operandos`);
          }
          const b = stack.pop()!;
          const a = stack.pop()!;
          
          if (token.value === '/' && b === 0) {
            throw new Error('División por cero');
          }
          
          const op = this.operators[token.value as keyof typeof this.operators];
          const result = op.fn(a, b);
          
          if (!isFinite(result)) {
            throw new Error(`Resultado inválido para ${a} ${token.value} ${b}`);
          }
          
          stack.push(result);
        }
      }
    }
    
    if (stack.length !== 1) {
      throw new Error('Expresión inválida');
    }
    
    return stack[0];
  }

  /**
   * Obtiene la precedencia de un operador
   */
  private getOperatorPrecedence(operator: string): number {
    if (operator in this.operators) {
      return this.operators[operator as keyof typeof this.operators].precedence;
    }
    if (operator in this.functions) {
      return 4; // Las funciones tienen precedencia alta
    }
    return 0;
  }

  /**
   * Métodos estáticos para uso directo
   */
  public static safeEvaluate(expression: string): number {
    const evaluator = new SafeMathEvaluator();
    return evaluator.evaluate(expression);
  }

  /**
   * Valida si una expresión es segura sin evaluarla
   */
  public static validateExpression(expression: string): boolean {
    try {
      const evaluator = new SafeMathEvaluator();
      evaluator.sanitizeExpression(expression);
      const tokens = evaluator.tokenize(evaluator.sanitizeExpression(expression));
      evaluator.toRPN(tokens);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Obtiene información sobre las funciones disponibles
   */
  public static getAvailableFunctions(): string[] {
    const evaluator = new SafeMathEvaluator();
    return Object.keys(evaluator.functions);
  }

  /**
   * Obtiene información sobre los operadores disponibles
   */
  public static getAvailableOperators(): string[] {
    const evaluator = new SafeMathEvaluator();
    return Object.keys(evaluator.operators);
  }
}