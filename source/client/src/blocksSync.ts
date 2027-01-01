// Blocks <-> Code sync for KRIYAAVID Circuit Lab (original code).
// Every code line becomes a block. Known lines get a friendly name
// and editable numbers; unknown lines are preserved verbatim as
// "raw" blocks — editing blocks NEVER silently drops code, and
// editing code re-parses into blocks. Std 3-12, Bengaluru.

export interface CodeBlock {
  id: string;
  line: number;
  kind: string;
  icon: string;
  label: string;
  raw: string;
  /** Editable numbers found in the line, in order. */
  numbers: number[];
  supported: boolean;
}

const RULES: Array<[RegExp, string, string, (m: RegExpExecArray) => string]> = [
  [/digitalWrite\s*\(\s*([A-Za-z_]\w*|\d+)\s*,\s*HIGH/, "led-on", "💡", (m) => `Turn ${m[1]} ON`],
  [/digitalWrite\s*\(\s*([A-Za-z_]\w*|\d+)\s*,\s*LOW/, "led-off", "🌑", (m) => `Turn ${m[1]} OFF`],
  [/analogWrite\s*\(\s*(\d+)\s*,\s*([^)]+)\)/, "pwm", "🎚️", (m) => `Pin ${m[1]} brightness/speed = ${m[2]}`],
  [/delay\s*\(\s*(\d+)\s*\)/, "wait", "⏱️", (m) => `Wait ${m[1]} ms`],
  [/time\.sleep\s*\(\s*([\d.]+)\s*\)/, "wait", "⏱️", (m) => `Wait ${m[1]} seconds`],
  [/tone\s*\(\s*(\d+)\s*,\s*(\d+)/, "beep", "🔔", (m) => `Beep pin ${m[1]} at ${m[2]} Hz`],
  [/noTone/, "beep-off", "🔕", () => "Stop beep"],
  [/Serial\.print/, "serial", "📟", () => "Send words to Serial"],
  [/^\s*print\s*\(/, "serial", "📟", () => "Print words"],
  [/analogRead\s*\(\s*A(\d)/, "read-analog", "👀", (m) => `Read sensor A${m[1]}`],
  [/digitalRead\s*\(\s*(\d+)/, "read-digital", "🔘", (m) => `Read button pin ${m[1]}`],
  [/\.write\s*\(\s*([^)]+)\)/, "servo", "↻", (m) => `Servo to ${m[1]}`],
  [/pinMode\s*\(\s*([A-Za-z_]\w*|\d+)\s*,\s*(\w+)/, "pinmode", "📌", (m) => `${m[1]} is ${m[2]}`],
  [/(?:const\s+int|#define)\s+([A-Za-z_]\w*(?:PIN|Pin|pin)\w*)\s*=?\s*(\d+)/, "pin-name", "🏷️", (m) => `Name pin ${m[2]} as ${m[1]}`],
  [/^\s*int\s+([A-Za-z_]\w*)\s*=\s*(-?\d+)/, "variable", "📦", (m) => `Make box ${m[1]} = ${m[2]}`],
  [/^\s*bool\s+([A-Za-z_]\w*)/, "variable", "📦", (m) => `Make yes/no box ${m[1]}`],
  [/Serial\.begin\s*\(\s*(\d+)/, "serial-begin", "📟", (m) => `Start Serial at ${m[1]}`],
  [/void\s+setup/, "setup", "🏁", () => "Start once (setup)"],
  [/void\s+loop/, "loop", "🔁", () => "Repeat forever (loop)"],
  [/while\s+True/, "loop", "🔁", () => "Repeat forever"],
  [/^\s*if\s*\(|^\s*if\s+/, "if", "🤔", () => "If this is true…"],
  [/^\s*else/, "else", "↩️", () => "Otherwise…"],
  [/from\s+gpiozero\s+import|import\s+time/, "import", "📦", () => "Bring in Pi tools"],
  [/=\s*(LED|PWMLED|Buzzer|Button|MotionSensor|DistanceSensor|AngularServo|MCP3008)\s*\(/, "device", "🍓", (m) => `Make a ${m[1]} on the Pi`],
  [/\.on\s*\(\s*\)/, "led-on", "💡", () => "Turn ON"],
  [/\.off\s*\(\s*\)/, "led-off", "🌑", () => "Turn OFF"],
  [/\.toggle\s*\(\s*\)/, "toggle", "🔀", () => "Flip ON/OFF"],
  [/display\./, "display", "🖥️", () => "Show on display"],
  [/#include/, "include", "📦", () => "Bring in a library"],
];

export function codeToBlocks(code: string): CodeBlock[] {
  return code.split("\n").map((raw, i) => {
    const trimmed0 = raw.trim();
    if (trimmed0.startsWith("//") || trimmed0.startsWith("# ") || trimmed0 === "#") {
      return { id: `b${i}`, line: i, kind: "comment", icon: "💬",
        label: `Note: ${trimmed0.replace(/^\/\/|^#/, "").trim()}`,
        raw, numbers: [], supported: true };
    }
    const numbers = editableNumbers(raw);
    for (const [re, kind, icon, label] of RULES) {
      const m = re.exec(raw);
      if (m) return { id: `b${i}`, line: i, kind, icon, label: label(m), raw, numbers, supported: true };
    }
    const trimmed = raw.trim();
    return {
      id: `b${i}`, line: i, kind: trimmed ? "raw" : "blank",
      icon: trimmed ? "🧩" : "·",
      label: trimmed ? `Keep as-is: ${trimmed}` : "(empty line)",
      raw, numbers, supported: trimmed === "",
    };
  });
}

/** Numbers a student may edit: never inside strings/comments, never
 *  part of an identifier (DHT22, A0), hex/binary, or a subtraction
 *  sign (lane16: block editing corrupted all of those). */
export function editableNumbers(raw: string): number[] {
  const masked = raw
    .replace(/"(?:[^"\\]|\\.)*"/g, (m) => " ".repeat(m.length))
    .replace(/'(?:[^'\\]|\\.)*'/g, (m) => " ".repeat(m.length))
    .replace(/\/\/.*$/, (m) => " ".repeat(m.length))
    .replace(/(^|\s)#.*$/, (m) => " ".repeat(m.length));
  const out: number[] = [];
  for (const m of masked.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/g)) {
    // A leading minus is subtraction unless it follows ( , = or an operator.
    const before = masked.slice(0, m.index).trimEnd();
    if (m[0].startsWith("-") && /[\w)]$/.test(before)) {
      out.push(Number(m[0].slice(1)));
    } else out.push(Number(m[0]));
  }
  return out;
}

/** Replace the nth editable number in a block's line. */
export function editBlockNumber(code: string, line: number, nth: number, value: number): string {
  const lines = code.split("\n");
  const raw = lines[line];
  if (raw === undefined) return code;
  const masked = raw
    .replace(/"(?:[^"\\]|\\.)*"/g, (m) => " ".repeat(m.length))
    .replace(/'(?:[^'\\]|\\.)*'/g, (m) => " ".repeat(m.length))
    .replace(/\/\/.*$/, (m) => " ".repeat(m.length));
  let seen = -1;
  let result = raw;
  for (const m of masked.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/g)) {
    seen++;
    if (seen !== nth) continue;
    const before = masked.slice(0, m.index).trimEnd();
    const keepMinus = m[0].startsWith("-") && /[\w)]$/.test(before);
    const start = m.index + (keepMinus ? 1 : 0);
    result = raw.slice(0, start) + String(value) + raw.slice(m.index + m[0].length);
    break;
  }
  lines[line] = result;
  return lines.join("\n");
}

/** Structural lines (setup/loop/braces/includes) cannot be moved or
 *  deleted as blocks — that silently breaks the sketch (lane16). */
export function isStructuralLine(raw: string): boolean {
  const t = raw.trim();
  return /^void\s+(setup|loop)\s*\(/.test(t) || t === "{" || t === "}" ||
    t === "};" || /^#include/.test(t) || /^while\s+True\s*:/.test(t);
}

export function deleteBlockLine(code: string, line: number): string {
  const lines = code.split("\n");
  if (line < 0 || line >= lines.length) return code;
  if (isStructuralLine(lines[line] ?? "")) return code;
  lines.splice(line, 1);
  return lines.join("\n");
}

export function moveBlockLine(code: string, line: number, dir: -1 | 1): string {
  const lines = code.split("\n");
  const j = line + dir;
  if (line < 0 || j < 0 || line >= lines.length || j >= lines.length) return code;
  if (isStructuralLine(lines[line] ?? "") || isStructuralLine(lines[j] ?? "")) return code;
  const tmp = lines[line] as string;
  lines[line] = lines[j] as string;
  lines[j] = tmp;
  return lines.join("\n");
}

/** Round-trip proof: blocks -> code is identity; unsupported kept. */
export function blocksRoundTrip(code: string): { ok: boolean; blocks: number; rawKept: number } {
  const blocks = codeToBlocks(code);
  const rebuilt = blocks.map((b) => b.raw).join("\n");
  return {
    ok: rebuilt === code,
    blocks: blocks.length,
    rawKept: blocks.filter((b) => b.kind === "raw").length,
  };
}
