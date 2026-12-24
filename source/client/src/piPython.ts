// Raspberry Pi Python mode — a small, honest gpiozero-subset interpreter
// for the simulated Linux board. NOT a real Pi OS, no real GPIO/network/
// camera: every value comes from the wired bench netlist through hooks.
// Supported: LED/PWMLED/Buzzer/Button/MotionSensor/DistanceSensor/
// AngularServo/MCP3008 (gpiozero style), simulated kriyaavid_sim helpers
// (BME280/Camera/RFIDReader/SoundFeed — labelled simulated), print with
// f-strings, time.sleep, while/for/if-elif-else, assignments, arithmetic
// and comparisons. Anything else is a named error with a line number —
// never silently faked. GPIO is 3.3V logic; there is NO analog input.

export interface PiHooks {
  serial(line: string): void;
  delay(ms: number): Promise<void>;
  isRunning(): boolean;
  /** Drive a GPIO pin: 0..1 duty (LED/PWM/buzzer/servo pulse model). */
  setPin(gpio: number, duty: number): void;
  /** Read a GPIO input pin from the netlist (button/sensor), 0 or 1. */
  readPin(gpio: number): number;
  /** Ultrasonic distance in cm from wired HC-SR04, null = UNKNOWN. */
  distanceCm(echoGpio: number, triggerGpio: number): number | null;
  /** Slider value (0..1023) of a simulated part type on the bench, null if absent/unpowered. */
  simSlider(types: string[]): number | null;
  /** True when something is wired to this GPIO pin. */
  wiredGpio(gpio: number): boolean;
  /** Write lines to the wired OLED (below-bench readout + face). */
  oled?(lines: string[]): void;
  /** MCP3008 channel raw 0..1023 from the part wired to CHn. */
  simAdc?(channel: number): number | null;
  /** Climate reading from the fitted DHT22/BMP280/BME280 sliders. */
  simClimate?(kind: string): { temperature: number; humidity: number; pressure: number } | null;
}

type Value = number | string | boolean | null | Value[] | PiObject;

interface PiObject {
  kind: string;
  gpio?: number;
  echo?: number;
  trigger?: number;
  channel?: number;
  value?: number;
  angle?: number;
  scanCount?: number;
  pins?: number[];
  steps?: number;
}

class PiStop extends Error {}
class PiBreak extends Error {}
class PiContinue extends Error {}

const GPIO_MIN = 2;
const GPIO_MAX = 27;

export function checkPiPython(code: string): string | null {
  if (/\banalogRead\s*\(/.test(code)) {
    return "Raspberry Pi has NO analog input — analogRead() cannot work. Add an ADC module (MCP3008/ADS1115) and read it from Python.";
  }
  if (/\bvoid\s+(setup|loop)\s*\(/.test(code)) {
    return "Raspberry Pi runs Linux + Python (gpiozero), not an Arduino sketch — remove void setup()/loop().";
  }
  if (!/gpiozero|kriyaavid_sim|RPi\.GPIO|import\s+time/.test(code)) {
    return "Pi Python code should import gpiozero (LED/Button/…) or time — e.g. from gpiozero import LED.";
  }
  for (const m of code.matchAll(/\b(?:LED|PWMLED|Buzzer|Button|MotionSensor|AngularServo)\s*\(\s*(-?\d+)\s*\)/g)) {
    const gpio = Number(m[1]);
    if (gpio < GPIO_MIN || gpio > GPIO_MAX) {
      return `GPIO${gpio} does not exist on the 40-pin header (GPIO${GPIO_MIN}–GPIO${GPIO_MAX}). Check the BCM number.`;
    }
  }
  // Line-shape syntax gate: every line must look like Python (import,
  // block header, assignment, call, return…). Prose or a stray edit is
  // a named syntax error before Run — never silently ignored.
  const shapes: RegExp[] = [
    /^(from|import)\s+[\w.]+(\s+import\s+.+)?$/,
    /^(if|elif|while|for)\b.*:$/,
    /^(else|try|finally):$/,
    /^except\b.*:$/,
    /^def\s+\w+\s*\(.*\):$/,
    /^(return|break|continue|pass|raise|global|del)\b.*$/,
    /^[\w.\[\]]+\s*(\+|-|\*|\/|\/\/|%)?=(?!=).+$/,
    /^[\w.]+\(.*\)$/,
    /^with\b.*:$/,
    /^@[\w.]+(\(.*\))?$/,
  ];
  const rawLines = code.split("\n");
  for (let i = 0; i < rawLines.length; i++) {
    const noComment = (rawLines[i] ?? "").replace(/(^|\s)#.*$/, "");
    const t = noComment.trim().replace(/f?"[^"]*"/g, '""').replace(/f?'[^']*'/g, "''");
    if (!t) continue;
    const opens = (t.match(/\(/g) ?? []).length;
    const closes = (t.match(/\)/g) ?? []).length;
    if (opens !== closes) {
      return `Line ${i + 1}: unbalanced brackets in "${noComment.trim()}" — check the parentheses.`;
    }
    if (!shapes.some((re) => re.test(t))) {
      return `Line ${i + 1}: Python syntax error — "${noComment.trim()}" is not a Python statement. Check spelling, brackets and the trailing colon on if/while lines.`;
    }
  }
  return null;
}

interface Line { indent: number; text: string; no: number }

function logicalLines(code: string): Line[] {
  const out: Line[] = [];
  code.split("\n").forEach((raw, i) => {
    const noComment = raw.replace(/(^|\s)#.*$/, "");
    if (!noComment.trim()) return;
    const indent = noComment.length - noComment.trimStart().length;
    out.push({ indent, text: noComment.trim(), no: i + 1 });
  });
  return out;
}

export async function runPiPython(
  code: string,
  board: "raspberry_pi_4" | "raspberry_pi_5",
  variant: string | undefined,
  hooks: PiHooks,
): Promise<void> {
  const is5 = board === "raspberry_pi_5";
  const ram = variant ?? (is5 ? "8GB RAM" : "4GB RAM");
  const boot = [
    `[simulated Linux boot] Raspberry Pi ${is5 ? "5" : "4 Model B"} · ${is5 ? "BCM2712 quad Cortex-A76 2.4GHz" : "BCM2711 quad Cortex-A72 1.8GHz"} · ${ram}`,
    is5
      ? "[boot] USB-C PD 5V/5A expected — a 3A supply limits USB current and can undervoltage-throttle (simulated note)"
      : "[boot] USB-C 5V/3A supply · Gigabit Ethernet · 2×micro-HDMI (simulated capabilities, no real network/display)",
    "[boot] 40-pin GPIO header ready · 3.3V logic · NO analog input (use MCP3008/ADS1115 ADC)",
    "$ python3 main.py   (simulated gpiozero — values come from your wired bench)",
  ];
  for (const line of boot) {
    if (!hooks.isRunning()) return;
    hooks.serial(line);
    await hooks.delay(320);
  }

  const env = new Map<string, Value>();
  const lines = logicalLines(code);
  let steps = 0;

  const truthy = (v: Value): boolean => v !== null && v !== false && v !== 0 && v !== "";

  function evalExpr(src: string, lineNo: number): Value {
    const s = src.trim();
    if (!s) throw new Error(`Line ${lineNo}: empty expression`);
    // f-string
    const fstr = /^f"([^"]*)"$|^f'([^']*)'$/.exec(s);
    if (fstr) {
      const body = fstr[1] ?? fstr[2] ?? "";
      return body.replace(/\{([^}]+)\}/g, (_m, inner: string) => {
        const [expr, fmt] = inner.split(":");
        const v = evalExpr(expr ?? "", lineNo);
        if (fmt && typeof v === "number") {
          const dec = /\.(\d+)f/.exec(fmt);
          if (dec) return v.toFixed(Number(dec[1]));
        }
        return v === null ? "None" : String(v);
      });
    }
    const str = /^"([^"]*)"$|^'([^']*)'$/.exec(s);
    if (str) return str[1] ?? str[2] ?? "";
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if (s === "True") return true;
    if (s === "False") return false;
    if (s === "None") return null;
    // constructor / call
    const call = /^([A-Za-z_]\w*(?:\.\w+)?)\s*\((.*)\)$/.exec(s);
    if (call && !/^(print|round|int|float|str|len|abs|min|max)$/.test(call[1] ?? "")) {
      return construct(call[1] ?? "", call[2] ?? "", lineNo);
    }
    if (call) {
      const args = splitArgs(call[2] ?? "").map((a) => evalExpr(a, lineNo));
      const fn = call[1];
      if (fn === "round") return typeof args[0] === "number" ? Number(args[0].toFixed(typeof args[1] === "number" ? args[1] : 0)) : 0;
      if (fn === "int") return Math.trunc(Number(args[0] ?? 0));
      if (fn === "float") return Number(args[0] ?? 0);
      if (fn === "str") return args[0] === null ? "None" : String(args[0] ?? "");
      if (fn === "len") return Array.isArray(args[0]) ? args[0].length : String(args[0] ?? "").length;
      if (fn === "abs") return Math.abs(Number(args[0] ?? 0));
      if (fn === "min") return Math.min(...args.map(Number));
      if (fn === "max") return Math.max(...args.map(Number));
    }
    // attribute access
    const attr = /^([A-Za-z_]\w*)\.(\w+)$/.exec(s);
    if (attr) {
      const obj = env.get(attr[1] ?? "");
      if (obj && typeof obj === "object" && !Array.isArray(obj)) return readAttr(obj, attr[2] ?? "", lineNo);
      throw new Error(`Line ${lineNo}: ${attr[1]} has no attribute ${attr[2]} in the simulated gpiozero subset`);
    }
    // ternary: value_if_true if cond else value_if_false
    const ternary = splitTopLevel(s, [" if "]);
    if (ternary) {
      const elseSplit = splitTopLevel(ternary[2], [" else "]);
      if (elseSplit) {
        return truthy(evalExpr(elseSplit[0], lineNo))
          ? evalExpr(ternary[0], lineNo)
          : evalExpr(elseSplit[2], lineNo);
      }
    }
    // binary ops, lowest precedence first (respect parentheses by scanning)
    for (const ops of [[" or "], [" and "], ["==", "!=", "<=", ">=", "<", ">", " is not ", " is "], ["+", "-"], ["*", "//", "/", "%"]]) {
      const found = splitTopLevel(s, ops);
      if (found) {
        const [left, op, right] = found;
        if (op === " and ") return truthy(evalExpr(left, lineNo)) && truthy(evalExpr(right, lineNo));
        if (op === " or ") return truthy(evalExpr(left, lineNo)) || truthy(evalExpr(right, lineNo));
        const a = evalExpr(left, lineNo);
        const b = evalExpr(right, lineNo);
        switch (op.trim()) {
          case "==": return a === b;
          case "!=": return a !== b;
          case "is": return a === b;
          case "is not": return a !== b;
          case "<": return Number(a) < Number(b);
          case ">": return Number(a) > Number(b);
          case "<=": return Number(a) <= Number(b);
          case ">=": return Number(a) >= Number(b);
          case "+": return typeof a === "string" || typeof b === "string" ? `${a}${b}` : Number(a) + Number(b);
          case "-": return Number(a) - Number(b);
          case "*": return Number(a) * Number(b);
          case "/": return Number(b) === 0 ? (() => { throw new Error(`Line ${lineNo}: division by zero`); })() : Number(a) / Number(b);
          case "//": return Math.floor(Number(a) / Number(b));
          case "%": return Number(a) % Number(b);
        }
      }
    }
    if (s.startsWith("not ")) return !truthy(evalExpr(s.slice(4), lineNo));
    if (s.startsWith("-")) return -Number(evalExpr(s.slice(1), lineNo));
    if (s.startsWith("(") && s.endsWith(")")) return evalExpr(s.slice(1, -1), lineNo);
    if (/^[A-Za-z_]\w*$/.test(s)) {
      if (!env.has(s)) throw new Error(`Line ${lineNo}: name '${s}' is not defined`);
      return env.get(s) ?? null;
    }
    throw new Error(`Line ${lineNo}: cannot evaluate "${s}" in the simulated Python subset`);
  }

  function splitArgs(src: string): string[] {
    if (!src.trim()) return [];
    const out: string[] = [];
    let depth = 0;
    let cur = "";
    let quote = "";
    for (const ch of src) {
      if (quote) { cur += ch; if (ch === quote) quote = ""; continue; }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === "(" || ch === "[") depth++;
      if (ch === ")" || ch === "]") depth--;
      if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function splitTopLevel(s: string, ops: string[]): [string, string, string] | null {
    let depth = 0;
    let quote = "";
    // scan right-to-left for left associativity, skip index 0 (unary)
    for (let i = s.length - 1; i > 0; i--) {
      const ch = s[i] ?? "";
      if (quote) { if (ch === quote) quote = ""; continue; }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === ")" || ch === "]") depth++;
      if (ch === "(" || ch === "[") depth--;
      if (depth !== 0) continue;
      for (const op of ops) {
        if (s.startsWith(op, i)) {
          // avoid matching * of ** or / of // twice
          return [s.slice(0, i), op, s.slice(i + op.length)];
        }
      }
    }
    return null;
  }

  function construct(name: string, argSrc: string, lineNo: number): PiObject {
    const args = splitArgs(argSrc);
    const kw = (key: string): number | undefined => {
      const hit = args.find((a) => a.startsWith(`${key}=`));
      return hit ? Number(evalExpr(hit.slice(key.length + 1), lineNo)) : undefined;
    };
    const positional = args.filter((a) => !a.includes("=")).map((a) => evalExpr(a, lineNo));
    const gpioKinds = ["LED", "PWMLED", "Buzzer", "Button", "MotionSensor", "AngularServo", "Servo"];
    if (gpioKinds.includes(name)) {
      const gpio = Number(positional[0] ?? kw("pin") ?? NaN);
      if (!Number.isFinite(gpio) || gpio < GPIO_MIN || gpio > GPIO_MAX) {
        throw new Error(`Line ${lineNo}: ${name} GPIO${gpio} is outside the 40-pin header (GPIO${GPIO_MIN}–GPIO${GPIO_MAX})`);
      }
      if (!hooks.wiredGpio(gpio)) {
        hooks.serial(`⚠ WARNING: ${name} uses GPIO${gpio} but nothing is wired to GPIO${gpio} on the bench — it cannot light/read until wired.`);
      }
      return { kind: name, gpio, value: 0, angle: 0 };
    }
    if (name === "DistanceSensor") {
      const echo = kw("echo") ?? Number(positional[0] ?? NaN);
      const trigger = kw("trigger") ?? Number(positional[1] ?? NaN);
      return { kind: name, echo, trigger };
    }
    if (name === "MCP3008") return { kind: name, channel: kw("channel") ?? Number(positional[0] ?? 0) };
    if (["BME280", "BMP280", "DHT22", "Camera", "RFIDReader", "SoundFeed", "OLED", "Keypad", "FlowSensor", "RotaryEncoder"].includes(name)) {
      return { kind: name, scanCount: 0, gpio: Number(positional[0] ?? NaN) || undefined };
    }
    if (name === "Stepper") {
      const pins = positional.map(Number).filter((n) => Number.isFinite(n));
      return { kind: name, pins, steps: 0 };
    }
    if (name === "Ring") {
      return { kind: name, gpio: Number(positional[0] ?? NaN) || undefined, value: 0 };
    }
    throw new Error(`Line ${lineNo}: ${name}() is not in the simulated gpiozero subset (LED/PWMLED/Buzzer/Button/MotionSensor/DistanceSensor/AngularServo/MCP3008 + kriyaavid_sim helpers)`);
  }

  function readAttr(obj: PiObject, attr: string, lineNo: number): Value {
    if (attr === "is_pressed" || attr === "is_active" || attr === "motion_detected") {
      return obj.gpio !== undefined ? hooks.readPin(obj.gpio) === 1 : false;
    }
    if (attr === "value") {
      if (obj.kind === "MCP3008") {
        const raw = hooks.simAdc?.(obj.channel ?? 0)
          ?? hooks.simSlider(["soil_moisture", "capacitive_soil_v2", "ldr", "temp_humidity", "sound_sensor", "water_level", "potentiometer", "tcrt5000_line", "sound_ky038"]);
        if (raw === null) {
          hooks.serial("⚠ WARNING: MCP3008 read but no wired analog sensor feeds it — value UNKNOWN (0.0 shown, not a real reading).");
          return 0;
        }
        return raw / 1023;
      }
      return obj.value ?? 0;
    }
    if (attr === "distance") {
      const cm = hooks.distanceCm(obj.echo ?? -1, obj.trigger ?? -1);
      return cm === null ? null : cm / 100;
    }
    if (attr === "temperature" || attr === "humidity" || attr === "pressure") {
      const kind = ["DHT22", "BMP280", "BME280"].includes(obj.kind) ? obj.kind : "BME280";
      const reading = hooks.simClimate?.(kind);
      if (reading) return reading[attr];
      const raw = hooks.simSlider(["bme280_env", "bmp280", "sht31_temp_humidity", "dht11", "temp_humidity"]);
      if (raw === null) throw new Error(`Line ${lineNo}: ${kind} not wired — reading UNKNOWN, not faked`);
      const f = raw / 1023;
      return attr === "temperature" ? Math.trunc(18 + f * 20) : attr === "humidity" ? Math.trunc(30 + f * 60) : Math.trunc(990 + f * 40);
    }
    if (attr === "key") {
      const raw = hooks.simSlider(["keypad_4x4", "keypad", "membrane_keypad_4x3"]);
      if (raw === null) throw new Error(`Line ${lineNo}: keypad not wired — key UNKNOWN, not faked`);
      return Math.round((raw / 1023) * 9); // key digit 0-9, slider top = key 9
    }
    if (attr === "pulses" || attr === "litres_per_min") {
      const raw = hooks.simSlider(["water_flow_yfs201"]);
      if (raw === null) throw new Error(`Line ${lineNo}: flow sensor not wired — pulses UNKNOWN, not faked`);
      const lpm = Math.trunc((raw / 1023) * 30);
      return attr === "litres_per_min" ? lpm : lpm * 45;
    }
    if (attr === "steps") {
      const raw = hooks.simSlider(["rotary_encoder"]);
      if (raw === null) throw new Error(`Line ${lineNo}: rotary encoder not wired — steps UNKNOWN, not faked`);
      return Math.trunc((raw / 1023) * 20);
    }
    if (attr === "angle") return obj.angle ?? 0;
    if (attr === "last_card") {
      const raw = hooks.simSlider(["rfid_rc522"]);
      if (raw === null || raw < 300) return null;
      obj.scanCount = (obj.scanCount ?? 0) + 1;
      return raw > 700 ? "CARD-A (simulated)" : "CARD-B (simulated)";
    }
    if (attr === "blob_x" || attr === "blob_y") {
      const raw = hooks.simSlider(["camera_module"]);
      if (raw === null) throw new Error(`Line ${lineNo}: camera not wired (simulated CSI) — centroid UNKNOWN, not faked`);
      return attr === "blob_x" ? Math.round((raw / 1023) * 640) : Math.round(480 - (raw / 1023) * 360);
    }
    if (attr === "energy" || attr === "zcr") {
      const raw = hooks.simSlider(["sound_sensor", "sound_ky038"]);
      if (raw === null) throw new Error(`Line ${lineNo}: sound feed not wired — features UNKNOWN, not faked`);
      return attr === "energy" ? Math.round((raw / 1023) * 100) : Math.round(((1023 - raw) / 1023) * 60);
    }
    throw new Error(`Line ${lineNo}: .${attr} is not supported on ${obj.kind} in the simulated subset`);
  }

  async function sleepSec(sec: number): Promise<void> {
    let remaining = Math.max(0, sec * 1000);
    while (remaining > 0) {
      if (!hooks.isRunning()) throw new PiStop();
      const chunk = Math.min(remaining, 200);
      await hooks.delay(chunk);
      remaining -= chunk;
    }
    if (!hooks.isRunning()) throw new PiStop();
  }

  async function execBlock(start: number, parentIndent: number): Promise<number> {
    const first = lines[start];
    if (!first || first.indent <= parentIndent) return start;
    const indent = first.indent;
    let i = start;
    while (i < lines.length) {
      const line = lines[i];
      if (!line || line.indent < indent) break;
      if (line.indent > indent) throw new Error(`Line ${line.no}: unexpected indent`);
      i = await execLine(i, indent);
      if (++steps > 200000) throw new Error("Python step limit reached — add time.sleep() inside loops");
      if (!hooks.isRunning()) throw new PiStop();
    }
    return i;
  }

  async function execLine(i: number, indent: number): Promise<number> {
    const line = lines[i];
    if (!line) return i + 1;
    const t = line.text;
    if (/^(from\s+\S+\s+import\s+.+|import\s+.+)$/.test(t)) return i + 1;
    if (t === "break") throw new PiBreak();
    if (t === "continue") throw new PiContinue();
    if (t === "pass") return i + 1;

    const whileM = /^while\s+(.+):$/.exec(t);
    if (whileM) {
      for (;;) {
        if (!truthy(evalExpr(whileM[1] ?? "False", line.no))) break;
        try { await execBlock(i + 1, indent); }
        catch (e) {
          if (e instanceof PiBreak) break;
          if (e instanceof PiContinue) continue;
          throw e;
        }
        if (!hooks.isRunning()) throw new PiStop();
      }
      return skipBlock(i + 1, indent);
    }
    const forM = /^for\s+(\w+)\s+in\s+range\(([^)]*)\):$/.exec(t);
    if (forM) {
      const args = splitArgs(forM[2] ?? "").map((a) => Number(evalExpr(a, line.no)));
      const [from, to] = args.length === 1 ? [0, args[0] ?? 0] : [args[0] ?? 0, args[1] ?? 0];
      for (let v = from; v < to; v++) {
        env.set(forM[1] ?? "i", v);
        try { await execBlock(i + 1, indent); }
        catch (e) {
          if (e instanceof PiBreak) break;
          if (e instanceof PiContinue) continue;
          throw e;
        }
      }
      return skipBlock(i + 1, indent);
    }
    const ifM = /^if\s+(.+):$/.exec(t);
    if (ifM) {
      let cond = truthy(evalExpr(ifM[1] ?? "False", line.no));
      let cursor = i;
      for (;;) {
        const blockStart = cursor + 1;
        const blockEnd = skipBlock(blockStart, indent);
        if (cond) {
          await execBlock(blockStart, indent);
          // skip any elif/else chain
          let next = blockEnd;
          while (next < lines.length && lines[next]?.indent === indent && /^(elif\s+.+|else):$/.test(lines[next]?.text ?? "")) {
            next = skipBlock(next + 1, indent);
          }
          return next;
        }
        const nextLine = lines[blockEnd];
        if (nextLine && nextLine.indent === indent && /^elif\s+(.+):$/.test(nextLine.text)) {
          cond = truthy(evalExpr(/^elif\s+(.+):$/.exec(nextLine.text)?.[1] ?? "False", nextLine.no));
          cursor = blockEnd;
          continue;
        }
        if (nextLine && nextLine.indent === indent && nextLine.text === "else:") {
          await execBlock(blockEnd + 1, indent);
          return skipBlock(blockEnd + 1, indent);
        }
        return blockEnd;
      }
    }

    const printM = /^print\((.*)\)$/.exec(t);
    if (printM) {
      const vals = splitArgs(printM[1] ?? "").map((a) => {
        const v = evalExpr(a, line.no);
        return v === null ? "None" : typeof v === "boolean" ? (v ? "True" : "False") : String(v);
      });
      hooks.serial(vals.join(" "));
      return i + 1;
    }
    const sleepM = /^(?:time\.)?sleep\((.+)\)$/.exec(t);
    if (sleepM) {
      await sleepSec(Number(evalExpr(sleepM[1] ?? "0", line.no)));
      return i + 1;
    }
    // method call obj.method(args)
    const methodM = /^(\w+)\.(\w+)\((.*)\)$/.exec(t);
    if (methodM) {
      const obj = env.get(methodM[1] ?? "");
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
        throw new Error(`Line ${line.no}: ${methodM[1]} is not a gpiozero object`);
      }
      await callMethod(obj, methodM[2] ?? "", methodM[3] ?? "", line.no);
      return i + 1;
    }
    // attribute assignment obj.value = x / obj.angle = x
    const attrAssign = /^(\w+)\.(value|angle)\s*=\s*(.+)$/.exec(t);
    if (attrAssign) {
      const obj = env.get(attrAssign[1] ?? "");
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error(`Line ${line.no}: ${attrAssign[1]} is not a gpiozero object`);
      const v = Number(evalExpr(attrAssign[3] ?? "0", line.no));
      if (attrAssign[2] === "angle") {
        obj.angle = Math.max(-90, Math.min(90, v));
        if (obj.gpio !== undefined) hooks.setPin(obj.gpio, (obj.angle + 90) / 180);
      } else {
        obj.value = Math.max(0, Math.min(1, v));
        if (obj.gpio !== undefined) hooks.setPin(obj.gpio, obj.value);
      }
      return i + 1;
    }
    // assignment / augmented
    const assign = /^(\w+)\s*(\+|-|\*|\/)?=\s*(.+)$/.exec(t);
    if (assign) {
      const name = assign[1] ?? "";
      const rhs = evalExpr(assign[3] ?? "0", line.no);
      if (assign[2]) {
        const cur = Number(env.get(name) ?? 0);
        const v = Number(rhs);
        env.set(name, assign[2] === "+" ? cur + v : assign[2] === "-" ? cur - v : assign[2] === "*" ? cur * v : cur / v);
      } else {
        env.set(name, rhs);
      }
      return i + 1;
    }
    throw new Error(`Line ${line.no}: unsupported Python in simulated subset: "${t}"`);
  }

  function skipBlock(start: number, parentIndent: number): number {
    let i = start;
    while (i < lines.length && (lines[i]?.indent ?? 0) > parentIndent) i++;
    return i;
  }

  async function callMethod(obj: PiObject, method: string, argSrc: string, lineNo: number): Promise<void> {
    const args = splitArgs(argSrc).map((a) => evalExpr(a, lineNo));
    const gpio = obj.gpio ?? -1;
    switch (method) {
      case "on": obj.value = 1; hooks.setPin(gpio, 1); return;
      case "off": obj.value = 0; hooks.setPin(gpio, 0); return;
      case "toggle": obj.value = obj.value ? 0 : 1; hooks.setPin(gpio, obj.value); return;
      case "blink": {
        const onT = typeof args[0] === "number" ? args[0] : 1;
        const offT = typeof args[1] === "number" ? args[1] : onT;
        for (;;) {
          obj.value = 1; hooks.setPin(gpio, 1);
          await sleepSec(onT);
          obj.value = 0; hooks.setPin(gpio, 0);
          await sleepSec(offT);
        }
      }
      case "beep": {
        const onT = typeof args[0] === "number" ? args[0] : 0.2;
        obj.value = 1; hooks.setPin(gpio, 1);
        await sleepSec(onT);
        obj.value = 0; hooks.setPin(gpio, 0);
        return;
      }
      case "capture": {
        const name = typeof args[0] === "string" ? args[0] : "snapshot.jpg";
        hooks.serial(`[simulated camera] captured ${name} (generated scene, no real camera)`);
        return;
      }
      case "show": {
        const lines = args.map((a) => String(a ?? ""));
        if (hooks.oled) hooks.oled(lines);
        else hooks.serial(`[OLED] ${lines.join(" | ")}`);
        return;
      }
      case "step": {
        const n = typeof args[0] === "number" ? Math.trunc(args[0]) : 1;
        obj.steps = (obj.steps ?? 0) + n;
        const phase = Math.abs(obj.steps) % 4;
        (obj.pins ?? []).forEach((pin, idx) => hooks.setPin(pin, idx === phase ? 1 : 0));
        return;
      }
      case "set": {
        obj.value = typeof args[0] === "number" ? args[0] : 0;
        if (obj.gpio !== undefined) hooks.setPin(obj.gpio, Math.min(1, Math.abs(obj.value) / 12));
        return;
      }
      case "close": return;
      default:
        throw new Error(`Line ${lineNo}: .${method}() is not supported on ${obj.kind} in the simulated subset`);
    }
  }

  try {
    await execBlock(0, -1);
    hooks.serial("[simulated Linux] program finished — GPIO cleaned up, safe to shut down.");
  } catch (e) {
    if (e instanceof PiStop) {
      hooks.serial("^C KeyboardInterrupt — GPIO cleanup, safe shutdown (simulated). Outputs OFF.");
      return;
    }
    throw e;
  }
}
