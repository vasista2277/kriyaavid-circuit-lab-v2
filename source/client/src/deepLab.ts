// KRIYAAVID Circuit Lab — Deep-318 sweep (boss 2026-12-21:
// "318 projects deeper research fix all bugs", "do every
// component", "open in browser and solve everything one by one").
//
// The evidence run used ONE fixed input profile (analog 512,
// digital 0), so outputs that only fire at other slider/button
// states — and outputs wired but never driven at all, like the
// Whisper buzzer — stayed invisible. This lab runs every one of
// the 318 catalogue projects through the REAL sketch/Pi
// interpreters and the REAL netlist solvers under eight input
// scenarios a student can actually reach: as-built, all-low,
// all-high + buttons pressed (incl. encoder/joystick SW),
// alternating sensors, mid/quarter sliders unpressed, and a
// dynamic sweep (sliders dragged + buttons tapped while running).
// A part that never lights/sounds/moves/turns on in ANY scenario
// is a dead-output bug and fails the row by name.
// Original clean-room code. Std 3–12 · Bengaluru, Karnataka, India.

import {
BOARD_TYPES, COMP_META, analogReadValue, boardLayout, compLabel,
componentPower, digitalReadValue, displaySignalWired, dhtReading, i2cSensorReading, uartLinkReading, keypadKeyReading,
pinReach, readPins, servosOnPin, solveActuators, solveBuzzers,
mcpChannelRaw, piClimateReading,
solveLeds, solveRgb, ultrasonicPulseUs, pulseInValue, validateProject, writePins,
type Comp, type Project,
} from "./circuit";
import { MENTOR_ITEMS } from "./mentor";
import { PIN_MODE, checkSketch, runSketch } from "./simulator";
import { checkPiPython, runPiPython } from "./piPython";

export interface DeepFailure { id: string; name: string; detail: string }
export interface DeepReport {
  total: number;
  passed: number;
  scenarios: number;
  runs: number;
  deadOutputs: number;
  failures: DeepFailure[];
  durationMs: number;
}

interface Scenario {
  name: string;
  apply: (p: Project) => Set<string>;
  dynamic?: boolean;
  serialIn?: string;
}

const pressables = (p: Project): Comp[] => p.components.filter((c) =>
  c.type === "pushbutton" || c.type === "switch"
  || c.type === "rotary_encoder" || c.type === "joystick");

const SCENARIOS: Scenario[] = [
  { name: "base", apply: () => new Set() },
  {
    name: "all-low",
    apply: (p) => {
      p.components.forEach((c) => { c.props.value = 0; c.props.value2 = 0; c.props.distance = 10; });
      return new Set();
    },
  },
  {
    name: "all-high-pressed",
    apply: (p) => {
      p.components.forEach((c) => { c.props.value = 1023; c.props.value2 = 1023; c.props.distance = 250; });
      return new Set(pressables(p).map((c) => c.id));
    },
  },
  {
    name: "alt1",
    apply: (p) => {
      p.components.forEach((c, i) => {
        const v = i % 2 ? 1023 : 0;
        c.props.value = v; c.props.value2 = 1023 - v;
        c.props.distance = i % 2 ? 200 : 15;
      });
      return new Set(pressables(p).filter((_, i) => i % 2 === 0).map((c) => c.id));
    },
  },
  {
    name: "alt2",
    apply: (p) => {
      p.components.forEach((c, i) => {
        const v = i % 2 ? 0 : 1023;
        c.props.value = v; c.props.value2 = 1023 - v;
        c.props.distance = i % 2 ? 15 : 200;
      });
      return new Set(pressables(p).filter((_, i) => i % 2 === 1).map((c) => c.id));
    },
  },
  {
    name: "mid-unpressed",
    apply: (p) => {
      p.components.forEach((c) => { c.props.value = 512; c.props.value2 = 512; c.props.distance = 50; });
      return new Set();
    },
  },
  {
    name: "quarter-unpressed",
    apply: (p) => {
      p.components.forEach((c) => { c.props.value = 256; c.props.value2 = 768; c.props.distance = 25; });
      return new Set();
    },
  },
  {
    name: "dynamic-sweep",
    dynamic: true,
    serialIn: "1\n2\nON\nOFF\n1234\n#\n",
    apply: (p) => {
      p.components.forEach((c) => { c.props.value = 0; c.props.value2 = 1023; c.props.distance = 200; });
      return new Set();
    },
  },
];

interface Snapshot {
  pinValues: Record<string, number>;
  pressed: Set<string>;
  tone: Map<number, number>;
}

interface RunResult {
  project: Project;
  serial: string;
  oled: string;
  error: string;
  snapshots: Snapshot[];
  servoIds: Set<string>;
}

async function runScenario(base: Project, scen: Scenario): Promise<RunResult> {
  const project = JSON.parse(JSON.stringify(base)) as Project;
  let pressed = scen.apply(project);
  const piBoard = project.components.find(
    (c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
  let serial = "";
  let oled = "";
  let virtualMs = 0;
  let running = true;
  let error = "";
  let events = 0;
  const pinValues: Record<string, number> = {};
  const tonePins = new Map<number, number>();
  const servoIds = new Set<string>();
  const snapshots = new Map<string, Snapshot>();
  const serialQueue = [...(scen.serialIn ?? "")].map((ch) => ch.charCodeAt(0));
  const snap = () => {
    const key = `${JSON.stringify(pinValues)}|${[...pressed].sort().join(",")}|${[...tonePins.entries()].join(",")}`;
    if (!snapshots.has(key) && snapshots.size < 40) {
      snapshots.set(key, { pinValues: { ...pinValues }, pressed: new Set(pressed), tone: new Map(tonePins) });
    }
  };
  const tick = () => { events += 1; if (events > 800000) running = false; };
  let phase = 0;
  const delay = async (ms: number) => {
    virtualMs += ms;
    tick();
    snap();
    if (scen.dynamic) {
      phase += 1;
      const hi = phase % 2 === 0;
      project.components.forEach((c, i) => {
        const v = i % 2 === 0 ? (hi ? 1023 : 0) : (hi ? 0 : 1023);
        c.props.value = v;
        c.props.value2 = 1023 - v;
        c.props.distance = hi ? 15 : 220;
      });
      pressed = new Set(
        pressables(project).filter((_, i) => (phase + i) % 2 === 0).map((c) => c.id));
      snap();
    }
    // 10s virtual: long cycles (traffic-light red phase at ~5s)
    // must be reachable, or a working LED reads as dead.
    if (virtualMs > 10000) running = false;
  };
  try {
    if (piBoard && (piBoard.type === "raspberry_pi_4" || piBoard.type === "raspberry_pi_5")) {
      await runPiPython(project.code, piBoard.type, piBoard.props.variant, {
        serial: (t) => { serial += `${t}\n`; tick(); },
        delay,
        isRunning: () => running,
        setPin: (gpio, duty) => {
          pinValues[`D${gpio - 2}`] = Math.round(duty * 255);
          // Pi AngularServo angle = duty on its GPIO (bench horn).
          for (const id of servosOnPin(project, gpio - 2)) servoIds.add(id);
          tick();
          snap();
        },
        readPin: (gpio) => {
          const wire = project.wires.find((w) =>
            (w.from.comp === piBoard.id && w.from.pin === `GPIO${gpio}`)
            || (w.to.comp === piBoard.id && w.to.pin === `GPIO${gpio}`));
          const otherId = wire
            ? (wire.from.comp === piBoard.id ? wire.to.comp : wire.from.comp)
            : null;
          const other = project.components.find((c) => c.id === otherId);
          if (other?.type === "pushbutton") return pressed.has(other.id) ? 1 : 0;
          return digitalReadValue(project, `D${gpio - 2}`, pressed, true);
        },
        distanceCm: (echo) => {
          const us = ultrasonicPulseUs(project, echo - 2);
          return us > 0 ? us / 58 : null;
        },
        simSlider: (types) => {
          const comp = project.components.find((c) => types.includes(c.type));
          if (!comp || !componentPower(project, comp).ok) return null;
          return comp.props.value ?? 512;
        },
        wiredGpio: (gpio) => project.wires.some((w) =>
          (w.from.comp === piBoard.id && w.from.pin === `GPIO${gpio}`)
          || (w.to.comp === piBoard.id && w.to.pin === `GPIO${gpio}`)),
        oled: (lines) => { serial += `[OLED] ${lines.join(" | ")}\n`; tick(); },
        simAdc: (channel) => mcpChannelRaw(project, channel),
        simClimate: (kind) => piClimateReading(project, kind),
      });
    } else {
      const pinModes = new Map<number, number>();
      await runSketch(project.code, {
        pinMode: (pin, mode) => { pinModes.set(pin, mode); tick(); },
        digitalWrite: (pin, val) => { pinValues[`D${pin}`] = val ? 255 : 0; tick(); snap(); },
        analogWrite: (pin, val) => { pinValues[`D${pin}`] = val; tick(); snap(); },
        digitalRead: (pin) => {
          const name = pin >= 14 && pin <= 21 ? `A${pin - 14}` : `D${pin}`;
          return digitalReadValue(project, name, pressed, pinModes.get(pin) === PIN_MODE.INPUT_PULLUP);
        },
        analogRead: (pin) => {
          const name = pin >= 14 ? `A${pin - 14}` : `A${pin}`;
          const raw = analogReadValue(project, name, pressed);
          const board = project.components.find((c) => BOARD_TYPES.has(c.type));
          const bits = board ? boardLayout(board.type)?.adcBits ?? 10 : 10;
          return bits === 12 ? Math.round((raw / 1023) * 4095) : raw;
        },
        adcBits: () => {
          const board = project.components.find((c) => BOARD_TYPES.has(c.type));
          return board ? boardLayout(board.type)?.adcBits ?? 10 : 10;
        },
        pulseIn: (pin) => pulseInValue(project, pin),
        dhtReading: (pin, kind) => dhtReading(project, pin, kind),
        i2cSensor: (libType) => i2cSensorReading(project, libType),
        uartLinkRaw: (rxPin, txPin) => uartLinkReading(project, rxPin, txPin),
        serial: (t, nl) => { serial += t + (nl ? "\n" : ""); tick(); },
        serialAvailable: () => serialQueue.length,
        serialRead: () => serialQueue.shift() ?? -1,
        serialPeek: () => serialQueue[0] ?? -1,
        oled: (t, nl) => { oled += t + (nl ? "\n" : ""); tick(); },
        oledClear: () => undefined,
        tone: (pin, freq) => { tonePins.set(pin, freq); tick(); snap(); },
        noTone: (pin) => { tonePins.delete(pin); },
        servoWrite: (pin) => {
          for (const id of servosOnPin(project, pin)) servoIds.add(id);
          tick();
          snap();
        },
        keypadKey: () => keypadKeyReading(project),
        delay,
        isRunning: () => running,
        nowMs: () => virtualMs,
      });
    }
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  snap();
  return { project, serial, oled, error, snapshots: [...snapshots.values()], servoIds };
}

/** Run all 318 CODED catalogue projects, one by one, in the browser.
 *  The 250 no-code battery circuits have no sketch to run; they are
 *  proved separately by the Lessons-71 + No-Code-250 QA lab. */
const CODED_ITEMS = MENTOR_ITEMS.filter((i) => i.kind !== "nocode");
export async function runDeep318(
  onProgress?: (done: number, total: number) => void,
): Promise<DeepReport> {
  const started = performance.now();
  const failures: DeepFailure[] = [];
  let passed = 0;
  let runs = 0;
  let deadOutputs = 0;
  for (let idx = 0; idx < CODED_ITEMS.length; idx += 1) {
    const item = CODED_ITEMS[idx];
    if (!item) continue;
    const base = item.build();
    const isPi = base.components.some(
      (c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
    const issues: string[] = [];
    for (const c of validateProject(base)) {
      if (!c.ok && (c.severity === "error" || c.severity === "warn")) {
        issues.push(`Checks ${c.severity}: ${c.text}`);
      }
    }
    const boardComp = base.components.find((c) => BOARD_TYPES.has(c.type));
    const codeCheck = isPi ? checkPiPython(base.code)
      : checkSketch(base.code, boardComp ? boardLayout(boardComp.type)?.pwm : undefined);
    if (codeCheck) issues.push(`Code check: ${codeCheck}`);
    const results: RunResult[] = [];
    for (const scen of SCENARIOS) {
      const r = await runScenario(base, scen);
      runs += 1;
      if (r.error) issues.push(`Run ${scen.name}: ${r.error.slice(0, 160)}`);
      results.push(r);
    }
    const allSerial = results.map((r) => r.serial).join("\n");
    const allOled = results.map((r) => r.oled).join("\n");
    if (!allSerial.trim() && !allOled.trim()) {
      issues.push("No Serial and no display output in any scenario");
    }
    const badLine = allSerial.split("\n").find((l) => /\bnan\b|infinity/i.test(l));
    if (badLine) issues.push(`Serial NaN/Infinity: ${badLine.slice(0, 140)}`);
    const ledEver = new Map<string, number>();
    const buzzEver = new Map<string, boolean>();
    const actEver = new Map<string, number>();
    const rgbEver = new Map<string, number>();
    const servoEver = new Set<string>();
    for (const r of results) {
      for (const id of r.servoIds) servoEver.add(id);
      for (const s of r.snapshots) {
        for (const [id, st] of solveLeds(r.project, s.pinValues, s.pressed)) {
          ledEver.set(id, Math.max(ledEver.get(id) ?? 0, st.brightness));
        }
        for (const [id, st] of solveBuzzers(r.project, s.pinValues, s.pressed, s.tone)) {
          buzzEver.set(id, (buzzEver.get(id) ?? false) || st.on);
        }
        for (const [id, st] of solveActuators(r.project, s.pinValues, s.pressed)) {
          actEver.set(id, Math.max(actEver.get(id) ?? 0, st.level));
        }
        for (const [id, st] of solveRgb(r.project, s.pinValues, s.pressed)) {
          rgbEver.set(id, Math.max(rgbEver.get(id) ?? 0, st.r, st.g, st.b));
        }
      }
    }
    for (const c of base.components) {
      const meta = COMP_META[c.type];
      const label = compLabel(c);
      if (c.type === "led" && (ledEver.get(c.id) ?? 0) <= 0.05) {
        issues.push(`LED never lights: ${label}`);
        deadOutputs += 1;
      }
      if ((c.type === "buzzer" || c.type === "speaker") && !buzzEver.get(c.id)) {
        issues.push(`Buzzer never sounds: ${label}`);
        deadOutputs += 1;
      }
      if (c.type === "rgb_led" && (rgbEver.get(c.id) ?? 0) <= 10) {
        issues.push(`RGB LED never lights: ${label}`);
        deadOutputs += 1;
      }
      if (c.type.includes("servo") && !servoEver.has(c.id)) {
        issues.push(`Servo never moves: ${label}`);
        deadOutputs += 1;
      }
      if (actEver.has(c.id) && (actEver.get(c.id) ?? 0) <= 0.1 && meta.kind === "actuator") {
        issues.push(`Actuator never turns on: ${meta.name} ${label}`);
        deadOutputs += 1;
      }
      if (meta.kind === "display" && !displaySignalWired(base, c)) {
        issues.push(`Display not signal-wired: ${meta.name} ${label}`);
      }
      const power = componentPower(base, c);
      if (!power.ok && meta.kind !== "passive" && meta.kind !== "board") {
        issues.push(`Unpowered: ${meta.name} ${label} — ${power.problems.join("; ").slice(0, 140)}`);
      }
    }
    if (!isPi) {
      const board = base.components.find((c) => BOARD_TYPES.has(c.type));
      if (board) {
        for (const p of writePins(base.code)) {
          const others = [...pinReach(base, board.id, p)]
            .filter((n) => !n.startsWith(`${board.id}:`));
          if (!others.length) issues.push(`Code writes unwired pin ${p}`);
        }
        for (const p of readPins(base.code)) {
          const others = [...pinReach(base, board.id, p)]
            .filter((n) => !n.startsWith(`${board.id}:`));
          if (!others.length) issues.push(`Code reads unwired pin ${p}`);
        }
      }
    }
    if (issues.length) {
      for (const detail of [...new Set(issues)]) {
        failures.push({ id: item.id, name: item.title, detail });
      }
    } else {
      passed += 1;
    }
    onProgress?.(idx + 1, CODED_ITEMS.length);
    if (idx % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  return {
    total: CODED_ITEMS.length,
    passed,
    scenarios: SCENARIOS.length,
    runs,
    deadOutputs,
    failures,
    durationMs: performance.now() - started,
  };
}
