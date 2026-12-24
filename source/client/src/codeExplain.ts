// KRIYAAVID Circuit Lab — Tap-a-line code explainer (original code).
// Explains the learner's OWN edited line (Arduino C++ or Pi Python) in
// Std-3-simple words, names the pins/numbers it really contains, and
// never invents behaviour the line does not have. Executing-line and
// variable values are only ever shown from a real run (Serial), never
// guessed here. Std 3–12 · Bengaluru, Karnataka, India.

export interface LineExplain {
  lineNo: number; // 1-based
  text: string;
  simple: string;
  pins: string[];
  numbers: number[];
  glossary: Array<{ word: string; meaning: string }>;
  isPi: boolean;
}

export const GLOSSARY: Record<string, string> = {
  setup: "setup() runs one time when the board wakes up — getting ready.",
  loop: "loop() repeats forever, like a heartbeat.",
  pinMode: "pinMode tells a pin its job: OUTPUT (send) or INPUT (listen).",
  digitalWrite: "digitalWrite switches a pin fully ON (HIGH) or OFF (LOW).",
  digitalRead: "digitalRead asks a pin: are you HIGH or LOW right now?",
  analogRead: "analogRead measures a pin as a number from 0 to 1023.",
  analogWrite: "analogWrite fakes in-between power with fast pulses (PWM), 0 to 255.",
  delay: "delay waits. The number is milliseconds — 1000 means 1 second.",
  Serial: "Serial is the board talking to the Serial Monitor in words.",
  HIGH: "HIGH means ON — full voltage on that pin.",
  LOW: "LOW means OFF — zero voltage on that pin.",
  INPUT_PULLUP: "INPUT_PULLUP listens, with a built-in helper resistor keeping it HIGH until pressed.",
  threshold: "A threshold is the limit number where something switches.",
  variable: "A variable is a named box that holds a number or word.",
  if: "if asks a question. Only when the answer is yes do the next lines run.",
  else: "else means: if the answer was no, do this instead.",
  for: "for repeats lines a counted number of times.",
  while: "while repeats as long as its question stays yes.",
  millis: "millis() is the board's clock: milliseconds since it woke up.",
  map: "map stretches a number from one range into another range.",
  tone: "tone makes a buzzer sing at a pitch (Hz).",
  Servo: "A Servo is a motor that turns to an exact angle.",
  import: "import brings a ready-made toolbox into your Python program.",
  GPIO: "GPIO pins are the Pi's doors to the outside world (3.3V only).",
  print: "print shows words or numbers on the screen/Serial.",
  sleep: "sleep waits. In Python the number is seconds.",
  BCM: "BCM numbering names Pi pins by their chip number (GPIO17).",
  BOARD: "BOARD numbering names Pi pins by their physical position (pin 11).",
};

const pinOf = (raw: string): string => {
  const t = raw.trim();
  if (/^A[0-5]$/.test(t)) return t;
  if (/^D\d{1,2}$/.test(t)) return t;
  if (/^\d{1,2}$/.test(t)) return `D${t}`;
  return t;
};

export function explainLine(code: string, lineNo: number, isPi: boolean): LineExplain {
  const lines = code.split("\n");
  const text = (lines[lineNo - 1] ?? "").trim();
  const pins: string[] = [];
  const numbers = [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  const glossary = Object.keys(GLOSSARY)
    .filter((w) => new RegExp(`\\b${w}\\b`).test(text))
    .map((word) => ({ word, meaning: GLOSSARY[word] ?? "" }));
  let simple: string;
  const m = (re: RegExp) => re.exec(text);
  let hit: RegExpExecArray | null;
  if (!text) simple = "A blank line. It does nothing — it just gives the code room to breathe.";
  else if (text.startsWith("//") || (isPi && text.startsWith("#")))
    simple = `A note for humans: "${text.replace(/^\/\/|^#/, "").trim()}". The board ignores notes.`;
  else if ((hit = m(/pinMode\s*\(\s*([^,]+),\s*(\w+)\s*\)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Get pin ${pins[0]} ready to ${hit[2] === "OUTPUT" ? "SEND power out (like switching a lamp)" : "LISTEN (like feeling a button)"}.`;
  } else if ((hit = m(/digitalWrite\s*\(\s*([^,]+),\s*(\w+)\s*\)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Switch pin ${pins[0]} ${hit[2] === "HIGH" ? "ON — power flows out" : "OFF — power stops"}. Whatever is wired there ${hit[2] === "HIGH" ? "wakes up" : "rests"}.`;
  } else if ((hit = m(/analogWrite\s*\(\s*([^,]+),\s*([^)]+)\)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Send pin ${pins[0]} part-power (${(hit[2] ?? "").trim()} out of 255). 0 is off, 255 is full, in-between is dimmer/slower.`;
  } else if ((hit = m(/analogRead\s*\(\s*([^)]+)\)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Measure pin ${pins[0]}. The answer is a number from 0 (nothing) to 1023 (full). A disconnected sensor must read UNKNOWN — never a made-up number.`;
  } else if ((hit = m(/digitalRead\s*\(\s*([^)]+)\)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Ask pin ${pins[0]}: are you HIGH (on) or LOW (off) right now?`;
  } else if ((hit = m(/delay\s*\(\s*(\d+)\s*\)/)))
    simple = `Wait ${hit[1]} milliseconds (${Number(hit[1]) / 1000} seconds). Nothing changes during the wait.`;
  else if ((hit = m(/Serial\.println?\s*\(\s*(.+?)\s*\)\s*;?$/)))
    simple = `Say this in the Serial Monitor: ${(hit[1] ?? "").trim()}. Tap that Serial line later to come back to this code line.`;
  else if (/void\s+setup\s*\(/.test(text)) simple = "setup() starts here. Everything inside runs ONE time when the board wakes up.";
  else if (/void\s+loop\s*\(/.test(text)) simple = "loop() starts here. Everything inside repeats forever until you press Stop.";
  else if ((hit = m(/^if\s*\((.+)\)/))) simple = `Ask a question: is ${(hit[1] ?? "").trim()} true? The lines inside run only when the answer is yes.`;
  else if (/^else\b/.test(text)) simple = "else: the 'if' answer was no, so do this instead.";
  else if ((hit = m(/\.attach\s*\(\s*([^)]+)\)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Connect the servo's signal wire in code to pin ${pins[0]}. The real wire must match.`;
  } else if ((hit = m(/\.write\s*\(\s*(\d+)\s*\)/)))
    simple = `Turn the servo to ${hit[1]} degrees (0 is one end, 180 is the other).`;
  else if ((hit = m(/tone\s*\(\s*([^,]+),\s*(\d+)/))) {
    pins.push(pinOf(hit[1] ?? ""));
    simple = `Make the buzzer on pin ${pins[0]} sing at ${hit[2]} Hz. Higher number, higher sound.`;
  } else if ((hit = m(/^(?:int|long|float|bool|const\s+int)\s+(\w+)\s*=\s*(.+?);?$/)))
    simple = `Make a box named "${hit[1]}" and put ${(hit[2] ?? "").trim()} in it. Later lines can read or change the box.`;
  else if ((hit = m(/^(\w+)\s*=\s*(.+?);?$/)) && !text.includes("=="))
    simple = `Put ${(hit[2] ?? "").trim()} into the box named "${hit[1]}", replacing what was there.`;
  else if (isPi && (hit = m(/^from\s+(\w+)\s+import\s+(.+)/)))
    simple = `Bring the "${hit[1]}" toolbox into Python so we can use ${(hit[2] ?? "").trim()}.`;
  else if (isPi && (hit = m(/^import\s+(\w+)/)))
    simple = `Bring the "${hit[1]}" toolbox into Python.`;
  else if (isPi && (hit = m(/print\s*\((.+)\)/)))
    simple = `Show this on the screen: ${(hit[1] ?? "").trim()}.`;
  else if (isPi && (hit = m(/sleep\s*\(\s*([\d.]+)\s*\)/)))
    simple = `Wait ${hit[1]} seconds. In Python, sleep counts seconds (Arduino delay counts milliseconds).`;
  else if (isPi && /GPIO/.test(text))
    simple = "This line talks to a Pi GPIO pin. Pi pins are 3.3V only — never put 5V into a GPIO pin.";
  else if (text === "}" || text === "};") simple = "This closing brace ends the block above. Braces are like brackets holding lines together.";
  else if (text.endsWith("{")) simple = "This line opens a block. The lines below, until the matching }, belong together.";
  else simple = `This line says: ${text} — read it word by word; the glossary below explains its special words.`;
  return { lineNo, text, simple, pins, numbers, glossary, isPi };
}

/** Find the code line that prints a tapped Serial line (provenance). */
export function codeLineForSerial(code: string, serialLine: string): number | null {
  const needle = serialLine.trim();
  if (!needle) return null;
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i] ?? "";
    if ((l.includes("Serial.print") || l.includes("print(")) &&
        [...l.matchAll(/"([^"]*)"/g)].some((x) => (x[1] ?? "") !== "" && needle.includes(x[1] ?? "\0")))
      return i + 1;
  }
  return null;
}

/** Plain-words error translator: exact line + fix hint, never raw alone. */
export function translateError(err: string, code: string): { plain: string; lineNo: number | null; fix: string } {
  const lineMatch = /line\s*(\d+)/i.exec(err);
  const lineNo = lineMatch ? Number(lineMatch[1]) : null;
  const lineText = lineNo ? (code.split("\n")[lineNo - 1] ?? "").trim() : "";
  if (/setup|loop/i.test(err))
    return { plain: "The board has no instructions yet — every sketch needs setup() (get ready, once) and loop() (repeat forever).", lineNo, fix: "Add void setup() { } and void loop() { }, or load Blink from Examples." };
  if (/not declared|undeclared|unknown/i.test(err))
    return { plain: `A name in ${lineText ? `"${lineText}"` : "your code"} was never introduced, so the board does not know it.`, lineNo, fix: "Check spelling, or make the box first: int name = 0;" };
  if (/expected|missing|;/i.test(err))
    return { plain: `Something small is missing${lineText ? ` near "${lineText}"` : ""} — often a semicolon ; at the end of a line, or a closing brace }.`, lineNo, fix: "Tap the line, read it slowly, and check ; and } pairs." };
  return { plain: `The checker stopped here: ${err}`, lineNo, fix: "Tap the named line and compare it with a working example line." };
}
