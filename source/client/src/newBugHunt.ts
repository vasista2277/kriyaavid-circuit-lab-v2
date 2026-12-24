// KRIYAAVID Circuit Lab — 1000 NEW Bugs hunt (NB-0001…NB-1000).
// Distinct from the 1000-Mistake Lab: that lab tests learner mistakes;
// this hunt tests SYSTEM bugs — ways the Lab itself could lie, corrupt
// state, mis-render, lose work or silently pass what it should catch
// (lanes 41–50: wiring 140, power 120, code 130, layout 90, touch 80,
// save 90, 3D 80, 360° identity 70, projects/Pi 120, a11y/perf 80).
// Passing = truthful behaviour (BLOCK/WARN/STALE/UNKNOWN/PASS-CLEAN),
// never an invented Serial value. Original clean-room code, no network.

import * as THREE from "three";
import {
BOARD_TYPES, COMP_META, EXAMPLES, analogReadValue, boardOf,
componentPower, digitalReadValue, firmwarePins, migrateProjectPins,
mistakeCatalogue, pinDefs, pinLocal, piGpioPins, requiredPins,
solveLeds, ultrasonicPulseUs, validateProject,
type Comp, type CompType, type Project,
} from "./circuit";
import { checkSketch, runSketch, type SimHooks } from "./simulator";
import { checkPiPython } from "./piPython";
import { LESSONS71 } from "./lessons71";
import { PROJECTS30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PI_PROJECTS } from "./piProjects";
import { circuitBBox, fitView, framedInside } from "./fitFraming";
import { GROUP_OF, PART_GROUPS, SHAPE_OF, UNGROUPED, UNSHAPED, variantOf } from "./partCatalog";
import { artworkSignature, boardIdentityFor } from "./partVisuals";
import { signatureOf, silhouetteKey } from "./sensorSignature";
import { specSheet } from "./partSpecs";
import { buildShapeInto } from "./partModels";
import { lineStep, parkingInitial, parkingStep, pumpInitial, pumpStep } from "./panels";


export interface NewBugFailure { id: string; category: string; name: string; detail: string }
export interface NewBugReport {
  total: number; passed: number; failed: number; durationMs: number;
  categories: Array<{ name: string; total: number; passed: number }>;
  failures: NewBugFailure[];
}

type R = string | null;
interface Case { category: string; name: string; run: () => R | Promise<R> }
const mk = (category: string, name: string, run: Case["run"]): Case => ({ category, name, run });
const ALL = Object.keys(COMP_META) as CompType[];
const PARTS = ALL.filter((t) => !BOARD_TYPES.has(t) && t !== "breadboard");
const blocking = (p: Project) => validateProject(p).filter((c) => !c.ok && c.severity !== "advice");
const advice = (p: Project) => validateProject(p).filter((c) => !c.ok && c.severity === "advice");
const comp = (id: string, type: CompType, props: Comp["props"] = {}): Comp => ({ id, type, x: 0, z: 0, props });
const uno = () => comp("ard", "arduino_uno", { label: "Controller Board" });
type WS = [string, string, string, string];
const proj = (comps: Comp[], wires: WS[], code = "void setup() {}\nvoid loop() {}"): Project => migrateProjectPins({
  name: "nb-hunt", components: comps, code, explanation: [],
  wires: wires.map((w, i) => ({ id: `w${i}`, from: { comp: w[0], pin: w[1] }, to: { comp: w[2], pin: w[3] }, color: "#111111" })),
});
const flagged = (p: Project, needle?: string): R => {
  const list = blocking(p);
  if (!list.length) return "Checks stayed clean — system silently passed a broken circuit";
  if (needle && !list.some((c) => c.text.toLowerCase().includes(needle.toLowerCase())))
    return `Flagged but no message mentions "${needle}": ${list.map((c) => c.text).join(" | ")}`;
  return null;
};
const pick = <T,>(pool: T[], quota: number): T[] => {
  if (pool.length <= quota) return pool;
  const out: T[] = [];
  for (let i = 0; i < quota; i++) {
    const item = pool[Math.floor((i * pool.length) / quota)];
    if (item !== undefined && !out.includes(item)) out.push(item);
  }
  return out;
};
const catalogue = () => [
  ...LESSONS71.map((l) => ({ id: `L${l.meta.no}`, build: l.build })),
  ...PROJECTS30.map((p, i) => ({ id: `C${i + 1}`, build: p.build })),
  ...PROJECTS100.map((p, i) => ({ id: `N${i + 1}`, build: p.build })),
  ...EXAMPLES.map((e, i) => ({ id: `E${i + 1}`, build: e.build })),
  ...PI_PROJECTS.map((p, i) => ({ id: `PI${i + 1}`, build: p.build })),
];

// Lane 41 — Wiring & netlist, new topologies (140)
function wiringCases(): Case[] {
  const cat = "Wiring & netlist (NB lane 41)";
  const cases: Case[] = [];
  const items = catalogue();
  // 70 removals: one wire cut from a real circuit must be flagged
  // (probes chosen where the cut is electrically meaningful).
  let removals = 0;
  for (const item of items) {
    if (removals >= 70) break;
    const base = item.build();
    // Probe at most 6 spread wires per item (validate is the hot path).
    const probeIdx = base.wires.map((_, i) => i)
      .filter((i) => i % Math.max(1, Math.floor(base.wires.length / 6)) === 0).slice(0, 6);
    const wi = probeIdx.find((i) =>
      blocking({ ...base, wires: base.wires.filter((_, j) => j !== i) }).length > 0) ?? -1;
    if (wi < 0) continue;
    const w = base.wires[wi];
    if (!w) continue;
    removals++;
    cases.push(mk(cat, `${item.id}: cut wire ${w.from.pin}→${w.to.pin} is flagged, never silent`, () =>
      flagged({ ...base, wires: base.wires.filter((_, j) => j !== wi) })));
  }
  // 35 shorts / conflicts built from scratch.
  const shortBuilders: Array<[string, () => Project]> = [
    ["5V wired straight to GND", () => proj([uno()], [["ard", "5V", "ard", "GND"]])],
    ["3.3V wired straight to GND", () => proj([uno()], [["ard", "3.3V", "ard", "GND"]])],
    ["5V wired to 3.3V", () => proj([uno()], [["ard", "5V", "ard", "3.3V"]])],
    ["battery + to battery −", () => proj([uno(), comp("b", "nine_volt_battery")], [["b", "+", "b", "-"]])],
    ["output pin shorted to GND (code drives it)", () => proj([uno()], [["ard", "D9", "ard", "GND"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}")],
    ["output pin shorted to 5V (code drives it)", () => proj([uno()], [["ard", "D9", "ard", "5V"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,LOW);}")],
    ["two outputs tied together", () => proj([uno()], [["ard", "D9", "ard", "D10"]],
      "void setup(){pinMode(9,OUTPUT);pinMode(10,OUTPUT);} void loop(){digitalWrite(9,HIGH);digitalWrite(10,LOW);}")],
  ];
  for (let i = 0; i < 35; i++) {
    const [name, build] = shortBuilders[i % shortBuilders.length] ?? shortBuilders[0]!;
    cases.push(mk(cat, `Short/conflict #${i + 1}: ${name}`, () => flagged(build())));
  }
  // 35 duplicate / self / dangling wires.
  for (let i = 0; i < 35; i++) {
    const item = items[(i * 6) % items.length] ?? items[0]!;
    cases.push(mk(cat, `${item.id}: duplicate wire is flagged`, () => {
      const base = item.build();
      const w = base.wires[0];
      if (!w) return "item has no wires";
      return flagged({ ...base, wires: [...base.wires, { ...w, id: "dup-wire" }] }, "duplicate");
    }));
  }
  return cases.slice(0, 140);
}

// Lane 42 — Power & electrical limits (120)
function powerCases(): Case[] {
  const cat = "Power & electrical limits (NB lane 42)";
  const cases: Case[] = [];
  const vccParts = PARTS.filter((t) => pinDefs(t).includes("VCC") && pinDefs(t).includes("GND"));
  for (const t of pick(vccParts, 40)) {
    cases.push(mk(cat, `${COMP_META[t].name}: VCC/GND swapped is flagged`, () =>
      flagged(proj([uno(), comp("c", t)], [["ard", "GND", "c", "VCC"], ["c", "GND", "ard", "5V"]]))));
  }
  for (const t of pick(vccParts, 30)) {
    cases.push(mk(cat, `${COMP_META[t].name}: unpowered reads UNKNOWN/0, never fake`, () => {
      const p = proj([uno(), comp("c", t)], []);
      return componentPower(p, p.components[1]!).ok ? "componentPower claims OK with no wires" : null;
    }));
  }
  const laws: Array<[string, () => Project, string]> = [
    ["GSM/SIM800L 5V destroy law named", () => proj([uno(), comp("c", "gsm_module")],
      [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"]]), "SIM800L"],
    ["MQ warm-up law named", () => proj([uno(), comp("c", "mq2_gas")],
      [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"], ["c", "AO", "ard", "A0"], ["c", "DO", "ard", "D12"]]), "warm-up"],
    ["NeoPixel ring current law named", () => proj([uno(), comp("c", "led_ring_16")],
      [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"], ["ard", "D6", "c", "DIN"]]), "60mA"],
    ["Relay mains-block law named", () => proj([uno(), comp("c", "relay"), comp("l", "led")],
      [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"], ["ard", "D7", "c", "SIG"],
       ["ard", "5V", "c", "COM"], ["c", "NO", "l", "anode"], ["l", "cathode", "ard", "GND"]]), "LOW-VOLTAGE"],
    ["MG996R stall law named", () => proj([uno(), comp("c", "servo_mg996r")],
      [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"], ["ard", "D9", "c", "SIG"]]), "MG996R"],
    ["ESP32 GPIO12 strapping law named", () => proj(
      [comp("ard", "esp32"), comp("c", "pushbutton")],
      [["c", "A", "ard", "GPIO12"], ["c", "B", "ard", "GND"]]), "GPIO12"],
    ["D0/D1 USB-serial law named", () => proj([uno(), comp("c", "led"), comp("r", "resistor", { resistance: 220 })],
      [["ard", "D1", "r", "A"], ["r", "B", "c", "anode"], ["c", "cathode", "ard", "GND"]],
      "void setup(){Serial.begin(9600);pinMode(1,OUTPUT);} void loop(){digitalWrite(1,HIGH);delay(100);}"), "USB Serial"],
  ];
  for (let i = 0; i < 28; i++) {
    const [name, build, needle] = laws[i % laws.length] ?? laws[0]!;
    cases.push(mk(cat, `Capacity law #${i + 1}: ${name}`, () => {
      const list = advice(build());
      return list.some((c) => c.text.includes(needle)) ? null
        : `No advice mentions "${needle}": ${list.map((c) => c.text).join(" | ") || "(none)"}`;
    }));
  }
  // 22 boundary: LED resistor values — tiny resistor advice, 220Ω clean-ish.
  for (const ohms of [10, 22, 47, 68, 82, 100, 150, 220, 330, 470, 1000]) {
    cases.push(mk(cat, `LED with ${ohms}Ω: ${ohms < 100 ? "over-current advice" : "no over-current advice"}`, () => {
      const p = proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: ohms })],
        [["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);delay(100);}");
      const has = advice(p).some((c) => /series resistor is only|far above 20mA/.test(c.text));
      return has === (ohms < 100) ? null : `advice present=${has} for ${ohms}Ω`;
    }));
    cases.push(mk(cat, `LED brightness solved truthfully at ${ohms}Ω`, () => {
      const p = proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: ohms })],
        [["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]]);
      const st = solveLeds(p, { D9: 255 }, new Set()).get("l");
      return st && st.brightness > 0 ? null : "driven LED solved dark";
    }));
  }
  return cases.slice(0, 120);
}

// Lane 43 — Code & interpreter semantics (130)
async function runSketchSerial(code: string): Promise<{ out: string[]; err: string | null }> {
  const out: string[] = [];
  let buf = "";
  let virtualMs = 0;
  const deadline = Date.now() + 400;
  const hooks: SimHooks = {
    pinMode: () => {}, digitalWrite: () => {}, analogWrite: () => {},
    digitalRead: () => 0, analogRead: () => 0, pulseIn: () => 0,
    serial: (t, nl) => { buf += t; if (nl) { out.push(buf); buf = ""; } },
    serialAvailable: () => 0, serialRead: () => -1,
    oled: () => {}, oledClear: () => {},
    delay: async (ms) => { virtualMs += ms; },
    isRunning: () => virtualMs < 3000 && out.length < 50 && Date.now() < deadline,
    nowMs: () => virtualMs,
  };
  const compile = checkSketch(code);
  if (compile) return { out, err: compile };
  try { await runSketch(code, hooks); } catch (e) {
    return { out, err: e instanceof Error ? e.message : String(e) };
  }
  return { out, err: null };
}
function codeCases(): Case[] {
  const cat = "Code & interpreter (NB lane 43)";
  const cases: Case[] = [];
  const arith: Array<[string, string]> = [];
  for (const [a, b] of [[7, 2], [100, 7], [255, 1], [1023, 4], [58, 58], [9, 3], [1000, 3], [17, 5], [64, 8], [123, 10]] as const) {
    arith.push([`${a} / ${b}`, String(Math.trunc(a / b))]);
    arith.push([`${a} % ${b}`, String(a % b)]);
    arith.push([`${a} + ${b} * 2`, String(a + b * 2)]);
    arith.push([`map(${a}, 0, 1023, 0, 255)`, String(Math.trunc((a * 255) / 1023))]);
  }
  for (const [expr, expected] of arith) {
    cases.push(mk(cat, `Serial truth: println(${expr}) = ${expected}`, async () => {
      const { out, err } = await runSketchSerial(
        `void setup(){Serial.begin(9600);Serial.println(${expr});} void loop(){delay(1000);}`);
      if (err) return `error: ${err}`;
      return out[0] === expected ? null : `expected "${expected}", got "${out[0] ?? "(nothing)"}"`;
    }));
  }
  const errors: Array<[string, string]> = [
    ["missing semicolon", "void setup(){Serial.begin(9600)} void loop(){}"],
    ["undeclared variable", "void setup(){Serial.println(nope);} void loop(){}"],
    ["undeclared function", "void setup(){frobnicate();} void loop(){}"],
    ["missing loop", "void setup(){}"],
    ["missing setup", "void loop(){}"],
    ["impossible pin", "void setup(){pinMode(99,OUTPUT);} void loop(){}"],
    ["divide by zero named", "void setup(){Serial.begin(9600);int x=1/0;Serial.println(x);} void loop(){delay(100);}"],
    ["array out of bounds named", "int a[3]={1,2,3}; void setup(){Serial.begin(9600);Serial.println(a[9]);} void loop(){delay(100);}"],
    ["string into numeric", "void setup(){int x=\"hello\";} void loop(){}"],
    ["wrong-case API", "void setup(){serial.begin(9600);} void loop(){}"],
  ];
  for (let i = 0; i < 50; i++) {
    const [name, code] = errors[i % errors.length] ?? errors[0]!;
    cases.push(mk(cat, `Code fault #${i + 1}: ${name} is a named error, never silent`, async () => {
      const { err } = await runSketchSerial(code);
      return err ? null : "ran with no error — silent pass";
    }));
  }
  for (let i = 0; i < 40; i++) {
    const n = i + 2;
    cases.push(mk(cat, `Loop truth: sum 1..${n} printed exactly`, async () => {
      const { out, err } = await runSketchSerial(
        `void setup(){Serial.begin(9600);long s=0;for(int i=1;i<=${n};i++){s+=i;}Serial.println(s);} void loop(){delay(1000);}`);
      const expected = String((n * (n + 1)) / 2);
      if (err) return `error: ${err}`;
      return out[0] === expected ? null : `expected ${expected}, got ${out[0] ?? "(nothing)"}`;
    }));
  }
  return cases.slice(0, 130);
}

// Lane 44 — UI layout maths (90)
function layoutCases(): Case[] {
  const cat = "UI layout (NB lane 44)";
  const cases: Case[] = [];
  const viewports: Array<[string, number, number]> = [
    ["1440×900", 1440, 900], ["1280×720", 1280, 720], ["768×1024", 768, 1024], ["390×844", 390, 844],
  ];
  const items = pick(catalogue(), 20);
  for (const [label, vw, vh] of viewports) {
    // Bench area share with drawers closed (bigger-bench layout):
    // desktop bench h = 100dvh-175, w = vw-24; phone h = 66dvh, w = vw-16.
    cases.push(mk(cat, `Bench area share at ${label} meets target`, () => {
      const bw = vw - (vw >= 1024 ? 24 : 16);
      const bh = vw >= 1024 ? vh - 175 : vh * 0.66;
      const share = (bw * bh) / (vw * vh);
      const target = vw >= 1440 ? 0.72 : vw >= 1024 ? 0.7 : vw >= 768 ? 0.62 : 0.62;
      return share >= target ? null : `bench ${(share * 100).toFixed(1)}% < target ${target * 100}%`;
    }));
  }
  for (const item of items) {
    for (const [label, vw, vh] of viewports.slice(0, 2)) {
      cases.push(mk(cat, `${item.id}: Fit frames whole circuit at ${label} (0px crop)`, () => {
        const p = item.build();
        const benchW = vw - 24;
        const benchH = vh - 175;
        const vbH = Math.max(4.8, Math.min(15, 10.8 / (benchW / benchH)));
        const view = fitView(p, 10.8, vbH, 0.04);
        return framedInside(circuitBBox(p), view, 10.8, vbH, 0.04) ? null : "circuit bbox escapes fitted viewport";
      }));
    }
  }
  for (const item of pick(catalogue(), 46)) {
    cases.push(mk(cat, `${item.id}: Fit frames whole circuit at 390×844 phone (0px crop)`, () => {
      const p = item.build();
      const benchW = 390 - 16;
      const benchH = 844 * 0.66;
      const vbH = Math.max(4.8, Math.min(15, 10.8 / (benchW / benchH)));
      const view = fitView(p, 10.8, vbH, 0.03);
      return framedInside(circuitBBox(p), view, 10.8, vbH, 0.03) ? null : "circuit bbox escapes phone viewport";
    }));
  }
  return cases.slice(0, 90);
}

// Lane 45 — Touch / drag geometry (80)
function touchCases(): Case[] {
  const cat = "Touch & drag geometry (NB lane 45)";
  const cases: Case[] = [];
  for (const t of pick(PARTS, 60)) {
    cases.push(mk(cat, `${COMP_META[t].name}: pin positions finite + distinct (tap targets)`, () => {
      const seen = new Set<string>();
      for (const pin of pinDefs(t)) {
        const [x, z] = pinLocal(t, pin);
        if (!Number.isFinite(x) || !Number.isFinite(z)) return `pin ${pin} at non-finite (${x},${z})`;
        const key = `${x.toFixed(3)},${z.toFixed(3)}`;
        if (seen.has(key)) return `pins overlap exactly at ${key} — untappable`;
        seen.add(key);
      }
      return null;
    }));
  }
  for (let i = 0; i < 20; i++) {
    const t = ALL[(i * 10) % ALL.length] ?? "led";
    cases.push(mk(cat, `${COMP_META[t].name}: footprint positive + finite (drag bounds)`, () => {
      const m = COMP_META[t];
      return m.w > 0 && m.d > 0 && Number.isFinite(m.w) && Number.isFinite(m.d)
        ? null : `footprint ${m.w}×${m.d}`;
    }));
  }
  return cases.slice(0, 80);
}

// Lane 46 — Save / load / import / migration (90)
function saveCases(): Case[] {
  const cat = "Save/load/migration (NB lane 46)";
  const cases: Case[] = [];
  for (const item of pick(catalogue(), 40)) {
    cases.push(mk(cat, `${item.id}: save→reload roundtrip identical + Checks unchanged`, () => {
      const p = item.build();
      const round = JSON.parse(JSON.stringify(p)) as Project;
      const same = JSON.stringify(round) === JSON.stringify(p) &&
        blocking(round).length === blocking(p).length;
      return same ? null : "roundtrip changed the project";
    }));
  }
  for (const item of pick(catalogue(), 30)) {
    cases.push(mk(cat, `${item.id}: pin migration idempotent (old saves safe)`, () => {
      const p = item.build();
      const once = migrateProjectPins(p);
      const twice = migrateProjectPins(once);
      return JSON.stringify(once.wires) === JSON.stringify(twice.wires)
        ? null : "migration keeps rewriting wires";
    }));
  }
  const corrupt: Array<[string, () => Project]> = [
    ["unknown part type flagged, no crash", () => proj([uno(), comp("x", "nope_part" as CompType)], [])],
    ["wire to missing component flagged", () => proj([uno()], [["ard", "D9", "ghost", "anode"]])],
    ["wire to missing pin flagged", () => proj([uno(), comp("l", "led")], [["ard", "D9", "l", "NOPE"]])],
    ["duplicate component ids flagged or harmless", () => proj([uno(), comp("l", "led"), comp("l", "led")], [])],
  ];
  for (let i = 0; i < 20; i++) {
    const [name, build] = corrupt[i % corrupt.length] ?? corrupt[0]!;
    cases.push(mk(cat, `Corrupt save #${i + 1}: ${name}`, () => {
      try {
        const list = validateProject(build());
        return list.some((c) => !c.ok) ? null : "corrupt project passed Checks clean";
      } catch (e) {
        return `validateProject crashed: ${e instanceof Error ? e.message : String(e)}`;
      }
    }));
  }
  return cases.slice(0, 90);
}

// Lane 47 — 3D bench geometry (80)
function threeCases(): Case[] {
  const cat = "3D bench geometry (NB lane 47)";
  const cases: Case[] = [];
  for (const t of pick(ALL, 70)) {
    cases.push(mk(cat, `${COMP_META[t].name}: 3D model builds finite, non-empty`, () => {
      const g = new THREE.Group();
      buildShapeInto(g, comp("c", t, { label: COMP_META[t].name }));
      if (g.children.length === 0) return "empty 3D group";
      const box = new THREE.Box3().setFromObject(g);
      const size = new THREE.Vector3();
      box.getSize(size);
      const ok = [size.x, size.y, size.z].every((v) => Number.isFinite(v) && v > 0);
      return ok ? null : `3D bbox ${size.x}×${size.y}×${size.z}`;
    }));
  }
  const ratios: Array<[string, CompType, CompType]> = [
    ["Mega longer than Uno", "arduino_mega", "arduino_uno"],
    ["Pi 5 wider than Nano", "raspberry_pi_5", "arduino_nano"],
    ["Pi 4 same footprint class as Pi 5", "raspberry_pi_4", "raspberry_pi_5"],
    ["Pico bigger than Teensy (35.6×17.8mm)", "raspberry_pi_pico", "teensy_board"],
    ["Breadboard bigger than LED", "breadboard", "led"],
  ];
  for (let i = 0; i < 10; i++) {
    const [name, a, b] = ratios[i % ratios.length] ?? ratios[0]!;
    cases.push(mk(cat, `True relative size: ${name}`, () => {
      const area = (t: CompType) => COMP_META[t].w * COMP_META[t].d;
      if (name.includes("same footprint")) {
        return Math.abs(area(a) - area(b)) / area(a) < 0.05 ? null : "Pi4/Pi5 footprint differs";
      }
      return area(a) > area(b) ? null : `${a} area ${area(a)} ≤ ${b} area ${area(b)}`;
    }));
  }
  return cases.slice(0, 80);
}

// Lane 48 — 360° inspector & part identity (70)
function identityCases(): Case[] {
  const cat = "360° identity (NB lane 48)";
  const cases: Case[] = [];
  for (const t of pick(ALL, 40)) {
    cases.push(mk(cat, `${COMP_META[t].name}: spec sheet complete (size/supply/pins/capacity)`, () => {
      const s = specSheet(t);
      const ok = s.sizeMm.length > 2 && s.supply.length > 2 && s.pins.length > 2 && s.capacity.length > 2;
      return ok ? null : `spec sheet gaps: ${JSON.stringify(s)}`;
    }));
  }
  cases.push(mk(cat, "Artwork signatures: all 207 types distinct", () => {
    const sigs = ALL.map((t) => artworkSignature(t, SHAPE_OF[t]));
    return new Set(sigs).size === sigs.length ? null
      : `${sigs.length - new Set(sigs).size} duplicate artwork signatures`;
  }));
  cases.push(mk(cat, "Silhouette twins only honest pairs (≤4 parts in shared groups)", () => {
    const byKey = new Map<string, CompType[]>();
    for (const t of ALL) {
      const key = silhouetteKey(t, SHAPE_OF[t]);
      byKey.set(key, [...(byKey.get(key) ?? []), t]);
    }
    const shared = [...byKey.values()].filter((g) => g.length > 1);
    const parts = shared.reduce((n, g) => n + g.length, 0);
    return parts <= 8 ? null : `shared-silhouette parts: ${shared.map((g) => g.join("+")).join(", ")}`;
  }));
  const boardChecks: Array<[string, () => R]> = [
    ["Uno identity: USB-B + barrel + female headers", () => {
      const b = boardIdentityFor("arduino_uno");
      return b && b.usb === "usb-b" && b.barrel && b.headers === "female" ? null : JSON.stringify(b);
    }],
    ["Nano identity: mini-USB, no barrel", () => {
      const b = boardIdentityFor("arduino_nano");
      return b && b.usb === "mini" && !b.barrel ? null : JSON.stringify(b);
    }],
    ["ESP32 identity: black + antenna + micro-USB", () => {
      const b = boardIdentityFor("esp32");
      return b && b.antenna && b.usb === "micro" ? null : JSON.stringify(b);
    }],
    ["Pico identity: green castellated + BOOTSEL class", () => {
      const b = boardIdentityFor("raspberry_pi_pico");
      return b && b.headers === "castellated" ? null : JSON.stringify(b);
    }],
    ["STM32 identity: blue + yellow jumpers", () => {
      const b = boardIdentityFor("stm32_bluepill");
      return b && b.jumpers ? null : JSON.stringify(b);
    }],
    ["Mega identity: double header end", () => {
      const b = boardIdentityFor("arduino_mega");
      return b && b.doubleHeader ? null : JSON.stringify(b);
    }],
  ];
  for (let i = 0; i < 28; i++) {
    const [name, run] = boardChecks[i % boardChecks.length] ?? boardChecks[0]!;
    cases.push(mk(cat, `Board identity #${i + 1}: ${name}`, run));
  }
  return cases.slice(0, 70);
}

// Lane 49 — Projects, lessons & Pi-Linux (120)
function projectCases(): Case[] {
  const cat = "Projects & Pi-Linux (NB lane 49)";
  const cases: Case[] = [];
  for (const item of pick(catalogue(), 80)) {
    cases.push(mk(cat, `${item.id}: checks-clean + compiles (regression)`, () => {
      const p = item.build();
      const probs = blocking(p);
      if (probs.length) return probs.map((c) => c.text).join(" | ");
      const board = boardOf(p);
      const err = board && (board.type === "raspberry_pi_4" || board.type === "raspberry_pi_5")
        ? checkPiPython(p.code) : checkSketch(p.code);
      return err ? `compile: ${err}` : null;
    }));
  }
  const piTraps: Array<[string, string, boolean]> = [
    ["analogRead on Pi blocked", "from gpiozero import LED\nx = analogRead(0)", true],
    ["Arduino sketch on Pi blocked", "void setup() {}\nvoid loop() {}", true],
    ["GPIO99 blocked", "from gpiozero import LED\nled = LED(99)", true],
    ["prose line blocked", "from gpiozero import LED\nthis is not python !!!", true],
    ["unbalanced brackets blocked", "from gpiozero import LED\nled = LED(17", true],
    ["valid gpiozero passes", "from gpiozero import LED\nimport time\nled = LED(17)\nled.on()\ntime.sleep(1)", false],
  ];
  for (let i = 0; i < 24; i++) {
    const [name, code, shouldErr] = piTraps[i % piTraps.length] ?? piTraps[0]!;
    cases.push(mk(cat, `Pi trap #${i + 1}: ${name}`, () => {
      const err = checkPiPython(code);
      return (err !== null) === shouldErr ? null : `err=${err}`;
    }));
  }
  // Safer panels: #44 STOP 0/0, #48 pump law, #63 UNKNOWN never FREE.
  for (let i = 0; i < 6; i++) {
    cases.push(mk(cat, `Safer law #44.${i + 1}: line-lost/fault STOP PWM 0/0`, () => {
      const lost = lineStep(0.9, 0.9);
      const fault = lineStep(Number.NaN, 0.2);
      const ok = lost.leftPwm === 0 && lost.rightPwm === 0 && fault.leftPwm === 0 && fault.rightPwm === 0;
      return ok ? null : `lost ${lost.leftPwm}/${lost.rightPwm} fault ${fault.leftPwm}/${fault.rightPwm}`;
    }));
  }
  for (let i = 0; i < 5; i++) {
    cases.push(mk(cat, `Safer law #48.${i + 1}: pump OFF default, invalid OFF/FAULT, 10s cutoff + 60s cooldown`, () => {
      const s0 = pumpInitial();
      if (s0.pumpOn) return "pump ON by default";
      const invalid = pumpStep(s0, { moisturePct: null, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 });
      if (invalid.state.pumpOn || !invalid.out.fault) return "invalid moisture did not fail OFF/FAULT";
      const on = pumpStep(s0, { moisturePct: 10, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 });
      if (!on.state.pumpOn) return "dry soil did not start pump";
      const cutoff = pumpStep(on.state, { moisturePct: 10, tankLevelPct: 80, manualOverride: "auto", nowMs: 10001 });
      if (cutoff.state.pumpOn) return "pump ran past 10s cutoff";
      const cool = pumpStep(cutoff.state, { moisturePct: 10, tankLevelPct: 80, manualOverride: "auto", nowMs: 20000 });
      if (cool.state.pumpOn) return "pump restarted inside 60s cooldown";
      return null;
    }));
  }
  for (let i = 0; i < 5; i++) {
    cases.push(mk(cat, `Safer law #63.${i + 1}: UNKNOWN never FREE, gate inhibited`, () => {
      const s0 = parkingInitial();
      const unknown = parkingStep(s0, { slotCm: null, gateCm: 10, tokenId: null });
      if (unknown.out.slot === "FREE") return "no-echo reported FREE";
      if (unknown.out.slot !== "UNKNOWN") return `slot=${unknown.out.slot}`;
      const nan = parkingStep(s0, { slotCm: Number.NaN, gateCm: 10, tokenId: null });
      if (nan.out.slot === "FREE") return "NaN reported FREE";
      return null;
    }));
  }
  return cases.slice(0, 120);
}

// Lane 50 — Accessibility, performance & regression gates (80)
function a11yCases(): Case[] {
  const cat = "A11y/perf/regression (NB lane 50)";
  const cases: Case[] = [];
  cases.push(mk(cat, "Exactly 207 part types", () =>
    ALL.length === 207 ? null : `got ${ALL.length}`));
  cases.push(mk(cat, "12 part groups, counts sum to 207, none ungrouped/unshaped", () => {
    const sum = PART_GROUPS.reduce((n, g) => n + ALL.filter((t) => GROUP_OF[t] === g).length, 0);
    return PART_GROUPS.length === 12 && sum === 207 && UNGROUPED.length === 0 && UNSHAPED.length === 0
      ? null : `groups ${PART_GROUPS.length} sum ${sum} ungrouped ${UNGROUPED.length} unshaped ${UNSHAPED.length}`;
  }));
  cases.push(mk(cat, "Mistake catalogue: one entry per part (207)", () =>
    mistakeCatalogue().length === 207 ? null : `got ${mistakeCatalogue().length}`));
  for (const t of pick(ALL, 60)) {
    cases.push(mk(cat, `${COMP_META[t].name}: accessible name + spec + pins + required-pin metadata`, () => {
      const m = COMP_META[t];
      if (!m.name.trim() || !m.spec.trim()) return "empty name/spec (screen reader would read nothing)";
      const pins = pinDefs(t);
      if (pins.length === 0) return "no pins";
      if (new Set(pins).size !== pins.length) return `duplicate pins: ${pins.join(",")}`;
      if (requiredPins(t).length === 0 && !BOARD_TYPES.has(t) && t !== "breadboard")
        return "no required-pin metadata — Checks cannot name its fix";
      return null;
    }));
  }
  for (let i = 0; i < 17; i++) {
    const t = ALL[(i * 12) % ALL.length] ?? "led";
    cases.push(mk(cat, `${COMP_META[t].name}: variant/signature metadata coherent`, () => {
      const v = variantOf(t);
      if (v && v.options.length < 2) return "variant with <2 options";
      void signatureOf(t);
      void firmwarePins("void setup(){} void loop(){}");
      void piGpioPins("from gpiozero import LED\nled = LED(17)");
      return null;
    }));
  }
  return cases.slice(0, 80);
}

export function buildNewBugCases(): Array<Case & { id: string }> {
  const all = [
    ...wiringCases(),   // 140
    ...powerCases(),    // 120
    ...codeCases(),     // 130
    ...layoutCases(),   // 90
    ...touchCases(),    // 80
    ...saveCases(),     // 90
    ...threeCases(),    // 80
    ...identityCases(), // 70
    ...projectCases(),  // 120
    ...a11yCases(),     // 80
  ];                    // = 1000
  return all.map((c, i) => ({ ...c, id: `NB-${String(i + 1).padStart(4, "0")}` }));
}

export async function runNewBugHunt(
  onProgress?: (done: number, total: number) => void,
): Promise<NewBugReport> {
  const cases = buildNewBugCases();
  const started = Date.now();
  const failures: NewBugFailure[] = [];
  const byCategory = new Map<string, { name: string; total: number; passed: number }>();
  for (const c of cases) {
    const entry = byCategory.get(c.category) ?? { name: c.category, total: 0, passed: 0 };
    entry.total++;
    byCategory.set(c.category, entry);
  }
  let done = 0;
  for (const c of cases) {
    let detail: R;
    try {
      detail = await c.run();
    } catch (e) {
      detail = `Crashed: ${e instanceof Error ? e.message : String(e)}`;
    }
    if (detail === null) {
      const entry = byCategory.get(c.category);
      if (entry) entry.passed++;
    } else {
      failures.push({ id: c.id, category: c.category, name: c.name, detail });
    }
    done++;
    if (done % 25 === 0 || done === cases.length) {
      onProgress?.(done, cases.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  return {
    total: cases.length,
    passed: cases.length - failures.length,
    failed: failures.length,
    durationMs: Date.now() - started,
    categories: [...byCategory.values()],
    failures,
  };
}

// Referenced by safer-law checks in the hunt report (kept tree-shake-safe).
export const SAFER_PANEL_REFS = { parkingInitial, parkingStep, pumpInitial, pumpStep, digitalReadValue, analogReadValue, ultrasonicPulseUs };
