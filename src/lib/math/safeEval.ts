/**
 * Safe, zero-eval recursive-descent mathematical expression evaluator.
 * Supports numbers, declared variables, + - * / ^ (), and whitelisted functions.
 * NEVER uses eval() or new Function().
 */

type TokenType = "NUMBER" | "IDENT" | "OP" | "LPAREN" | "RPAREN" | "COMMA" | "EOF";

interface Token {
  type: TokenType;
  value: string;
}

const ALLOWED_FUNCS: Record<string, (...args: number[]) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  sqrt: (x) => Math.sqrt(Math.max(0, x)),
  abs: (x) => Math.abs(x),
  log: (x) => Math.log10(Math.max(1e-9, x)),
  log10: (x) => Math.log10(Math.max(1e-9, x)),
  log2: (x) => Math.log2(Math.max(1e-9, x)),
  ln: (x) => Math.log(Math.max(1e-9, x)),
  exp: (x) => Math.exp(Math.min(50, x)),
  pow: (a, b) => Math.pow(a, b),
  min: (a, b) => Math.min(a, b),
  max: (a, b) => Math.max(a, b),
  round: (x) => Math.round(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
};

const CONSTANTS: Record<string, number> = {
  PI: Math.PI,
  pi: Math.PI,
  E: Math.E,
  e: Math.E,
};

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.replace(/\*\*/g, "^");

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i++];
      }
      tokens.push({ type: "NUMBER", value: num });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = "";
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push({ type: "IDENT", value: id });
      continue;
    }
    if ("+-*/^".includes(ch)) {
      tokens.push({ type: "OP", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "LPAREN", value: ch });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "RPAREN", value: ch });
      i++;
      continue;
    }
    if (ch === ",") {
      tokens.push({ type: "COMMA", value: ch });
      i++;
      continue;
    }
    throw new Error(`Unsupported character in formula: "${ch}"`);
  }

  tokens.push({ type: "EOF", value: "" });
  return tokens;
}

class Parser {
  private pos = 0;
  constructor(
    private readonly tokens: Token[],
    private readonly vars: Record<string, number>
  ) {}

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: "EOF", value: "" };
  }

  private consume(): Token {
    return this.tokens[this.pos++] ?? { type: "EOF", value: "" };
  }

  public parseExpression(): number {
    let left = this.parseTerm();
    while (this.peek().type === "OP" && (this.peek().value === "+" || this.peek().value === "-")) {
      const op = this.consume().value;
      const right = this.parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parseUnary();
    for (;;) {
      const next = this.peek();
      // "2x" and "3(x+1)" mean multiplication.
      const implied = next.type === "NUMBER" || next.type === "IDENT" || next.type === "LPAREN";
      if (!implied && !(next.type === "OP" && (next.value === "*" || next.value === "/"))) break;
      const op = implied ? "*" : this.consume().value;
      const right = this.parseUnary();
      left = op === "*" ? left * right : right === 0 ? 0 : left / right;
    }
    return left;
  }

  private parseUnary(): number {
    if (this.peek().type === "OP" && (this.peek().value === "+" || this.peek().value === "-")) {
      const op = this.consume().value;
      const val = this.parseUnary();
      return op === "-" ? -val : val;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    let base = this.parsePrimary();
    if (this.peek().type === "OP" && this.peek().value === "^") {
      this.consume();
      const exp = this.parseUnary();
      base = Math.pow(base, exp);
    }
    return base;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (tok.type === "NUMBER") {
      this.consume();
      const n = Number(tok.value);
      return Number.isFinite(n) ? n : 0;
    }
    if (tok.type === "IDENT") {
      this.consume();
      const name = tok.value;
      // "x(x+1)" is x times a bracket, not a call to a function named x.
      if (this.peek().type === "LPAREN" && !(name in this.vars && !(name in ALLOWED_FUNCS))) {
        this.consume();
        const args: number[] = [];
        if (this.peek().type !== "RPAREN") {
          args.push(this.parseExpression());
          while (this.peek().type === "COMMA") {
            this.consume();
            args.push(this.parseExpression());
          }
        }
        if (this.peek().type === "RPAREN") this.consume();
        const fn = ALLOWED_FUNCS[name];
        if (!fn) throw new Error(`Unsupported function: ${name}`);
        return fn(...args);
      }
      if (name in this.vars) return this.vars[name];
      if (name in CONSTANTS) return CONSTANTS[name];
      return 0;
    }
    if (tok.type === "LPAREN") {
      this.consume();
      const val = this.parseExpression();
      if (this.peek().type === "RPAREN") this.consume();
      return val;
    }
    return 0;
  }
}

export function safeEvalMath(expression: string, vars: Record<string, number>): number {
  try {
    const tokens = tokenize(expression);
    const parser = new Parser(tokens, vars);
    const result = parser.parseExpression();
    return Number.isFinite(result) ? result : 0;
  } catch {
    return 0;
  }
}
