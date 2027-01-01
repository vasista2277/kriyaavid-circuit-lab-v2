// Arduino C++ subset interpreter — runs sketch.ino against the circuit
// netlist. Original code written for KRIYAAVID Circuit Lab.
// Tokenise -> parse -> interpret; no eval / new Function anywhere.
//
// Supported: setup()/loop()/helper functions (incl. reference params and
// default args), int/long/float/double/bool/byte/char/String variables,
// 1-D and 2-D arrays, static locals, enum, simple struct, if/else,
// switch/case, for, while, do-while, return/break/continue, pinMode,
// digitalWrite/Read, analogWrite/Read, delay, delayMicroseconds, millis
// (from 0 at Run), micros, map, constrain, min/max/abs, random, pulseIn
// (wiring-aware via host hook; 0 = no echo / UNKNOWN), tone/noTone with
// frequency + duration, Servo attach/write/read, Serial begin/print/
// println (HEX/DEC/OCT/BIN + float digits)/available/read/readString/
// parseInt, display/lcd print (OLED), DHT/Keypad/WiFi/Bluetooth/GPS/LoRa
// virtual-library objects (simulated model — no real network/account),
// #define constants, D0-D13 / GPIO0-39 / A0-A7 pin names, integer
// division and float/char semantics like real Arduino. Anything else
// raises a readable, line-numbered error instead of silently doing
// nothing. Compile-check also reports undeclared names before Run.

export interface SimHooks {
  pinMode(pin: number, mode: number): void;
  digitalWrite(pin: number, value: number): void;
  analogWrite(pin: number, value: number): void;
  digitalRead(pin: number): number;
  analogRead(pin: number): number;
  /** Native ADC bits of the board (ESP32/Pico/STM32 = 12, Uno = 10).
   *  analogRead() returns native-resolution counts; a sketch calling
   *  analogReadResolution(10) gets true 10-bit counts, like hardware. */
  adcBits?(): number;
  /** Echo pulse width in µs; 0 = no echo / unwired (UNKNOWN, never fake). */
  pulseIn(pin: number, level?: number, timeoutUs?: number): number;
  /** DHT temperature/humidity for the exact DATA pin; null = UNKNOWN. */
  dhtReading?(pin: number, kind: "temperature" | "humidity"): number | null;
  serial(text: string, newline: boolean): void;
  serialAvailable(): number;
  serialRead(): number;
  serialPeek?(): number;
  oled(text: string, newline: boolean): void;
  oledClear(): void;
  tone?(pin: number, freq: number, durationMs?: number): void;
  /** shiftOut(dataPin, clockPin, order, byte) — bench 74HC595 state. */
  shiftOut?(dataPin: number, byte: number): void;
  noTone?(pin: number): void;
  servoWrite?(pin: number, angle: number): void;
  /** Virtual keypad: char code of the key the slider selects, 0 = none. */
  keypadKey?(): number;
  /** I2C sensor library read: slider raw + physical quantity for the
   *  wired+powered I2C part matching the library type; null = the bus
   *  does not answer (UNKNOWN, never a borrowed analog value). */
  i2cSensor?(libType: string): { raw: number; quantity: number; quantity2: number } | null;
  /** UART module link: slider raw of the powered module whose TX/RX
   *  are crossed to these board pins; null = no module on that link. */
  uartLinkRaw?(rxPin: number, txPin: number): number | null;
  /** Wait simulated ms (already scaled by clock speed in the host). */
  delay(ms: number): Promise<void>;
  isRunning(): boolean;
  nowMs(): number;
}

export const PIN_MODE = { INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2 } as const;

/** Boxed float/char so Arduino type semantics survive (int division,
 *  Serial float 2dp printing, char printing as a character). */
interface FloatBox { __f: number }
interface CharBox { __c: number }
type Value = number | string | boolean | Value[] | FloatBox | CharBox | null;

const isFloat = (v: Value): v is FloatBox =>
  typeof v === "object" && v !== null && !Array.isArray(v) && "__f" in v;
const isChar = (v: Value): v is CharBox =>
  typeof v === "object" && v !== null && !Array.isArray(v) && "__c" in v;

const CONSTANTS: Record<string, Value> = {
  HIGH: 1,
  LOW: 0,
  INPUT: PIN_MODE.INPUT,
  OUTPUT: PIN_MODE.OUTPUT,
  INPUT_PULLUP: PIN_MODE.INPUT_PULLUP,
  INPUT_PULLDOWN: 3,
  LED_BUILTIN: 13,
  LSBFIRST: 0,
  MSBFIRST: 1,
  A0: 14,
  A1: 15,
  A2: 16,
  A3: 17,
  A4: 18,
  A5: 19,
  A6: 20,
  A7: 21,
  SDA: 18,
  SCL: 19,
  SS: 10,
  MOSI: 11,
  MISO: 12,
  SCK: 13,
  DEC: 10,
  HEX: 16,
  OCT: 8,
  BIN: 2,
  WHITE: 1,
  BLACK: 0,
  SSD1306_SWITCHCAPVCC: 2,
  SSD1306_WHITE: 1,
  SSD1306_BLACK: 0,
  WL_CONNECTED: 3,
  WL_DISCONNECTED: 6,
  DHT11: 11,
  DHT22: 22,
  NO_KEY: 0,
  Wire: 0,
  SPI: 0,
  EEPROM: 0,
  I2C_SPEED_FAST: 400000,
  I2C_SPEED_STANDARD: 100000,
  true: true,
  false: false,
  PI: { __f: Math.PI },
  HALF_PI: { __f: Math.PI / 2 },
  TWO_PI: { __f: Math.PI * 2 },
  DEG_TO_RAD: { __f: Math.PI / 180 },
  RAD_TO_DEG: { __f: 180 / Math.PI },
};
// Pin-name constants students copy from wiring labels: D0-D13, GPIO0-39.
for (let i = 0; i <= 13; i++) CONSTANTS[`D${i}`] = i;
for (let i = 0; i <= 39; i++) CONSTANTS[`GPIO${i}`] = i;

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------

interface Token {
  kind: "num" | "str" | "chr" | "id" | "op" | "eof";
  text: string;
  line: number;
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  const lineAt = (idx: number) => src.slice(0, idx).split("\n").length;
  let i = 0;
  while (i < src.length) {
    const ch = src[i] ?? "";
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let out = "";
      while (j < src.length && src[j] !== quote) {
        if (src[j] === "\\" && j + 1 < src.length) {
          const esc = src[j + 1] ?? "";
          if (esc === "x") {
            let hex = "";
            let k = j + 2;
            while (k < src.length && /[0-9a-fA-F]/.test(src[k] ?? "") && hex.length < 2) hex += src[k++];
            out += String.fromCharCode(parseInt(hex || "0", 16));
            j = k;
          } else {
            out += esc === "n" ? "\n" : esc === "t" ? "\t" : esc === "r" ? "\r" : esc === "0" ? "\0" : esc;
            j += 2;
          }
        } else {
          out += src[j];
          j++;
        }
      }
      tokens.push({
        kind: quote === '"' ? "str" : "chr",
        text: quote === '"' ? out : String(out.charCodeAt(0) || 0),
        line: lineAt(i),
      });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      let j = i;
      if (src[j] === "0" && (src[j + 1] === "x" || src[j + 1] === "X")) {
        j += 2;
        while (j < src.length && /[0-9a-fA-F]/.test(src[j] ?? "")) j++;
        tokens.push({ kind: "num", text: String(parseInt(src.slice(i + 2, j) || "0", 16)), line: lineAt(i) });
        i = j;
        continue;
      }
      if (src[j] === "0" && (src[j + 1] === "b" || src[j + 1] === "B")) {
        j += 2;
        while (j < src.length && /[01]/.test(src[j] ?? "")) j++;
        tokens.push({ kind: "num", text: String(parseInt(src.slice(i + 2, j) || "0", 2)), line: lineAt(i) });
        i = j;
        continue;
      }
      let sawDot = false;
      while (j < src.length && /[0-9.]/.test(src[j] ?? "")) {
        if (src[j] === ".") {
          if (sawDot) break;
          sawDot = true;
        }
        j++;
      }
      // Exponent part: 1e3, 1.5e-3 (float literal)
      if ((src[j] === "e" || src[j] === "E") && /[0-9+-]/.test(src[j + 1] ?? "")) {
        j++;
        if (src[j] === "+" || src[j] === "-") j++;
        while (j < src.length && /[0-9]/.test(src[j] ?? "")) j++;
        sawDot = true;
      }
      let suffixFloat = false;
      while (j < src.length && /[fFlLuU]/.test(src[j] ?? "")) {
        if (src[j] === "f" || src[j] === "F") suffixFloat = true;
        j++;
      }
      const raw = src.slice(i, j).replace(/[fFlLuU]+$/, "");
      // C++ octal: a leading 0 makes 010 mean 8 (but 0, 0.5, 0e3 are not
      // octal, and 08/09 are a compile error on a real board — read them
      // as decimal here rather than failing the whole sketch).
      if (/^0[0-7]+$/.test(raw)) {
        tokens.push({ kind: "num", text: String(parseInt(raw, 8)), line: lineAt(i) });
        i = j;
        continue;
      }
      // Keep a "." marker on float literals so the parser boxes them.
      tokens.push({ kind: "num", text: suffixFloat && !raw.includes(".") && !/[eE]/.test(raw) ? `${raw}.0` : raw, line: lineAt(i) });
      void sawDot;
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j] ?? "")) j++;
      tokens.push({ kind: "id", text: src.slice(i, j), line: lineAt(i) });
      i = j;
      continue;
    }
    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    if (["<<=", ">>="].includes(three)) {
      tokens.push({ kind: "op", text: three, line: lineAt(i) });
      i += 3;
    } else if (two === "->") {
      tokens.push({ kind: "op", text: ".", line: lineAt(i) });
      i += 2;
    } else if (["++", "--", "+=", "-=", "*=", "/=", "%=", "==", "!=", "<=", ">=", "&&", "||", "<<", ">>", "&=", "|=", "^="].includes(two)) {
      tokens.push({ kind: "op", text: two, line: lineAt(i) });
      i += 2;
    } else {
      tokens.push({ kind: "op", text: ch, line: lineAt(i) });
      i++;
    }
  }
  tokens.push({ kind: "eof", text: "", line: lineAt(i) });
  return tokens;
}

// ---------------------------------------------------------------------------
// Parser (AST)
// ---------------------------------------------------------------------------

type Expr =
  | { t: "num"; v: number; isFloat?: boolean }
  | { t: "str"; v: string }
  | { t: "chr"; v: number }
  | { t: "var"; name: string; line: number }
  | { t: "index"; name: string; idx: Expr; idx2?: Expr }
  | { t: "call"; name: string; args: Expr[]; line: number }
  | { t: "member"; base: Expr; name: string; args: Expr[] | null; line: number }
  | { t: "unary"; op: string; e: Expr }
  | { t: "cast"; type: string; e: Expr }
  | { t: "pre"; op: string; name: string }
  | { t: "post"; op: string; name: string }
  | { t: "bin"; op: string; l: Expr; r: Expr }
  | { t: "assign"; op: string; name: string; idx?: Expr; idx2?: Expr; e: Expr }
  | { t: "ternary"; c: Expr; a: Expr; b: Expr }
  | { t: "array"; items: Expr[] };

interface DeclItem { name: string; init?: Expr; size?: Expr; size2?: Expr }

type Stmt =
  | { t: "block"; body: Stmt[] }
  | { t: "decl"; type: string; isStatic: boolean; decls: DeclItem[] }
  | { t: "expr"; e: Expr }
  | { t: "if"; c: Expr; then: Stmt; els?: Stmt }
  | { t: "switch"; c: Expr; cases: Array<{ value: Expr | null; body: Stmt[] }> }
  | { t: "for"; init?: Stmt; cond?: Expr; inc?: Expr; body: Stmt }
  | { t: "while"; c: Expr; body: Stmt }
  | { t: "dowhile"; c: Expr; body: Stmt }
  | { t: "return"; e?: Expr }
  | { t: "break" }
  | { t: "continue" }
  | { t: "empty" };

interface FuncParam { name: string; ref: boolean; def?: Expr; type: string }
interface FuncDef {
  name: string;
  params: FuncParam[];
  body: Stmt[];
  returnType: string;
}

const TYPE_WORDS = new Set([
  "int", "long", "float", "double", "bool", "boolean", "byte", "char",
  "String", "unsigned", "signed", "short", "word", "size_t",
  "uint8_t", "uint16_t", "uint32_t", "uint64_t",
  "int8_t", "int16_t", "int32_t", "int64_t",
  "void", "const", "static", "volatile", "extern", "register",
]);

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  peek(): Token {
    return this.tokens[this.pos] ?? { kind: "eof", text: "", line: 1 };
  }
  next(): Token {
    const t = this.peek();
    this.pos++;
    return t;
  }
  /** True when tok is the operator/keyword `text`. String/char/number
   *  tokens never match: Serial.println("!") is a string, not logical NOT
   *  (token text alone collided with operators — found 2026-12-19). */
  private isTok(tok: Token, text: string): boolean {
    return (tok.kind === "op" || tok.kind === "id") && tok.text === text;
  }
  private peekIs(text: string): boolean {
    return this.isTok(this.peek(), text);
  }
  expect(text: string): void {
    const t = this.next();
    if (!this.isTok(t, text)) {
      throw new Error(
        `Line ${t.line}: expected "${text}" but found "${t.text || "end of code"}" — check for a missing semicolon or bracket just before here`,
      );
    }
  }
  match(text: string): boolean {
    if (this.peekIs(text)) {
      this.pos++;
      return true;
    }
    return false;
  }

  parseProgram(): { functions: Map<string, FuncDef>; globals: Stmt[] } {
    const functions = new Map<string, FuncDef>();
    const globals: Stmt[] = [];
    while (this.peek().kind !== "eof") {
      // Skip stray semicolons
      if (this.match(";")) continue;
      // Consume type words
      const save = this.pos;
      let sawType = false;
      const returnWords: string[] = [];
      while ((this.peek().kind === "id" && TYPE_WORDS.has(this.peek().text))) {
        sawType = true;
        returnWords.push(this.peek().text);
        this.pos++;
      }
      while (this.peekIs("*") || this.peekIs("&")) this.pos++;
      const nameTok = this.peek();
      if (nameTok.kind !== "id") {
        throw new Error(`Line ${nameTok.line}: unexpected "${nameTok.text}" at top level of sketch`);
      }
      const after = this.tokens[this.pos + 1];
      if (sawType && (after?.kind === "op" && after.text === "(")) {
        // Function definition
        this.next(); // name
        this.expect("(");
        const params: FuncParam[] = [];
        if (!this.peekIs(")")) {
          for (;;) {
            const paramWords: string[] = [];
            while ((this.peek().kind === "id" && TYPE_WORDS.has(this.peek().text))) {
              paramWords.push(this.peek().text);
              this.pos++;
            }
            if (this.peekIs(")")) break; // void setup(void)
            const ref = this.match("&");
            this.match("*");
            const p = this.next();
            let def: Expr | undefined;
            if (this.match("[")) {
              while (!this.peekIs("]") && this.peek().kind !== "eof") this.pos++;
              this.expect("]");
            }
            if (this.match("=")) def = this.parseExpr();
            if (p.kind === "id") params.push({ name: p.text, ref, def, type: paramWords.join(" ") || "int" });
            if (!this.match(",")) break;
          }
        }
        this.expect(")");
        if (this.match(";")) continue; // prototype
        const body = this.parseBlock();
        functions.set(nameTok.text, { name: nameTok.text, params, body, returnType: returnWords.join(" ") || "void" });
      } else {
        // Global declaration — rewind and parse as a statement
        this.pos = save;
        globals.push(this.parseStatement());
      }
    }
    return { functions, globals };
  }

  parseBlock(): Stmt[] {
    this.expect("{");
    const body: Stmt[] = [];
    while (!this.peekIs("}") && this.peek().kind !== "eof") {
      body.push(this.parseStatement());
    }
    this.expect("}");
    return body;
  }

  private isDeclStart(): boolean {
    let i = this.pos;
    let sawType = false;
    while ((this.tokens[i]?.kind === "id" && TYPE_WORDS.has(this.tokens[i]?.text ?? ""))) {
      if (this.tokens[i]?.text !== "const") sawType = true;
      i++;
    }
    while (this.tokens[i]?.text === "*" || this.tokens[i]?.text === "&") i++;
    return sawType && this.tokens[i]?.kind === "id";
  }

  parseStatement(): Stmt {
    const tok = this.peek();
    if (this.isTok(tok, "{")) return { t: "block", body: this.parseBlock() };
    if (this.isTok(tok, ";")) {
      this.next();
      return { t: "empty" };
    }
    if (this.isTok(tok, "if")) {
      this.next();
      this.expect("(");
      const c = this.parseExpr();
      this.expect(")");
      const then = this.parseStatement();
      let els: Stmt | undefined;
      if (this.match("else")) els = this.parseStatement();
      return { t: "if", c, then, els };
    }
    if (this.isTok(tok, "for")) {
      this.next();
      this.expect("(");
      let init: Stmt | undefined;
      if (!this.peekIs(";")) {
        init = this.isDeclStart() ? this.parseDecl(false) : { t: "expr", e: this.parseExpr() };
      }
      this.expect(";");
      let cond: Expr | undefined;
      if (!this.peekIs(";")) cond = this.parseExpr();
      this.expect(";");
      let inc: Expr | undefined;
      if (!this.peekIs(")")) inc = this.parseExpr();
      this.expect(")");
      const body = this.parseStatement();
      return { t: "for", init, cond, inc, body };
    }
    if (this.isTok(tok, "while")) {
      this.next();
      this.expect("(");
      const c = this.parseExpr();
      this.expect(")");
      return { t: "while", c, body: this.parseStatement() };
    }
    if (this.isTok(tok, "do")) {
      this.next();
      const body = this.parseStatement();
      this.expect("while");
      this.expect("(");
      const c = this.parseExpr();
      this.expect(")");
      this.expect(";");
      return { t: "dowhile", c, body };
    }
    if (this.isTok(tok, "return")) {
      this.next();
      if (this.match(";")) return { t: "return" };
      const e = this.parseExpr();
      this.expect(";");
      return { t: "return", e };
    }
    if (this.isTok(tok, "break")) {
      this.next();
      this.expect(";");
      return { t: "break" };
    }
    if (this.isTok(tok, "continue")) {
      this.next();
      this.expect(";");
      return { t: "continue" };
    }
    if (this.isTok(tok, "switch")) {
      this.next();
      this.expect("(");
      const c = this.parseExpr();
      this.expect(")");
      this.expect("{");
      const cases: Array<{ value: Expr | null; body: Stmt[] }> = [];
      let current: { value: Expr | null; body: Stmt[] } | null = null;
      while (!this.peekIs("}") && this.peek().kind !== "eof") {
        if (this.match("case")) {
          const value = this.parseExpr();
          this.expect(":");
          current = { value, body: [] };
          cases.push(current);
        } else if (this.match("default")) {
          this.expect(":");
          current = { value: null, body: [] };
          cases.push(current);
        } else {
          const stmt = this.parseStatement();
          if (!current) {
            current = { value: null, body: [] };
            cases.push(current);
          }
          current.body.push(stmt);
        }
      }
      this.expect("}");
      return { t: "switch", c, cases };
    }
    if (this.isDeclStart()) {
      const decl = this.parseDecl(true);
      return decl;
    }
    const e = this.parseExpr();
    this.expect(";");
    return { t: "expr", e };
  }

  private parseDecl(withSemi: boolean): Stmt {
    const typeWords: string[] = [];
    let isStatic = false;
    while ((this.peek().kind === "id" && TYPE_WORDS.has(this.peek().text))) {
      const w = this.next().text;
      if (w === "static") isStatic = true;
      // Keep const in the type phrase so reassignment can be named
      // (B2K lane 12); coerce() already ignores the const word.
      else if (!["volatile", "extern", "register"].includes(w)) typeWords.push(w);
    }
    const type = typeWords.join(" ") || "int";
    const decls: DeclItem[] = [];
    for (;;) {
      this.match("*");
      this.match("&");
      const name = this.next();
      if (name.kind !== "id") throw new Error(`Line ${name.line}: expected a variable name, found "${name.text}"`);
      let size: Expr | undefined;
      let size2: Expr | undefined;
      if (this.match("[")) {
        if (!this.peekIs("]")) size = this.parseExpr();
        this.expect("]");
        if (this.match("[")) {
          if (!this.peekIs("]")) size2 = this.parseExpr();
          this.expect("]");
        }
      }
      let init: Expr | undefined;
      if (this.match("=")) {
        init = this.peekIs("{") ? this.parseInitList() : this.parseExpr();
      } else if (this.peekIs("(")) {
        // Constructor-style: String s("hi");
        this.next();
        init = this.parseExpr();
        this.expect(")");
      } else if (this.peekIs("{")) {
        init = this.parseInitList();
      }
      decls.push({ name: name.text, init, size, size2 });
      if (!this.match(",")) break;
    }
    if (withSemi) this.expect(";");
    return { t: "decl", type, isStatic, decls };
  }

  private parseInitList(): Expr {
    this.expect("{");
    const items: Expr[] = [];
    if (!this.peekIs("}")) {
      for (;;) {
        items.push(this.peekIs("{") ? this.parseInitList() : this.parseExpr());
        if (!this.match(",")) break;
        if (this.peekIs("}")) break;
      }
    }
    this.expect("}");
    return { t: "array", items };
  }

  parseExpr(): Expr {
    return this.parseAssign();
  }

  private parseAssign(): Expr {
    const left = this.parseTernary();
    const op = this.peek().kind === "op" ? this.peek().text : "";
    if (["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="].includes(op)) {
      this.next();
      const e = this.parseAssign();
      if (left.t === "var") return { t: "assign", op, name: left.name, e };
      if (left.t === "index") return { t: "assign", op, name: left.name, idx: left.idx, idx2: left.idx2, e };
      throw new Error("Left side of assignment must be a variable");
    }
    return left;
  }

  private parseTernary(): Expr {
    const c = this.parseBinary(0);
    if (this.match("?")) {
      const a = this.parseExpr();
      this.expect(":");
      const b = this.parseTernary();
      return { t: "ternary", c, a, b };
    }
    return c;
  }

  private static LEVELS: string[][] = [
    ["||"],
    ["&&"],
    ["|"],
    ["^"],
    ["&"],
    ["==", "!="],
    ["<", ">", "<=", ">="],
    ["<<", ">>"],
    ["+", "-"],
    ["*", "/", "%"],
  ];

  private parseBinary(level: number): Expr {
    if (level >= Parser.LEVELS.length) return this.parseUnary();
    let left = this.parseBinary(level + 1);
    for (;;) {
      const op = this.peek().kind === "op" ? this.peek().text : "";
      if (!(Parser.LEVELS[level] ?? []).includes(op)) break;
      this.next();
      const right = this.parseBinary(level + 1);
      left = { t: "bin", op, l: left, r: right };
    }
    return left;
  }

  private parseUnary(): Expr {
    const tok = this.peek();
    if (this.isTok(tok, "!") || this.isTok(tok, "-") || this.isTok(tok, "+") || this.isTok(tok, "~")) {
      this.next();
      return { t: "unary", op: tok.text, e: this.parseUnary() };
    }
    if (this.isTok(tok, "++") || this.isTok(tok, "--")) {
      this.next();
      const target = this.parseUnary();
      if (target.t === "var") return { t: "pre", op: tok.text, name: target.name };
      throw new Error(`${tok.text} needs a variable`);
    }
    if (this.isTok(tok, "(") && (this.tokens[this.pos + 1]?.kind === "id" && TYPE_WORDS.has(this.tokens[this.pos + 1]?.text ?? ""))) {
      // Cast: (int)x / (float)x / (char)x — keep the type for semantics.
      this.next();
      const castWords: string[] = [];
      while ((this.peek().kind === "id" && TYPE_WORDS.has(this.peek().text))) {
        const w = this.next().text;
        if (w !== "const") castWords.push(w);
      }
      const type = castWords.join(" ") || "int";
      this.match("*");
      this.expect(")");
      return { t: "cast", type, e: this.parseUnary() };
    }
    if (this.isTok(tok, "&") || this.isTok(tok, "*")) {
      // Address-of / dereference: simulated values pass through.
      this.next();
      return this.parseUnary();
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let e = this.parsePrimary();
    for (;;) {
      const tok = this.peek();
      if (this.isTok(tok, "++") || this.isTok(tok, "--")) {
        this.next();
        if (e.t === "var") e = { t: "post", op: tok.text, name: e.name };
        else throw new Error(`${tok.text} needs a variable`);
      } else if (this.isTok(tok, "[") && e.t === "var") {
        this.next();
        const idx = this.parseExpr();
        this.expect("]");
        e = { t: "index", name: e.name, idx };
      } else if (this.isTok(tok, "[") && e.t === "index" && !e.idx2) {
        this.next();
        const idx2 = this.parseExpr();
        this.expect("]");
        e = { ...e, idx2 };
      } else if (this.isTok(tok, ".")) {
        this.next();
        const member = this.next();
        if (this.match("(")) {
          const args = this.parseArgs();
          this.expect(")");
          e = { t: "member", base: e, name: member.text, args, line: member.line };
        } else {
          e = { t: "member", base: e, name: member.text, args: null, line: member.line };
        }
      } else {
        break;
      }
    }
    return e;
  }

  private parseArgs(): Expr[] {
    const args: Expr[] = [];
    if (this.peekIs(")")) return args;
    for (;;) {
      args.push(this.parseExpr());
      if (!this.match(",")) break;
    }
    return args;
  }

  private parsePrimary(): Expr {
    const tok = this.next();
    if (tok.kind === "num") {
      return { t: "num", v: Number(tok.text), isFloat: /[.eE]/.test(tok.text) };
    }
    if (tok.kind === "str") return { t: "str", v: tok.text };
    if (tok.kind === "chr") return { t: "chr", v: Number(tok.text) };
    if (this.isTok(tok, "(")) {
      const e = this.parseExpr();
      this.expect(")");
      return e;
    }
    if (tok.kind === "id") {
      if (this.peekIs("(")) {
        this.next();
        const args = this.parseArgs();
        this.expect(")");
        return { t: "call", name: tok.text, args, line: tok.line };
      }
      return { t: "var", name: tok.text, line: tok.line };
    }
    throw new Error(`Line ${tok.line}: unexpected "${tok.text || "end of code"}" in expression`);
  }
}

// ---------------------------------------------------------------------------
// Interpreter
// ---------------------------------------------------------------------------

class ReturnSignal {
  constructor(public value: Value) {}
}
class BreakSignal {}
class ContinueSignal {}
class StoppedSignal {}

function isPunctCode(c: number): boolean {
  return (c >= 33 && c <= 47) || (c >= 58 && c <= 64) || (c >= 91 && c <= 96) || (c >= 123 && c <= 126);
}

function truthy(v: Value): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") return v.length > 0;
  if (isFloat(v)) return v.__f !== 0;
  if (isChar(v)) return v.__c !== 0;
  return v !== null;
}

function num(v: Value): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "string") return Number(v) || 0;
  if (isFloat(v)) return v.__f;
  if (isChar(v)) return v.__c;
  return 0;
}

/** Wrap an integer into a fixed-width Arduino type (Uno/AVR widths:
 *  int/short 16-bit, long 32-bit, byte/char 8-bit). Real boards wrap on
 *  overflow — int 32767 + 1 is -32768, byte 255 + 1 is 0 — and the
 *  reference studio emulates a real AVR, so the sketch must too. */
function wrapInt(v: number, bits: number, signed: boolean): number {
  const mod = 2 ** bits;
  let x = Math.trunc(v) % mod;
  if (x < 0) x += mod;
  if (signed && x >= 2 ** (bits - 1)) x -= mod;
  return x;
}

/** Coerce a value into a declared Arduino type (truncation, boxing,
 *  fixed-width wrap). `type` may be a phrase: "unsigned long" etc. */
function coerce(type: string, v: Value): Value {
  const words = type.split(/\s+/).filter(Boolean);
  const unsigned = words.includes("unsigned");
  const base = words.find((w) => !["unsigned", "signed", "const", "static", "volatile"].includes(w)) ?? "int";
  switch (base) {
    case "float":
    case "double":
      return { __f: num(v) };
    case "char":
      return unsigned
        ? Math.floor(num(v)) & 0xff
        : { __c: Math.floor(num(v)) & 0xff };
    case "byte":
    case "uint8_t":
      return wrapInt(num(v), 8, false);
    case "int8_t":
      return wrapInt(num(v), 8, true);
    case "bool":
    case "boolean":
      return truthy(v);
    case "String":
      return formatValue(v);
    case "short":
    case "int16_t":
      return wrapInt(num(v), 16, !unsigned);
    case "word":
    case "size_t":
    case "uint16_t":
      return wrapInt(num(v), 16, false);
    case "int":
      // Bare "unsigned" is unsigned int (16-bit on Uno).
      return wrapInt(num(v), 16, !unsigned);
    case "long":
    case "int32_t":
      return wrapInt(num(v), 32, !unsigned);
    case "uint32_t":
      return wrapInt(num(v), 32, false);
    case "uint64_t":
    case "int64_t":
      return Math.trunc(num(v));
    default:
      return v;
  }
}

/** Arduino Print::printFloat spelling for non-finite / overflow values. */
function formatFloatArduino(f: number, digits: number): string {
  if (Number.isNaN(f)) return "nan";
  if (!Number.isFinite(f)) return f > 0 ? "inf" : "-inf";
  if (f > 4294967040) return "ovf";
  if (f < -4294967040) return "-ovf";
  return f.toFixed(digits);
}

export function formatValue(v: Value): string {
  if (typeof v === "string") return v;
  if (typeof v === "boolean") return v ? "1" : "0";
  if (isChar(v)) return String.fromCharCode(v.__c);
  if (isFloat(v)) return formatFloatArduino(v.__f, 2); // Arduino prints floats at 2dp
  if (typeof v === "number") {
    if (Number.isInteger(v)) return String(v);
    return formatFloatArduino(v, 2);
  }
  if (Array.isArray(v)) return v.map(formatValue).join(", ");
  return "";
}

/** Serial.print(value, format): HEX/DEC/OCT/BIN for ints, digits for floats. */
function formatSerialValue(v: Value, format: Value): string {
  const f = Math.floor(num(format));
  if (isFloat(v) || (typeof v === "number" && !Number.isInteger(v))) {
    return formatFloatArduino(num(v), Math.max(0, Math.min(10, f)));
  }
  const n = Math.trunc(num(v));
  // Arduino prints non-decimal bases as unsigned long: -1 HEX = FFFFFFFF.
  if (f === 16) return (n >>> 0).toString(16).toUpperCase();
  if (f === 8) return (n >>> 0).toString(8);
  if (f === 2) return (n >>> 0).toString(2);
  return String(n);
}

class Interpreter {
  private globals = new Map<string, Value>();
  private servoPins = new Map<string, number>();
  private servoAngles = new Map<string, number>();
  /** UART simulated packets: one packet per delay cycle, so
   *  while (link.available()) { link.read(); } terminates. */
  private uartConsumed = new Set<string>();
  /** static locals persist across loop() iterations, keyed by decl stmt. */
  private statics = new Map<Stmt, Map<string, Value>>();
  private steps = 0;
  /** Sketch-set ADC resolution (analogReadResolution); null = native. */
  private adcResolution: number | null = null;
  /** Seeded like a real board: avr-libc rand() starts from seed 1, so an
   *  unseeded sketch repeats the same random() sequence after every
   *  reset until it calls randomSeed(n). Never Math.random(): a dice /
   *  reaction run must be reproducible (evidence bundle v4) and the
   *  student sees the same truth a physical Uno would give. */
  private randState = 1;
  private nextRandom(): number {
    // avr-libc-style LCG: deterministic from the default seed above,
    // re-seeded by randomSeed(n) in the sketch.
    this.randState = (Math.imul(this.randState, 1103515245) + 12345) >>> 0;
    return ((this.randState >>> 16) & 0x7fff) / 0x8000;
  }
  private callDepth = 0;
  /** Serial truth: nothing prints before Serial.begin() (real Arduino
   *  drops it), and the student is told once, by name, why. */
  private serialBegun = false;
  private serialWarned = false;
  private serialGate(): boolean {
    if (this.serialBegun) return true;
    if (!this.serialWarned) {
      this.serialWarned = true;
      this.hooks.serial("⚠ Serial not started — add Serial.begin(9600); in setup() or nothing prints. Readings are UNKNOWN until then.", true);
    }
    return false;
  }
  /** Declared Arduino type per variable, per scope — drives fixed-width
   *  wrap on assignment (int16/byte/uint/long like a real Uno). */
  private varTypes = new WeakMap<Map<string, Value>, Map<string, string>>();

  private setVarType(scope: Map<string, Value>, name: string, type: string): void {
    let m = this.varTypes.get(scope);
    if (!m) { m = new Map(); this.varTypes.set(scope, m); }
    m.set(name, type);
  }
  private varType(scope: Map<string, Value>, name: string): string | undefined {
    return this.varTypes.get(scope)?.get(name) ?? this.varTypes.get(this.globals)?.get(name);
  }

  constructor(
    private functions: Map<string, FuncDef>,
    private hooks: SimHooks,
  ) {}

  private checkRunning(): void {
    if (!this.hooks.isRunning()) throw new StoppedSignal();
  }

  private async tick(): Promise<void> {
    this.steps++;
    if (this.steps % 4000 === 0) {
      this.checkRunning();
      // Yield so the UI stays responsive in tight loops without delay().
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  async run(globals: Stmt[]): Promise<void> {
    const globalScope = this.globals;
    for (const [k, v] of Object.entries(CONSTANTS)) globalScope.set(k, v);
    for (const stmt of globals) {
      await this.exec(stmt, globalScope);
    }
    const setup = this.functions.get("setup");
    const loop = this.functions.get("loop");
    if (!setup && !loop) {
      throw new Error("Sketch needs setup() and loop() functions");
    }
    if (setup) await this.callFunction(setup, []);
    if (loop) {
      while (this.hooks.isRunning()) {
        try {
          await this.callFunction(loop, []);
        } catch (e) {
          if (e instanceof ReturnSignal) {
            // return inside loop() just ends that iteration
          } else {
            throw e;
          }
        }
        await new Promise((r) => setTimeout(r, 1));
      }
    }
  }

  private async callFunction(fn: FuncDef, args: Value[], refScope?: Map<string, Value>): Promise<Value> {
    // Recursion guard: a function that calls itself without a stopping
    // condition must fail with a readable error, not hang/OOM the tab
    // (a real board would stack-overflow and reset).
    if (this.callDepth >= 100) {
      throw new Error(
        `Function "${fn.name}()" called itself too deeply (over 100 levels) — check the recursion stopping condition (base case)`,
      );
    }
    this.callDepth++;
    try {
      return await this.callFunctionInner(fn, args, refScope);
    } finally {
      this.callDepth--;
    }
  }

  private async callFunctionInner(fn: FuncDef, args: Value[], refScope?: Map<string, Value>): Promise<Value> {
    const scope = new Map<string, Value>();
    for (let i = 0; i < fn.params.length; i++) {
      const p = fn.params[i];
      if (!p) continue;
      const raw = args[i] ?? (p.def ? await this.evalExpr(p.def, scope) : 0);
      scope.set(p.name, Array.isArray(raw) || typeof raw === "string" ? raw : coerce(p.type, raw));
      this.setVarType(scope, p.name, p.type);
    }
    let result: Value = 0;
    try {
      for (const stmt of fn.body) {
        await this.exec(stmt, scope);
      }
    } catch (e) {
      if (e instanceof ReturnSignal) result = e.value;
      else throw e;
    } finally {
      // Persist this function's static locals mutated during the call.
      const collect = (stmts: Stmt[]) => {
        for (const s of stmts) {
          if (s.t === "decl" && s.isStatic) {
            const store = this.statics.get(s);
            if (store) {
              for (const name of store.keys()) {
                if (scope.has(name)) store.set(name, scope.get(name) ?? 0);
              }
            }
          } else if (s.t === "block") collect(s.body);
          else if (s.t === "if") { collect([s.then]); if (s.els) collect([s.els]); }
          else if (s.t === "for" || s.t === "while" || s.t === "dowhile") collect([s.body]);
          else if (s.t === "switch") for (const c of s.cases) collect(c.body);
        }
      };
      collect(fn.body);
      if (refScope) {
        for (const p of fn.params) {
          if (p.ref && scope.has(p.name)) refScope.set(p.name, scope.get(p.name) ?? 0);
        }
      }
    }
    if (fn.returnType === "void" || Array.isArray(result) || typeof result === "string") return result;
    return coerce(fn.returnType, result);
  }

  private lookup(scope: Map<string, Value>, name: string): Value {
    if (scope.has(name)) return scope.get(name) ?? 0;
    if (this.globals.has(name)) return this.globals.get(name) ?? 0;
    throw new Error(`"${name}" is not declared — check the spelling or add a declaration`);
  }

  private assign(scope: Map<string, Value>, name: string, value: Value): void {
    const target = scope.has(name) || !this.globals.has(name) ? scope : this.globals;
    const declared = this.varType(target, name);
    // const means const (B2K lane 12): reassigning it is named, never
    // a silent change of a value the student marked fixed.
    if (declared && /\bconst\b/.test(declared)) {
      throw new Error(`"${name}" is const — its value cannot be changed after declaration. Remove const if it must change, or use a different variable`);
    }
    if (declared && !Array.isArray(value)) {
      target.set(name, coerce(declared, value));
      return;
    }
    const prev = target.get(name);
    // Keep the variable's Arduino type: float stays float, char stays
    // char, int truncates (e.g. int distance = duration * 0.034 / 2).
    let v = value;
    if (prev !== undefined && isFloat(prev) && !Array.isArray(value)) v = { __f: num(value) };
    else if (prev !== undefined && isChar(prev) && !Array.isArray(value)) v = { __c: Math.floor(num(value)) & 0xff };
    else if (typeof prev === "number" && isFloat(value)) v = Math.trunc(value.__f);
    else if (typeof prev === "boolean" && !Array.isArray(value)) v = truthy(value);
    target.set(name, v);
  }

  private async exec(stmt: Stmt, scope: Map<string, Value>): Promise<void> {
    await this.tick();
    switch (stmt.t) {
      case "empty":
        return;
      case "block":
        for (const s of stmt.body) await this.exec(s, scope);
        return;
      case "decl": {
        if (stmt.isStatic) {
          let store = this.statics.get(stmt);
          if (!store) {
            store = new Map();
            this.statics.set(stmt, store);
            for (const d of stmt.decls) {
              store.set(d.name, d.init ? coerce(stmt.type, await this.evalExpr(d.init, scope)) : coerce(stmt.type, 0));
            }
          }
          for (const [name, v] of store) {
            scope.set(name, v);
            this.setVarType(scope, name, stmt.type);
          }
          return;
        }
        for (const d of stmt.decls) {
          this.setVarType(scope, d.name, stmt.type);
          if (d.init) {
            const v = await this.evalExpr(d.init, scope);
            // const char* ssid = "…" keeps the string.
            scope.set(d.name, Array.isArray(v)
              ? v.map((el) => (Array.isArray(el) ? el.map((el2) => coerce(stmt.type, el2)) : coerce(stmt.type, el)))
              : typeof v === "string" ? v : coerce(stmt.type, v));
          } else if (d.size || d.size2) {
            const n = d.size ? Math.max(0, Math.floor(num(await this.evalExpr(d.size, scope)))) : 0;
            if (d.size2) {
              const m = Math.max(0, Math.floor(num(await this.evalExpr(d.size2, scope))));
              scope.set(d.name, Array.from({ length: n }, () => Array.from({ length: m }, () => 0)));
            } else {
              scope.set(d.name, Array.from({ length: n }, () => (/\bchar\b/.test(stmt.type) ? { __c: 0 } : 0)));
            }
          } else {
            scope.set(d.name, coerce(stmt.type, /\bString\b/.test(stmt.type) ? "" : 0));
          }
        }
        return;
      }
      case "switch": {
        const v = await this.evalExpr(stmt.c, scope);
        let start = -1;
        let def = -1;
        for (let i = 0; i < stmt.cases.length; i++) {
          const c = stmt.cases[i];
          if (!c) continue;
          if (c.value === null) def = i;
          else if (num(await this.evalExpr(c.value, scope)) === num(v) ||
            formatValue(await this.evalExpr(c.value, scope)) === formatValue(v)) {
            start = i;
            break;
          }
        }
        if (start < 0) start = def;
        if (start >= 0) {
          try {
            for (let i = start; i < stmt.cases.length; i++) {
              for (const s of stmt.cases[i]?.body ?? []) await this.exec(s, scope);
            }
          } catch (e) {
            if (!(e instanceof BreakSignal)) throw e;
          }
        }
        return;
      }
      case "expr":
        await this.evalExpr(stmt.e, scope);
        return;
      case "if":
        if (truthy(await this.evalExpr(stmt.c, scope))) await this.exec(stmt.then, scope);
        else if (stmt.els) await this.exec(stmt.els, scope);
        return;
      case "for": {
        if (stmt.init) await this.exec(stmt.init, scope);
        let guard = 0;
        while (!stmt.cond || truthy(await this.evalExpr(stmt.cond, scope))) {
          try {
            await this.exec(stmt.body, scope);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (!(e instanceof ContinueSignal)) throw e;
          }
          if (stmt.inc) await this.evalExpr(stmt.inc, scope);
          guard++;
          if (guard % 2000 === 0) {
            this.checkRunning();
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        return;
      }
      case "while": {
        let guard = 0;
        while (truthy(await this.evalExpr(stmt.c, scope))) {
          try {
            await this.exec(stmt.body, scope);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (!(e instanceof ContinueSignal)) throw e;
          }
          guard++;
          if (guard % 2000 === 0) {
            this.checkRunning();
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        return;
      }
      case "dowhile": {
        // Same stop/yield guard as while/for: an infinite do-while must
        // still honour ■ Stop instead of freezing the tab.
        let guard = 0;
        for (;;) {
          try {
            await this.exec(stmt.body, scope);
          } catch (e) {
            if (e instanceof BreakSignal) break;
            if (!(e instanceof ContinueSignal)) throw e;
          }
          if (!truthy(await this.evalExpr(stmt.c, scope))) break;
          guard++;
          if (guard % 2000 === 0) {
            this.checkRunning();
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        return;
      }
      case "return":
        throw new ReturnSignal(stmt.e ? await this.evalExpr(stmt.e, scope) : 0);
      case "break":
        throw new BreakSignal();
      case "continue":
        throw new ContinueSignal();
    }
  }

  private async evalExpr(expr: Expr, scope: Map<string, Value>): Promise<Value> {
    switch (expr.t) {
      case "num":
        return expr.isFloat ? { __f: expr.v } : expr.v;
      case "str":
        return expr.v;
      case "chr":
        return { __c: expr.v };
      case "var":
        try {
          return this.lookup(scope, expr.name);
        } catch {
          throw new Error(`Line ${expr.line}: "${expr.name}" is not declared — check the spelling or add a declaration`);
        }
      case "cast":
        return coerce(expr.type, await this.evalExpr(expr.e, scope));
      case "array": {
        const items: Value[] = [];
        for (const item of expr.items) items.push(await this.evalExpr(item, scope));
        return items;
      }
      case "index": {
        const arr = this.lookup(scope, expr.name);
        const idx = Math.floor(num(await this.evalExpr(expr.idx, scope)));
        if (Array.isArray(arr)) {
          // Out-of-bounds is a real student mistake: name it instead
          // of silently inventing a value (1000-mistake lab).
          if (idx < 0 || idx >= arr.length) {
            throw new Error(`Array "${expr.name}" index ${idx} is out of bounds — it has ${arr.length} element(s), so valid indexes are 0..${arr.length - 1}`);
          }
          const row = arr[idx] ?? 0;
          if (expr.idx2) {
            const idx2 = Math.floor(num(await this.evalExpr(expr.idx2, scope)));
            if (!Array.isArray(row) || idx2 < 0 || idx2 >= row.length) {
              throw new Error(`Array "${expr.name}" second index ${idx2} is out of bounds for row ${idx}`);
            }
            return row[idx2] ?? 0;
          }
          return row;
        }
        if (typeof arr === "string") {
          if (idx < 0 || idx >= arr.length) {
            throw new Error(`String "${expr.name}" index ${idx} is out of range — it has ${arr.length} character(s), so valid indexes are 0..${arr.length - 1}`);
          }
          return { __c: arr.charCodeAt(idx) };
        }
        return 0;
      }
      case "unary": {
        const v = await this.evalExpr(expr.e, scope);
        if (expr.op === "!") return !truthy(v);
        if (expr.op === "-") {
          if (isFloat(v)) return { __f: -v.__f };
          const w = this.exprWidth(expr.e, scope);
          return wrapInt(-num(v), w.bits, w.signed);
        }
        if (expr.op === "~") {
          const w = this.exprWidth(expr.e, scope);
          return wrapInt(~Math.floor(num(v)), w.bits, w.signed);
        }
        return v;
      }
      case "pre": {
        const cur = num(this.lookup(scope, expr.name));
        this.assign(scope, expr.name, expr.op === "++" ? cur + 1 : cur - 1);
        return this.lookup(scope, expr.name);
      }
      case "post": {
        const prev = this.lookup(scope, expr.name);
        const cur = num(prev);
        this.assign(scope, expr.name, expr.op === "++" ? cur + 1 : cur - 1);
        return prev;
      }
      case "ternary":
        return truthy(await this.evalExpr(expr.c, scope))
          ? this.evalExpr(expr.a, scope)
          : this.evalExpr(expr.b, scope);
      case "assign": {
        const rhs = await this.evalExpr(expr.e, scope);
        let value: Value = rhs;
        if (expr.op !== "=") {
          const cur = expr.idx
            ? await this.evalExpr({ t: "index", name: expr.name, idx: expr.idx, idx2: expr.idx2 }, scope)
            : this.lookup(scope, expr.name);
          value = this.applyBinary(expr.op.slice(0, -1), cur, rhs);
        }
        if (expr.idx) {
          const arr = this.lookup(scope, expr.name);
          const idx = Math.floor(num(await this.evalExpr(expr.idx, scope)));
          if (Array.isArray(arr)) {
            if (idx < 0 || idx >= arr.length) {
              throw new Error(`Array "${expr.name}" index ${idx} is out of bounds — it has ${arr.length} element(s), so valid indexes are 0..${arr.length - 1}`);
            }
            if (expr.idx2) {
              const idx2 = Math.floor(num(await this.evalExpr(expr.idx2, scope)));
              const row = arr[idx];
              if (!Array.isArray(row) || idx2 < 0 || idx2 >= row.length) {
                throw new Error(`Array "${expr.name}" second index ${idx2} is out of bounds for row ${idx}`);
              }
              const elemType = this.varType(scope, expr.name);
              row[idx2] = elemType ? coerce(elemType, value) : value;
              return row[idx2] ?? 0;
            }
            const elemType = this.varType(scope, expr.name);
            arr[idx] = elemType ? coerce(elemType, value) : value;
            return arr[idx] ?? 0;
          }
          return value;
        }
        this.assign(scope, expr.name, value);
        return this.lookup(scope, expr.name);
      }
      case "bin": {
        if (expr.op === "&&") {
          const l = await this.evalExpr(expr.l, scope);
          return truthy(l) ? truthy(await this.evalExpr(expr.r, scope)) : false;
        }
        if (expr.op === "||") {
          const l = await this.evalExpr(expr.l, scope);
          return truthy(l) ? true : truthy(await this.evalExpr(expr.r, scope));
        }
        const l = await this.evalExpr(expr.l, scope);
        const r = await this.evalExpr(expr.r, scope);
        const result = this.applyBinary(expr.op, l, r);
        // Wrap intermediate arithmetic at the expression width
        // (B2K-0641/0652): int math wraps at 16 bits on an Uno even
        // when the result is only printed or compared.
        if (typeof result === "number" && ["+", "-", "*", "<<", ">>", "&", "|", "^"].includes(expr.op)) {
          const w = this.exprWidth(expr, scope);
          return wrapInt(result, w.bits, w.signed);
        }
        return result;
      }
      case "call":
        return this.callBuiltinOrFunction(expr.name, expr.args, scope);
      case "member":
        return this.callMember(expr.base, expr.name, expr.args, scope);
    }
  }

  /** C++ usual arithmetic conversions on an Uno-class board: int is
   *  16-bit, so an INTERMEDIATE result wraps too — 30000 + 30000 is
   *  -5536, never 60000, even with no assignment (B2K-0641). A long /
   *  unsigned-long / millis() operand widens the whole expression to
   *  32-bit; char/byte operands promote to int first (B2K-0642). */
  private exprWidth(expr: Expr, scope: Map<string, Value>): { bits: number; signed: boolean } {
    switch (expr.t) {
      case "num":
        return expr.v > 32767 || expr.v < -32768
          ? { bits: 32, signed: expr.v <= 2147483647 }
          : { bits: 16, signed: true };
      case "var":
      case "index":
      case "pre":
      case "post": {
        const type = this.varType(scope, expr.name) ?? "";
        const words = type.split(/\s+/);
        if (words.includes("long") || words.includes("int32_t") || words.includes("uint32_t"))
          return { bits: 32, signed: !words.includes("unsigned") && !words.includes("uint32_t") };
        if (words.includes("unsigned") || words.includes("word") || words.includes("uint16_t") || words.includes("size_t"))
          return { bits: 16, signed: false };
        return { bits: 16, signed: true };
      }
      case "cast": {
        const words = expr.type.split(/\s+/);
        if (words.includes("long") || words.includes("int32_t") || words.includes("uint32_t"))
          return { bits: 32, signed: !words.includes("unsigned") && !words.includes("uint32_t") };
        if (words.includes("unsigned") || words.includes("word") || words.includes("uint16_t"))
          return { bits: 16, signed: false };
        return { bits: 16, signed: true };
      }
      case "call":
        // millis()/micros()/pulseIn() return unsigned long on Arduino.
        if (expr.name === "millis" || expr.name === "micros" || expr.name === "pulseIn")
          return { bits: 32, signed: false };
        return { bits: 16, signed: true };
      case "bin": {
        const l = this.exprWidth(expr.l, scope);
        const r = this.exprWidth(expr.r, scope);
        if (l.bits === 32 || r.bits === 32)
          return { bits: 32, signed: l.signed && r.signed };
        return { bits: 16, signed: l.signed && r.signed };
      }
      case "unary":
        return this.exprWidth(expr.e, scope);
      case "ternary": {
        const a = this.exprWidth(expr.a, scope);
        const b = this.exprWidth(expr.b, scope);
        return a.bits === 32 || b.bits === 32
          ? { bits: 32, signed: a.signed && b.signed }
          : { bits: 16, signed: a.signed && b.signed };
      }
      default:
        return { bits: 16, signed: true };
    }
  }

  private applyBinary(op: string, l: Value, r: Value): Value {
    if (op === "+" && (typeof l === "string" || typeof r === "string")) {
      return formatValue(l) + formatValue(r);
    }
    const a = num(l);
    const b = num(r);
    const floaty = isFloat(l) || isFloat(r);
    switch (op) {
      case "+": return floaty ? { __f: a + b } : a + b;
      case "-": return floaty ? { __f: a - b } : a - b;
      case "*": return floaty ? { __f: a * b } : a * b;
      case "/":
        // Integer division by zero crashes a real board; name the
        // mistake instead of silently printing 0. Float /0 is inf.
        if (b === 0 && !floaty) throw new Error("Division by zero — check the divisor before dividing (it was 0)");
        // Arduino: int/int truncates (7/2 = 3); any float operand floats.
        return floaty ? { __f: a / b } : Math.trunc(a / b);
      case "%":
        if (Math.trunc(b) === 0) throw new Error("Modulo by zero (x % 0) — check the divisor before using %");
        return Math.trunc(a) % Math.trunc(b);
      case "==": return typeof l === "string" || typeof r === "string" ? formatValue(l) === formatValue(r) : a === b;
      case "!=": return typeof l === "string" || typeof r === "string" ? formatValue(l) !== formatValue(r) : a !== b;
      case "<": return a < b;
      case ">": return a > b;
      case "<=": return a <= b;
      case ">=": return a >= b;
      case "&": return Math.floor(a) & Math.floor(b);
      case "|": return Math.floor(a) | Math.floor(b);
      case "^": return Math.floor(a) ^ Math.floor(b);
      case "<<":
      case ">>": {
        const n = Math.floor(b);
        if (n < 0 || n >= 32) {
          throw new Error(`Shift count ${n} is out of range — a shift must be 0..31 (check the value after ${op})`);
        }
        return op === "<<" ? Math.floor(a) << n : Math.floor(a) >> n;
      }
      default: throw new Error(`Operator "${op}" is not supported`);
    }
  }

  private async evalArgs(args: Expr[], scope: Map<string, Value>): Promise<Value[]> {
    const out: Value[] = [];
    for (const a of args) out.push(await this.evalExpr(a, scope));
    return out;
  }

  private async callBuiltinOrFunction(name: string, argExprs: Expr[], scope: Map<string, Value>): Promise<Value> {
    const userFn = this.functions.get(name);
    if (userFn) {
      const values = await this.evalArgs(argExprs, scope);
      // Reference params write back into the caller's variables.
      const refScope = new Map<string, Value>();
      userFn.params.forEach((p, i) => { if (p.ref) refScope.set(p.name, values[i] ?? 0); });
      const result = await this.callFunction(userFn, values, refScope);
      userFn.params.forEach((p, i) => {
        const arg = argExprs[i];
        if (p.ref && arg?.t === "var" && refScope.has(p.name)) {
          this.assign(scope, arg.name, refScope.get(p.name) ?? 0);
        }
      });
      return result;
    }
    if (name === "sizeof") {
      const arg = argExprs[0];
      if (arg?.t === "var") {
        if (TYPE_WORDS.has(arg.name)) return arg.name === "char" || arg.name === "byte" ? 1 : arg.name === "long" || arg.name === "float" || arg.name === "double" ? 4 : 2;
        try {
          const v = this.lookup(scope, arg.name);
          if (Array.isArray(v)) return v.length * 2;
          if (typeof v === "string") return v.length + 1;
        } catch { /* fall through */ }
      }
      if (arg?.t === "index") return 2;
      if (arg?.t === "str") return arg.v.length + 1;
      return 2;
    }
    if (name === "sprintf" || name === "snprintf") {
      const bufArg = argExprs[0];
      const fmtIdx = name === "snprintf" ? 2 : 1;
      const fmt = formatValue(await this.evalExpr(argExprs[fmtIdx] ?? { t: "str", v: "" }, scope));
      const rest = await this.evalArgs(argExprs.slice(fmtIdx + 1), scope);
      let i = 0;
      const out = fmt.replace(/%([-+ 0#]*)(\d+)?(?:\.(\d+))?([diufFeEgGxXosc%])/g, (_m, _flags, width, prec, spec) => {
        if (spec === "%") return "%";
        const v = rest[i++] ?? 0;
        let s: string;
        if (spec === "s") s = formatValue(v);
        else if (spec === "c") s = String.fromCharCode(Math.floor(num(v)));
        else if ("fFeEgG".includes(spec)) s = num(v).toFixed(prec !== undefined ? Number(prec) : 2);
        else if (spec === "x" || spec === "X") s = Math.floor(num(v)).toString(16)[spec === "X" ? "toUpperCase" : "toLowerCase"]();
        else if (spec === "o") s = Math.floor(num(v)).toString(8);
        else s = String(Math.trunc(num(v)));
        return width ? s.padStart(Number(width), _flags.includes("0") ? "0" : " ") : s;
      });
      if (bufArg?.t === "var") this.assign(scope, bufArg.name, out);
      return out.length;
    }
    if (name === "bitSet" || name === "bitClear" || name === "bitWrite") {
      const values = await this.evalArgs(argExprs, scope);
      const base = Math.floor(num(values[0] ?? 0));
      const bitPos = Math.floor(num(values[1] ?? 0));
      if (bitPos < 0 || bitPos >= 32) {
        throw new Error(`${name}() bit position ${bitPos} is out of range — bits are numbered 0..31`);
      }
      const mask = 2 ** bitPos;
      const isSet = Math.floor(base / mask) % 2 !== 0;
      const wantSet = name === "bitSet" ? true : name === "bitClear" ? false : truthy(values[2] ?? 0);
      const result = wantSet === isSet ? base : wantSet ? base + mask : base - mask;
      const target = argExprs[0];
      if (target?.t === "var") this.assign(scope, target.name, result);
      return result;
    }
    const args = await this.evalArgs(argExprs, scope);
    const a = (i: number) => num(args[i] ?? 0);
    switch (name) {
      case "pinMode":
        this.hooks.pinMode(Math.floor(a(0)), Math.floor(a(1)));
        return 0;
      case "digitalWrite":
        this.hooks.digitalWrite(Math.floor(a(0)), a(1) ? 1 : 0);
        return 0;
      case "analogWrite":
        this.hooks.analogWrite(Math.floor(a(0)), Math.max(0, Math.min(255, Math.round(a(1)))));
        return 0;
      case "digitalRead":
        return this.hooks.digitalRead(Math.floor(a(0)));
      case "analogRead": {
        const native = this.hooks.analogRead(Math.floor(a(0)));
        const nativeBits = this.hooks.adcBits?.() ?? 10;
        if (this.adcResolution === null || this.adcResolution === nativeBits) return native;
        const scaled = Math.floor(native * (2 ** this.adcResolution) / (2 ** nativeBits));
        return Math.max(0, Math.min(2 ** this.adcResolution - 1, scaled));
      }
      case "delay":
        this.checkRunning();
        this.uartConsumed.clear();
        await this.hooks.delay(Math.max(0, a(0)));
        this.checkRunning();
        return 0;
      case "delayMicroseconds":
        await this.hooks.delay(Math.max(0, a(0)) / 1000);
        return 0;
      case "millis":
        return Math.floor(this.hooks.nowMs());
      case "micros":
        return Math.floor(this.hooks.nowMs() * 1000);
      case "pulseIn":
        return this.hooks.pulseIn(
          Math.floor(a(0)),
          args.length >= 2 ? Math.floor(a(1)) : 1,
          args.length >= 3 ? Math.floor(a(2)) : undefined,
        );
      case "map": {
        // Arduino map() is long-integer math: it truncates toward zero,
        // never rounds (map(512,0,1023,0,255) is 127 on a real board).
        const [x, inMin, inMax, outMin, outMax] = [a(0), a(1), a(2), a(3), a(4)];
        if (inMax === inMin) return outMin;
        return Math.trunc(((x - inMin) * (outMax - outMin)) / (inMax - inMin)) + outMin;
      }
      case "constrain":
        return Math.max(a(1), Math.min(a(2), a(0)));
      case "min":
        return Math.min(a(0), a(1));
      case "max":
        return Math.max(a(0), a(1));
      case "abs":
        return Math.abs(a(0));
      case "sin": return { __f: Math.sin(a(0)) };
      case "cos": return { __f: Math.cos(a(0)) };
      case "tan": return { __f: Math.tan(a(0)) };
      case "asin": return { __f: Math.asin(a(0)) };
      case "acos": return { __f: Math.acos(a(0)) };
      case "atan": return { __f: Math.atan(a(0)) };
      case "atan2": return { __f: Math.atan2(a(0), a(1)) };
      case "sinh": return { __f: Math.sinh(a(0)) };
      case "cosh": return { __f: Math.cosh(a(0)) };
      case "tanh": return { __f: Math.tanh(a(0)) };
      case "exp": return { __f: Math.exp(a(0)) };
      case "log": return { __f: Math.log(a(0)) };
      case "log10": return { __f: Math.log10(a(0)) };
      case "sqrt":
        return { __f: Math.sqrt(a(0)) }; // sqrt(-1) = nan, never fake 0.00
      case "pow":
        return { __f: Math.pow(a(0), a(1)) };
      case "sq": return isFloat(args[0] ?? 0) ? { __f: a(0) * a(0) } : a(0) * a(0);
      case "floor": return { __f: Math.floor(a(0)) };
      case "ceil": return { __f: Math.ceil(a(0)) };
      case "round": return { __f: Math.round(a(0)) };
      case "trunc": return { __f: Math.trunc(a(0)) };
      case "fabs": return { __f: Math.abs(a(0)) };
      case "fmod": return { __f: a(1) === 0 ? 0 : a(0) % a(1) };
      case "radians": return { __f: (a(0) * Math.PI) / 180 };
      case "degrees": return { __f: (a(0) * 180) / Math.PI };
      case "F": return args[0] ?? ""; // flash-string macro: same text in the simulator
      case "isDigit":
      case "isdigit": return a(0) >= 48 && a(0) <= 57 ? 1 : 0;
      case "isAlphaNumeric": return ((a(0) >= 48 && a(0) <= 57) || (a(0) >= 65 && a(0) <= 90) || (a(0) >= 97 && a(0) <= 122)) ? 1 : 0;
      case "isUpperCase": return a(0) >= 65 && a(0) <= 90 ? 1 : 0;
      case "isLowerCase": return a(0) >= 97 && a(0) <= 122 ? 1 : 0;
      case "isSpace": return [9, 10, 11, 12, 13, 32].includes(Math.floor(a(0))) ? 1 : 0;
      case "isAscii": return a(0) >= 0 && a(0) <= 127 ? 1 : 0;
      case "isControl": return (a(0) >= 0 && a(0) <= 31) || a(0) === 127 ? 1 : 0;
      case "isGraph": return a(0) >= 33 && a(0) <= 126 ? 1 : 0;
      case "isPrintable": return a(0) >= 32 && a(0) <= 126 ? 1 : 0;
      case "isPunctuation": return isPunctCode(Math.floor(a(0))) ? 1 : 0;
      case "isHexadecimalDigit": return ((a(0) >= 48 && a(0) <= 57) || (a(0) >= 65 && a(0) <= 70) || (a(0) >= 97 && a(0) <= 102)) ? 1 : 0;
      case "isAlpha":
      case "isalpha": return (a(0) >= 65 && a(0) <= 90) || (a(0) >= 97 && a(0) <= 122) ? 1 : 0;
      case "isalnum": return ((a(0) >= 48 && a(0) <= 57) || (a(0) >= 65 && a(0) <= 90) || (a(0) >= 97 && a(0) <= 122)) ? 1 : 0;
      case "isspace": return [9, 10, 13, 32].includes(Math.floor(a(0))) ? 1 : 0;
      case "toupper": return { __c: a(0) >= 97 && a(0) <= 122 ? a(0) - 32 : Math.floor(a(0)) };
      case "tolower": return { __c: a(0) >= 65 && a(0) <= 90 ? a(0) + 32 : Math.floor(a(0)) };
      case "bit": return 2 ** Math.floor(a(0));
      case "bitRead": return Math.floor(Math.floor(a(0)) / 2 ** Math.floor(a(1))) % 2 !== 0 ? 1 : 0;
      case "lowByte": return Math.floor(a(0)) & 0xff;
      case "highByte": return (Math.floor(a(0)) >> 8) & 0xff;
      case "word":
      case "makeWord":
        return args.length >= 2 ? ((Math.floor(a(0)) & 0xff) << 8) | (Math.floor(a(1)) & 0xff) : Math.floor(a(0)) & 0xffff;
      case "analogReadResolution": {
        const bits = Math.floor(a(0));
        this.adcResolution = bits >= 1 && bits <= 16 ? bits : null;
        return 0;
      }
      case "shiftOut":
        this.hooks.shiftOut?.(Math.floor(a(0)), Math.floor(a(3)) & 0xff);
        return 0;
      case "analogReference":
      case "analogWriteResolution":
        return 0;
      case "shiftIn":
        return 0;
      case "isnan": return Number.isNaN(a(0)) ? 1 : 0;
      case "isinf": return !Number.isFinite(a(0)) && !Number.isNaN(a(0)) ? 1 : 0;
      case "random": {
        const r = this.nextRandom();
        if (args.length >= 2) return Math.floor(a(0) + r * (a(1) - a(0)));
        return Math.floor(r * Math.max(1, a(0)));
      }
      case "tone":
        // Arduino tone(pin, freq) and tone(pin, freq, durationMs) — the
        // duration form stops itself; the host schedules the stop.
        this.hooks.tone?.(
          Math.floor(a(0)),
          Math.round(a(1)),
          args.length >= 3 ? Math.max(0, a(2)) : undefined,
        );
        return 0;
      case "noTone":
        this.hooks.noTone?.(Math.floor(a(0)));
        return 0;
      case "randomSeed":
        this.randState = (Math.floor(a(0)) >>> 0) || 1;
        return 0;
      case "attachInterrupt":
      case "detachInterrupt":
      case "interrupts":
      case "noInterrupts":
        return 0;
      case "String":
        return args.length >= 2 && typeof args[1] === "number"
          ? formatSerialValue(args[0] ?? "", args[1])
          : formatValue(args[0] ?? "");
      case "int":
      case "long":
      case "byte":
      case "char":
      case "bool":
      case "float":
      case "double":
        return coerce(name, args[0] ?? 0);
      default:
        throw new Error(`Function "${name}()" is not supported in this simulator — check the spelling or use a supported Arduino function`);
    }
  }

  private async callMember(base: Expr, name: string, argExprs: Expr[] | null, scope: Map<string, Value>): Promise<Value> {
    const obj = base.t === "var" ? base.name : "";
    const args = argExprs ? await this.evalArgs(argExprs, scope) : [];
    const first = args[0] ?? "";
    const printText = () =>
      args.length >= 2 ? formatSerialValue(first, args[1] ?? 10) : formatValue(first);

    if (obj === "Serial") {
      switch (name) {
        case "begin":
          this.serialBegun = true;
          return 0;
        case "end":
          this.serialBegun = false;
          return 0;
        case "flush":
        case "setTimeout":
          return 0;
        case "print":
          if (!this.serialGate()) return 0;
          this.hooks.serial(printText(), false);
          return printText().length;
        case "println": {
          if (!this.serialGate()) return 0;
          const t = args.length ? printText() : "";
          this.hooks.serial(t, true);
          return t.length + 2; // bytes incl. CRLF, like Arduino
        }
        case "available":
          return this.serialBegun ? this.hooks.serialAvailable() : 0;
        case "read":
          return this.serialBegun ? this.hooks.serialRead() : -1;
        case "peek":
          return this.serialBegun && this.hooks.serialPeek ? this.hooks.serialPeek() : -1;
        case "write":
          if (!this.serialGate()) return 0;
          if (typeof first === "string") this.hooks.serial(first, false);
          else this.hooks.serial(String.fromCharCode(Math.floor(num(first))), false);
          return 1;
        case "readString":
        case "readStringUntil": {
          const term = name === "readStringUntil" ? Math.floor(num(first)) : -1;
          let out = "";
          for (let i = 0; i < 256; i++) {
            const c = this.hooks.serialRead();
            if (c < 0 || c === term) break;
            out += String.fromCharCode(c);
          }
          return out;
        }
        case "parseInt":
        case "parseFloat": {
          let s = "";
          for (let i = 0; i < 64; i++) {
            const c = this.hooks.serialRead();
            if (c < 0) break;
            const ch = String.fromCharCode(c);
            if (/[0-9.+-]/.test(ch)) s += ch;
            else if (s) break;
          }
          return name === "parseInt" ? parseInt(s, 10) || 0 : { __f: parseFloat(s) || 0 };
        }
        case "find":
          return 0;
        default:
          throw new Error(`Serial.${name}() does not exist — check the spelling (print, println, available, read, peek)`);
      }
    }

    // Displays: OLED (display/oled/u8g2) and LCD objects print to the
    // bench display pane; setup calls are accepted like the real libs.
    if (["display", "oled", "u8g2", "lcd", "screen", "tft"].includes(obj)) {
      switch (name) {
        case "clearDisplay":
        case "clearBuffer":
        case "clear":
          this.hooks.oledClear();
          return 0;
        case "print":
          this.hooks.oled(printText(), false);
          return 0;
        case "println":
          this.hooks.oled(args.length ? printText() : "", true);
          return 0;
        case "write":
          this.hooks.oled(String.fromCharCode(Math.floor(num(first))), false);
          return 1;
        default:
          // begin, setCursor, setTextSize, setTextColor, display,
          // sendBuffer, setFont, backlight, init, home...
          return 0;
      }
    }
    if (obj === "Wire" || obj === "SPI" || obj === "EEPROM") {
      if (name === "read") return 0;
      if (name === "available") return 0;
      return 0;
    }

    // Servo objects: arm.attach(9); arm.write(angle); arm.read();
    if (name === "attach") {
      this.servoPins.set(obj, Math.floor(num(first)));
      if (!this.servoAngles.has(obj)) this.servoAngles.set(obj, 90);
      return 0;
    }
    if ((name === "write" || name === "writeMicroseconds") && this.servoPins.has(obj)) {
      const pin = this.servoPins.get(obj) ?? 9;
      const raw = num(first);
      const angle = name === "writeMicroseconds" ? ((raw - 544) / (2400 - 544)) * 180 : raw;
      const clamped = Math.max(0, Math.min(180, angle));
      this.servoAngles.set(obj, clamped);
      this.hooks.servoWrite?.(pin, clamped);
      return 0;
    }
    if (name === "attached") return this.servoPins.has(obj) ? 1 : 0;
    if (name === "detach") {
      this.servoPins.delete(obj);
      return 0;
    }

    // Library sensor objects read only the correctly wired part:
    // DHT on its exact DATA pin, I2C parts only when SDA/SCL land on
    // the board I2C pins and power is correct, UART modules only when
    // TX/RX are crossed to the declared SoftwareSerial pins.
    // Unwired/miswired = NaN/0/UNKNOWN, never a value borrowed from
    // an analog pin or another sensor (output-truth audit 2026-12-21).
    if (name === "read" && this.servoPins.has(obj)) return Math.round(this.servoAngles.get(obj) ?? 90);
    const libType = String(this.globals.get(`__lib_type_${obj}`) ?? "");
    const i2c = libType ? this.hooks.i2cSensor?.(libType) ?? null : null;
    if (name === "readTemperature" || name === "readHumidity") {
      const pin = num(this.globals.get(`__dht_pin_${obj}`) ?? -1);
      if (pin >= 0 || libType === "DHT") {
        const v = this.hooks.dhtReading?.(pin, name === "readTemperature" ? "temperature" : "humidity") ?? null;
        return { __f: v ?? NaN };
      }
      if (!i2c) return { __f: NaN };
      return { __f: name === "readTemperature" ? i2c.quantity : i2c.quantity2 };
    }
    if (name === "read" && (libType === "Encoder" || libType === "HX711")) {
      const rxPin = num(this.globals.get(`__lib_arg0_${obj}`) ?? -1);
      const txPin = num(this.globals.get(`__lib_arg1_${obj}`) ?? -1);
      const raw = rxPin >= 0 ? this.hooks.uartLinkRaw?.(rxPin, txPin) ?? null : null;
      return raw === null ? 0 : raw;
    }
    if (name === "read" && libType === "DHT") {
      const pin = num(this.globals.get(`__dht_pin_${obj}`) ?? -1);
      return (this.hooks.dhtReading?.(pin, "temperature") ?? null) === null ? 0 : 1;
    }
    if (["touched", "getTilt", "readTilt", "getAngleX", "getAngleY", "readPressure",
      "readAltitude", "getIR", "IAQmeasure", "readLux", "readGesture", "gestureAvailable",
      "getCurrent_mA", "getBusVoltage_V", "readObjectTempC", "readAmbientTempC",
      "blobPercent", "readBlob", "readHeading", "getHeading", "readValue",
      "readADC_SingleEnded", "getHeartRate", "readCommand", "getSignalQuality",
      "packetRssi", "parsePacket", "satellites", "fixQuality"].includes(name)) {
      // UART/app link objects (SoftwareSerial, VirtualApp, TinyGPS on
      // declared pins) read the module slider through the crossed
      // TX/RX wiring; I2C objects read through the bus hook.
      const rxPin = num(this.globals.get(`__lib_arg0_${obj}`) ?? -1);
      const txPin = num(this.globals.get(`__lib_arg1_${obj}`) ?? -1);
      const uartRaw = rxPin >= 0 ? this.hooks.uartLinkRaw?.(rxPin, txPin) ?? null : null;
      const raw = i2c?.raw ?? uartRaw;
      const qty = i2c?.quantity ?? (uartRaw === null ? null : (uartRaw / 1023) * 100);
      if (raw === null || qty === null) {
        return name === "readPressure" || name === "getTilt" || name === "readTilt" ||
          name === "getAngleX" || name === "getAngleY" || name === "getBusVoltage_V" ||
          name === "readObjectTempC" || name === "readAmbientTempC" || name === "readLux"
          ? { __f: NaN } : 0;
      }
      switch (name) {
        case "touched": {
          const pads = Math.round((raw / 1023) * 12);
          return pads <= 0 ? 0 : (1 << pads) - 1;
        }
        case "readPressure": return { __f: qty * 100 }; // slider hPa -> Pa
        case "readAltitude": return { __f: Math.max(0, (1013 - qty) * 8.5) };
        case "getIR": return Math.round(raw * 40);
        case "IAQmeasure": return 1;
        case "readGesture": return Math.floor((raw / 1023) * 4);
        case "gestureAvailable": return raw > 60 ? 1 : 0;
        case "getBusVoltage_V": return { __f: 5.0 };
        case "readADC_SingleEnded": return Math.round(raw * 16);
        case "packetRssi": return Math.round(-120 + (raw / 1023) * 60);
        case "parsePacket": return raw > 60 ? 1 : 0;
        case "satellites": return Math.round((raw / 1023) * 12);
        case "fixQuality": return raw >= 700 ? 1 : 0;
        case "getSignalQuality": return Math.round((raw / 1023) * 31);
        case "readCommand": return Math.round(qty);
        default: return { __f: qty };
      }
    }
    if (name === "TVOC" || name === "eCO2") {
      if (!i2c) return 0;
      return name === "TVOC" ? Math.round(i2c.quantity) : Math.round(400 + i2c.quantity * 2);
    }
    // SoftwareSerial / VirtualApp link: available/read serve the
    // simulated packet byte from the wired module's slider.
    if ((name === "available" || name === "read" || name === "peek") &&
        (libType === "SoftwareSerial" || libType === "VirtualApp" || libType === "TinyGPSPlus" || libType === "TinyGPS")) {
      const rxPin = num(this.globals.get(`__lib_arg0_${obj}`) ?? -1);
      const txPin = num(this.globals.get(`__lib_arg1_${obj}`) ?? -1);
      const raw = rxPin >= 0 ? this.hooks.uartLinkRaw?.(rxPin, txPin) ?? null : null;
      if (name === "available") return raw === null || this.uartConsumed.has(obj) ? 0 : 1;
      if (name === "read") this.uartConsumed.add(obj);
      return raw === null ? -1 : Math.round((raw / 1023) * 255);
    }
    if (name === "getKey" || name === "getKeys" || name === "waitForKey") {
      const k = this.hooks.keypadKey?.() ?? 0;
      return k ? { __c: k } : 0;
    }
    if (name === "isPressed") return (this.hooks.keypadKey?.() ?? 0) === Math.floor(num(first)) ? 1 : 0;

    // Virtual comms libraries (simulated model — no real network,
    // account or radio): WiFi / BluetoothSerial / TinyGPS / LoRa /
    // SoftwareSerial / GSM objects accept the standard calls; status
    // reports the virtual link, GPS reports no fix (UNKNOWN, honest).
    const commsObj = /^(WiFi|Bluetooth|BT|SerialBT|gps|GPS|LoRa|gsm|GSM|sim800|modem|btSerial|softSerial|espSerial|mqtt|client|server|http|radio|nrf|rf24)$/i.test(obj);
    if (commsObj || ["status", "localIP", "RSSI", "parsePacket", "packetRssi", "encode", "location", "satellites", "speed", "course", "altitude", "isValid", "isUpdated", "lat", "lng", "age", "value"].includes(name)) {
      switch (name) {
        case "status": return 3; // WL_CONNECTED (virtual link)
        case "localIP": return "virtual-link";
        case "RSSI":
        case "packetRssi": return -55;
        case "available": return 0;
        case "read": return -1;
        case "parsePacket": return 0;
        case "isValid": {
          const rxPin = num(this.globals.get(`__lib_arg0_${obj}`) ?? -1);
          const txPin = num(this.globals.get(`__lib_arg1_${obj}`) ?? -1);
          const raw = rxPin >= 0 ? this.hooks.uartLinkRaw?.(rxPin, txPin) ?? null : null;
          return raw !== null && raw >= 700 ? 1 : 0;
        }
        case "lat":
        case "lng":
        case "value": return { __f: 0 };
        case "age": return 9999;
        case "print":
          this.hooks.serial(`[${obj} virtual] ${printText()}`, false);
          return 0;
        case "println":
          this.hooks.serial(`[${obj} virtual] ${args.length ? printText() : ""}`, true);
          return 0;
        case "write":
          return 1;
        default:
          // begin, connect, disconnect, beginPacket, endPacket, encode,
          // setTxPower, softAP, mode, config, publish, subscribe...
          return 0;
      }
    }
    if (argExprs === null) {
      // Member value access on a virtual object (gps.location etc.)
      return 0;
    }

    // String methods
    const target = (() => {
      try {
        return this.lookup(scope, obj);
      } catch {
        return "";
      }
    })();
    if (typeof target === "string") {
      const s2 = formatValue(first);
      switch (name) {
        case "length": return target.length;
        case "toInt": return parseInt(target, 10) || 0;
        case "toFloat": return { __f: parseFloat(target) || 0 };
        case "charAt": return { __c: target.charCodeAt(Math.floor(num(first))) || 0 };
        case "substring": return target.substring(Math.floor(num(first)), args.length >= 2 ? Math.floor(num(args[1] ?? 0)) : undefined);
        case "indexOf": return target.indexOf(s2);
        case "lastIndexOf": return target.lastIndexOf(s2);
        case "equals": return target === s2 ? 1 : 0;
        case "equalsIgnoreCase": return target.toLowerCase() === s2.toLowerCase() ? 1 : 0;
        case "startsWith": return target.startsWith(s2, args.length >= 2 ? Math.floor(num(args[1] ?? 0)) : 0) ? 1 : 0;
        case "endsWith": return target.endsWith(s2) ? 1 : 0;
        case "compareTo": {
          const n = Math.min(target.length, s2.length);
          for (let i = 0; i < n; i++) {
            const d = target.charCodeAt(i) - s2.charCodeAt(i);
            if (d !== 0) return d;
          }
          return target.length - s2.length;
        }
        // Arduino String mutators change the variable in place
        // (s.toUpperCase(); Serial.println(s); prints upper case).
        case "toUpperCase": { const v = target.toUpperCase(); this.assign(scope, obj, v); return v; }
        case "toLowerCase": { const v = target.toLowerCase(); this.assign(scope, obj, v); return v; }
        case "trim": { const v = target.trim(); this.assign(scope, obj, v); return v; }
        case "replace": {
          const v = s2 === "" ? target : target.split(s2).join(formatValue(args[1] ?? ""));
          this.assign(scope, obj, v);
          return v;
        }
        case "concat": { this.assign(scope, obj, target + s2); return 1; }
        case "remove": {
          const idx = Math.floor(num(first));
          const count = args.length >= 2 ? Math.floor(num(args[1] ?? 0)) : 1;
          const v = idx < 0 || idx >= target.length || count <= 0
            ? target
            : target.slice(0, idx) + target.slice(idx + count);
          this.assign(scope, obj, v);
          return v;
        }
        case "setCharAt": {
          const idx = Math.floor(num(first));
          if (idx < 0 || idx >= target.length) return 0;
          const ch = formatValue(args[1] ?? "").charAt(0) || "\0";
          this.assign(scope, obj, target.slice(0, idx) + ch + target.slice(idx + 1));
          return 1;
        }
        default: break;
      }
    }
    // Any other object's print/println goes to the display pane rather
    // than crashing a lesson (custom display variable names).
    if (name === "print") { this.hooks.oled(printText(), false); return 0; }
    if (name === "println") { this.hooks.oled(args.length ? printText() : "", true); return 0; }
    if (name === "clear" || name === "clearDisplay") { this.hooks.oledClear(); return 0; }
    if (["begin", "init", "setup", "start", "stop", "update", "loop", "display", "show", "refresh",
      // NeoPixel / Stepper / common library setup+actuation calls
      "setPixelColor", "fill", "setBrightness", "Color", "numPixels", "setSpeed", "step",
      "setPins", "enableOutputs", "disableOutputs", "setAcceleration", "setMaxSpeed",
      "enableGesture", "enableProximity", "enableColor", "setMode", "calibrate",
      "run", "runSpeed", "moveTo", "setCurrentPosition", "distanceToGo",
    ].includes(name)) {
      if (name === "Color") return ((Math.floor(num(first)) & 0xff) << 16) | ((Math.floor(num(args[1] ?? 0)) & 0xff) << 8) | (Math.floor(num(args[2] ?? 0)) & 0xff);
      if (name === "numPixels") return 8;
      return 0;
    }
    throw new Error(`"${obj}.${name}()" is not supported in this simulator`);
  }

}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

/**
 * Prepare a sketch for the parser WITHOUT shifting line numbers (error
 * messages must point at the student's real lines) and without touching
 * string/char literals (a "//" inside "http://…" is not a comment).
 * - comments blanked in place, newlines preserved
 * - #define NAME value  ->  const int NAME = value;  (same line)
 * - #include / other # lines blanked (libraries are virtual models)
 * - enum { A, B = 5, C } -> const int declarations
 * - struct Point { int x; int y; }; Point p = {3, 4}; p.x
 *     -> int p_x = 3; int p_y = 4; p_x
 * - library object declarations (Servo arm; LiquidCrystal lcd(...);
 *   DHT dht(2, DHT11); Adafruit_SSD1306 display(...); Keypad k(...);
 *   WiFiClient client; ...) blanked — the interpreter serves their
 *   methods as virtual models.
 */
/** One macro-expansion pass over `src`, never touching string/char
 *  literals. Function-like macros parse balanced parentheses and split
 *  arguments on top-level commas, both string-aware. */
function expandMacros(
  src: string,
  macros: Map<string, { params: string[] | null; body: string }>,
): string {
  let out = "";
  let i = 0;
  const skipLiteral = (from: number): number => {
    const quote = src[from] ?? "";
    let j = from + 1;
    while (j < src.length && src[j] !== quote) {
      if (src[j] === "\\") j++;
      j++;
    }
    return Math.min(j + 1, src.length);
  };
  while (i < src.length) {
    const ch = src[i] ?? "";
    if (ch === '"' || ch === "'") {
      const end = skipLiteral(i);
      out += src.slice(i, end);
      i = end;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j] ?? "")) j++;
      const word = src.slice(i, j);
      const macro = macros.get(word);
      if (!macro) {
        out += word;
        i = j;
        continue;
      }
      if (macro.params === null) {
        out += macro.body;
        i = j;
        continue;
      }
      // Function-like: needs a following '(' (whitespace allowed).
      let k = j;
      while (k < src.length && /[ \t]/.test(src[k] ?? "")) k++;
      if (src[k] !== "(") {
        out += word;
        i = j;
        continue;
      }
      const args: string[] = [];
      let depth = 0;
      let argStart = k + 1;
      let p = k;
      let closed = false;
      while (p < src.length) {
        const c = src[p] ?? "";
        if (c === '"' || c === "'") {
          p = skipLiteral(p);
          continue;
        }
        if (c === "(") depth++;
        else if (c === ")") {
          depth--;
          if (depth === 0) {
            args.push(src.slice(argStart, p));
            closed = true;
            p++;
            break;
          }
        } else if (c === "," && depth === 1) {
          args.push(src.slice(argStart, p));
          argStart = p + 1;
        }
        p++;
      }
      if (!closed) {
        out += word;
        i = j;
        continue;
      }
      // Substitute parameters only OUTSIDE string/char literals in the
      // body: #define SHOW(x) Serial.println("x") prints the literal x
      // in real C++ (B2K-0644), never the argument.
      let body = macro.body;
      macro.params.forEach((param, idx) => {
        const value = (args[idx] ?? "").trim();
        let rebuilt = "";
        let bi = 0;
        while (bi < body.length) {
          const bc = body[bi] ?? "";
          if (bc === '"' || bc === "'") {
            let bj = bi + 1;
            while (bj < body.length && body[bj] !== bc) {
              if (body[bj] === "\\") bj++;
              bj++;
            }
            rebuilt += body.slice(bi, Math.min(bj + 1, body.length));
            bi = bj + 1;
          } else {
            let bj = bi;
            while (bj < body.length && body[bj] !== '"' && body[bj] !== "'") bj++;
            rebuilt += body.slice(bi, bj).replace(new RegExp(`\\b${param}\\b`, "g"), value);
            bi = bj;
          }
        }
        body = rebuilt;
      });
      out += body;
      i = p;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function preprocess(code: string): string {
  // 1) Blank comments, preserving strings, chars and every newline.
  let src = "";
  let i = 0;
  while (i < code.length) {
    const ch = code[i] ?? "";
    const two = code.slice(i, i + 2);
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < code.length && code[j] !== ch) {
        if (code[j] === "\\") j++;
        j++;
      }
      src += code.slice(i, Math.min(j + 1, code.length));
      i = j + 1;
    } else if (two === "//") {
      let j = i;
      while (j < code.length && code[j] !== "\n") j++;
      src += " ".repeat(j - i);
      i = j;
    } else if (two === "/*") {
      let j = i + 2;
      while (j < code.length && code.slice(j, j + 2) !== "*/") j++;
      j = Math.min(j + 2, code.length);
      src += code.slice(i, j).replace(/[^\n]/g, " ");
      i = j;
    } else {
      src += ch;
      i++;
    }
  }

  // 2) Preprocessor lines, in place. #define is a real textual macro
  //    (object-like and function-like), expanded outside string/char
  //    literals like the Arduino preprocessor — so #define LED_PIN 13,
  //    #define DOUBLE(x) ((x) * 2) and #define LED_ON digitalWrite(13, HIGH)
  //    all behave as written. Define lines are blanked, newlines kept.
  {
    const macros = new Map<string, { params: string[] | null; body: string }>();
    const lines = src.split("\n");
    // Expand segment-by-segment so #define/#undef ordering is honoured:
    // a use BEFORE its #define (or after #undef) is never expanded
    // (B2K-0645). Segments keep multi-line invocations intact.
    const expandSegment = (segment: string): string => {
      if (macros.size === 0) return segment;
      let current = segment;
      for (let pass = 0; pass < 12; pass++) {
        const next = expandMacros(current, macros);
        if (next === current) break;
        current = next;
      }
      return current;
    };
    let segmentStart = 0;
    const flushSegment = (upto: number): void => {
      if (upto > segmentStart) {
        const joined = expandSegment(lines.slice(segmentStart, upto).join("\n"));
        const parts = joined.split("\n");
        for (let k = 0; k < upto - segmentStart; k++) lines[segmentStart + k] = parts[k] ?? "";
        // Expansion can change line count only via macro bodies with
        // newlines (not possible: bodies are single-line); keep extras.
        if (parts.length > upto - segmentStart) {
          lines[upto - 1] = parts.slice(upto - segmentStart - 1).join("\n");
        }
      }
    };
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li] ?? "";
      const undef = /^[ \t]*#[ \t]*undef[ \t]+([A-Za-z_]\w*)/.exec(line);
      if (undef?.[1]) {
        flushSegment(li);
        macros.delete(undef[1]);
        lines[li] = "";
        segmentStart = li + 1;
        continue;
      }
      const m = /^[ \t]*#[ \t]*define[ \t]+([A-Za-z_]\w*)(\(([^)]*)\))?[ \t]*(.*)$/.exec(line);
      if (!m?.[1]) continue;
      flushSegment(li);
      const name = m[1];
      let body = (m[4] ?? "").trim();
      // Backslash-continued macro body spans following lines.
      while (body.endsWith("\\") && li + 1 < lines.length) {
        body = `${body.slice(0, -1).trim()} ${(lines[li + 1] ?? "").trim()}`;
        lines[li + 1] = "";
        li++;
      }
      lines[li] = "";
      if (TYPE_WORDS.has(name)) continue; // never let a macro eat a type word
      const params = m[2] !== undefined
        ? (m[3] ?? "").split(",").map((p) => p.trim()).filter(Boolean)
        : null;
      macros.set(name, { params, body });
      segmentStart = li + 1;
    }
    flushSegment(lines.length);
    src = lines.join("\n");
  }
  src = src.replace(/^[ \t]*#.*$/gm, "");

  // 3) enum -> const ints (same line count: consts on first line).
  const enumTypes: string[] = [];
  src = src.replace(/\benum\s+(?:class\s+)?([A-Za-z_]\w*\s*)?\{([^}]*)\}\s*(?:[A-Za-z_]\w*\s*)?;/g,
    (m, typeName: string | undefined, body: string) => {
      if (typeName?.trim()) enumTypes.push(typeName.trim());
      let next = 0;
      const decls: string[] = [];
      for (const part of body.split(",")) {
        const mm = /^\s*([A-Za-z_]\w*)\s*(?:=\s*(-?\d+))?\s*$/.exec(part);
        if (!mm) continue;
        const val = mm[2] !== undefined ? Number(mm[2]) : next;
        decls.push(`const int ${mm[1]} = ${val};`);
        next = val + 1;
      }
      const lines = m.split("\n").length - 1;
      return decls.join(" ") + "\n".repeat(lines);
    });
  for (const t of enumTypes) {
    src = src.replace(new RegExp(`\\b${t}\\s+([A-Za-z_]\\w*)`, "g"), "int $1");
  }

  // 4) struct declarations + instances -> flat variables.
  const structFields = new Map<string, Array<{ name: string; type: string }>>();
  src = src.replace(/\bstruct\s+([A-Za-z_]\w*)\s*\{([^}]*)\}\s*;/g, (m, name: string, body: string) => {
    const fields: Array<{ name: string; type: string }> = [];
    for (const decl of body.split(";")) {
      const trimmed = decl.trim();
      const mm = /([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*$/.exec(trimmed);
      if (mm && !TYPE_WORDS.has(mm[1] ?? "")) {
        // Keep the declared field type: an int8_t field wraps at 8 bits
        // like real hardware (B2K-0643), it does not become a plain int.
        const typePhrase = trimmed.slice(0, mm.index).trim();
        const typeWords = typePhrase.split(/\s+/).filter((w) => TYPE_WORDS.has(w));
        fields.push({ name: mm[1] ?? "", type: typeWords.length ? typeWords.join(" ") : "int" });
      }
    }
    structFields.set(name, fields);
    return "\n".repeat(m.split("\n").length - 1);
  });
  for (const [type, fields] of structFields) {
    const instRe = new RegExp(`\\b${type}\\s+([A-Za-z_]\\w*)\\s*(?:=\\s*\\{([^}]*)\\})?\\s*;`, "g");
    const instances: string[] = [];
    src = src.replace(instRe, (_m, varName: string, init: string | undefined) => {
      instances.push(varName);
      const values = init ? init.split(",").map((s) => s.trim()) : [];
      return fields.map((f, idx) => `${f.type} ${varName}_${f.name} = ${values[idx] ?? "0"};`).join(" ");
    });
    for (const varName of instances) {
      for (const f of fields) {
        src = src.replace(new RegExp(`\\b${varName}\\s*\\.\\s*${f.name}\\b`, "g"), `${varName}_${f.name}`);
      }
    }
  }

  // 5) typedef lines blanked.
  src = src.replace(/^[ \t]*typedef\b[^;]*;/gm, "");

  // 6) Library object declarations blanked (virtual models serve them).
  //    CapitalisedType name; / CapitalisedType name(args); /
  //    CapitalisedType name = CapitalisedType(args);
  //    Never touches String/int/etc. (TYPE_WORDS) or function definitions.
  src = src.replace(
    /^[ \t]*([A-Z]\w*(?:\s*<[^>]*>)?)\s+([A-Za-z_]\w*)\s*(?:\(([^;{}]*)\)|=\s*[A-Z]\w*\s*\(([^;{}]*)\)\s*)?\s*;/gm,
    (m, type: string, name: string, args1: string | undefined, args2: string | undefined) => {
      if (TYPE_WORDS.has(type.trim())) return m;
      // Keep the DHT DATA pin from `DHT dht(2, DHT11);` so library
      // reads can be checked against the real wiring (UNKNOWN if the
      // sensor is not on that exact pin).
      if (/^DHT\b/.test(type.trim())) {
        const first = (args1 ?? args2 ?? "").split(",")[0]?.trim() ?? "";
        const pinExpr = /^(?:\d+|[A-Za-z_]\w*)$/.test(first) ? first : "-1";
        return `const int __dht_pin_${name} = ${pinExpr}; const String __lib_type_${name} = "DHT";`;
      }
      // Capture library type + first two numeric args (SoftwareSerial
      // RX/TX pins, VirtualApp link pins) so library reads can be
      // checked against the real wiring instead of inventing values.
      const argParts = (args1 ?? args2 ?? "").split(",").map((x) => x.trim());
      const numArg = (i: number) => (/^(?:\d+|[A-Za-z_]\w*)$/.test(argParts[i] ?? "") ? argParts[i] : "-1");
      return `const String __lib_type_${name} = "${type.trim()}"; const int __lib_arg0_${name} = ${numArg(0)}; const int __lib_arg1_${name} = ${numArg(1)};`;
    },
  );
  return src;
}

const BUILTIN_FUNCTIONS = new Set([
  "pinMode", "digitalWrite", "digitalRead", "analogWrite", "analogRead",
  "delay", "delayMicroseconds", "millis", "micros", "pulseIn", "tone",
  "noTone", "map", "constrain", "min", "max", "abs", "sin", "cos", "tan",
  "asin", "acos", "atan", "atan2", "sinh", "cosh", "tanh", "exp", "log",
  "log10", "sqrt", "pow", "sq", "floor", "ceil", "round", "trunc", "fabs",
  "fmod", "radians", "degrees", "random", "randomSeed", "sizeof", "sprintf", "isnan", "isinf",
  "snprintf", "String", "int", "long", "byte", "char", "bool", "float",
  "double", "isdigit", "isalpha", "isalnum", "isspace", "toupper",
  "F", "isDigit", "isAlpha", "isAlphaNumeric", "isUpperCase", "isLowerCase",
  "isSpace", "isAscii", "isControl", "isGraph", "isPrintable",
  "isPunctuation", "isHexadecimalDigit",
  "tolower", "bit", "bitRead", "bitSet", "bitClear", "bitWrite", "lowByte",
  "highByte", "word", "makeWord", "shiftOut", "shiftIn", "analogReference",
  "analogReadResolution", "analogWriteResolution", "attachInterrupt",
  "detachInterrupt", "interrupts", "noInterrupts",
]);

/**
 * Parse-check a sketch; returns an error message or null.
 * Also catches undeclared variables/functions at Compile time (with the
 * student's line number) instead of "Compiled OK" then a Run crash.
 */
export function checkSketch(code: string, pwmPins: number[] = [3, 5, 6, 9, 10, 11]): string | null {
  // Named type/case errors the parser alone would silently accept:
  // string literal into a numeric variable, lowercase serial object.
  const noStrings = code.replace(/"([^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/gm, "");
  const strAssign = code.match(/\b(int|long|short|byte|float|double|bool)\s+(\w+)\s*=\s*"/);
  if (strAssign) {
    return `"${strAssign[2]}" is declared as ${strAssign[1]} but given text in quotes — use String ${strAssign[2]} = "..." for text, or remove the quotes for a number`;
  }
  // if (x = 0) assigns instead of comparing — the classic student bug.
  // Name it at compile time; == is almost certainly what was meant.
  const assignCond = /\b(if|while)\s*\(\s*([A-Za-z_]\w*)\s*=(?!=)/.exec(noStrings);
  if (assignCond) {
    return `Line ${noStrings.slice(0, assignCond.index).split("\n").length}: "${assignCond[2]} = ..." inside ${assignCond[1]} (...) assigns a value instead of comparing — did you mean "${assignCond[2]} == ..."? Use == to compare, or move the assignment before the ${assignCond[1]}`;
  }
  if (/\bserial\s*\./.test(noStrings) && !/\b\w+\s+serial\b/.test(noStrings)) {
    return `"serial" is not declared — the Serial Monitor object is "Serial" with a capital S (Serial.begin(9600))`;
  }
  try {
    const parser = new Parser(tokenize(preprocess(code)));
    const { functions, globals } = parser.parseProgram();
    if (!functions.has("setup") || !functions.has("loop")) {
      const missing = !functions.has("setup") ? "setup()" : "loop()";
      return `Sketch needs both setup() and loop() — ${missing} is missing`;
    }
    for (const name of ["setup", "loop"]) {
      const fn = functions.get(name);
      if (fn && fn.params.length > 0) {
        return `${name}() takes no parameters — write void ${name}() with empty brackets`;
      }
    }
    const declared = new Set<string>([...Object.keys(CONSTANTS), ...functions.keys()]);
    const collectDecls = (stmts: Stmt[], into: Set<string>) => {
      for (const s of stmts) {
        if (s.t === "decl") for (const d of s.decls) into.add(d.name);
        else if (s.t === "block") collectDecls(s.body, into);
        else if (s.t === "if") { collectDecls([s.then], into); if (s.els) collectDecls([s.els], into); }
        else if (s.t === "for") { if (s.init) collectDecls([s.init], into); collectDecls([s.body], into); }
        else if (s.t === "while" || s.t === "dowhile") collectDecls([s.body], into);
        else if (s.t === "switch") for (const c of s.cases) collectDecls(c.body, into);
      }
    };
    collectDecls(globals, declared);

    let problem: string | null = null;
    const checkExpr = (e: Expr, scope: Set<string>): void => {
      if (problem) return;
      switch (e.t) {
        case "var":
          if (!scope.has(e.name)) {
            problem = `Line ${e.line}: "${e.name}" is not declared — check the spelling or add a declaration`;
          }
          return;
        case "call":
          if (!BUILTIN_FUNCTIONS.has(e.name) && !functions.has(e.name)) {
            problem = `Line ${e.line}: function "${e.name}()" is not declared — check the spelling or define it`;
            return;
          }
          // sprintf's first arg is the buffer variable; sizeof's may be a type.
          e.args.forEach((a, idx) => {
            if (e.name === "sizeof" && a.t === "var" && TYPE_WORDS.has(a.name)) return;
            void idx;
            checkExpr(a, scope);
          });
          return;
        case "member":
          // Serial methods are a closed set: a typo must be a named
          // compile error, never silent nothing.
          if (e.base.t === "var" && e.base.name === "Serial" &&
              !["begin","end","flush","setTimeout","print","println","available","read","peek","write","readString","readStringUntil","parseInt","parseFloat","find"].includes(e.name)) {
            problem = `Line ${e.line}: Serial.${e.name}() does not exist — check the spelling (print, println, available, read, peek)`;
            return;
          }
          if (e.base.t !== "var") checkExpr(e.base, scope);
          for (const a of e.args ?? []) checkExpr(a, scope);
          return;
        case "index":
          if (!scope.has(e.name)) {
            problem = `"${e.name}" is not declared — check the spelling or add a declaration`;
            return;
          }
          checkExpr(e.idx, scope);
          if (e.idx2) checkExpr(e.idx2, scope);
          return;
        case "assign":
          if (!scope.has(e.name)) scope.add(e.name); // assignment declares in this simulator
          if (e.idx) checkExpr(e.idx, scope);
          if (e.idx2) checkExpr(e.idx2, scope);
          checkExpr(e.e, scope);
          return;
        case "bin":
          checkExpr(e.l, scope);
          checkExpr(e.r, scope);
          return;
        case "unary":
        case "cast":
          checkExpr(e.e, scope);
          return;
        case "ternary":
          checkExpr(e.c, scope);
          checkExpr(e.a, scope);
          checkExpr(e.b, scope);
          return;
        case "array":
          for (const item of e.items) checkExpr(item, scope);
          return;
        default:
          return;
      }
    };
    const checkStmts = (stmts: Stmt[], scope: Set<string>): void => {
      for (const s of stmts) {
        if (problem) return;
        // Sequential scope (B2K lane 12): a name exists only AFTER its
        // declaration line — using it above is a compile error, the
        // declarations are not hoisted to the top of the function.
        if (s.t === "decl") for (const d of s.decls) {
          if (d.init) checkExpr(d.init, scope);
          if (d.size) checkExpr(d.size, scope);
          scope.add(d.name);
        }
        else if (s.t === "expr") checkExpr(s.e, scope);
        else if (s.t === "block") checkStmts(s.body, scope);
        else if (s.t === "if") { checkExpr(s.c, scope); checkStmts([s.then], scope); if (s.els) checkStmts([s.els], scope); }
        else if (s.t === "for") {
          if (s.init) checkStmts([s.init], scope);
          if (s.cond) checkExpr(s.cond, scope);
          if (s.inc) checkExpr(s.inc, scope);
          checkStmts([s.body], scope);
        } else if (s.t === "while" || s.t === "dowhile") { checkExpr(s.c, scope); checkStmts([s.body], scope); }
        else if (s.t === "switch") {
          checkExpr(s.c, scope);
          for (const c of s.cases) { if (c.value) checkExpr(c.value, scope); checkStmts(c.body, scope); }
        } else if (s.t === "return" && s.e) checkExpr(s.e, scope);
      }
    };
    checkStmts(globals, declared);
    for (const fn of functions.values()) {
      if (problem) break;
      const scope = new Set(declared);
      for (const p of fn.params) scope.add(p.name);
      checkStmts(fn.body, scope);
    }
    if (problem) return problem;

    // Structural student mistakes the parser alone accepts: break /
    // continue outside a loop, duplicate declarations in one block,
    // return-a-value from void setup()/loop(), an infinite loop with
    // no delay/break (board hangs, Serial floods), and impossible
    // literal pin / PWM / delay values.
    const literalOf = (e: Expr | undefined): number | null => {
      if (!e) return null;
      if (e.t === "num") return e.v;
      if (e.t === "unary" && e.op === "-") { const v = literalOf(e.e); return v === null ? null : -v; }
      if (e.t === "var" && e.name === "true") return 1;
      if (e.t === "var" && e.name === "false") return 0;
      return null;
    };
    const PIN_FNS = new Set(["pinMode", "digitalWrite", "digitalRead", "analogWrite", "analogRead", "pulseIn", "tone", "noTone"]);
    const checkLiteralCalls = (e: Expr): void => {
      if (problem) return;
      if (e.t === "call") {
        const a0 = literalOf(e.args[0]);
        if (PIN_FNS.has(e.name) && a0 !== null && (a0 < 0 || a0 > 39)) {
          problem = `Line ${e.line}: ${e.name}(${a0}) — pin ${a0} does not exist on this board (use D0-D13 or A0-A5)`;
          return;
        }
        if (e.name === "analogWrite") {
          const v = literalOf(e.args[1]);
          if (v !== null && (v < 0 || v > 255)) {
            problem = `Line ${e.line}: analogWrite value ${v} is outside 0-255 — PWM duty must be between 0 (off) and 255 (full)`;
            return;
          }
          if (a0 !== null && !pwmPins.includes(a0)) {
            problem = `Line ${e.line}: analogWrite(${a0}, …) — D${a0} is not a PWM pin on this board, so it cannot dim/fade (it would just switch fully on/off). PWM pins here are ${pwmPins.map((p) => `D${p}`).join(", ")}`;
            return;
          }
        }
        if (e.name === "analogRead" && a0 !== null && !((a0 >= 0 && a0 <= 5) || (a0 >= 14 && a0 <= 19))) {
          problem = `Line ${e.line}: analogRead(${a0}) — there is no analog input ${a0} on this board; use A0–A5 (analogRead(A0) … analogRead(A5))`;
          return;
        }
        if (e.name === "digitalWrite") {
          const v = literalOf(e.args[1]);
          if (v !== null && v !== 0 && v !== 1) {
            problem = `Line ${e.line}: digitalWrite value ${v} — a digital pin is only HIGH (1) or LOW (0); use analogWrite(pin, 0-255) on a PWM pin for levels in between`;
            return;
          }
        }
        if (e.name === "delay" || e.name === "delayMicroseconds") {
          if (a0 !== null && a0 < 0) {
            problem = `Line ${e.line}: ${e.name}(${a0}) — a negative delay would hang a real board; use 0 or more`;
            return;
          }
        }
        if (e.name === "pinMode") {
          const mode = literalOf(e.args[1]);
          if (mode !== null && (mode < 0 || mode > 3)) {
            problem = `Line ${e.line}: pinMode mode ${mode} is not valid — use INPUT, OUTPUT or INPUT_PULLUP`;
            return;
          }
        }
        if (e.name === "tone") {
          const f = literalOf(e.args[1]);
          if (f !== null && f <= 0) {
            problem = `Line ${e.line}: tone frequency ${f} Hz makes no sound — use a positive frequency like 880, or noTone() to stop`;
            return;
          }
          if (f !== null && f > 20000) {
            problem = `Line ${e.line}: tone frequency ${f} Hz is above human hearing (~20000 Hz) — a buzzer note is usually 200–4000 Hz, e.g. tone(pin, 880)`;
            return;
          }
        }
      }
      if (e.t === "member" && e.base.t === "var" && e.base.name === "Serial" && e.name === "begin") {
        const baud = literalOf(e.args?.[0]);
        if (baud !== null && baud <= 0) {
          problem = `Serial.begin(${baud}) — baud rate must be positive, e.g. Serial.begin(9600)`;
          return;
        }
      }
      const kids: Expr[] =
        e.t === "call" || e.t === "array" ? (e.t === "call" ? e.args : e.items)
        : e.t === "member" ? [e.base, ...(e.args ?? [])]
        : e.t === "bin" ? [e.l, e.r]
        : e.t === "unary" || e.t === "cast" ? [e.e]
        : e.t === "ternary" ? [e.c, e.a, e.b]
        : e.t === "assign" ? [e.e, ...(e.idx ? [e.idx] : []), ...(e.idx2 ? [e.idx2] : [])]
        : e.t === "index" ? [e.idx, ...(e.idx2 ? [e.idx2] : [])]
        : [];
      for (const k of kids) checkLiteralCalls(k);
    };
    const bodyEscapes = (s: Stmt, nestedLoop: boolean): boolean => {
      // True when the loop body can yield (delay), exit (break at this
      // level / return), or calls a user function that might.
      switch (s.t) {
        case "break": return !nestedLoop;
        case "return": return true;
        case "block": return s.body.some((x) => bodyEscapes(x, nestedLoop));
        case "if": return bodyEscapes(s.then, nestedLoop) || (s.els ? bodyEscapes(s.els, nestedLoop) : false);
        case "for": case "while": case "dowhile": return bodyEscapes(s.body, true);
        case "switch": return s.cases.some((c) => c.body.some((x) => bodyEscapes(x, nestedLoop)));
        case "expr": case "decl": {
          const exprs = s.t === "expr" ? [s.e] : s.decls.flatMap((d) => (d.init ? [d.init] : []));
          const hasYieldCall = (e: Expr): boolean =>
            (e.t === "call" && (e.name === "delay" || e.name === "delayMicroseconds" || functions.has(e.name))) ||
            (e.t === "call" && e.args.some(hasYieldCall)) ||
            (e.t === "member" && (e.args ?? []).some(hasYieldCall)) ||
            (e.t === "bin" && (hasYieldCall(e.l) || hasYieldCall(e.r)));
          return exprs.some(hasYieldCall);
        }
        default: return false;
      }
    };
    const walkStmts = (stmts: Stmt[], loopDepth: number, switchDepth: number, fnName: string, params: string[]): void => {
      const seenHere = new Set<string>(params);
      for (const s of stmts) {
        if (problem) return;
        if (s.t === "decl") {
          for (const d of s.decls) {
            if (seenHere.has(d.name)) {
              problem = `"${d.name}" is declared twice in the same block — rename one of them or remove the duplicate declaration`;
              return;
            }
            seenHere.add(d.name);
            if (d.init) checkLiteralCalls(d.init);
          }
        } else if (s.t === "break" && loopDepth + switchDepth === 0) {
          problem = "break; is outside any loop or switch — it has nothing to break out of";
          return;
        } else if (s.t === "continue" && loopDepth === 0) {
          problem = "continue; is outside any loop — it only works inside for/while";
          return;
        } else if (s.t === "return" && s.e && (fnName === "setup" || fnName === "loop")) {
          problem = `return with a value inside void ${fnName}() — use plain return; to end ${fnName}() early`;
          return;
        } else if (s.t === "block") walkStmts(s.body, loopDepth, switchDepth, fnName, []);
        else if (s.t === "if") {
          checkLiteralCalls(s.c);
          walkStmts([s.then], loopDepth, switchDepth, fnName, []);
          if (s.els) walkStmts([s.els], loopDepth, switchDepth, fnName, []);
        } else if (s.t === "for" || s.t === "while" || s.t === "dowhile") {
          const infinite = s.t === "for" ? !s.cond : literalOf(s.c) !== null && literalOf(s.c) !== 0;
          if (infinite && !bodyEscapes(s.body, false)) {
            problem = "Infinite loop with no delay() and no break — the board would hang here forever. Add delay(...) inside, or a break condition";
            return;
          }
          if (s.t === "for") {
            if (s.init) walkStmts([s.init], loopDepth, switchDepth, fnName, []);
            if (s.cond) checkLiteralCalls(s.cond);
            if (s.inc) checkLiteralCalls(s.inc);
          } else checkLiteralCalls(s.c);
          walkStmts([s.body], loopDepth + 1, switchDepth, fnName, []);
        } else if (s.t === "switch") {
          checkLiteralCalls(s.c);
          for (const c of s.cases) walkStmts(c.body, loopDepth, switchDepth + 1, fnName, []);
        } else if (s.t === "expr") checkLiteralCalls(s.e);
        else if (s.t === "return" && s.e) checkLiteralCalls(s.e);
      }
    };
    walkStmts(globals, 0, 0, "", []);
    for (const fn of functions.values()) {
      if (problem) break;
      walkStmts(fn.body, 0, 0, fn.name, fn.params.map((x) => x.name));
    }
    if (problem) return problem;

    // Servo angle + pinMode discipline (literal pins only; variable
    // pins are left alone so helper-function sketches still compile).
    {
      const servoNames = new Set<string>();
      for (const m of code.matchAll(/\bServo\s+([A-Za-z_]\w*)\s*(?:;|\()/g)) {
        if (m[1]) servoNames.add(m[1]);
      }
      const outputPins = new Set<number>();
      const attachedPins = new Set<number>();
      let variablePinMode = false;
      const writes: Array<{ pin: number; line: number; fn: string }> = [];
      const scanExpr = (e: Expr): void => {
        if (problem) return;
        if (e.t === "call") {
          const a0 = literalOf(e.args[0]);
          if (e.name === "pinMode") {
            const mode = e.args[1];
            const isOutput = (mode?.t === "var" && mode.name === "OUTPUT") || literalOf(mode) === 1;
            if (a0 === null) variablePinMode = true;
            else if (isOutput) outputPins.add(a0);
          }
          // digitalWrite only: analogWrite() sets the pin as output
          // itself on a real Arduino, so it needs no pinMode.
          if (e.name === "digitalWrite" && a0 !== null) {
            writes.push({ pin: a0, line: e.line, fn: e.name });
          }
        }
        if (e.t === "member" && e.base.t === "var") {
          const a0 = literalOf(e.args?.[0]);
          if (e.name === "attach" && a0 !== null) attachedPins.add(a0);
          if (e.name === "write" && servoNames.has(e.base.name) && a0 !== null && (a0 < 0 || a0 > 180)) {
            problem = `${e.base.name}.write(${a0}) — a servo angle must be 0–180 degrees`;
            return;
          }
        }
        const kids: Expr[] =
          e.t === "call" || e.t === "array" ? (e.t === "call" ? e.args : e.items)
          : e.t === "member" ? [e.base, ...(e.args ?? [])]
          : e.t === "bin" ? [e.l, e.r]
          : e.t === "unary" || e.t === "cast" ? [e.e]
          : e.t === "ternary" ? [e.c, e.a, e.b]
          : e.t === "assign" ? [e.e, ...(e.idx ? [e.idx] : []), ...(e.idx2 ? [e.idx2] : [])]
          : e.t === "index" ? [e.idx, ...(e.idx2 ? [e.idx2] : [])]
          : [];
        for (const k of kids) scanExpr(k);
      };
      const scanStmts = (stmts: Stmt[]): void => {
        for (const st of stmts) {
          if (problem) return;
          if (st.t === "decl") for (const d of st.decls) { if (d.init) scanExpr(d.init); }
          else if (st.t === "expr") scanExpr(st.e);
          else if (st.t === "block") scanStmts(st.body);
          else if (st.t === "if") { scanExpr(st.c); scanStmts([st.then]); if (st.els) scanStmts([st.els]); }
          else if (st.t === "for") {
            if (st.init) scanStmts([st.init]);
            if (st.cond) scanExpr(st.cond);
            if (st.inc) scanExpr(st.inc);
            scanStmts([st.body]);
          } else if (st.t === "while" || st.t === "dowhile") { scanExpr(st.c); scanStmts([st.body]); }
          else if (st.t === "switch") { scanExpr(st.c); for (const c of st.cases) scanStmts(c.body); }
          else if (st.t === "return" && st.e) scanExpr(st.e);
        }
      };
      scanStmts(globals);
      for (const fn of functions.values()) {
        if (problem) break;
        scanStmts(fn.body);
      }
      if (problem) return problem;
      if (!variablePinMode) {
        for (const w of writes) {
          if (!outputPins.has(w.pin) && !attachedPins.has(w.pin)) {
            return `Line ${w.line}: ${w.fn}(${w.pin}, …) but pin ${w.pin} is never set as an output — add pinMode(${w.pin}, OUTPUT); in setup() or the pin stays an input and the part will not respond`;
          }
        }
      }
    }
    return problem;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

export async function runSketch(code: string, hooks: SimHooks): Promise<void> {
  const parser = new Parser(tokenize(preprocess(code)));
  const { functions, globals } = parser.parseProgram();
  const interp = new Interpreter(functions, hooks);
  try {
    await interp.run(globals);
  } catch (e) {
    if (e instanceof StoppedSignal) return;
    throw e;
  }
}
