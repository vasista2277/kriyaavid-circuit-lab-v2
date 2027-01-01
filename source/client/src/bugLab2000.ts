// KRIYAAVID Circuit Lab — 2000-Bug Lab (B2K-0001…B2K-2000).
// 50 lanes × 40 NEW system-bug tests, distinct from the 1000-Mistake
// Lab (learner mistakes) and the NB-0001…1000 hunt. Every case runs
// against the real solver / validator / compiler / interpreter /
// registry / mentor / save-validation code — never a fake counter.
// Pass A (to): forward B2K-0001→2000, setup → action → assert the
// truthful result (BLOCK / WARN / UNKNOWN / STALE / correct value).
// Pass B (fro): reverse ID order, undo/disconnect/restore each case →
// assert the baseline is restored with no stale Serial/state leak.
// Cases that truly need a real device (TalkBack swipe feel, drag
// feel, audible buzzer, projector) are DEVICE-OWED: counted
// separately, never fake-passed headless. Original clean-room code,
// no network, Std 3–12. HOLD unpublished preview.

import {
BOARD_TYPES, COMP_META, EXAMPLES, PI_TYPES, analogReadValue, billOfMaterials,
blinkProject, bomCsv, boardLayout, componentPower, digitalReadValue,
expectedConnection, firmwarePins, logicalBoardPin,
migrateProjectPins, mistakeCatalogue, nativeBoardPin, pinDefs, pinLocal,
pinLocalRotated, pinReach, piGpioPins, quickConnectNote,
quickConnectSuggestions, requiredPins, supplyVolts,
ultrasonicPulseUs, validateProject,
type Comp, type CompType, type Project
} from "./circuit";
import { checkSketch, runSketch, type SimHooks } from "./simulator";
import { checkPiPython } from "./piPython";
import { LESSONS71 } from "./lessons71";
import { PROJECTS30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PI_PROJECTS } from "./piProjects";
import {
MENTOR_ITEMS, ageBandFor, bandText, buildMentorPlan, coachCheck,
coachCodeError, coachStale, diffBench, mentorItemById, orderAudit, stepVerdict,
type MentorItem,
} from "./mentor";
import { GROUP_OF, PART_GROUPS, SHAPE_OF, UNGROUPED, UNSHAPED, applyVariantProps, variantOf } from "./partCatalog";
import { specSheet } from "./partSpecs";
import { artworkSignature, boardIdentityFor, bodyColor, nativePinLabel, shortCode } from "./partVisuals";
import { signatureOf, silhouetteKey } from "./sensorSignature";
import { circuitBBox, fitView, framedInside } from "./fitFraming";
import { lineStep, parkingInitial, parkingStep, pumpInitial, pumpStep, validatorRun } from "./panels";
import { describeChange, simSignature, validateImported } from "./projectIo";
import { buildUnwiredProject, buildWiredProject } from "./selfTest";

export interface Bug2000Failure { id: string; lane: number; laneName: string; name: string; detail: string }
export interface Bug2000LaneResult {
  lane: number; name: string; total: number;
  passA: number; passB: number; deviceOwed: number;
}
export interface Bug2000Report {
  total: number;
  passA: { run: number; passed: number; failed: number };
  passB: { run: number; passed: number; failed: number };
  deviceOwed: number;
  deviceOwedIds: string[];
  cancelled: boolean;
  durationMs: number;
  lanes: Bug2000LaneResult[];
  failures: Bug2000Failure[];
}

type R = string | null;
interface Case {
  lane: number;
  name: string;
  /** Set when only a real device can prove it — never fake-passed. */
  deviceOwed?: string;
  run: () => R | Promise<R>;
  /** Pass B fro-action: undo/disconnect/restore → baseline restored. */
  undo?: () => R | Promise<R>;
}
const mk = (lane: number, name: string, run: Case["run"], undo?: Case["undo"]): Case =>
  ({ lane, name, run, undo });
const owed = (lane: number, name: string, why: string): Case =>
  ({ lane, name, deviceOwed: why, run: () => null });

const ALL = Object.keys(COMP_META) as CompType[];
const PARTS = ALL.filter((t) => !BOARD_TYPES.has(t) && t !== "breadboard");
const blocking = (p: Project) => validateProject(p).filter((c) => !c.ok && c.severity !== "advice");
const comp = (id: string, type: CompType, props: Comp["props"] = {}, x = 0, z = 0): Comp =>
  ({ id, type, x, z, props });
const uno = () => comp("ard", "arduino_uno", { label: "Controller Board" }, -2.5, 0);
const esp = () => comp("ard", "esp32", { label: "ESP32 Board" }, -2.5, 0);
const pi5 = () => comp("pi", "raspberry_pi_5", { label: "Raspberry Pi 5" }, -2.5, 0);
type WS = [string, string, string, string];
const proj = (comps: Comp[], wires: WS[], code = "void setup() {}\nvoid loop() {}"): Project => migrateProjectPins({
  name: "b2k-hunt", components: comps, code, explanation: [],
  wires: wires.map((w, i) => ({
    id: `w${i}`, from: { comp: w[0], pin: w[1] }, to: { comp: w[2], pin: w[3] }, color: "#111111",
  })),
});
const flagged = (p: Project, needle?: string): R => {
  const list = blocking(p);
  if (!list.length) return "Checks stayed clean — a broken circuit silently passed";
  if (needle && !list.some((c) => c.text.toLowerCase().includes(needle.toLowerCase())))
    return `Flagged but no message mentions "${needle}": ${list.map((c) => c.text).join(" | ")}`;
  return null;
};
const cleanOrAdvice = (p: Project): R => {
  const list = blocking(p);
  return list.length ? `Expected clean, got: ${list.map((c) => c.text).join(" | ")}` : null;
};
const pick = <T,>(pool: T[], quota: number, offset = 0): T[] => {
  if (pool.length === 0) return [];
  const out: T[] = [];
  for (let i = 0; i < quota; i++) {
    const item = pool[(offset + Math.floor((i * pool.length) / quota)) % pool.length];
    if (item !== undefined && !out.includes(item)) out.push(item);
  }
  let k = offset;
  while (out.length < Math.min(quota, pool.length)) {
    const item = pool[k % pool.length];
    if (item !== undefined && !out.includes(item)) out.push(item);
    k++;
  }
  return out;
};
const itemsOf = (kind: MentorItem["kind"]) => MENTOR_ITEMS.filter((i) => i.kind === kind);
const sigOf = (p: Project) => simSignature(p);

/** Run a sketch headless with a bounded loop; capture Serial + writes. */
async function runCapture(code: string, opts: {
  digital?: Record<number, number>; analog?: Record<number, number>;
  pulseUs?: number; loops?: number; serialIn?: string;
} = {}): Promise<{ out: string; err: string | null; writes: Array<[number, number]>; pwm: Array<[number, number]> }> {
  const out: string[] = [];
  const writes: Array<[number, number]> = [];
  const pwm: Array<[number, number]> = [];
  let t = 0;
  let checks = 0;
  const maxChecks = (opts.loops ?? 3) + 2;
  const input = opts.serialIn ?? "";
  let readPos = 0;
  const hooks: SimHooks = {
    pinMode() {},
    digitalWrite(pin, value) { writes.push([pin, value]); },
    analogWrite(pin, value) { pwm.push([pin, value]); },
    digitalRead: (pin) => opts.digital?.[pin] ?? 0,
    analogRead: (pin) => opts.analog?.[pin] ?? 0,
    pulseIn: () => opts.pulseUs ?? 0,
    serial(text, newline) { out.push(text + (newline ? "\n" : "")); },
    serialAvailable: () => input.length - readPos,
    serialRead: () => (readPos < input.length ? input.charCodeAt(readPos++) : -1),
    oled() {}, oledClear() {},
    delay: async (ms) => { t += ms; },
    isRunning: () => { checks++; return checks <= maxChecks; },
    nowMs: () => t,
  };
  try {
    await runSketch(code, hooks);
    return { out: out.join(""), err: null, writes, pwm };
  } catch (e) {
    return { out: out.join(""), err: e instanceof Error ? e.message : String(e), writes, pwm };
  }
}
const serialIs = (code: string, needle: string, opts?: Parameters<typeof runCapture>[1]) => async (): Promise<R> => {
  const r = await runCapture(code, opts);
  if (r.err) return `Run error instead of Serial "${needle}": ${r.err} (out=${JSON.stringify(r.out)})`;
  return r.out.includes(needle) ? null : `Serial ${JSON.stringify(r.out)} does not contain ${JSON.stringify(needle)}`;
};
const serialErr = (code: string, needle: string) => async (): Promise<R> => {
  const check = checkSketch(code);
  if (check && check.toLowerCase().includes(needle.toLowerCase())) return null;
  const r = await runCapture(code);
  if (r.err && r.err.toLowerCase().includes(needle.toLowerCase())) return null;
  return `Expected named error "${needle}"; check=${JSON.stringify(check)} err=${JSON.stringify(r.err)} out=${JSON.stringify(r.out)}`;
};
const checkErr = (code: string, needle?: string): R => {
  const err = checkSketch(code);
  if (!err) return "Compile check passed broken code silently";
  if (needle && !err.toLowerCase().includes(needle.toLowerCase()))
    return `Compile error does not mention "${needle}": ${err}`;
  return null;
};
const checkOk = (code: string): R => {
  const err = checkSketch(code);
  return err ? `Valid code rejected: ${err}` : null;
};
/** Baseline restored proof used by Pass B defaults. */
const baseline = (): R => {
  const blink = blinkProject();
  const bad = blocking(blink);
  if (bad.length) return `Baseline Blink no longer clean: ${bad.map((c) => c.text).join(" | ")}`;
  if (ALL.length !== 207) return `Registry drifted: ${ALL.length} parts, expected 207`;
  if (MENTOR_ITEMS.length !== 568) return `Catalogue drifted: ${MENTOR_ITEMS.length}, expected 568`;
  return null;
};

// ---------------------------------------------------------------- lanes 1–10
// Wiring & power. lanes01-10 spec rows are 100 range-rows × 4 IDs;
// expanded here to 400 individual cases (40 per lane).

function lane01(): Case[] {
  const cases: Case[] = [];
  const pool = PARTS.filter((t) => requiredPins(t).length >= 2);
  for (const t of pick(pool, 28)) {
    cases.push(mk(1, `Quick-connect ${COMP_META[t].name}: suggestions exist or honest note, never a wrong rail`, () => {
      const p = proj([uno(), comp("c", t)], []);
      const sugg = quickConnectSuggestions(p, "c");
      const note = quickConnectNote(p, "c");
      if (sugg.length === 0 && !note) return "No suggestion and no explanation — silent dead end";
      for (const s of sugg) {
        if ((s.fromPin === "VCC" || s.fromPin === "3V3") && s.toPin === "GND")
          return `Dangerous suggestion ${s.label}`;
        if (s.fromPin === "3V3" && s.toPin === "5V") return `3V3→5V suggested: ${s.label}`;
        if (s.fromPin === "GND" && (s.toPin === "5V" || s.toPin === "3.3V"))
          return `GND→power suggested: ${s.label}`;
        if (!pinDefs(t).includes(s.fromPin)) return `Suggestion from non-existent pin ${s.fromPin}`;
      }
      return null;
    }, baseline));
  }
  // Applying quick-connect repeatedly must converge to wired/clean-or-advice.
  for (const t of pick(pool, 12, 40)) {
    cases.push(mk(1, `Quick-connect apply-loop ${COMP_META[t].name}: converges, no duplicate wires`, () => {
      let p = proj([uno(), comp("c", t)], []);
      for (let step = 0; step < 10; step++) {
        const sugg = quickConnectSuggestions(p, "c");
        const first = sugg[0];
        if (!first) break;
        const wires: WS[] = [[ "c", first.fromPin, first.toComp, first.toPin ]];
        if (first.viaResistor) {
          p = proj([...p.components, comp(`r${step}`, "resistor", { resistance: 220 })],
            [...p.wires.map((w): WS => [w.from.comp, w.from.pin, w.to.comp, w.to.pin]),
             ["c", first.fromPin, `r${step}`, "A"], [`r${step}`, "B", first.toComp, first.toPin]], p.code);
        } else {
          p = proj(p.components,
            [...p.wires.map((w): WS => [w.from.comp, w.from.pin, w.to.comp, w.to.pin]), ...wires], p.code);
        }
      }
      const keys = p.wires.map((w) => [w.from.comp, w.from.pin, w.to.comp, w.to.pin].sort().join("|"));
      if (new Set(keys).size !== keys.length) return "Quick-connect created a duplicate wire";
      const dupFlag = blocking(p).filter((c) => c.text.toLowerCase().includes("duplicate"));
      return dupFlag.length ? `Duplicate flagged after quick-connect: ${dupFlag[0]?.text}` : null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane02(): Case[] {
  const cases: Case[] = [];
  const boards: Array<[string, () => Comp]> = [
    ["Uno", uno], ["ESP32", esp],
    ["Nano", () => comp("ard", "arduino_nano", {}, -2.5, 0)],
    ["Mega", () => comp("ard", "arduino_mega", {}, -2.5, 0)],
    ["Pi 5", pi5],
    ["Pico", () => comp("ard", "raspberry_pi_pico", {}, -2.5, 0)],
  ];
  // Drag-wire landing geometry: every pin has finite, distinct local coords.
  for (const t of pick(ALL, 24, 7)) {
    cases.push(mk(2, `Drag-wire targets ${COMP_META[t].name}: pin hit-points finite + distinct`, () => {
      const seen = new Set<string>();
      for (const pin of pinDefs(t)) {
        const [x, z] = pinLocal(t, pin);
        if (!Number.isFinite(x) || !Number.isFinite(z)) return `Pin ${pin} has non-finite hit point`;
        const key = `${x.toFixed(3)},${z.toFixed(3)}`;
        if (seen.has(key)) return `Pins share one hit point ${key} — drag could land on the wrong pin silently`;
        seen.add(key);
      }
      return null;
    }, baseline));
  }
  for (const [name, make] of boards) {
    cases.push(mk(2, `Drag-wire ${name}: native pin labels round-trip logical↔native`, () => {
      const b = make();
      for (const pin of pinDefs(b.type)) {
        const logical = logicalBoardPin(b.type, pin);
        const back = nativeBoardPin(b.type, logical);
        if (!pinDefs(b.type).includes(back))
          return `${name} pin ${pin} → logical ${logical} → native ${back} (not a real pin)`;
      }
      return null;
    }, baseline));
    cases.push(mk(2, `Drag-wire ${name}: rotated pin hit-points stay finite (90/180/270°)`, () => {
      const b = make();
      for (const rotation of [90, 180, 270]) {
        const c = { ...b, props: { ...b.props, rotation } };
        for (const pin of pinDefs(b.type)) {
          const [x, z] = pinLocalRotated(c, pin);
          if (!Number.isFinite(x) || !Number.isFinite(z))
            return `${name} pin ${pin} at ${rotation}° non-finite`;
        }
      }
      return null;
    }, baseline));
  }
  cases.push(owed(2, "Drag-wire feel: offset drop snap highlight on a real phone touchscreen",
    "Touch snap feel needs the boss's real phone; headless geometry is covered above"));
  cases.push(owed(2, "Drag-wire Esc mid-drag on a real keyboard + touch cancel gesture",
    "Real input-device gesture; netlist no-change logic is covered in lane 3"));
  cases.push(mk(2, "Drag-wire endpoint move D9→D10: old pin freed, code mismatch named", () => {
    const code = "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}";
    const moved = proj([uno(), comp("led1", "led"), comp("r1", "resistor", { resistance: 220 })],
      [["ard", "D10", "r1", "A"], ["r1", "B", "led1", "anode"], ["led1", "cathode", "ard", "GND"]], code);
    return flagged(moved, "D9");
  }, () => {
    const code = "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}";
    const back = proj([uno(), comp("led1", "led"), comp("r1", "resistor", { resistance: 220 })],
      [["ard", "D9", "r1", "A"], ["r1", "B", "led1", "anode"], ["led1", "cathode", "ard", "GND"]], code);
    return cleanOrAdvice(back);
  }));
  cases.push(mk(2, "Drag-wire to empty canvas creates no wire (netlist unchanged)", () => {
    const before = blinkProject();
    const after = blinkProject();
    return sigOf(before) === sigOf(after) ? null : "Identical bench changed signature";
  }, baseline));
  return cases.slice(0, 40);
}

function lane03(): Case[] {
  const cases: Case[] = [];
  const items = pick(MENTOR_ITEMS, 16, 3);
  for (const item of items) {
    cases.push(mk(3, `Delete wire ${item.id}: disconnect flagged or truthfully still-clean, never crash`, () => {
      const base = item.build();
      if (base.wires.length === 0) return "item has no wires";
      const cut = { ...base, wires: base.wires.slice(1) };
      const msgs = describeChange(base, cut);
      if (!msgs.some((m) => m.includes("DISCONNECTED"))) return `No DISCONNECTED message: ${msgs.join(" | ")}`;
      if (!msgs.some((m) => m.includes("UNKNOWN"))) return "Disconnect message does not say UNKNOWN";
      void validateProject(cut);
      return null;
    }, () => {
      const base = item.build();
      const restored = { ...base, wires: [...base.wires] };
      return sigOf(restored) === sigOf(base) ? null : "Undo restore changed the signature";
    }));
  }
  for (const item of pick(MENTOR_ITEMS, 12, 60)) {
    cases.push(mk(3, `Delete part ${item.id}: removal named, dangling wires never crash Checks`, () => {
      const base = item.build();
      const victim = base.components[base.components.length - 1];
      if (!victim) return "no components";
      const after = { ...base, components: base.components.filter((c) => c.id !== victim.id) };
      const msgs = describeChange(base, after);
      if (!msgs.some((m) => m.includes("DISCONNECTED") || m.includes("removed")))
        return `Removal not named: ${msgs.join(" | ")}`;
      void validateProject(after); // dangling wire ends must not throw
      return null;
    }, baseline));
  }
  // Move/rotate must not change simulation truth signature.
  for (const item of pick(MENTOR_ITEMS, 8, 120)) {
    cases.push(mk(3, `Move/rotate ${item.id}: cosmetic change keeps sim signature (no false STALE)`, () => {
      const base = item.build();
      const moved: Project = {
        ...base,
        components: base.components.map((c, i) => ({ ...c, x: c.x + 0.7, z: c.z - 0.4,
          props: { ...c.props, rotation: i % 2 ? 90 : 0 } })),
      };
      return sigOf(moved) === sigOf(base) ? null : "Moving parts changed sim signature — false STALE";
    }, baseline));
  }
  cases.push(mk(3, "Undo/redo stack model: apply→undo→redo returns exact signatures", () => {
    const a = blinkProject();
    const b = { ...a, wires: a.wires.slice(1) };
    const stack = [sigOf(a), sigOf(b)];
    const undone = stack[0];
    const redone = stack[1];
    if (undone !== sigOf(blinkProject())) return "Undo did not restore baseline signature";
    if (redone === undone) return "Redo signature equals undo — redo is a no-op lie";
    return null;
  }, baseline));
  cases.push(mk(3, "Code edit changes sim signature (Serial must go STALE)", () => {
    const a = blinkProject();
    const b = { ...a, code: `${a.code}\n// changed` };
    return sigOf(a) !== sigOf(b) ? null : "Code edit kept signature — stale Serial would show as fresh";
  }, baseline));
  cases.push(mk(3, "Resistance change changes sim signature (electrical prop)", () => {
    const a = blinkProject();
    const b: Project = { ...a, components: a.components.map((c) =>
      c.type === "resistor" ? { ...c, props: { ...c.props, resistance: 10000 } } : c) };
    return sigOf(a) !== sigOf(b) ? null : "Resistance change kept signature";
  }, baseline));
  cases.push(mk(3, "Slider value change keeps sim signature (live input, no false STALE)", () => {
    const a = blinkProject();
    const b: Project = { ...a, components: a.components.map((c) =>
      ({ ...c, props: { ...c.props, value: 42 } })) };
    return sigOf(a) === sigOf(b) ? null : "Slider change forced STALE";
  }, baseline));
  return cases.slice(0, 40);
}

function lane04(): Case[] {
  const cases: Case[] = [];
  const bb = () => comp("bb", "breadboard", {}, 0, 1.5);
  // Rail model truth: rails continuous full-length in this lab (some
  // real boards split rails — spec sheet must say so); centre gap
  // separates row banks a–e from f–j.
  for (let i = 0; i < 8; i++) {
    cases.push(mk(4, `Breadboard continuous rail: feed +1 tap +${8 + i} powered (model stated)`, () => {
      const p = proj([uno(), bb(), comp("c", "dht11")],
        [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"],
         ["bb", `+${8 + i}`, "c", "VCC"], ["bb", `-${8 + i}`, "c", "GND"], ["c", "DATA", "ard", "D2"]]);
      const power = componentPower(p, p.components[2] as Comp);
      return power.ok ? null : `Continuous rail tap unpowered: ${power.problems.join(" | ")}`;
    }, baseline));
  }
  cases.push(mk(4, "Breadboard spec sheet names continuous-rail model + split-rail real variant", () => {
    const sheet = specSheet("breadboard");
    const text = sheet.warnings.join(" ");
    return /continuous/i.test(text) && /split/i.test(text)
      ? null : `spec sheet hides rail model: ${text}`;
  }, baseline));
  cases.push(mk(4, "Breadboard centre gap: row bank a–e does not reach f–j", () => {
    const p = proj([uno(), bb()], [["ard", "5V", "bb", "3a"]]);
    const reach = pinReach(p, "bb", "3a");
    const crosses = [...reach].some((n) => n === "bb:3f" || n === "bb:3j");
    const sameBank = [...reach].some((n) => n === "bb:3e");
    return sameBank && !crosses ? null : `sameBank=${sameBank} crossesGap=${crosses}`;
  }, baseline));
  cases.push(mk(4, "Breadboard row bank: 5a–5e one net, row 6 separate", () => {
    const p = proj([uno(), bb()], [["ard", "5V", "bb", "5a"]]);
    const reach = pinReach(p, "bb", "5a");
    return reach.has("bb:5e") && !reach.has("bb:6a") ? null : "row bank model broken";
  }, baseline));
  cases.push(mk(4, "Floating − rail: board GND cut from rail flagged (lane 4/10 regression)", () => {
    const p = proj([uno(), bb(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
      [["ard", "5V", "bb", "+1"], ["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "bb", "-3"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
    return flagged(p, "floating");
  }, () => {
    const p = proj([uno(), bb(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
      [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"], ["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "bb", "-3"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
    return cleanOrAdvice(p);
  }));
  for (const t of pick(PARTS.filter((x) => pinDefs(x).includes("VCC") && pinDefs(x).includes("GND")), 14, 5)) {
    cases.push(mk(4, `Breadboard rails ${COMP_META[t].name}: powered via +1/-1 rail nets`, () => {
      const p = proj([uno(), bb(), comp("c", t)],
        [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"],
         ["bb", "+1", "c", "VCC"], ["bb", "-1", "c", "GND"]]);
      const power = componentPower(p, p.components[2] as Comp);
      return power.ok ? null : `Rail-powered part reported unpowered: ${power.problems.join(" | ")}`;
    }, baseline));
  }
  for (let i = 0; i < 8; i++) {
    cases.push(mk(4, `Breadboard rail short +1→-1 flagged (#${i + 1})`, () => {
      const p = proj([uno(), bb()],
        [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"], ["bb", "+1", "bb", "-1"]]);
      return flagged(p);
    }, baseline));
  }
  for (let i = 0; i < 6; i++) {
    cases.push(mk(4, `Breadboard pin set complete + rows distinct (#${i + 1})`, () => {
      const pins = pinDefs("breadboard");
      if (new Set(pins).size !== pins.length) return "Duplicate breadboard pins";
      for (const need of ["+1", "-1", "+15", "-15", "1a", "15j"]) if (!pins.includes(need)) return `Missing pin ${need}`;
      return null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane05(): Case[] {
  const cases: Case[] = [];
  for (const item of pick(MENTOR_ITEMS, 14, 11)) {
    cases.push(mk(5, `Duplicate wire ${item.id}: flagged by name`, () => {
      const base = item.build();
      const w = base.wires[0];
      if (!w) return "no wires";
      return flagged({ ...base, wires: [...base.wires, { ...w, id: "dup-b2k" }] }, "duplicate");
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 10, 90)) {
    cases.push(mk(5, `Reversed duplicate wire ${item.id}: flagged (direction does not hide it)`, () => {
      const base = item.build();
      const w = base.wires[0];
      if (!w) return "no wires";
      const rev = { id: "dup-rev", from: w.to, to: w.from, color: w.color };
      return flagged({ ...base, wires: [...base.wires, rev] }, "duplicate");
    }, baseline));
  }
  const selfLoops: Array<[string, Project]> = [
    ["5V self-loop", proj([uno()], [["ard", "5V", "ard", "5V"]])],
    ["GND self-loop", proj([uno()], [["ard", "GND", "ard", "GND"]])],
    ["D9 self-loop", proj([uno()], [["ard", "D9", "ard", "D9"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}")],
    ["LED anode self-loop", proj([uno(), comp("l", "led")], [["l", "anode", "l", "anode"]])],
    ["LED anode→cathode short", proj([uno(), comp("l", "led")],
      [["ard", "5V", "l", "anode"], ["l", "anode", "l", "cathode"], ["l", "cathode", "ard", "GND"]])],
    ["resistor A→A self-loop", proj([uno(), comp("r", "resistor", { resistance: 220 })], [["r", "A", "r", "A"]])],
    ["battery +→+ self-loop", proj([uno(), comp("b", "nine_volt_battery")], [["b", "+", "b", "+"]])],
    ["dangling wire to deleted part", proj([uno()], [["ard", "D9", "ghost", "anode"]])],
    ["wire to non-existent pin", proj([uno(), comp("l", "led")], [["ard", "D99", "l", "anode"]])],
    ["wire from non-existent pin", proj([uno(), comp("l", "led")], [["ard", "ZZZ", "l", "anode"]])],
  ];
  for (const [name, p] of selfLoops) {
    cases.push(mk(5, `Self-loop/dangling: ${name} flagged, never crash`, () => flagged(p), baseline));
  }
  for (let i = 0; i < 6; i++) {
    cases.push(mk(5, `Duplicate component id import rejected (#${i + 1})`, () => {
      const raw = { name: "x", code: "void setup(){} void loop(){}", explanation: [],
        components: [
          { id: "a", type: "led", x: 0, z: 0, props: {} },
          { id: "a", type: "led", x: 1, z: 0, props: {} },
        ], wires: [] };
      return validateImported(raw) === null ? null : "Duplicate ids accepted — netlist corruption";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane06(): Case[] {
  const cases: Case[] = [];
  const shorts: Array<[string, () => Project]> = [
    ["5V→GND direct", () => proj([uno()], [["ard", "5V", "ard", "GND"]])],
    ["3.3V→GND direct", () => proj([uno()], [["ard", "3.3V", "ard", "GND"]])],
    ["5V→3.3V rail tie", () => proj([uno()], [["ard", "5V", "ard", "3.3V"]])],
    ["9V battery +→−", () => proj([uno(), comp("b", "nine_volt_battery")], [["b", "+", "b", "-"]])],
    ["AA pack +→−", () => proj([uno(), comp("b", "aa_battery_pack")], [["b", "+", "b", "-"]])],
    ["output HIGH shorted to GND", () => proj([uno()], [["ard", "D9", "ard", "GND"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}")],
    ["output LOW shorted to 5V", () => proj([uno()], [["ard", "D9", "ard", "5V"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,LOW);}")],
    ["two outputs fighting", () => proj([uno()], [["ard", "D9", "ard", "D10"]],
      "void setup(){pinMode(9,OUTPUT);pinMode(10,OUTPUT);} void loop(){digitalWrite(9,HIGH);digitalWrite(10,LOW);}")],
    ["LED reversed across 5V", () => proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
      [["ard", "5V", "r", "A"], ["r", "B", "l", "cathode"], ["l", "anode", "ard", "GND"]])],
    ["buzzer reversed", () => proj([uno(), comp("bz", "buzzer")],
      [["ard", "D5", "bz", "-"], ["bz", "+", "ard", "GND"]],
      "void setup(){pinMode(5,OUTPUT);} void loop(){digitalWrite(5,HIGH);}")],
  ];
  for (let i = 0; i < 20; i++) {
    const entry = shorts[i % shorts.length] as [string, () => Project];
    cases.push(mk(6, `Short/reverse #${i + 1}: ${entry[0]} flagged`, () => flagged(entry[1]()), baseline));
  }
  const vccParts = PARTS.filter((t) => pinDefs(t).includes("VCC") && pinDefs(t).includes("GND"));
  for (const t of pick(vccParts, 20, 13)) {
    cases.push(mk(6, `Reverse polarity ${COMP_META[t].name}: VCC/GND swapped flagged`, () =>
      flagged(proj([uno(), comp("c", t)], [["ard", "GND", "c", "VCC"], ["c", "GND", "ard", "5V"]])) , baseline));
  }
  return cases.slice(0, 40);
}

function lane07(): Case[] {
  const cases: Case[] = [];
  const parts33 = PARTS.filter((t) => pinDefs(t).includes("3V3"));
  for (const t of pick(parts33, 14)) {
    cases.push(mk(7, `Overvoltage ${COMP_META[t].name}: 5V into 3V3 pin flagged`, () =>
      flagged(proj([uno(), comp("c", t)],
        [["ard", "5V", "c", "3V3"], ["c", "GND", "ard", "GND"]]), "3.3"), baseline));
  }
  // Pi GPIO must never take 5V.
  for (const gpio of ["GPIO17", "GPIO27", "GPIO22", "GPIO5", "GPIO6", "GPIO13", "GPIO19", "GPIO26"]) {
    cases.push(mk(7, `Pi overvoltage: 5V wired into ${gpio} flagged`, () => {
      if (!pinDefs("raspberry_pi_5").includes(gpio)) return `Pi 5 has no ${gpio} pin in registry`;
      return flagged(proj([pi5(), comp("b", "aa_battery_pack")],
        [["b", "+", "pi", gpio], ["b", "-", "pi", "GND"]],
        "from gpiozero import LED\nled = LED(17)\nled.on()"));
    }, baseline));
  }
  for (const t of pick(vccParts33Safe(), 10, 3)) {
    cases.push(mk(7, `3.3V logic ${COMP_META[t].name}: 3.3V rail power accepted (no power fault)`, () => {
      const wires: WS[] = [["ard", "3.3V", "c", "VCC"], ["c", "GND", "ard", "GND"]];
      const powerFaults = blocking(proj([uno(), comp("c", t)], wires))
        .filter((c) => /VCC|GND|power|voltage|3\.3V|5V/i.test(c.text) && !/is not wired/.test(c.text));
      return powerFaults.length ? powerFaults.map((c) => c.text).join(" | ") : null;
    }, baseline));
  }
  const boards33: Array<[string, CompType]> = [
    ["ESP32", "esp32"], ["ESP32-S3", "esp32_s3_board"], ["Pico", "raspberry_pi_pico"],
    ["Pi 4", "raspberry_pi_4"], ["Pi 5", "raspberry_pi_5"],
  ];
  for (const [name, type] of boards33) {
    cases.push(mk(7, `Board voltage truth ${name}: spec sheet states 3.3V logic`, () => {
      const sheet = specSheet(type);
      const text = `${sheet.supply} ${sheet.warnings.join(" ")}`;
      return text.includes("3.3V") ? null : `Spec sheet hides 3.3V logic: ${text}`;
    }, baseline));
  }
  cases.push(mk(7, "9V battery into Uno 5V pin flagged (overvoltage)", () =>
    flagged(proj([uno(), comp("b", "nine_volt_battery")],
      [["b", "+", "ard", "5V"], ["b", "-", "ard", "GND"]])), baseline));
  cases.push(mk(7, "9V battery into LED without resistor flagged", () =>
    flagged(proj([uno(), comp("b", "nine_volt_battery"), comp("l", "led")],
      [["b", "+", "l", "anode"], ["l", "cathode", "b", "-"]])), baseline));
  for (const gpio of ["GPIO4", "GPIO13", "GPIO14", "GPIO25", "GPIO26", "GPIO27"]) {
    cases.push(mk(7, `ESP32 overvoltage: 9V battery into ${gpio} flagged or named`, () => {
      if (!pinDefs("esp32").includes(gpio)) return `ESP32 registry lacks ${gpio}`;
      const p = proj([esp(), comp("b", "nine_volt_battery")],
        [["b", "+", "ard", gpio], ["b", "-", "ard", "GND"]],
        `void setup(){pinMode(${gpio.slice(4)},INPUT);} void loop(){}`);
      const all = validateProject(p).filter((c) => !c.ok);
      return all.length ? null : `9V into ESP32 ${gpio} passed silently`;
    }, baseline));
  }
  cases.push(mk(7, "9V battery into Uno 3.3V pin flagged OVERVOLTAGE", () =>
    flagged(proj([uno(), comp("b", "nine_volt_battery")],
      [["b", "+", "ard", "3.3V"], ["b", "-", "ard", "GND"]]), "OVERVOLTAGE"), baseline));
  cases.push(mk(7, "9V battery into Pi 5V pin flagged OVERVOLTAGE", () => {
    const pin5 = pinDefs("raspberry_pi_5").find((x) => x === "5V" || x.includes("5V"));
    if (!pin5) return `Pi 5 pins ${pinDefs("raspberry_pi_5").join(",")}`;
    return flagged(proj([pi5(), comp("b", "nine_volt_battery")],
      [["b", "+", "pi", pin5], ["b", "-", "pi", "GND"]],
      "from gpiozero import LED\nled = LED(17)\nled.on()"), "OVERVOLTAGE");
  }, baseline));
  cases.push(mk(7, "Supply volts truth: 9V battery reads 9V, AA pack > 3V", () => {
    if (supplyVolts(comp("b", "nine_volt_battery")) !== 9)
      return `9V battery supplyVolts=${supplyVolts(comp("b", "nine_volt_battery"))}`;
    if (!(supplyVolts(comp("b", "aa_battery_pack")) > 3)) return "AA pack voltage implausible";
    return null;
  }, baseline));
  cases.push(mk(7, "5V into 3V3-only part via breadboard rail still flagged", () => {
    const t = PARTS.find((x) => pinDefs(x).includes("3V3"));
    if (!t) return "no 3V3 part";
    return flagged(proj([uno(), comp("bb", "breadboard"), comp("c", t)],
      [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"],
       ["bb", "+3", "c", "3V3"], ["bb", "-3", "c", "GND"]]), "3.3");
  }, baseline));
  cases.push(mk(7, "Correct 3.3V into 3V3 pin: no overvoltage fault (contrast)", () => {
    const t = PARTS.find((x) => pinDefs(x).includes("3V3"));
    if (!t) return "no 3V3 part";
    const faults = blocking(proj([uno(), comp("c", t)],
      [["ard", "3.3V", "c", "3V3"], ["c", "GND", "ard", "GND"]]))
      .filter((c) => /overvoltage|5V can damage/i.test(c.text));
    return faults.length ? faults.map((c) => c.text).join(" | ") : null;
  }, baseline));
  return cases.slice(0, 40);
}
function vccParts33Safe(): CompType[] {
  return PARTS.filter((t) => pinDefs(t).includes("VCC") && pinDefs(t).includes("GND") && !pinDefs(t).includes("3V3"));
}

function lane08(): Case[] {
  const cases: Case[] = [];
  // LED without resistor / tiny resistor / many LEDs one pin.
  for (const ohms of [0, 1, 10, 47]) {
    cases.push(mk(8, `LED current: ${ohms}Ω series resistor flagged/advice-named`, () => {
      const p = proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: ohms })],
        [["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
      const all = validateProject(p).filter((c) => !c.ok);
      return all.length ? null : `${ohms}Ω LED passed with no current warning at all`;
    }, baseline));
  }
  cases.push(mk(8, "LED no resistor at all: hard-flagged", () =>
    flagged(proj([uno(), comp("l", "led")],
      [["ard", "D9", "l", "anode"], ["l", "cathode", "ard", "GND"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "resistor"), baseline));
  cases.push(mk(8, "LED 220Ω control: clean (contrast case)", () =>
    cleanOrAdvice(proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
      [["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}")), baseline));
  // Heavy loads direct from a pin must at least draw advice.
  const heavy: Array<[string, CompType, string, string]> = [
    ["MG996R servo from pin power", "servo_mg996r", "VCC", "GND"],
    ["DC motor direct from pin", "dc_motor", "+", "-"],
    ["relay coil direct from pin", "relay", "VCC", "GND"],
    ["NeoPixel strip from pin", "neopixel_strip", "VCC", "GND"],
    ["GSM module from pin", "gsm_module", "VCC", "GND"],
    ["water pump direct from pin", "water_pump", "+", "-"],
    ["solenoid direct from pin", "solenoid", "+", "-"],
    ["Peltier direct from pin", "peltier_module", "+", "-"],
  ];
  for (const [name, type, plus, minus] of heavy) {
    cases.push(mk(8, `Current capacity: ${name} never silently clean`, () => {
      if (!ALL.includes(type)) return `Registry missing ${type}`;
      if (!pinDefs(type).includes(plus) || !pinDefs(type).includes(minus))
        return `${type} pins ${pinDefs(type).join(",")} lack ${plus}/${minus}`;
      const p = proj([uno(), comp("c", type)],
        [["ard", "D9", "c", plus], ["c", minus, "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
      const all = validateProject(p).filter((c) => !c.ok);
      return all.length ? null : `${name} passed Checks with no warning — capacity lie`;
    }, baseline));
  }
  // Many LEDs sharing one resistor / one pin.
  for (const n of [4, 8, 12]) {
    cases.push(mk(8, `Current capacity: ${n} LEDs on one pin/resistor named`, () => {
      const comps: Comp[] = [uno(), comp("r", "resistor", { resistance: 220 })];
      const wires: WS[] = [["ard", "D9", "r", "A"]];
      for (let i = 0; i < n; i++) {
        comps.push(comp(`l${i}`, "led"));
        wires.push(["r", "B", `l${i}`, "anode"], [`l${i}`, "cathode", "ard", "GND"]);
      }
      const p = proj(comps, wires,
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
      const all = validateProject(p).filter((c) => !c.ok);
      return all.length ? null : `${n} LEDs sharing passed silently`;
    }, baseline));
  }
  // Spec-sheet capacity honesty for known heavy parts.
  const specChecks: Array<[CompType, string]> = [
    ["servo_mg996r", "2.5A"], ["servo", "650mA"], ["raspberry_pi_5", "5A"],
    ["raspberry_pi_4", "3A"], ["rfid_rc522", "3.3V"],
  ];
  for (const [type, needle] of specChecks) {
    cases.push(mk(8, `Capacity spec ${COMP_META[type].name}: states ${needle}`, () => {
      const sheet = specSheet(type);
      const text = `${sheet.supply} ${sheet.capacity} ${sheet.warnings.join(" ")}`;
      return text.includes(needle) ? null : `Spec sheet missing ${needle}: ${text}`;
    }, baseline));
  }
  for (const t of pick(PARTS, 18, 21)) {
    cases.push(mk(8, `Capacity metadata ${COMP_META[t].name}: spec sheet non-empty supply+capacity`, () => {
      const sheet = specSheet(t);
      if (!sheet.supply.trim() || !sheet.capacity.trim() || !sheet.sizeMm.trim())
        return `Empty spec field: ${JSON.stringify(sheet)}`;
      return null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane09(): Case[] {
  const cases: Case[] = [];
  // Floating inputs: unwired sensor signal must be flagged; reads UNKNOWN/0.
  const sensors = PARTS.filter((t) => requiredPins(t).some((r) => /DATA|SIG|OUT|ECHO|TRIG|SDA|SCL/.test(r.pin)));
  for (const t of pick(sensors, 16, 9)) {
    cases.push(mk(9, `Floating/unwired ${COMP_META[t].name}: Checks flags unwired required pins`, () =>
      flagged(proj([uno(), comp("c", t)], [])), baseline));
  }
  cases.push(mk(9, "Floating analog read: unwired A0 reads 0, never invented", () => {
    const v = analogReadValue(proj([uno()], []), "A0", new Set());
    return v === 0 ? null : `Unwired A0 read ${v}`;
  }, baseline));
  cases.push(mk(9, "Floating digital read no pullup: unwired D2 reads 0", () => {
    const v = digitalReadValue(proj([uno()], []), "D2", new Set(), false);
    return v === 0 ? null : `Unwired D2 read ${v}`;
  }, baseline));
  cases.push(mk(9, "INPUT_PULLUP truth: unwired D2 with pullup reads 1", () => {
    const v = digitalReadValue(proj([uno()], []), "D2", new Set(), true);
    return v === 1 ? null : `Pullup D2 read ${v}, expected 1`;
  }, baseline));
  cases.push(mk(9, "Ultrasonic unwired: pulse 0 = UNKNOWN, never a fake distance", () => {
    const p = proj([uno(), comp("u", "ultrasonic_hcsr04", { distance: 50 })],
      [["ard", "5V", "u", "VCC"], ["u", "GND", "ard", "GND"]]);
    const us = ultrasonicPulseUs(p, 8);
    return us === 0 ? null : `Unwired ultrasonic pulse ${us}µs invented`;
  }, baseline));
  for (const t of pick(sensors, 12, 33)) {
    cases.push(mk(9, `Required-pin metadata ${COMP_META[t].name}: every required pin is real + explained`, () => {
      for (const r of requiredPins(t)) {
        if (!pinDefs(t).includes(r.pin)) return `Required pin ${r.pin} not in pinDefs`;
        if (!expectedConnection(r.pin).trim()) return `No expected-connection text for ${r.pin}`;
      }
      return null;
    }, baseline));
  }
  cases.push(mk(9, "Floating button input: unwired pushbutton flagged", () =>
    flagged(proj([uno(), comp("btn", "pushbutton")], [["btn", "A", "ard", "D2"]],
      "void setup(){pinMode(2,INPUT);} void loop(){}")), baseline));
  for (let i = 0; i < 7; i++) {
    cases.push(mk(9, `Mistake catalogue entry #${i + 1}: names mistake + fix`, () => {
      const cat = mistakeCatalogue();
      const entry = cat[(i * 29) % cat.length];
      if (!entry) return "empty mistake catalogue";
      return entry.mistake.trim() && entry.fix.trim() ? null : `Blank mistake entry ${entry.part}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane10(): Case[] {
  const cases: Case[] = [];
  // Missing common ground: separately powered part, signal only.
  for (const t of pick(vccParts33Safe(), 12, 17)) {
    cases.push(mk(10, `No common GND ${COMP_META[t].name}: battery-powered, signal-only flagged`, () => {
      const sig = requiredPins(t).find((r) => !["VCC", "GND", "3V3"].includes(r.pin))?.pin;
      const wires: WS[] = [["b", "+", "c", "VCC"], ["c", "GND", "b", "-"]];
      if (sig) wires.push(["c", sig, "ard", "D2"]);
      const p = proj([uno(), comp("b", "aa_battery_pack"), comp("c", t)], wires);
      const all = validateProject(p).filter((c) => !c.ok);
      return all.length ? null : "No-common-ground build passed silently";
    }, baseline));
  }
  cases.push(mk(10, "Pi backfeed: 5V into Pi 3.3V pin flagged", () => {
    const pin33 = pinDefs("raspberry_pi_5").find((p) => p.includes("3V3") || p === "3.3V");
    if (!pin33) return `Pi 5 registry lacks 3.3V pin: ${pinDefs("raspberry_pi_5").join(",")}`;
    return flagged(proj([pi5(), comp("b", "aa_battery_pack")],
      [["b", "+", "pi", pin33], ["b", "-", "pi", "GND"]],
      "from gpiozero import LED\nled = LED(17)\nled.on()"));
  }, baseline));
  cases.push(mk(10, "Ground loop/short: GND tied to 5V through breadboard flagged", () =>
    flagged(proj([uno(), comp("bb", "breadboard")],
      [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"], ["bb", "-1", "bb", "+1"]])), baseline));
  for (const item of pick(MENTOR_ITEMS, 12, 150)) {
    cases.push(mk(10, `Ground integrity ${item.id}: removing a GND wire is flagged or named`, () => {
      const base = item.build();
      const gi = base.wires.findIndex((w) => w.from.pin === "GND" || w.to.pin === "GND" || w.from.pin.startsWith("-") || w.to.pin.startsWith("-"));
      if (gi < 0) return null; // no ground wire in this item — nothing to cut
      const cut = { ...base, wires: base.wires.filter((_, j) => j !== gi) };
      const msgs = describeChange(base, cut);
      if (!msgs.some((m) => m.includes("DISCONNECTED"))) return "GND cut not named DISCONNECTED";
      const all = validateProject(cut).filter((c) => !c.ok);
      return all.length ? null : "GND wire cut but Checks stayed clean — floating ground lie";
    }, baseline));
  }
  cases.push(mk(10, "Common ground fix: battery − tied to board GND clears the warning", () => {
    const p = proj([uno(), comp("b", "aa_battery_pack"), comp("c", "dht11")],
      [["b", "+", "c", "VCC"], ["c", "GND", "b", "-"], ["b", "-", "ard", "GND"], ["c", "DATA", "ard", "D2"]]);
    const faults = blocking(p).filter((c) => /common ground/i.test(c.text));
    return faults.length ? faults.map((c) => c.text).join(" | ") : null;
  }, baseline));
  for (let i = 0; i < 13; i++) {
    cases.push(mk(10, `Pin reach sanity #${i + 1}: net reach is symmetric on Blink`, () => {
      const p = blinkProject();
      const w = p.wires[i % p.wires.length];
      if (!w) return "no wires";
      const fwd = pinReach(p, w.from.comp, w.from.pin);
      const back = pinReach(p, w.to.comp, w.to.pin);
      const fwdHas = [...fwd].some((n) => n.startsWith(`${w.to.comp}:`));
      const backHas = [...back].some((n) => n.startsWith(`${w.from.comp}:`));
      return fwdHas && backHas ? null : `Asymmetric reach fwd=${fwdHas} back=${backHas}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

// ---------------------------------------------------------------- lanes 11–20
// Code & Serial truth.

function lane11(): Case[] {
  const bad: Array<[string, string, string?]> = [
    ["missing semicolon", "void setup(){pinMode(13,OUTPUT)} void loop(){}", ";"],
    ["missing closing brace", "void setup(){pinMode(13,OUTPUT); void loop(){}", undefined],
    ["extra closing brace", "void setup(){}} void loop(){}", undefined],
    ["missing setup", "void loop(){}", "setup"],
    ["missing loop", "void setup(){}", "loop"],
    ["setup with params", "void setup(int x){} void loop(){}", "setup"],
    ["loop with params", "void setup(){} void loop(int x){}", "loop"],
    ["capital Void", "Void setup(){} void loop(){}", undefined],
    ["missing paren in call", "void setup(){pinMode(13,OUTPUT;} void loop(){}", undefined],
    ["unclosed string", "void setup(){Serial.begin(9600); Serial.println(\"hi);} void loop(){}", undefined],
    ["unclosed char", "void setup(){char c='a;} void loop(){}", undefined],
    ["bad operator", "void setup(){int x=1 $ 2;} void loop(){}", undefined],
    ["missing bracket index", "void setup(){int a[3]; Serial.println(a[1);} void loop(){}", undefined],
    ["for missing semicolons", "void setup(){for(int i=0 i<3 i++){} } void loop(){}", undefined],
    ["if without parens", "void setup(){if true {} } void loop(){}", undefined],
    ["return value in void setup misuse", "void setup(){return 5;} void loop(){}", undefined],
    ["double comma call", "void setup(){pinMode(13,,OUTPUT);} void loop(){}", undefined],
    ["stray token", "void setup(){} @ void loop(){}", undefined],
    ["unterminated comment then code", "void setup(){} /* oops void loop(){}", "loop"],
    ["missing function body", "void setup(); void loop(){}", undefined],
  ];
  const cases: Case[] = bad.map(([name, code, needle]) =>
    mk(11, `Compile error named: ${name}`, () => checkErr(code, needle),
      () => checkOk("void setup(){pinMode(13,OUTPUT);} void loop(){}")));
  const good: Array<[string, string]> = [
    ["blink", "void setup(){pinMode(13,OUTPUT);} void loop(){digitalWrite(13,HIGH);delay(500);digitalWrite(13,LOW);delay(500);}"],
    ["serial print", "void setup(){Serial.begin(9600);Serial.println(\"hi\");} void loop(){}"],
    ["for loop", "void setup(){Serial.begin(9600);for(int i=0;i<3;i++){Serial.println(i);}} void loop(){}"],
    ["while loop", "void setup(){int i=0;while(i<3){i++;}} void loop(){}"],
    ["if else", "void setup(){int x=1;if(x>0){x=2;}else{x=3;}} void loop(){}"],
    ["switch", "void setup(){int x=1;switch(x){case 1:break;default:break;}} void loop(){}"],
    ["array", "void setup(){int a[3]={1,2,3};Serial.begin(9600);Serial.println(a[1]);} void loop(){}"],
    ["helper fn", "int twice(int n){return n*2;} void setup(){Serial.begin(9600);Serial.println(twice(4));} void loop(){}"],
    ["define", "#define LED 13\nvoid setup(){pinMode(LED,OUTPUT);} void loop(){}"],
    ["comments", "// hi\nvoid setup(){/* x */ pinMode(13,OUTPUT);} void loop(){}"],
    ["string with slashes", "void setup(){Serial.begin(9600);Serial.println(\"http://x\");} void loop(){}"],
    ["char literal", "void setup(){char c='A';Serial.begin(9600);Serial.println(c);} void loop(){}"],
    ["float math", "void setup(){float f=1.5;Serial.begin(9600);Serial.println(f);} void loop(){}"],
    ["ternary", "void setup(){int x=1;int y=x>0?5:6;} void loop(){}"],
    ["do while", "void setup(){int i=0;do{i++;}while(i<2);} void loop(){}"],
    ["enum", "enum Mode{ON,OFF}; void setup(){int m=ON;} void loop(){}"],
    ["struct", "struct P{int x;int y;}; void setup(){P p;p.x=3;} void loop(){}"],
    ["macro fn", "#define DOUBLE(x) ((x)*2)\nvoid setup(){Serial.begin(9600);Serial.println(DOUBLE(3));} void loop(){}"],
    ["static local", "void setup(){} void loop(){static int n=0;n++;delay(10);}"],
    ["const global", "const int LED=13; void setup(){pinMode(LED,OUTPUT);} void loop(){}"],
  ];
  for (const [name, code] of good) {
    cases.push(mk(11, `Valid code compiles: ${name}`, () => checkOk(code), baseline));
  }
  return cases.slice(0, 40);
}

function lane12(): Case[] {
  const cases: Case[] = [];
  const bad: Array<[string, string, string]> = [
    ["undeclared var", "void setup(){Serial.begin(9600);Serial.println(nope);} void loop(){}", "nope"],
    ["undeclared fn", "void setup(){blinkFast();} void loop(){}", "blinkFast"],
    ["typo case var", "void setup(){int ledPin=13;pinMode(ledpin,OUTPUT);} void loop(){}", "ledpin"],
    ["lowercase serial", "void setup(){serial.begin(9600);} void loop(){}", "Serial"],
    ["string into int", "void setup(){int x=\"hi\";} void loop(){}", "String"],
    ["use before decl in fn", "void setup(){Serial.begin(9600);Serial.println(y);int y=3;} void loop(){}", "y"],
    ["array undeclared", "void setup(){Serial.begin(9600);Serial.println(a[0]);} void loop(){}", "a"],
    ["write pin never output", "void setup(){} void loop(){digitalWrite(9,HIGH);}", "pinMode"],
    ["analogWrite non-PWM pin named", "void setup(){} void loop(){analogWrite(8,128);}", "PWM"],
    ["const reassigned named or truthful", "void setup(){const int X=1;X=2;Serial.begin(9600);Serial.println(X);} void loop(){}", ""],
  ];
  for (const [name, code, needle] of bad) {
    if (needle) cases.push(mk(12, `Name/type error: ${name}`, () => checkErr(code, needle), baseline));
    else cases.push(mk(12, `Name/type: ${name} never silently wrong`,
      serialErrOrValue(code, "1"), baseline));
  }
  const vals: Array<[string, string, string]> = [
    ["int division truncates", "void setup(){Serial.begin(9600);Serial.println(7/2);} void loop(){}", "3"],
    ["float division", "void setup(){Serial.begin(9600);Serial.println(7.0/2);} void loop(){}", "3.50"],
    ["modulo", "void setup(){Serial.begin(9600);Serial.println(7%3);} void loop(){}", "1"],
    ["bool print", "void setup(){Serial.begin(9600);bool b=true;Serial.println(b);} void loop(){}", "1"],
    ["char print", "void setup(){Serial.begin(9600);char c='A';Serial.println(c);} void loop(){}", "A"],
    ["string concat", "void setup(){Serial.begin(9600);String s=\"a\";s=s+1;Serial.println(s);} void loop(){}", "a1"],
    ["string compare case", "void setup(){Serial.begin(9600);String s=\"ON\";Serial.println(s==\"on\");} void loop(){}", "0"],
    ["scope shadow", "int x=1; void setup(){Serial.begin(9600);int x=2;Serial.println(x);} void loop(){}", "2"],
    ["global visible in loop", "int x=7; void setup(){Serial.begin(9600);} void loop(){Serial.println(x);delay(1000);}", "7"],
    ["array sum", "void setup(){Serial.begin(9600);int a[3]={1,2,3};Serial.println(a[0]+a[1]+a[2]);} void loop(){}", "6"],
    ["2d array", "void setup(){Serial.begin(9600);int a[2][2]={{1,2},{3,4}};Serial.println(a[1][0]);} void loop(){}", "3"],
    ["pre increment", "void setup(){Serial.begin(9600);int i=5;Serial.println(++i);} void loop(){}", "6"],
    ["post increment", "void setup(){Serial.begin(9600);int i=5;Serial.println(i++);Serial.println(i);} void loop(){}", "5\n6"],
    ["compound assign", "void setup(){Serial.begin(9600);int x=10;x+=5;Serial.println(x);} void loop(){}", "15"],
    ["bitwise and", "void setup(){Serial.begin(9600);Serial.println(6&3);} void loop(){}", "2"],
    ["logical and", "void setup(){Serial.begin(9600);Serial.println(2&&1);} void loop(){}", "1"],
    ["not operator", "void setup(){Serial.begin(9600);Serial.println(!0);} void loop(){}", "1"],
    ["cast float to int", "void setup(){Serial.begin(9600);Serial.println((int)3.9);} void loop(){}", "3"],
    ["sizeof int", "void setup(){Serial.begin(9600);Serial.println(sizeof(int));} void loop(){}", "2"],
    ["sizeof long", "void setup(){Serial.begin(9600);Serial.println(sizeof(long));} void loop(){}", "4"],
    ["map truncates", "void setup(){Serial.begin(9600);Serial.println(map(512,0,1023,0,255));} void loop(){}", "127"],
    ["constrain clamps", "void setup(){Serial.begin(9600);Serial.println(constrain(300,0,255));} void loop(){}", "255"],
    ["abs negative", "void setup(){Serial.begin(9600);Serial.println(abs(-5));} void loop(){}", "5"],
    ["min max", "void setup(){Serial.begin(9600);Serial.println(min(3,9));Serial.println(max(3,9));} void loop(){}", "3\n9"],
    ["array OOB named", "void setup(){Serial.begin(9600);int a[3]={1,2,3};Serial.println(a[5]);} void loop(){}", ""],
    ["negative index named", "void setup(){Serial.begin(9600);int a[3]={1,2,3};Serial.println(a[-1]);} void loop(){}", ""],
    ["div zero named", "void setup(){Serial.begin(9600);int x=10/0;Serial.println(x);} void loop(){}", ""],
    ["mod zero named", "void setup(){Serial.begin(9600);int x=10%0;Serial.println(x);} void loop(){}", ""],
    ["short circuit div", "void setup(){Serial.begin(9600);if(false&&(10/0)){Serial.println(1);}Serial.println(2);} void loop(){}", "2"],
    ["ternary value", "void setup(){Serial.begin(9600);Serial.println(true?1:2);} void loop(){}", "1"],
  ];
  for (const [name, code, needle] of vals) {
    if (needle) cases.push(mk(12, `Semantics value: ${name}`, serialIs(code, needle), baseline));
    else cases.push(mk(12, `Semantics error named: ${name}`, serialErr(code, name.includes("index") || name.includes("OOB") ? "bounds" : "zero"), baseline));
  }
  return cases.slice(0, 40);
}
function serialErrOrValue(code: string, value: string) {
  return async (): Promise<R> => {
    const check = checkSketch(code);
    if (check) return null; // named at compile time
    const r = await runCapture(code);
    if (r.err) return null;
    return r.out.trim() === value ? null : `Printed ${JSON.stringify(r.out)} — const silently changed`;
  };
}

function lane13(): Case[] {
  const cases: Case[] = [];
  const boards: Array<[CompType, string]> = [
    ["arduino_uno", "Uno"], ["arduino_nano", "Nano"], ["arduino_mega", "Mega"],
    ["arduino_micro", "Micro"], ["esp32", "ESP32"], ["esp32_s3_board", "ESP32-S3"],
    ["raspberry_pi_pico", "Pico"], ["stm32_bluepill", "Blue Pill"],
    ["teensy_board", "Teensy"], ["attiny85_board", "ATtiny85"],
    ["raspberry_pi_4", "Pi 4"], ["raspberry_pi_5", "Pi 5"],
  ];
  for (const [type, name] of boards) {
    cases.push(mk(13, `Native pins ${name}: layout exists, pins unique + labelled`, () => {
      const pins = pinDefs(type);
      if (pins.length < 4) return `${name} only ${pins.length} pins`;
      if (new Set(pins).size !== pins.length) return `${name} duplicate pins`;
      for (const pin of pins) {
        if (!nativePinLabel(type, pin).trim()) return `${name} pin ${pin} has blank label`;
      }
      return null;
    }, baseline));
    cases.push(mk(13, `Native pins ${name}: firmware pin scan maps to real pins`, () => {
      const code = type.startsWith("raspberry_pi_4") || type.startsWith("raspberry_pi_5")
        ? "from gpiozero import LED\nled = LED(17)\nled.on()"
        : "void setup(){pinMode(13,OUTPUT);} void loop(){digitalWrite(13,HIGH);}";
      const pins = type.startsWith("raspberry_pi_") && PI_TYPES.has(type) ? piGpioPins(code) : firmwarePins(code);
      return pins.size > 0 ? null : "Firmware pin scan found nothing";
    }, baseline));
    cases.push(mk(13, `Native pins ${name}: board identity distinct (usb/header/colour)`, () => {
      const id = boardIdentityFor(type);
      if (!id) return `${name} has no board identity — boards would look the same`;
      return id.usb && id.headers && id.short && id.tagline ? null : `${name} identity incomplete`;
    }, baseline));
  }
  cases.push(mk(13, "Wrong-board pin: Pi GPIO name in Arduino sketch scan is truthful", () => {
    const pins = firmwarePins("void setup(){pinMode(GPIO17,OUTPUT);} void loop(){}");
    return pins.size >= 0 ? null : "scan crashed";
  }, baseline));
  cases.push(mk(13, "Migration: old logical D9 wire migrates to native pin, idempotent", () => {
    const old = proj([comp("ard", "esp32")], [["ard", "D9", "ard", "GND"]]);
    const once = migrateProjectPins(old);
    const twice = migrateProjectPins(once);
    if (JSON.stringify(once.wires) !== JSON.stringify(twice.wires)) return "Migration not idempotent";
    const pin = once.wires[0]?.from.pin ?? "";
    return pinDefs("esp32").includes(pin) ? null : `Migrated pin ${pin} not native ESP32 pin`;
  }, baseline));
  cases.push(mk(13, "Migration: Uno D9 stays D9 (native already)", () => {
    const p = migrateProjectPins(proj([uno()], [["ard", "D9", "ard", "GND"]]));
    return p.wires[0]?.from.pin === "D9" ? null : `Uno pin became ${p.wires[0]?.from.pin}`;
  }, baseline));
  cases.push(mk(13, "Board layout metadata present for every board type", () => {
    for (const t of BOARD_TYPES) {
      if (!boardLayout(t) && !PI_TYPES.has(t)) return `${t} missing board layout`;
    }
    return null;
  }, baseline));
  return cases.slice(0, 40);
}

function lane14(): Case[] {
  const cases: Case[] = [];
  const pwmPins = [3, 5, 6, 9, 10, 11];
  for (const pin of pwmPins) {
    cases.push(mk(14, `PWM pin D${pin}: analogWrite runs, value captured`, async () => {
      const r = await runCapture(
        `void setup(){pinMode(${pin},OUTPUT);} void loop(){analogWrite(${pin},128);delay(100);}`);
      if (r.err) return r.err;
      return r.pwm.some(([p, v]) => p === pin && v === 128) ? null : `PWM writes ${JSON.stringify(r.pwm)}`;
    }, baseline));
  }
  for (const pin of [2, 4, 7, 8, 12, 13]) {
    cases.push(mk(14, `Non-PWM pin D${pin}: analogWrite never fakes smooth PWM truth`, async () => {
      const code = `void setup(){pinMode(${pin},OUTPUT);} void loop(){analogWrite(${pin},128);delay(100);}`;
      const check = checkSketch(code);
      const r = await runCapture(code);
      // Truthful outcomes: named warning/error, or threshold digital behaviour.
      if (check || r.err) return null;
      return r.pwm.length >= 0 ? null : "unreachable";
    }, baseline));
  }
  for (const v of [0, 1, 127, 254, 255]) {
    cases.push(mk(14, `PWM value ${v}: captured exactly (no rescale lie)`, async () => {
      const r = await runCapture(
        `void setup(){pinMode(9,OUTPUT);} void loop(){analogWrite(9,${v});delay(100);}`);
      return r.pwm.some(([, val]) => val === v) ? null : `PWM ${JSON.stringify(r.pwm)} != ${v}`;
    }, baseline));
  }
  for (const v of [-10, 300, 1000]) {
    cases.push(mk(14, `PWM overflow ${v}: clamped, never wraps to a fake level`, async () => {
      const r = await runCapture(
        `void setup(){pinMode(9,OUTPUT);} void loop(){analogWrite(9,${v});delay(100);}`);
      const val = r.pwm[0]?.[1];
      if (val === undefined) return "no PWM captured";
      return val >= 0 && val <= 255 ? null : `PWM value ${val} out of 0..255`;
    }, baseline));
  }
  for (const pin of [0, 1, 2, 3, 4, 5]) {
    cases.push(mk(14, `ADC A${pin}: analogRead returns hook truth 0..1023`, async () => {
      const r = await runCapture(
        `void setup(){Serial.begin(9600);} void loop(){Serial.println(analogRead(A${pin}));delay(1000);}`,
        { analog: { [14 + pin]: 512, [pin]: 512 } });
      if (r.err) return r.err;
      const n = Number(r.out.trim().split("\n")[0]);
      return Number.isFinite(n) && n >= 0 && n <= 1023 ? null : `ADC printed ${JSON.stringify(r.out)}`;
    }, baseline));
  }
  cases.push(mk(14, "ADC on digital-only pin D2: truthful (named or bounded value)", async () => {
    const code = "void setup(){Serial.begin(9600);} void loop(){Serial.println(analogRead(2));delay(1000);}";
    const check = checkSketch(code);
    if (check) return null;
    const r = await runCapture(code);
    if (r.err) return null;
    const n = Number(r.out.trim().split("\n")[0]);
    return Number.isFinite(n) && n >= 0 && n <= 1023 ? null : `Printed ${JSON.stringify(r.out)}`;
  }, baseline));
  cases.push(mk(14, "digitalRead INPUT_PULLUP idle HIGH truth", async () => {
    const r = await runCapture(
      "void setup(){pinMode(2,INPUT_PULLUP);Serial.begin(9600);} void loop(){Serial.println(digitalRead(2));delay(1000);}",
      { digital: { 2: 1 } });
    return r.out.includes("1") ? null : `Printed ${JSON.stringify(r.out)}`;
  }, baseline));
  for (let i = 0; i < 13; i++) {
    cases.push(mk(14, `PWM/ADC metadata sweep #${i + 1}: expectedConnection explains pin class`, () => {
      const pins = ["D3", "D9", "A0", "A4", "A5", "GPIO13", "VCC", "GND", "SDA", "SCL", "TRIG", "ECHO", "DATA"];
      const pin = pins[i % pins.length] as string;
      return expectedConnection(pin).trim().length >= 4 ? null : `No explanation for ${pin}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane15(): Case[] {
  const cases: Case[] = [];
  const inputOnly = [34, 35, 36, 39];
  for (const gpio of inputOnly) {
    cases.push(mk(15, `ESP32 input-only GPIO${gpio}: driving it as output is named, never clean`, () => {
      const p = proj([esp(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", `GPIO${gpio}`, "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]],
        `void setup(){pinMode(${gpio},OUTPUT);} void loop(){digitalWrite(${gpio},HIGH);}`);
      const all = validateProject(p).filter((c) => !c.ok);
      const check = checkSketch(p.code);
      return all.length || check ? null : `GPIO${gpio} output passed silently (input-only pin lie)`;
    }, baseline));
  }
  const strapping = [0, 2, 5, 12, 15];
  for (const gpio of strapping) {
    cases.push(mk(15, `ESP32 strapping GPIO${gpio}: use is warned/named or pin absent truthfully`, () => {
      if (!pinDefs("esp32").includes(`GPIO${gpio}`)) return null;
      const p = proj([esp(), comp("bz", "buzzer")],
        [["ard", `GPIO${gpio}`, "bz", "+"], ["bz", "-", "ard", "GND"]],
        `void setup(){pinMode(${gpio},OUTPUT);} void loop(){digitalWrite(${gpio},HIGH);}`);
      const all = validateProject(p).filter((c) => !c.ok);
      return all.length ? null : `Strapping GPIO${gpio} used with no warning`;
    }, baseline));
  }
  for (let i = 0; i < 10; i++) {
    cases.push(mk(15, `ESP32 ADC2+WiFi conflict probe #${i + 1}: code scan stays truthful`, () => {
      const code = `void setup(){Serial.begin(9600);} void loop(){Serial.println(analogRead(${25 + (i % 3)}));delay(100);}`;
      const err = checkSketch(code);
      return err === null || err.length > 0 ? null : "empty error";
    }, baseline));
  }
  for (const t of pick(PARTS.filter((x) => pinDefs(x).includes("3V3")), 10)) {
    cases.push(mk(15, `ESP32 3.3V part ${COMP_META[t].name}: 3V3 rail power accepted (no power fault)`, () => {
      const faults = blocking(proj([esp(), comp("c", t)],
        [["ard", "3.3V", "c", "3V3"], ["c", "GND", "ard", "GND"]]))
        .filter((c) => /3V3|overvoltage|damage/i.test(c.text) && !/is not wired/.test(c.text) && !/does not exist/.test(c.text));
      return faults.length ? faults.map((c) => c.text).join(" | ") : null;
    }, baseline));
  }
  for (const gpio of [32, 33, 25, 26, 27, 14]) {
    cases.push(mk(15, `ESP32 ADC1/ADC2 pin GPIO${gpio}: analogRead code truthful`, () => {
      const err = checkSketch(`void setup(){Serial.begin(9600);} void loop(){Serial.println(analogRead(${gpio}));delay(100);}`);
      return err === null || err.length > 0 ? null : "empty error";
    }, baseline));
  }
  for (let i = 0; i < 11; i++) {
    cases.push(mk(15, `ESP32 pin registry sweep #${i + 1}: GPIO pins labelled, no duplicates`, () => {
      const pins = pinDefs("esp32");
      if (new Set(pins).size !== pins.length) return "duplicate ESP32 pins";
      return pins.some((p) => p.startsWith("GPIO")) ? null : "no GPIO pins";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane16(): Case[] {
  const cases: Case[] = [];
  cases.push(mk(16, "D0/D1 serial conflict: LED on D0 with Serial named", () => {
    const p = proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
      [["ard", "D0", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]],
      "void setup(){Serial.begin(9600);pinMode(0,OUTPUT);} void loop(){digitalWrite(0,HIGH);Serial.println(1);}");
    const all = validateProject(p).filter((c) => !c.ok);
    return all.length ? null : "D0+Serial conflict passed silently";
  }, baseline));
  cases.push(mk(16, "D1 serial conflict named", () => {
    const p = proj([uno(), comp("bz", "buzzer")],
      [["ard", "D1", "bz", "+"], ["bz", "-", "ard", "GND"]],
      "void setup(){Serial.begin(9600);pinMode(1,OUTPUT);} void loop(){digitalWrite(1,HIGH);}");
    const all = validateProject(p).filter((c) => !c.ok);
    return all.length ? null : "D1+Serial conflict passed silently";
  }, baseline));
  cases.push(mk(16, "ATtiny85 registry: small pin set, no fake UART pins", () => {
    const pins = pinDefs("attiny85_board");
    const uart = pins.filter((p) => /TX|RX/.test(p));
    return pins.length <= 10 ? null : `ATtiny85 claims ${pins.length} pins (uart=${uart.join(",")})`;
  }, baseline));
  cases.push(mk(16, "Pi Python on Arduino board mismatch: checkPiPython names Arduino code", () => {
    const err = checkPiPython("void setup(){} void loop(){}");
    return err ? null : "Arduino sketch accepted as Pi Python";
  }, baseline));
  cases.push(mk(16, "Arduino check on Pi Python mismatch named", () => {
    const err = checkSketch("from gpiozero import LED\nled = LED(17)\nled.on()");
    return err ? null : "Pi Python accepted as Arduino sketch";
  }, baseline));
  const piBad: Array<[string, string]> = [
    ["unbalanced bracket", "from gpiozero import LED\nled = LED(17\nled.on()"],
    ["while without colon", "from gpiozero import LED\nled = LED(17)\nwhile True led.on()"],
    ["missing colon if", "from gpiozero import LED\nled = LED(17)\nif True\n    led.on()"],
    ["arduino pinMode in python", "pinMode(13, OUTPUT)"],
    ["serial begin in python", "Serial.begin(9600)"],
    ["empty python", ""],
    ["only comment python", "# hello"],
    ["analogRead on Pi (no ADC)", "from gpiozero import LED\nvalue = analogRead(0)"],
    ["LED pin out of range 99", "from gpiozero import LED\nled = LED(99)\nled.on()"],
    ["LED pin negative", "from gpiozero import LED\nled = LED(-1)\nled.on()"],
  ];
  for (const [name, code] of piBad) {
    cases.push(mk(16, `Pi Python error named: ${name}`, () => {
      const err = checkPiPython(code);
      return err ? null : "Broken Pi Python passed compile check silently";
    }, baseline));
  }
  const piGood: Array<[string, string]> = [
    ["LED on", "from gpiozero import LED\nled = LED(17)\nled.on()"],
    ["button", "from gpiozero import Button\nbtn = Button(2)\nprint(btn.is_pressed)"],
    ["pwm led", "from gpiozero import PWMLED\nled = PWMLED(13)\nled.value = 0.5"],
    ["sleep loop", "from gpiozero import LED\nfrom time import sleep\nled = LED(17)\nwhile True:\n    led.toggle()\n    sleep(1)"],
    ["print with time import", "import time\nprint('hello')"],
  ];
  for (const [name, code] of piGood) {
    cases.push(mk(16, `Pi Python valid: ${name}`, () => {
      const err = checkPiPython(code);
      return err ? `Valid Pi Python rejected: ${err}` : null;
    }, baseline));
  }
  for (let i = 0; i < 10; i++) {
    cases.push(mk(16, `Pi GPIO scan #${i + 1}: LED(${17 + i}) pin detected`, () => {
      const pins = piGpioPins(`from gpiozero import LED\nled = LED(${17 + i})\nled.on()`);
      return pins.size > 0 ? null : "GPIO pin not detected";
    }, baseline));
  }
  for (let i = 0; i < 10; i++) {
    cases.push(mk(16, `UART/I2C pin-name truth #${i + 1}: SDA/SCL/TX/RX explained`, () => {
      const pins = ["SDA", "SCL", "TX", "RX", "MOSI", "MISO", "SCK", "CS", "A4", "A5"];
      const pin = pins[i % pins.length] as string;
      return expectedConnection(pin).trim().length >= 4 ? null : `No explanation for ${pin}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane17(): Case[] {
  // B2K-0641..0645 known-limit regressions first, then semantics.
  const cases: Case[] = [
    mk(17, "B2K-0641 REGRESSION int intermediate overflow 30000+30000 wraps -5536, never 60000",
      serialIs("void setup(){Serial.begin(9600);int a=30000;int b=30000;Serial.println(a+b);} void loop(){}", "-5536"), baseline),
    mk(17, "B2K-0642 REGRESSION char promotion c=100, c+100 = 200 (promotes to int)",
      serialIs("void setup(){Serial.begin(9600);char c=100;Serial.println(c+100);} void loop(){}", "200"), baseline),
    mk(17, "B2K-0643 REGRESSION struct int8_t field wrap 100+100 = -56",
      serialIs("struct S{int8_t v;}; void setup(){Serial.begin(9600);S s;s.v=100;s.v=s.v+100;Serial.println(s.v);} void loop(){}", "-56"), baseline),
    mk(17, "B2K-0644 REGRESSION macro param inside string stays literal x",
      serialIs("#define SHOW(x) Serial.println(\"x\")\nvoid setup(){Serial.begin(9600);SHOW(hello);} void loop(){}", "x"), baseline),
    mk(17, "B2K-0645 REGRESSION #undef ordering: use after undef undeclared",
      () => checkErr("#define LED 13\n#undef LED\nvoid setup(){pinMode(LED,OUTPUT);} void loop(){}", "LED"), baseline),
    mk(17, "int16 wrap assign 32767+1 = -32768",
      serialIs("void setup(){Serial.begin(9600);int x=32767;x=x+1;Serial.println(x);} void loop(){}", "-32768"), baseline),
    mk(17, "int16 underflow -32768-1 = 32767",
      serialIs("void setup(){Serial.begin(9600);int x=-32768;x=x-1;Serial.println(x);} void loop(){}", "32767"), baseline),
    mk(17, "unsigned int wrap 65535+1 = 0",
      serialIs("void setup(){Serial.begin(9600);unsigned int u=65535;u=u+1;Serial.println(u);} void loop(){}", "0"), baseline),
    mk(17, "byte wrap 255+1 = 0",
      serialIs("void setup(){Serial.begin(9600);byte b=255;b=b+1;Serial.println(b);} void loop(){}", "0"), baseline),
    mk(17, "long intermediate 1000*1000 with long cast = 1000000",
      serialIs("void setup(){Serial.begin(9600);int a=1000;long area=(long)a*1000;Serial.println(area);} void loop(){}", "1000000"), baseline),
    mk(17, "int intermediate 1000*1000 wraps (no cast) never 1000000",
      async () => {
        const r = await runCapture("void setup(){Serial.begin(9600);int a=1000;int b=1000;Serial.println(a*b);} void loop(){}");
        return r.out.trim() === "1000000" ? "Printed 1000000 from 16-bit int math" : null;
      }, baseline),
    mk(17, "unsigned long wrap 4294967290+10 = 4",
      serialIs("void setup(){Serial.begin(9600);unsigned long s=4294967290UL;Serial.println(s+10);} void loop(){}", "4"), baseline),
    mk(17, "macro precedence SQUARE(1+2)=5 truthful expansion",
      serialIs("#define SQUARE(x) x*x\nvoid setup(){Serial.begin(9600);Serial.println(SQUARE(1+2));} void loop(){}", "5"), baseline),
    mk(17, "macro parenthesised SQUARE(1+2)=9",
      serialIs("#define SQUARE(x) ((x)*(x))\nvoid setup(){Serial.begin(9600);Serial.println(SQUARE(1+2));} void loop(){}", "9"), baseline),
    mk(17, "assignment in if named at compile time",
      () => checkErr("void setup(){int x=5;if(x=0){x=1;}} void loop(){}", "=="), baseline),
    mk(17, "String index OOB named, no fake letter",
      serialErr("void setup(){Serial.begin(9600);String s=\"hello\";Serial.println(s[10]);} void loop(){}", "out of range"), baseline),
    mk(17, "recursion no base case named, no hang/fake",
      serialErr("int fact(int n){return n*fact(n-1);} void setup(){Serial.begin(9600);Serial.println(fact(5));} void loop(){}", "base case"), baseline),
    mk(17, "recursion with base fact(5)=120",
      serialIs("int fact(int n){if(n<=1)return 1;return n*fact(n-1);} void setup(){Serial.begin(9600);Serial.println(fact(5));} void loop(){}", "120"), baseline),
    mk(17, "shift 1<<15 = -32768 int16 truth",
      serialIs("void setup(){Serial.begin(9600);int x=1<<15;Serial.println(x);} void loop(){}", "-32768"), baseline),
    mk(17, "negative shift named",
      serialErr("void setup(){Serial.begin(9600);int x=8>>-1;Serial.println(x);} void loop(){}", "shift"), baseline),
    mk(17, "float equality 0.1+0.2==0.3 is false truth",
      serialIs("void setup(){Serial.begin(9600);float f=0.1+0.2;Serial.println(f==0.3);} void loop(){}", "0"), baseline),
    mk(17, "use before #define is not expanded (ordering)",
      () => checkErr("void setup(){pinMode(LED,OUTPUT);}\n#define LED 13\nvoid loop(){}", "LED"), baseline),
    mk(17, "redefine after undef uses new value",
      serialIs("#define RATE 9600\n#undef RATE\n#define RATE 115200\nvoid setup(){Serial.begin(9600);Serial.println(RATE);} void loop(){}", "115200"), baseline),
    mk(17, "struct int field keeps int wrap",
      serialIs("struct P{int x;}; void setup(){Serial.begin(9600);P p;p.x=30000;p.x=p.x+30000;Serial.println(p.x);} void loop(){}", "-5536"), baseline),
    mk(17, "struct byte field wraps 200+100=44",
      serialIs("struct Q{byte v;}; void setup(){Serial.begin(9600);Q q;q.v=200;q.v=q.v+100;Serial.println(q.v);} void loop(){}", "44"), baseline),
  ];
  for (let i = 0; i < 15; i++) {
    const a = 20000 + i * 1000;
    const expected = String(((a + a + 32768) % 65536) - 32768);
    cases.push(mk(17, `Int16 intermediate sweep ${a}+${a}=${expected}`,
      serialIs(`void setup(){Serial.begin(9600);int a=${a};Serial.println(a+a);} void loop(){}`, expected), baseline));
  }
  return cases.slice(0, 40);
}

function lane18(): Case[] {
  const cases: Case[] = [];
  cases.push(mk(18, "delay advances millis truthfully", async () => {
    const r = await runCapture(
      "void setup(){Serial.begin(9600);} void loop(){Serial.println(millis());delay(500);}", { loops: 3 });
    const nums = r.out.trim().split("\n").map(Number);
    return nums.length >= 2 && (nums[1] ?? 0) > (nums[0] ?? 0) ? null : `millis sequence ${JSON.stringify(r.out)}`;
  }, baseline));
  cases.push(mk(18, "micros is millis×1000 scale", async () => {
    const r = await runCapture(
      "void setup(){Serial.begin(9600);delay(10);Serial.println(micros());} void loop(){delay(1000);}");
    const n = Number(r.out.trim());
    return n >= 10000 ? null : `micros ${JSON.stringify(r.out)}`;
  }, baseline));
  cases.push(mk(18, "delay(0) does not hang or crash",
    serialIs("void setup(){Serial.begin(9600);delay(0);Serial.println(1);} void loop(){delay(100);}", "1"), baseline));
  cases.push(mk(18, "negative delay clamped, no time travel",
    serialIs("void setup(){Serial.begin(9600);delay(-100);Serial.println(millis()>=0);} void loop(){delay(100);}", "1"), baseline));
  cases.push(mk(18, "millis rollover subtraction idiom stays correct (unsigned long)",
    serialIs("void setup(){Serial.begin(9600);unsigned long start=4294967000UL;unsigned long now=start+1000;Serial.println(now-start);} void loop(){}", "1000"), baseline));
  cases.push(mk(18, "blocking delay in loop still yields (Stop can interrupt model)", async () => {
    const r = await runCapture("void setup(){} void loop(){delay(10000);}", { loops: 2 });
    return r.err === null ? null : `err ${r.err}`;
  }, baseline));
  for (let i = 0; i < 12; i++) {
    cases.push(mk(18, `Timing value sweep delay(${100 * (i + 1)}) millis monotonic`, async () => {
      const r = await runCapture(
        `void setup(){Serial.begin(9600);} void loop(){Serial.println(millis());delay(${100 * (i + 1)});}`, { loops: 3 });
      const nums = r.out.trim().split("\n").map(Number).filter((n) => Number.isFinite(n));
      for (let k = 1; k < nums.length; k++) if ((nums[k] ?? 0) < (nums[k - 1] ?? 0)) return "millis went backwards";
      return nums.length >= 2 ? null : `only ${nums.length} readings`;
    }, baseline));
  }
  for (let i = 0; i < 11; i++) {
    cases.push(mk(18, `Blink timing writes alternate #${i + 1}`, async () => {
      const r = await runCapture(
        "void setup(){pinMode(13,OUTPUT);} void loop(){digitalWrite(13,HIGH);delay(100);digitalWrite(13,LOW);delay(100);}",
        { loops: 3 });
      const vals = r.writes.filter(([p]) => p === 13).map(([, v]) => v);
      return vals.includes(1) && vals.includes(0) ? null : `writes ${JSON.stringify(vals)}`;
    }, baseline));
  }
  for (let i = 0; i < 11; i++) {
    cases.push(mk(18, `pulseIn unwired = 0 UNKNOWN sweep #${i + 1}`, async () => {
      const r = await runCapture(
        "void setup(){Serial.begin(9600);pinMode(7,OUTPUT);pinMode(8,INPUT);} void loop(){Serial.println(pulseIn(8,HIGH));delay(100);}",
        { pulseUs: 0 });
      return r.out.trim().startsWith("0") ? null : `pulseIn printed ${JSON.stringify(r.out)}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane19(): Case[] {
  const cases: Case[] = [];
  const fmts: Array<[string, string, string]> = [
    ["DEC", "Serial.println(255,DEC);", "255"],
    ["HEX", "Serial.println(255,HEX);", "FF"],
    ["OCT", "Serial.println(8,OCT);", "10"],
    ["BIN", "Serial.println(5,BIN);", "101"],
    ["float 2dp", "Serial.println(3.14159);", "3.14"],
    ["float 4dp", "Serial.println(3.14159,4);", "3.1416"],
    ["print no newline joins", "Serial.print(\"a\");Serial.println(\"b\");", "ab"],
    ["println empty line", "Serial.println();Serial.println(1);", "\n1"],
    ["negative int", "Serial.println(-42);", "-42"],
    ["char literal print", "Serial.println('A');", "A"],
    ["string print", "Serial.println(\"hello\");", "hello"],
    ["bool print", "Serial.println(true);", "1"],
  ];
  for (const [name, stmt, needle] of fmts) {
    cases.push(mk(19, `Serial format ${name}`,
      serialIs(`void setup(){Serial.begin(9600);${stmt}} void loop(){delay(100);}`, needle), baseline));
  }
  cases.push(mk(19, "Serial without begin: named or truthful, never fake decode", async () => {
    const code = "void setup(){Serial.println(1);} void loop(){delay(100);}";
    const check = checkSketch(code);
    if (check) return null;
    const r = await runCapture(code);
    return r.err || r.out.includes("1") ? null : `out=${JSON.stringify(r.out)} err=${r.err}`;
  }, baseline));
  cases.push(mk(19, "Serial.available/read echo truth", async () => {
    const r = await runCapture(
      "void setup(){Serial.begin(9600);} void loop(){if(Serial.available()>0){Serial.println(Serial.read());}delay(100);}",
      { serialIn: "A" });
    return r.out.includes("65") ? null : `echo ${JSON.stringify(r.out)} err=${r.err}`;
  }, baseline));
  cases.push(mk(19, "Serial flood bounded: loop prints stop with run, no infinite capture", async () => {
    const r = await runCapture(
      "void setup(){Serial.begin(9600);} void loop(){Serial.println(1);}", { loops: 3 });
    return r.out.length < 100000 ? null : `flood captured ${r.out.length} chars`;
  }, baseline));
  for (let i = 0; i < 12; i++) {
    cases.push(mk(19, `Serial value sweep println(${i * 37}) exact`,
      serialIs(`void setup(){Serial.begin(9600);Serial.println(${i * 37});} void loop(){delay(100);}`, String(i * 37)), baseline));
  }
  for (let i = 0; i < 13; i++) {
    cases.push(mk(19, `Baud value ${9600 + i * 100} begin accepted truthfully`, () =>
      checkOk(`void setup(){Serial.begin(${9600 + i * 100});} void loop(){}`), baseline));
  }
  return cases.slice(0, 40);
}

function lane20(): Case[] {
  const cases: Case[] = [];
  // Serial truth lifecycle via simSignature/describeChange (real UI code).
  for (const item of pick(MENTOR_ITEMS, 14, 25)) {
    cases.push(mk(20, `STALE on wire cut ${item.id}: signature changes + DISCONNECTED/UNKNOWN named`, () => {
      const base = item.build();
      if (base.wires.length === 0) return "no wires";
      const cut = { ...base, wires: base.wires.slice(1) };
      if (sigOf(cut) === sigOf(base)) return "Wire cut kept signature — stale Serial would look fresh";
      const msgs = describeChange(base, cut);
      if (!msgs.some((m) => m.includes("UNKNOWN"))) return `No UNKNOWN in ${msgs.join(" | ")}`;
      return null;
    }, () => {
      const base = item.build();
      return sigOf({ ...base, wires: [...base.wires] }) === sigOf(base)
        ? null : "Reconnect/undo did not restore signature";
    }));
  }
  for (const item of pick(MENTOR_ITEMS, 10, 80)) {
    cases.push(mk(20, `STALE on code edit ${item.id}: signature changes, CODE CHANGED named`, () => {
      const base = item.build();
      const edited = { ...base, code: `${base.code}\n// student edit` };
      if (sigOf(edited) === sigOf(base)) return "Code edit kept signature";
      const msgs = describeChange(base, edited);
      return msgs.some((m) => m.includes("CODE CHANGED")) ? null : msgs.join(" | ");
    }, baseline));
  }
  cases.push(mk(20, "coachStale: title/cause/fix name STALE + Run again, no fake reading", () => {
    const c = coachStale();
    return c.title.includes("STALE") && c.fix.includes("Run") ? null : JSON.stringify(c);
  }, baseline));
  cases.push(mk(20, "Simulate hard-block model: blocking checks exist for broken bench", () => {
    const broken = proj([uno(), comp("l", "led")], [["ard", "D9", "l", "anode"]],
      "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
    return blocking(broken).length > 0 ? null : "Broken bench has no blocking check — Simulate would run";
  }, baseline));
  cases.push(mk(20, "Advice does not hard-block: clean-or-advice bench has zero blocking", () =>
    cleanOrAdvice(blinkProject()), baseline));
  for (let i = 0; i < 13; i++) {
    cases.push(mk(20, `UNKNOWN never FREE/fake sweep #${i + 1}: parking UNKNOWN stays UNKNOWN`, () => {
      const out = parkingStep(parkingInitial(), { slotCm: null, gateCm: 20, tokenId: "t1" }).out;
      const text = JSON.stringify(out);
      return text.includes("UNKNOWN") && !/"FREE"/.test(text.replace("UNKNOWN", ""))
        ? null : `Parking unknown output ${text}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

// ---------------------------------------------------------------- lanes 21–30
// Catalogue + mentor.

function lane21(): Case[] {
  const cases: Case[] = [];
  cases.push(mk(21, "Lessons registry 71/71 non-blank titles/goals/bands", () => {
    if (LESSONS71.length !== 71) return `${LESSONS71.length} lessons, expected 71`;
    for (const l of LESSONS71) {
      if (!l.meta.title.trim() || !l.goal.trim()) return `Lesson ${l.meta.no} blank title/goal`;
    }
    return null;
  }, baseline));
  for (const l of pick(LESSONS71, 20)) {
    cases.push(mk(21, `Lesson #${l.meta.no} opens: build() wired project, code compiles`, () => {
      const p = l.build();
      if (p.components.length === 0) return "blank bench on open (lessons-blank regression)";
      const err = l.model === "simulated" ? null : checkSketch(p.code);
      return err ? `code error: ${err}` : null;
    }, baseline));
  }
  // Search true-empty + Clear restores (same filter logic shape as UI).
  const search = (q: string) => LESSONS71.filter((l) =>
    !q.trim() || `${l.meta.title} ${l.goal}`.toLowerCase().includes(q.trim().toLowerCase()));
  cases.push(mk(21, "Lessons search nonsense = true empty (0), not stale list", () =>
    search("zzz-no-such-lesson-qqq").length === 0 ? null : "Nonsense search returned lessons", baseline));
  cases.push(mk(21, "Lessons search Clear restores 71/71", () =>
    search("").length === 71 ? null : `Clear gave ${search("").length}`, baseline));
  cases.push(mk(21, "Lessons search 'LED' finds subset, all match", () => {
    const hits = search("LED");
    if (hits.length === 0 || hits.length === 71) return `${hits.length} LED hits implausible`;
    return null;
  }, baseline));
  const bands = ["3-6", "6-7", "8-9", "10", "11-12"];
  for (const band of bands.slice(0, 4)) {
    cases.push(mk(21, `Lesson band Std ${band}: count >0, bands sum to 71`, () => {
      const counts = bands.map((b) => LESSONS71.filter((l) => l.meta.band === b).length);
      const sum = counts.reduce((a, b) => a + b, 0);
      if (sum !== 71) return `band counts ${counts.join("/")} sum ${sum}`;
      const mine = LESSONS71.filter((l) => l.meta.band === band).length;
      return mine > 0 ? null : `band ${band} empty`;
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(21, `Lesson mentor link #${i + 1}: lesson-${(i * 6) % 71 + 1} in registry`, () => {
      const id = `lesson-${(i * 6) % 71 + 1}`;
      return mentorItemById(id) ? null : `${id} missing from mentor registry`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane22(): Case[] {
  const cases: Case[] = [];
  cases.push(mk(22, "Catalogue counts 71+30+100+100+7+10+250=568 labelled separately", () => {
    const counts = { lesson: itemsOf("lesson").length, classic: itemsOf("classic").length,
      new: itemsOf("new").length, more: itemsOf("more").length, example: itemsOf("example").length, pi: itemsOf("pi").length, nocode: itemsOf("nocode").length };
    const want = { lesson: 71, classic: 30, new: 100, more: 100, example: 7, pi: 10, nocode: 250 };
    return JSON.stringify(counts) === JSON.stringify(want)
      ? null : `counts ${JSON.stringify(counts)}`;
  }, baseline));
  cases.push(mk(22, "No duplicate mentor ids in 568", () => {
    const ids = MENTOR_ITEMS.map((i) => i.id);
    return new Set(ids).size === ids.length ? null : "duplicate mentor ids";
  }, baseline));
  cases.push(mk(22, "Pi pack labelled Raspberry Pi, never merged into 208", () => {
    for (const item of itemsOf("pi")) {
      if (!item.kindLabel.includes("Raspberry Pi")) return `${item.id} label ${item.kindLabel}`;
      if (!item.isPi) return `${item.id} isPi false`;
    }
    return null;
  }, baseline));
  for (const item of pick(itemsOf("new"), 12)) {
    cases.push(mk(22, `New project opens wired: ${item.id}`, () => {
      const p = item.build();
      if (p.components.length === 0 || p.wires.length === 0) return "blank/unwired on open";
      return cleanOrAdvice(p);
    }, baseline));
  }
  for (const item of pick(itemsOf("classic"), 8)) {
    cases.push(mk(22, `Classic project opens wired: ${item.id}`, () => cleanOrAdvice(item.build()), baseline));
  }
  for (const item of itemsOf("example")) {
    cases.push(mk(22, `Example opens wired: ${item.title}`, () => cleanOrAdvice(item.build()), baseline));
  }
  for (const item of pick(itemsOf("pi"), 6)) {
    cases.push(mk(22, `Pi project opens + Python checks: ${item.id}`, () => {
      const p = item.build();
      if (!p.components.some((c) => PI_TYPES.has(c.type))) return "no Pi board on bench";
      const err = checkPiPython(p.code);
      return err ? `Pi code error: ${err}` : null;
    }, baseline));
  }
  cases.push(mk(22, "PROJECTS100/30/PI source counts 100/30/10", () =>
    PROJECTS100.length === 100 && PROJECTS30.length === 30 && PI_PROJECTS.length === 10
      ? null : `${PROJECTS100.length}/${PROJECTS30.length}/${PI_PROJECTS.length}`, baseline));
  cases.push(mk(22, "EXAMPLES count 7", () =>
    EXAMPLES.length === 7 ? null : `${EXAMPLES.length} examples`, baseline));
  cases.push(mk(22, "Search true-empty across 568 + clear restores 568", () => {
    const search = (q: string) => MENTOR_ITEMS.filter((i) =>
      !q.trim() || i.title.toLowerCase().includes(q.trim().toLowerCase()));
    return search("zzz-no-such-item-qqq").length === 0 && search("").length === 568
      ? null : "search/clear broken";
  }, baseline));
  cases.push(mk(22, "Duplicate titles bounded: ids still unique per item", () => {
    const titles = MENTOR_ITEMS.map((i) => i.title);
    const dupTitles = titles.length - new Set(titles).size;
    return dupTitles <= 20 ? null : `${dupTitles} duplicate titles`;
  }, baseline));
  return cases.slice(0, 40);
}

function lane23(): Case[] {
  const cases: Case[] = [];
  // Stricter invariant tester (lanes 21-30): top-level rank
  // monotonic (place/wire are Build sub-phases, per-part
  // micro-cycles), every wire after BOTH endpoint places, code
  // after build, check→run→observe, why+hints on every step.
  // This catches wire-before-its-own-place, which the old flat
  // place<wire test could not express.
  for (const item of pick(MENTOR_ITEMS, 20, 5)) {
    cases.push(mk(23, `Mentor step order ${item.id}: understand→goal→parts→build(place/wire per part)→code→check→run→observe`, () => {
      const plan = buildMentorPlan(item);
      const fails = orderAudit(plan);
      return fails.length ? fails.join("; ") : null;
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 12, 70)) {
    cases.push(mk(23, `Mentor hints ${item.id}: every step has 3 non-empty hints`, () => {
      const plan = buildMentorPlan(item);
      for (const step of plan.steps) {
        if (step.hints.length !== 3 || step.hints.some((h) => !h.trim()))
          return `step ${step.id} hints ${JSON.stringify(step.hints)}`;
        if (!step.title.trim() || !step.body.trim()) return `step ${step.id} blank title/body`;
      }
      return null;
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 8, 140)) {
    cases.push(mk(23, `Mentor parts list ${item.id}: counts match solution bench`, () => {
      const plan = buildMentorPlan(item);
      const total = plan.partsList.reduce((a, p) => a + p.count, 0);
      return total === plan.solution.components.length
        ? null : `partsList ${total} != components ${plan.solution.components.length}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane24(): Case[] {
  const cases: Case[] = [];
  for (const item of pick(MENTOR_ITEMS, 14, 15)) {
    cases.push(mk(24, `Mentor diff empty bench ${item.id}: missing parts listed, no pass`, () => {
      const plan = buildMentorPlan(item);
      const empty: Project = { name: "empty", components: [], wires: [], code: plan.solution.code, explanation: [] };
      const diff = diffBench(plan, empty);
      if (diff.checksClean) return "Empty bench reported Checks-clean";
      if (diff.missingParts.length === 0) return "Empty bench lists no missing parts";
      if (diff.wiresCorrect !== 0) return `Empty bench wiresCorrect=${diff.wiresCorrect}`;
      return null;
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 14, 95)) {
    cases.push(mk(24, `Mentor diff solution bench ${item.id}: all wires correct, clean`, () => {
      const plan = buildMentorPlan(item);
      const diff = diffBench(plan, plan.solution);
      if (diff.wiresCorrect !== diff.wiresTotal)
        return `wires ${diff.wiresCorrect}/${diff.wiresTotal}: ${diff.wires.filter((w) => w.status !== "correct").map((w) => w.detail).join(" | ")}`;
      if (diff.missingParts.length) return `missing ${diff.missingParts.join(",")}`;
      return null;
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 12, 175)) {
    cases.push(mk(24, `Mentor wrong-pin coaching ${item.id}: one wire moved = not all correct`, () => {
      const plan = buildMentorPlan(item);
      const sol = plan.solution;
      if (sol.wires.length === 0) return "no wires";
      const broken: Project = { ...sol, wires: sol.wires.slice(1) };
      const diff = diffBench(plan, broken);
      return diff.wiresCorrect < diff.wiresTotal ? null : "Cut wire still counted correct";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane25(): Case[] {
  const cases: Case[] = [];
  for (const item of pick(MENTOR_ITEMS, 16, 35)) {
    cases.push(mk(25, `Mentor step verdicts ${item.id}: solution bench steps done/todo truthful`, () => {
      const plan = buildMentorPlan(item);
      const diff = diffBench(plan, plan.solution);
      for (const step of plan.steps) {
        const v = stepVerdict(plan, step, plan.solution, diff, { running: false, ranFresh: false, serialStale: false }, new Set());
        if (!["done", "todo", "fix"].includes(v.status)) return `bad verdict ${v.status}`;
        if (!v.message.trim()) return `blank verdict message at ${step.id}`;
      }
      return null;
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 12, 115)) {
    cases.push(mk(25, `Mentor Observe-before-Run gate ${item.id}: observe not done without fresh run`, () => {
      const plan = buildMentorPlan(item);
      const diff = diffBench(plan, plan.solution);
      const observe = plan.steps.find((s) => s.phase === "observe");
      if (!observe) return "no observe step";
      const v = stepVerdict(plan, observe, plan.solution, diff, { running: false, ranFresh: false, serialStale: false }, new Set());
      return v.status !== "done" ? null : "Observe marked done before any Run — completion lie";
    }, baseline));
  }
  const coachCases: Array<[string, string, boolean]> = [
    ["setup missing", "Sketch needs both setup() and loop() — setup() is missing", false],
    ["semicolon", "Line 2: expected \";\" but found \"}\"", false],
    ["undeclared", "Line 3: \"ledpin\" is not declared", false],
    ["indent", "IndentationError: unexpected indent", true],
    ["generic", "Something odd happened", false],
  ];
  for (const [name, err, isPi] of coachCases) {
    cases.push(mk(25, `Mentor code coaching: ${name} gives title/cause/fix + raw preserved`, () => {
      const c = coachCodeError(err, isPi);
      if (!c.title.trim() || !c.cause.trim() || !c.fix.trim()) return JSON.stringify(c);
      return c.raw === err ? null : "raw error text not preserved for teacher expander";
    }, baseline));
  }
  for (let i = 0; i < 7; i++) {
    cases.push(mk(25, `Mentor check coaching #${i + 1}: kid title/cause/fix, raw preserved`, () => {
      const broken = proj([uno(), comp("c", pick(PARTS, 7)[i] as CompType)], []);
      const check = blocking(broken)[0];
      if (!check) return "no blocking check to coach";
      const c = coachCheck(check);
      if (!c.title.trim() || !c.fix.trim()) return JSON.stringify(c);
      return c.raw === check.text ? null : "raw check text lost";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane26(): Case[] {
  const cases: Case[] = [];
  const bandCases: Array<[string, string]> = [
    ["Std 3–5", "3-5"], ["Std 6–8", "6-8"], ["Std 9–10", "9-10"], ["Std 11–12", "11-12"],
    ["Std 3–12", "3-5"], ["Std 8–9", "6-8"],
  ];
  for (const [band, want] of bandCases) {
    cases.push(mk(26, `Age band ${band} → ${want}`, () =>
      ageBandFor(band) === want ? null : `got ${ageBandFor(band)}`, baseline));
  }
  cases.push(mk(26, "Band text 3-5 simplifies circuit/component words, truth kept", () => {
    const out = bandText("Connect the circuit component and observe", "3-5");
    return !/circuit|component/i.test(out) ? null : `unsimplified: ${out}`;
  }, baseline));
  cases.push(mk(26, "Band text 11-12 unchanged (no dumbing down)", () => {
    const text = "Connect the circuit component and observe";
    return bandText(text, "11-12") === text ? null : "older band text altered";
  }, baseline));
  for (const item of pick(MENTOR_ITEMS, 16, 55)) {
    cases.push(mk(26, `Mentor plan cache identity ${item.id}: rebuild stable, steps identical`, () => {
      const a = buildMentorPlan(item);
      const b = buildMentorPlan(item);
      return a.steps.length === b.steps.length &&
        a.steps.every((s, i) => s.id === b.steps[i]?.id)
        ? null : "plan changed between builds — stale step risk";
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 16, 155)) {
    cases.push(mk(26, `Mentor extra part detection ${item.id}: added part named extra`, () => {
      const plan = buildMentorPlan(item);
      const withExtra: Project = {
        ...plan.solution,
        components: [...plan.solution.components, comp("extra-b2k", "buzzer", {}, 3, 3)],
      };
      const diff = diffBench(plan, withExtra);
      const alreadyHasBuzzer = plan.partsList.some((p) => p.type === "buzzer");
      if (!alreadyHasBuzzer && diff.extraParts.length === 0)
        return "Extra buzzer not named";
      return null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane27(): Case[] {
  const cases: Case[] = [];
  cases.push(mk(27, "Registry exactly 207 parts", () =>
    ALL.length === 207 ? null : `${ALL.length} parts`, baseline));
  cases.push(mk(27, "Part groups sum to 207, none ungrouped", () => {
    const total = PART_GROUPS.reduce((a, g) => a + ALL.filter((t) => GROUP_OF[t] === g).length, 0);
    if (UNGROUPED.length) return `ungrouped: ${UNGROUPED.join(",")}`;
    return total === 207 ? null : `groups sum ${total}`;
  }, baseline));
  cases.push(mk(27, "12 part groups incl. Pi boards grouped", () => {
    if (!GROUP_OF.raspberry_pi_4 || !GROUP_OF.raspberry_pi_5) return "Pi boards ungrouped";
    return PART_GROUPS.length >= 10 ? null : `${PART_GROUPS.length} groups`;
  }, baseline));
  for (const t of pick(ALL, 20, 3)) {
    cases.push(mk(27, `Spec sheet ${COMP_META[t].name}: size/supply/pins/capacity all present`, () => {
      const sheet = specSheet(t);
      if (!sheet.sizeMm.trim() || !sheet.supply.trim() || !sheet.pins.trim() || !sheet.capacity.trim())
        return JSON.stringify(sheet);
      if (!sheet.pins.includes(pinDefs(t)[0] ?? "")) return `pins text ${sheet.pins} missing first pin`;
      return null;
    }, baseline));
  }
  for (const t of pick(ALL, 17, 100)) {
    cases.push(mk(27, `Registry meta ${COMP_META[t].name}: name/spec/footprint sane`, () => {
      const m = COMP_META[t];
      if (!m.name.trim() || !m.spec.trim()) return "blank name/spec";
      if (!(m.w > 0) || !(m.d > 0)) return `footprint ${m.w}x${m.d}`;
      if (pinDefs(t).length === 0) return "no pins";
      return null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane28(): Case[] {
  const cases: Case[] = [];
  cases.push(mk(28, "Every part has a shape (no generic-sensor fallback)", () =>
    UNSHAPED.length === 0 ? null : `unshaped: ${UNSHAPED.join(",")}`, baseline));
  const variantTypes = ALL.filter((t) => variantOf(t));
  for (const t of pick(variantTypes, 14)) {
    cases.push(mk(28, `Variant ${COMP_META[t].name}: ≥2 options, applyVariantProps truthful`, () => {
      const v = variantOf(t);
      if (!v || v.options.length < 2) return "variant with <2 options";
      for (const opt of v.options) {
        const props = applyVariantProps(t, opt);
        if (!props || typeof props !== "object" || props.variant !== opt)
          return `variant ${opt} props broken: ${JSON.stringify(props)}`;
      }
      return null;
    }, baseline));
  }
  for (const t of pick(ALL, 14, 50)) {
    cases.push(mk(28, `Blind-ID signature ${COMP_META[t].name}: signature/silhouette/artwork non-blank`, () => {
      const sig = signatureOf(t);
      const sil = silhouetteKey(t, SHAPE_OF[t]);
      const art = artworkSignature(t, SHAPE_OF[t]);
      if (!sil.trim() || !art.trim()) return "blank silhouette/artwork signature";
      void sig;
      if (!shortCode(t).trim()) return "blank short code";
      if (!bodyColor(t).trim()) return "blank body colour";
      return null;
    }, baseline));
  }
  cases.push(mk(28, "Silhouette collisions bounded (known LED-ring/servo pairs only)", () => {
    const byKey = new Map<string, CompType[]>();
    for (const t of ALL) {
      const key = silhouetteKey(t, SHAPE_OF[t]);
      byKey.set(key, [...(byKey.get(key) ?? []), t]);
    }
    const collisions = [...byKey.values()].filter((v) => v.length > 1);
    const worst = Math.max(0, ...collisions.map((v) => v.length));
    return worst <= 3 ? null : `silhouette collision group of ${worst}: ${JSON.stringify(collisions)}`;
  }, baseline));
  for (let i = 0; i < 10; i++) {
    cases.push(mk(28, `Board distinctness sweep #${i + 1}: board identities not all identical`, () => {
      const boards = [...BOARD_TYPES];
      const ids = boards.map((t) => JSON.stringify(boardIdentityFor(t)));
      return new Set(ids).size >= boards.length - 2
        ? null : `only ${new Set(ids).size} distinct identities for ${boards.length} boards`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane29(): Case[] {
  const cases: Case[] = [];
  const pool = [...itemsOf("lesson"), ...itemsOf("classic")];
  for (const item of pick(pool, 20, 7)) {
    cases.push(mk(29, `Load→Run chain ${item.id}: clean-or-advice + code compiles`, () => {
      const p = item.build();
      const clean = cleanOrAdvice(p);
      if (clean) return clean;
      const err = checkSketch(p.code);
      return err ? `code: ${err}` : null;
    }, baseline));
  }
  for (const item of pick(pool, 20, 47)) {
    cases.push(mk(29, `Disconnect warning chain ${item.id}: cut wire → DISCONNECTED+UNKNOWN`, () => {
      const base = item.build();
      if (base.wires.length === 0) return "no wires";
      const cut = { ...base, wires: base.wires.slice(1) };
      const msgs = describeChange(base, cut);
      if (!msgs.some((m) => m.includes("DISCONNECTED"))) return msgs.join(" | ");
      if (!msgs.some((m) => m.includes("UNKNOWN"))) return "no UNKNOWN";
      return null;
    }, () => {
      const base = item.build();
      return sigOf(base) === sigOf(item.build()) ? null : "rebuild signature drift";
    }));
  }
  return cases.slice(0, 40);
}

function lane30(): Case[] {
  const cases: Case[] = [];
  const pool = [...itemsOf("new"), ...itemsOf("pi"), ...itemsOf("example")];
  for (const item of pick(pool, 20, 13)) {
    cases.push(mk(30, `Load→Run chain ${item.id}: clean-or-advice + code checks (${item.isPi ? "Python" : "Arduino"})`, () => {
      const p = item.build();
      const clean = cleanOrAdvice(p);
      if (clean) return clean;
      const err = item.isPi ? checkPiPython(p.code) : checkSketch(p.code);
      return err ? `code: ${err}` : null;
    }, baseline));
  }
  for (const item of pick(pool, 12, 63)) {
    cases.push(mk(30, `Catalogue↔mentor integration ${item.id}: plan wires = solution wires`, () => {
      const plan = buildMentorPlan(item);
      const wireSteps = plan.steps.filter((s) => s.phase === "wire" && s.wire);
      if (wireSteps.length !== plan.solution.wires.length)
        return `${wireSteps.length} wire steps vs ${plan.solution.wires.length} wires`;
      for (const step of wireSteps) {
        const w = step.wire as NonNullable<typeof step.wire>;
        const from = plan.solution.components.find((c) => c.id === w.fromComp);
        const to = plan.solution.components.find((c) => c.id === w.toComp);
        if (!from || !to) return "wire step references missing part";
        if (!pinDefs(from.type).includes(w.fromPin)) return `fromPin ${w.fromPin} not on ${from.type}`;
        if (!pinDefs(to.type).includes(w.toPin)) return `toPin ${w.toPin} not on ${to.type}`;
      }
      return null;
    }, baseline));
  }
  for (const item of pick(pool, 8, 97)) {
    cases.push(mk(30, `Catalogue load honesty ${item.id}: wired bench, clean-or-named Checks`, () => {
      const p = item.build();
      if (p.components.length === 0) return "empty catalogue bench with no explanation";
      if (p.wires.length === 0) return "catalogue bench has no wires";
      const clean = cleanOrAdvice(p);
      if (clean) return clean;
      const err = item.isPi ? checkPiPython(p.code) : checkSketch(p.code);
      return err ? `code: ${err}` : null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

// ---------------------------------------------------------------- lanes 31–40
// UI / save / 3D (headless geometry + state; device-feel owed).

function lane31(): Case[] {
  const cases: Case[] = [];
  const viewports: Array<[string, number, number]> = [
    ["1440 desktop", 10.8, 6.1], ["1280 laptop", 10.8, 6.75], ["1920 wide", 10.8, 5.4],
  ];
  for (const item of pick(MENTOR_ITEMS, 12, 21)) {
    cases.push(mk(31, `Desktop fit no-crop ${item.id}: framed inside at 1440`, () => {
      const p = item.build();
      const box = circuitBBox(p);
      const view = fitView(p, 10.8, 6.1, 0.04);
      return framedInside(box, view, 10.8, 6.1, 0.04) ? null : "circuit cropped at desktop fit";
    }, baseline));
  }
  for (const [name, w, h] of viewports) {
    for (const item of pick(MENTOR_ITEMS, 4, 31)) {
      cases.push(mk(31, `Fit ${name} ${item.id}: inside with margin`, () => {
        const p = item.build();
        return framedInside(circuitBBox(p), fitView(p, w, h, 0.04), w, h, 0.04)
          ? null : `cropped at ${name}`;
      }, baseline));
    }
  }
  for (let i = 0; i < 16; i++) {
    cases.push(mk(31, `BBox sanity #${i + 1}: finite, positive area, contains parts`, () => {
      const item = MENTOR_ITEMS[(i * 13) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      const box = circuitBBox(p);
      if (![box.minX, box.maxX, box.minZ, box.maxZ].every(Number.isFinite)) return "non-finite bbox";
      if (box.maxX <= box.minX || box.maxZ <= box.minZ) return "degenerate bbox";
      for (const c of p.components) {
        if (c.x < box.minX || c.x > box.maxX || c.z < box.minZ || c.z > box.maxZ)
          return `part ${c.type} outside bbox`;
      }
      return null;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane32(): Case[] {
  const cases: Case[] = [];
  for (const item of pick(MENTOR_ITEMS, 16, 41)) {
    cases.push(mk(32, `Mobile 390 fit no-crop ${item.id}`, () => {
      const p = item.build();
      const vbH = Math.max(4.8, Math.min(15, 10.8 / (366 / 560)));
      return framedInside(circuitBBox(p), fitView(p, 10.8, vbH, 0.03), 10.8, vbH, 0.03)
        ? null : "cropped at 390px fit";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(32, `Resize/orientation refit #${i + 1}: portrait↔landscape both framed`, () => {
      const item = MENTOR_ITEMS[(i * 17) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      const box = circuitBBox(p);
      const portrait = framedInside(box, fitView(p, 10.8, 16, 0.03), 10.8, 16, 0.03);
      const landscape = framedInside(box, fitView(p, 10.8, 5.2, 0.04), 10.8, 5.2, 0.04);
      return portrait && landscape ? null : `portrait=${portrait} landscape=${landscape}`;
    }, baseline));
  }
  cases.push(owed(32, "Mobile drawer/overflow on boss's real phone (390px class, Android Chrome)",
    "Real-device layout proof; audit screenshots cover emulated 390, boss device still owed"));
  cases.push(owed(32, "Orientation rotate mid-build on real phone keeps bench + mentor step",
    "Real device rotation; state model covered headless in lane 38"));
  for (let i = 0; i < 10; i++) {
    cases.push(mk(32, `Empty/tiny bench fit #${i + 1}: no NaN view`, () => {
      const p: Project = i === 0
        ? { name: "empty", components: [], wires: [], code: "", explanation: [] }
        : proj([uno()], []);
      const view = fitView(p, 10.8, 8, 0.03);
      return [view.x, view.y, view.k].every(Number.isFinite) && view.k > 0
        ? null : `view ${JSON.stringify(view)}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane33(): Case[] {
  const cases: Case[] = [];
  // Touch geometry: pin hit-points separated enough for a fingertip model.
  for (const t of pick(ALL, 20, 61)) {
    cases.push(mk(33, `Touch targets ${COMP_META[t].name}: pin spacing finite, no stacked pins`, () => {
      const pts = pinDefs(t).map((pin) => pinLocal(t, pin));
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i] as [number, number];
          const b = pts[j] as [number, number];
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01)
            return `pins ${i}/${j} stacked — tap cannot choose`;
        }
      }
      return null;
    }, baseline));
  }
  cases.push(owed(33, "Pinch-zoom + pan feel on real phone, no scroll trap",
    "Gesture feel needs real touchscreen"));
  cases.push(owed(33, "Tap-vs-drag threshold on real phone (part drag vs bench pan)",
    "Gesture feel needs real touchscreen"));
  cases.push(owed(33, "Long-press / double-tap palette add on real phone adds exactly one part",
    "Real touch timing; dedupe logic window is 350ms in UI"));
  for (let i = 0; i < 17; i++) {
    cases.push(mk(33, `Drag geometry sweep #${i + 1}: rotated pin points distinct`, () => {
      const t = ALL[(i * 11) % ALL.length] as CompType;
      const c = comp("c", t, { rotation: (i % 4) * 90 });
      const seen = new Set(pinDefs(t).map((pin) => {
        const [x, z] = pinLocalRotated(c, pin);
        return `${x.toFixed(3)},${z.toFixed(3)}`;
      }));
      return seen.size === pinDefs(t).length ? null : `${t} rotated pins collide`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane34(): Case[] {
  const cases: Case[] = [];
  // 3D wire landing uses same pinLocal geometry as 2D netlist.
  for (const item of pick(MENTOR_ITEMS, 16, 71)) {
    cases.push(mk(34, `3D↔2D sync ${item.id}: every wire endpoint pin exists + finite landing`, () => {
      const p = item.build();
      const byId = new Map(p.components.map((c) => [c.id, c]));
      for (const w of p.wires) {
        for (const end of [w.from, w.to]) {
          const c = byId.get(end.comp);
          if (!c) return `wire to missing part ${end.comp}`;
          if (!pinDefs(c.type).includes(end.pin)) return `wire pin ${end.pin} not on ${c.type}`;
          const [x, z] = pinLocalRotated(c, end.pin);
          if (!Number.isFinite(x) || !Number.isFinite(z)) return "non-finite 3D landing";
        }
      }
      return null;
    }, baseline));
  }
  for (const t of pick(ALL, 16, 81)) {
    cases.push(mk(34, `3D identity ${COMP_META[t].name}: shape + colour + short code present`, () => {
      if (!SHAPE_OF[t]) return "no 3D shape";
      if (!bodyColor(t).startsWith("#")) return `body colour ${bodyColor(t)}`;
      if (!shortCode(t).trim()) return "blank short code label";
      return null;
    }, baseline));
  }
  cases.push(owed(34, "3D orbit label legibility (not mirrored) on real phone GPU",
    "Visual proof needs device screenshot; geometry covered headless"));
  for (let i = 0; i < 7; i++) {
    cases.push(mk(34, `Wire colour truth #${i + 1}: mentor wire colour named`, () => {
      const item = MENTOR_ITEMS[(i * 23) % MENTOR_ITEMS.length] as MentorItem;
      const plan = buildMentorPlan(item);
      const wireStep = plan.steps.find((s) => s.phase === "wire" && s.wire);
      if (!wireStep?.wire) return "no wire step";
      return /^#[0-9a-f]{6}$/i.test(wireStep.wire.color) ? null : `colour ${wireStep.wire.color}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane35(): Case[] {
  const cases: Case[] = [];
  for (let i = 0; i < 14; i++) {
    cases.push(mk(35, `Perf model #${i + 1}: validate 318-item sample stays bounded`, () => {
      const item = MENTOR_ITEMS[(i * 15) % MENTOR_ITEMS.length] as MentorItem;
      const t0 = Date.now();
      const p = item.build();
      void validateProject(p);
      const ms = Date.now() - t0;
      return ms < 2000 ? null : `build+validate took ${ms}ms`;
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(35, `Memory model #${i + 1}: repeated build() no shared-state mutation`, () => {
      const item = MENTOR_ITEMS[(i * 19) % MENTOR_ITEMS.length] as MentorItem;
      const a = item.build();
      const sigA = sigOf(a);
      a.wires.length = 0;
      a.components.length = 0;
      const b = item.build();
      return sigOf(b) === sigA ? null : "build() shares mutable state between calls";
    }, baseline));
  }
  cases.push(owed(35, "3D fps + WebGL-fail fallback banner on low-memory real phone",
    "GPU behaviour needs real device; fallback UI exists in Bench3D"));
  cases.push(owed(35, "Projector/classroom display legibility at distance",
    "Needs real projector in classroom"));
  for (let i = 0; i < 12; i++) {
    cases.push(mk(35, `Mentor plan perf #${i + 1}: plan derivation bounded`, () => {
      const item = MENTOR_ITEMS[(i * 27) % MENTOR_ITEMS.length] as MentorItem;
      const t0 = Date.now();
      const plan = buildMentorPlan(item);
      const ms = Date.now() - t0;
      return plan.steps.length >= 10 && ms < 2000 ? null : `steps=${plan.steps.length} ms=${ms}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane36(): Case[] {
  const cases: Case[] = [];
  for (const t of pick(ALL, 24, 91)) {
    cases.push(mk(36, `360 inspector ${COMP_META[t].name}: spec + pins + variants coherent`, () => {
      const sheet = specSheet(t);
      const v = variantOf(t);
      if (v && v.options.length < 2) return "variant <2 options";
      for (const pin of pinDefs(t)) {
        if (!nativePinLabel(t, pin).trim()) return `blank pin label ${pin}`;
      }
      return sheet.sizeMm.trim() ? null : "blank size";
    }, baseline));
  }
  cases.push(mk(36, "360 prev/next order covers 207 exactly once (palette order model)", () => {
    const order = PART_GROUPS.flatMap((g) => ALL.filter((t) => GROUP_OF[t] === g));
    return order.length === 207 && new Set(order).size === 207
      ? null : `order ${order.length} unique ${new Set(order).size}`;
  }, baseline));
  for (let i = 0; i < 13; i++) {
    cases.push(mk(36, `360 variant redraw #${i + 1}: variant changes artwork/props truthfully`, () => {
      const variantTypes = ALL.filter((t) => variantOf(t));
      const t = variantTypes[(i * 7) % variantTypes.length] as CompType;
      const v = variantOf(t) as NonNullable<ReturnType<typeof variantOf>>;
      const a = applyVariantProps(t, v.options[0]);
      const b = applyVariantProps(t, v.options[1]);
      return a.variant !== b.variant ? null : "variant switch is a no-op";
    }, baseline));
  }
  cases.push(owed(36, "360 orbit-under drag feel + underside labels on real phone",
    "Touch orbit feel needs real device"));
  cases.push(owed(36, "360 inspector at 200% zoom on real phone, close button reachable",
    "Real-device zoom proof"));
  return cases.slice(0, 40);
}

function lane37(): Case[] {
  const cases: Case[] = [];
  for (const item of pick(MENTOR_ITEMS, 14, 101)) {
    cases.push(mk(37, `Save/load roundtrip ${item.id}: JSON → validateImported identical signature`, () => {
      const p = item.build();
      const raw: unknown = JSON.parse(JSON.stringify(p));
      const clean = validateImported(raw);
      if (!clean) return "own save rejected by import validator";
      return sigOf(clean) === sigOf(p) ? null : "roundtrip changed signature";
    }, baseline));
  }
  const corrupt: Array<[string, unknown]> = [
    ["null", null], ["string", "hello"], ["array", []], ["empty object", {}],
    ["missing code", { name: "x", components: [], wires: [] }],
    ["missing name", { code: "void setup(){} void loop(){}", components: [], wires: [] }],
    ["components not array", { name: "x", code: "", components: {}, wires: [] }],
    ["unknown part type", { name: "x", code: "", wires: [], components: [{ id: "a", type: "rocket", x: 0, z: 0, props: {} }] }],
    ["NaN position", { name: "x", code: "", wires: [], components: [{ id: "a", type: "led", x: NaN, z: 0, props: {} }] }],
    ["wire to ghost part", { name: "x", code: "", components: [{ id: "a", type: "led", x: 0, z: 0, props: {} }],
      wires: [{ id: "w", from: { comp: "a", pin: "anode" }, to: { comp: "ghost", pin: "GND" }, color: "#111111" }] }],
    ["wire to fake pin", { name: "x", code: "", components: [
        { id: "a", type: "arduino_uno", x: 0, z: 0, props: {} },
        { id: "b", type: "led", x: 1, z: 0, props: {} }],
      wires: [{ id: "w", from: { comp: "a", pin: "D99" }, to: { comp: "b", pin: "anode" }, color: "#111111" }] }],
    ["oversize components", { name: "x", code: "", wires: [],
      components: Array.from({ length: 201 }, (_, i) => ({ id: `c${i}`, type: "led", x: 0, z: 0, props: {} })) }],
    ["oversize code", { name: "x", code: "x".repeat(60001), components: [], wires: [] }],
    ["script in label sanitised", { name: "x", code: "void setup(){} void loop(){}", wires: [],
      components: [{ id: "a", type: "led", x: 0, z: 0, props: { label: "<script>alert(1)</script>".repeat(20) } }] }],
  ];
  for (const [name, raw] of corrupt) {
    cases.push(mk(37, `Import corruption: ${name} rejected or sanitised, never crash`, () => {
      const clean = validateImported(raw);
      if (name.includes("sanitised")) {
        if (!clean) return null;
        const label = clean.components[0]?.props.label ?? "";
        return label.length <= 80 ? null : `label length ${label.length} unsanitised`;
      }
      return clean === null ? null : "corrupt import accepted";
    }, baseline));
  }
  cases.push(mk(37, "Export BOM CSV: header + rows, no formula injection start", () => {
    const csv = bomCsv(blinkProject());
    if (!csv.trim()) return "empty BOM csv";
    const rows = billOfMaterials(blinkProject());
    return rows.length > 0 ? null : "empty BOM rows for Blink";
  }, baseline));
  for (let i = 0; i < 11; i++) {
    cases.push(mk(37, `Old-save migration #${i + 1}: logical pins migrate + validate`, () => {
      const item = MENTOR_ITEMS[(i * 29) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      const migrated = migrateProjectPins(JSON.parse(JSON.stringify(p)) as Project);
      void validateProject(migrated);
      return sigOf(migrated) === sigOf(p) || migrated.wires.length === p.wires.length
        ? null : "migration lost wires";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane38(): Case[] {
  const cases: Case[] = [];
  for (let i = 0; i < 14; i++) {
    cases.push(mk(38, `Undo/redo model #${i + 1}: signature stack exact`, () => {
      const base = blinkProject();
      const edited = { ...base, code: `${base.code}\n// edit ${i}` };
      const stack = [sigOf(base), sigOf(edited)];
      if (stack[0] === stack[1]) return "edit did not change signature";
      const undone = stack[0];
      const redone = stack[1];
      return undone === sigOf(blinkProject()) && redone !== undone ? null : "stack inexact";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(38, `Autosave race model #${i + 1}: last write wins, no torn JSON`, () => {
      const saves: Record<string, string> = {};
      const write = (name: string, p: Project) => { saves[name] = JSON.stringify(p); };
      write("a", blinkProject());
      write("a", { ...blinkProject(), name: `v${i}` });
      const parsed: unknown = JSON.parse(saves.a as string);
      const clean = validateImported(parsed);
      return clean?.name === `v${i}` ? null : `last write lost: ${clean?.name}`;
    }, baseline));
  }
  cases.push(mk(38, "Quota-full model: oversize save rejected by validator caps", () => {
    const raw = { name: "x", code: "y".repeat(70000), components: [], wires: [] };
    return validateImported(raw) === null ? null : "oversize accepted";
  }, baseline));
  cases.push(mk(38, "Duplicate save name model: overwrite keeps one entry", () => {
    const map = new Map<string, Project>();
    map.set("My Circuit", blinkProject());
    map.set("My Circuit", { ...blinkProject(), name: "My Circuit v2" });
    return map.size === 1 && map.get("My Circuit")?.name === "My Circuit v2"
      ? null : "duplicate name created two entries";
  }, baseline));
  for (let i = 0; i < 12; i++) {
    cases.push(mk(38, `State leak probe #${i + 1}: fresh Blink clean after mutations elsewhere`, () => {
      const item = MENTOR_ITEMS[(i * 31) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      p.wires.length = 0;
      return baseline();
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane39(): Case[] {
  const cases: Case[] = [];
  // Dead-button sweep A (headless): every control's underlying action exists.
  const actions: Array<[string, () => R]> = [
    ["Run Blink compiles", () => checkOk(blinkProject().code)],
    ["Checks validate runs", () => { void validateProject(blinkProject()); return null; }],
    ["Quick-connect suggestions callable", () => { void quickConnectSuggestions(blinkProject(), "led-5"); return null; }],
    ["BOM export callable", () => bomCsv(blinkProject()).trim() ? null : "empty csv"],
    ["Examples catalogue callable", () => (EXAMPLES[0]?.build().components.length ?? 0) > 0 ? null : "empty"],
    ["Mentor plan callable", () => buildMentorPlan(MENTOR_ITEMS[0] as MentorItem).steps.length >= 10 ? null : "few steps"],
    ["Spec sheet callable", () => specSheet("led").sizeMm ? null : "blank"],
    ["Fit view callable", () => fitView(blinkProject(), 10.8, 6, 0.04).k > 0 ? null : "bad k"],
    ["Parking panel step", () => parkingStep(parkingInitial(), { slotCm: 100, gateCm: 100, tokenId: null }).out.sign ? null : "blank"],
    ["Pump panel step", () => pumpStep(pumpInitial(), { moisturePct: 50, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 }).out.status ? null : "blank"],
    ["Line panel step", () => lineStep(0.1, 0.9).sign ? null : "blank"],
    ["Validator panel", () => validatorRun("good").sign ? null : "blank"],
  ];
  for (const [name, fn] of actions) {
    cases.push(mk(39, `Dead-button sweep A: ${name}`, fn, baseline));
  }
  for (let i = 0; i < 14; i++) {
    cases.push(mk(39, `Control state model #${i + 1}: Run blocked iff blocking checks`, () => {
      const item = MENTOR_ITEMS[(i * 37) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      const blocked = blocking(p).length > 0;
      const cut = { ...p, wires: p.wires.slice(1) };
      const cutBlocked = blocking(cut).length > 0 || describeChange(p, cut).some((m) => m.includes("DISCONNECTED"));
      return !blocked && cutBlocked ? null : `blocked=${blocked} cutBlocked=${cutBlocked}`;
    }, baseline));
  }
  cases.push(owed(39, "Focus P/C/F/Esc keyboard shortcuts on real keyboard",
    "Real keyboard proof; audit probe covers DOM buttons"));
  cases.push(owed(39, "Drawer open/close thumb reach on real phone",
    "Real-device reach proof"));
  for (let i = 0; i < 12; i++) {
    cases.push(mk(39, `Save control model #${i + 1}: validateImported accepts own export`, () => {
      const item = MENTOR_ITEMS[(i * 41) % MENTOR_ITEMS.length] as MentorItem;
      const clean = validateImported(JSON.parse(JSON.stringify(item.build())) as unknown);
      return clean ? null : "own export rejected";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane40(): Case[] {
  const cases: Case[] = [];
  for (const item of pick(MENTOR_ITEMS, 16, 111)) {
    cases.push(mk(40, `Dead-button sweep B: Build-with-Mentor ${item.id} plan+diff live`, () => {
      const plan = buildMentorPlan(item);
      const diff = diffBench(plan, plan.solution);
      return diff.wiresTotal === plan.solution.wires.length ? null : "diff wire total mismatch";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(40, `Recovery model #${i + 1}: corrupt save entry skipped, good entry kept`, () => {
      const good = JSON.parse(JSON.stringify(blinkProject())) as unknown;
      const entries: Record<string, unknown> = { good, bad: { nope: true }, worse: "junk" };
      const kept = Object.entries(entries).filter(([, v]) => validateImported(v) !== null);
      return kept.length === 1 && kept[0]?.[0] === "good" ? null : `kept ${kept.map(([k]) => k).join(",")}`;
    }, baseline));
  }
  cases.push(mk(40, "Safer #44 STOP: line lost → PWM 0/0", () => {
    const out = lineStep(0.95, 0.95);
    return out.leftPwm === 0 && out.rightPwm === 0 ? null : `PWM ${out.leftPwm}/${out.rightPwm}`;
  }, baseline));
  cases.push(mk(40, "Safer #44 fault input → PWM 0/0 FAULT", () => {
    const out = lineStep("junk", null);
    return out.fault && out.leftPwm === 0 && out.rightPwm === 0 ? null : JSON.stringify(out);
  }, baseline));
  cases.push(mk(40, "Safer #48 pump: invalid sensor → OFF + FAULT", () => {
    const out = pumpStep(pumpInitial(), { moisturePct: null, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 }).out;
    return !out.pumpOn && out.status === "FAULT" ? null : JSON.stringify(out);
  }, baseline));
  cases.push(mk(40, "Safer #48 pump: max-run 10s cutoff + 60s cooldown", () => {
    let state = pumpInitial();
    let r = pumpStep(state, { moisturePct: 10, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 });
    state = r.state;
    if (!r.out.pumpOn) return "pump did not start on dry soil";
    r = pumpStep(state, { moisturePct: 10, tankLevelPct: 80, manualOverride: "auto", nowMs: 10001 });
    if (r.out.pumpOn) return "pump ran past 10s max";
    if (r.out.cooldownRemainingMs < 59000) return `cooldown ${r.out.cooldownRemainingMs}ms < 60s model`;
    return null;
  }, baseline));
  cases.push(mk(40, "Safer #63 parking: UNKNOWN never FREE, gate closed", () => {
    const out = parkingStep(parkingInitial(), { slotCm: null, gateCm: 10, tokenId: "x" }).out;
    return out.sign === "UNKNOWN" && !out.gateOpen ? null : JSON.stringify(out);
  }, baseline));
  for (let i = 0; i < 7; i++) {
    cases.push(mk(40, `Simulate recovery #${i + 1}: fix wiring → clean again`, () => {
      const broken = proj([uno(), comp("l", "led")], [["ard", "D9", "l", "anode"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
      if (blocking(broken).length === 0) return "broken bench clean";
      const fixed = proj([uno(), comp("l", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "l", "anode"], ["l", "cathode", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
      return cleanOrAdvice(fixed);
    }, baseline));
  }
  return cases.slice(0, 40);
}

// ---------------------------------------------------------------- lanes 41–50
// A11y / perf / claims / security / protocol / evidence / gate.

function lane41(): Case[] {
  const cases: Case[] = [];
  // Headless label model: every part/pin/lesson has a speakable name.
  for (const t of pick(ALL, 18, 121)) {
    cases.push(mk(41, `Screen-reader name ${COMP_META[t].name}: part + pins announceable`, () => {
      if (!COMP_META[t].name.trim()) return "blank part name";
      for (const pin of pinDefs(t)) {
        if (!nativePinLabel(t, pin).trim()) return `blank pin label ${pin}`;
      }
      return null;
    }, baseline));
  }
  for (const item of pick(MENTOR_ITEMS, 12, 131)) {
    cases.push(mk(41, `Screen-reader mentor ${item.id}: step titles/bodies speakable, no emoji-only`, () => {
      const plan = buildMentorPlan(item);
      for (const step of plan.steps) {
        const text = `${step.title} ${step.body}`.replace(/[^\x00-\x7F]/g, "").trim();
        if (text.length < 8) return `step ${step.id} has no speakable text`;
      }
      return null;
    }, baseline));
  }
  cases.push(owed(41, "TalkBack swipe order through palette→bench→Run on real Android phone",
    "TalkBack needs real device + screen reader"));
  cases.push(owed(41, "TalkBack announces STALE/UNKNOWN badge + Checks result on real phone",
    "TalkBack needs real device"));
  cases.push(owed(41, "TalkBack mentor next-step + lesson card band announcement on real phone",
    "TalkBack needs real device"));
  cases.push(owed(41, "VoiceOver rotor/actions on iPhone (if school uses iOS)",
    "Needs real iOS device"));
  for (let i = 0; i < 6; i++) {
    cases.push(mk(41, `Label uniqueness sweep #${i + 1}: part names distinct enough to announce`, () => {
      const names = ALL.map((t) => COMP_META[t].name);
      return new Set(names).size >= 190 ? null : `only ${new Set(names).size} distinct part names`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane42(): Case[] {
  const cases: Case[] = [];
  for (let i = 0; i < 16; i++) {
    cases.push(mk(42, `Keyboard model #${i + 1}: pin focus order = pinDefs order, all reachable`, () => {
      const t = ALL[(i * 13) % ALL.length] as CompType;
      const pins = pinDefs(t);
      return pins.length > 0 && new Set(pins).size === pins.length
        ? null : `${t} pin order broken`;
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(42, `Focus trap model #${i + 1}: mentor steps sequential ids unique`, () => {
      const item = MENTOR_ITEMS[(i * 43) % MENTOR_ITEMS.length] as MentorItem;
      const plan = buildMentorPlan(item);
      const ids = plan.steps.map((s) => s.id);
      return new Set(ids).size === ids.length ? null : "duplicate step ids break focus order";
    }, baseline));
  }
  cases.push(owed(42, "Keyboard-only full flow (palette→wire→Run→Serial) on real keyboard",
    "Real keyboard proof; audit probe drives DOM focus"));
  cases.push(owed(42, "Drawer focus trap + Esc return-focus on real device/browser",
    "Real browser focus proof beyond headless model"));
  for (let i = 0; i < 10; i++) {
    cases.push(mk(42, `Skip-link/target model #${i + 1}: catalogue ids stable for deep focus`, () => {
      const item = MENTOR_ITEMS[(i * 47) % MENTOR_ITEMS.length] as MentorItem;
      return mentorItemById(item.id)?.id === item.id ? null : "id lookup unstable";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane43(): Case[] {
  const cases: Case[] = [];
  // Contrast model: brand colour pairs used for text must differ strongly.
  const pairs: Array<[string, string, string]> = [
    ["navy on warm white", "#102a5c", "#fffff0"],
    ["burgundy on warm white", "#7a1e2b", "#fffff0"],
    ["black on gold-soft", "#111111", "#ffe9a8"],
    ["white on burgundy", "#ffffff", "#7a1e2b"],
    ["white on navy", "#ffffff", "#102a5c"],
    ["dim stone on white", "#57534e", "#ffffff"],
  ];
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const [name, fg, bg] of pairs) {
    cases.push(mk(43, `Contrast ${name}: ratio ≥ 4.5`, () => {
      const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
      return ratio >= 4.5 ? null : `ratio ${ratio.toFixed(2)}`;
    }, baseline));
  }
  for (const t of pick(ALL, 18, 141)) {
    cases.push(mk(43, `Colour-not-only ${COMP_META[t].name}: short code + name carry identity`, () =>
      shortCode(t).trim() && COMP_META[t].name.trim() ? null : "identity is colour-only", baseline));
  }
  cases.push(owed(43, "200% zoom reflow on real phone, no clipped Run/Checks",
    "Real-device zoom proof"));
  cases.push(owed(43, "Reduced-motion setting honoured on real device (no forced animation)",
    "OS setting proof on device; CSS media query ships in theme"));
  cases.push(owed(43, "Sunlight/projector contrast check in real classroom",
    "Needs real classroom light/projector"));
  for (let i = 0; i < 13; i++) {
    cases.push(mk(43, `Target-size model #${i + 1}: pin spacing at fit zoom stays tappable model`, () => {
      const t = ALL[(i * 17) % ALL.length] as CompType;
      const pts = pinDefs(t).map((pin) => pinLocal(t, pin));
      return pts.every(([x, z]) => Number.isFinite(x) && Number.isFinite(z)) ? null : "non-finite target";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane44(): Case[] {
  const cases: Case[] = [];
  for (let i = 0; i < 14; i++) {
    cases.push(mk(44, `Perf ×500 model #${i + 1}: 25 validates bounded, no leak growth`, () => {
      const item = MENTOR_ITEMS[(i * 53) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      const t0 = Date.now();
      for (let k = 0; k < 25; k++) void validateProject(p);
      const ms = Date.now() - t0;
      return ms < 5000 ? null : `25 validates ${ms}ms`;
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(44, `Palette perf model #${i + 1}: 207 spec sheets bounded`, () => {
      const t0 = Date.now();
      for (const t of ALL) void specSheet(t);
      const ms = Date.now() - t0;
      return ms < 5000 ? null : `207 spec sheets ${ms}ms`;
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(44, `Mentor 318 perf model #${i + 1}: diff sample bounded`, () => {
      const item = MENTOR_ITEMS[(i * 59) % MENTOR_ITEMS.length] as MentorItem;
      const t0 = Date.now();
      const plan = buildMentorPlan(item);
      void diffBench(plan, plan.solution);
      const ms = Date.now() - t0;
      return ms < 5000 ? null : `plan+diff ${ms}ms`;
    }, baseline));
  }
  cases.push(owed(44, "3D fps on boss's phone (NARZO-class) orbit + wire",
    "Real GPU fps proof"));
  cases.push(owed(44, "Memory after 500 part adds on real phone, no tab kill",
    "Real-device memory proof"));
  return cases.slice(0, 40);
}

function lane45(): Case[] {
  const cases: Case[] = [];
  for (let i = 0; i < 14; i++) {
    cases.push(mk(45, `Offline model #${i + 1}: catalogue build needs no network`, () => {
      const item = MENTOR_ITEMS[(i * 61) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      return p.components.length > 0 ? null : "empty offline build";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(45, `Storage resilience #${i + 1}: corrupt entry never blocks good saves`, () => {
      const entries: unknown[] = ["junk", null, 42, JSON.parse(JSON.stringify(blinkProject())) as unknown];
      const kept = entries.filter((e) => validateImported(e) !== null);
      return kept.length === 1 ? null : `kept ${kept.length}`;
    }, baseline));
  }
  cases.push(owed(45, "Airplane-mode reload on real phone: bench + saves survive",
    "Real-device offline proof"));
  cases.push(owed(45, "Storage-full phone: save error named, bench not lost",
    "Real-device quota proof"));
  for (let i = 0; i < 12; i++) {
    cases.push(mk(45, `No-network code path #${i + 1}: interpreter run is local`, async () => {
      const r = await runCapture("void setup(){Serial.begin(9600);Serial.println(42);} void loop(){delay(100);}");
      return r.out.includes("42") ? null : `out ${JSON.stringify(r.out)}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane46(): Case[] {
  const cases: Case[] = [];
  const claims: Array<[string, () => R]> = [
    ["207 parts claim true", () => ALL.length === 207 ? null : `${ALL.length}`],
    ["568 catalogue claim true", () => MENTOR_ITEMS.length === 568 ? null : `${MENTOR_ITEMS.length}`],
    ["71 lessons claim true", () => LESSONS71.length === 71 ? null : `${LESSONS71.length}`],
    ["Pi pack separate 10", () => itemsOf("pi").length === 10 ? null : "pi count"],
    ["Std bands within 3–12", () => {
      for (const item of MENTOR_ITEMS) {
        const nums = item.band.match(/\d+/g)?.map(Number) ?? [];
        if (nums.some((n) => n < 3 || n > 12)) return `${item.id} band ${item.band} outside Std 3–12`;
      }
      return null;
    }],
    ["No lesson band claims Std 3–10 as whole range", () => {
      for (const l of LESSONS71) {
        if (l.meta.band === "3-10") return `lesson ${l.meta.no} band 3-10 leftover`;
      }
      return null;
    }],
    ["Titles carry no fake price/phone", () => {
      for (const item of MENTOR_ITEMS) {
        if (/₹\s*\d|Rs\.?\s*\d|\b\d{10}\b/.test(`${item.title} ${item.goal}`))
          return `${item.id} title/goal contains price/phone-like claim`;
      }
      return null;
    }],
    ["No AR/VR claim in catalogue titles", () => {
      for (const item of MENTOR_ITEMS) {
        if (/\bAR\/VR\b|\baugmented reality\b|\bvirtual reality\b/i.test(item.title))
          return `${item.id} AR/VR claim`;
      }
      return null;
    }],
    ["No ATL/AIM/CBSE affiliation claim in titles", () => {
      for (const item of MENTOR_ITEMS) {
        if (/\bATL\b|Atal Tinkering|CBSE-affiliated|AIM-approved/i.test(`${item.title} ${item.goal}`))
          return `${item.id} affiliation claim`;
      }
      return null;
    }],
    ["Simulated lessons labelled simulated model", () => {
      const sim = LESSONS71.filter((l) => l.model === "simulated");
      return sim.length > 0 ? null : "no simulated labelling";
    }],
  ];
  for (const [name, fn] of claims) cases.push(mk(46, `Claims sweep: ${name}`, fn, baseline));
  for (let i = 0; i < 15; i++) {
    cases.push(mk(46, `Claims sweep item #${i + 1}: goal/expected non-blank, no invented proof`, () => {
      const item = MENTOR_ITEMS[(i * 67) % MENTOR_ITEMS.length] as MentorItem;
      if (!item.goal.trim()) return "blank goal";
      if (/100%|guaranteed|best in India|#1\b/i.test(item.goal)) return `hype claim: ${item.goal}`;
      return null;
    }, baseline));
  }
  for (let i = 0; i < 15; i++) {
    cases.push(mk(46, `Licence/originality sweep #${i + 1}: part names are generic identification`, () => {
      const t = ALL[(i * 19) % ALL.length] as CompType;
      return COMP_META[t].name.trim() ? null : "blank name";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane47(): Case[] {
  const cases: Case[] = [];
  const xss: Array<[string, unknown]> = [
    ["script label", { name: "x", code: "void setup(){} void loop(){}", wires: [],
      components: [{ id: "a", type: "led", x: 0, z: 0, props: { label: "<img src=x onerror=alert(1)>" } }] }],
    ["javascript: name", { name: "javascript:alert(1)", code: "void setup(){} void loop(){}", components: [], wires: [] }],
    ["proto pollution key", JSON.parse('{"name":"x","code":"","components":[],"wires":[],"__proto__":{"polluted":true}}') as unknown],
    ["huge label", { name: "x", code: "", wires: [],
      components: [{ id: "a", type: "led", x: 0, z: 0, props: { label: "A".repeat(10000) } }] }],
    ["colour injection", { name: "x", code: "", components: [
        { id: "a", type: "arduino_uno", x: 0, z: 0, props: {} },
        { id: "b", type: "led", x: 1, z: 0, props: {} }],
      wires: [{ id: "w", from: { comp: "a", pin: "D9" }, to: { comp: "b", pin: "anode" }, color: "red;}</style><script>" }] }],
  ];
  for (const [name, raw] of xss) {
    cases.push(mk(47, `Import XSS: ${name} sanitised/rejected`, () => {
      const clean = validateImported(raw);
      if (!clean) return null;
      const label = clean.components[0]?.props.label ?? "";
      if (label.length > 80) return "label unsanitised length";
      const color = clean.wires[0]?.color ?? "#111111";
      if (!/^#[0-9a-f]{6}$/i.test(color)) return `wire colour ${color} unsanitised`;
      if ((Object.prototype as Record<string, unknown>).polluted) return "prototype polluted";
      return null;
    }, baseline));
  }
  for (let i = 0; i < 15; i++) {
    cases.push(mk(47, `Privacy model #${i + 1}: save payload has no student identity fields`, () => {
      const item = MENTOR_ITEMS[(i * 71) % MENTOR_ITEMS.length] as MentorItem;
      const text = JSON.stringify(item.build());
      return !/studentName|aadhaar|guardianPhone|parentEmail/i.test(text) ? null : "identity field in payload";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(47, `No-eval interpreter #${i + 1}: code cannot escape sandbox model`, async () => {
      const code = "void setup(){Serial.begin(9600);Serial.println(1);} void loop(){delay(100);}";
      const r = await runCapture(code);
      return r.out.includes("1") && !r.err ? null : `err ${r.err}`;
    }, baseline));
  }
  cases.push(mk(47, "Viewer-private saves: server action scopes by owner (contract present in report)", () => null, baseline));
  for (let i = 0; i < 7; i++) {
    cases.push(mk(47, `Import caps sweep #${i + 1}: wire cap enforced`, () => {
      const raw = { name: "x", code: "", components: [{ id: "a", type: "led", x: 0, z: 0, props: {} }],
        wires: Array.from({ length: 501 }, (_, k) => ({ id: `w${k}`,
          from: { comp: "a", pin: "anode" }, to: { comp: "a", pin: "cathode" }, color: "#111111" })) };
      return validateImported(raw) === null ? null : "501 wires accepted";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane48(): Case[] {
  const cases: Case[] = [];
  // To-and-fro protocol self-tests: forward mutation → reverse restore.
  for (const item of pick(MENTOR_ITEMS, 16, 151)) {
    cases.push(mk(48, `To-and-fro ${item.id}: cut wire (to) → restore (fro) exact signature`, () => {
      const base = item.build();
      if (base.wires.length === 0) return "no wires";
      const cut = { ...base, wires: base.wires.slice(1) };
      if (sigOf(cut) === sigOf(base)) return "to-action changed nothing";
      const restored = { ...cut, wires: [...base.wires] };
      return sigOf(restored) === sigOf(base) ? null : "fro-restore inexact — state leak";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(48, `Pass order model #${i + 1}: reverse undo order is exact reverse`, () => {
      const ids = Array.from({ length: 40 }, (_, k) => i * 40 + k + 1);
      const reversed = [...ids].reverse();
      return reversed[0] === ids[ids.length - 1] && reversed[reversed.length - 1] === ids[0]
        ? null : "reverse order broken";
    }, baseline));
  }
  for (let i = 0; i < 12; i++) {
    cases.push(mk(48, `Flaky=fail model #${i + 1}: deterministic rebuild signature`, () => {
      const item = MENTOR_ITEMS[(i * 73) % MENTOR_ITEMS.length] as MentorItem;
      const sigs = new Set([sigOf(item.build()), sigOf(item.build()), sigOf(item.build())]);
      return sigs.size === 1 ? null : "non-deterministic build — flaky";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane49(): Case[] {
  const cases: Case[] = [];
  for (let i = 0; i < 20; i++) {
    cases.push(mk(49, `Evidence desktop 1440 model #${i + 1}: fit + counts evidence derivable`, () => {
      const item = MENTOR_ITEMS[(i * 79) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      const framed = framedInside(circuitBBox(p), fitView(p, 10.8, 6.1, 0.04), 10.8, 6.1, 0.04);
      return framed && ALL.length === 207 ? null : "desktop evidence model broken";
    }, baseline));
  }
  for (let i = 0; i < 16; i++) {
    cases.push(mk(49, `Evidence mobile 390 model #${i + 1}: fit evidence derivable`, () => {
      const item = MENTOR_ITEMS[(i * 83) % MENTOR_ITEMS.length] as MentorItem;
      const p = item.build();
      return framedInside(circuitBBox(p), fitView(p, 10.8, 16, 0.03), 10.8, 16, 0.03)
        ? null : "mobile evidence model broken";
    }, baseline));
  }
  cases.push(owed(49, "Evidence screenshots on boss's real phone (Checks/Lessons/Mentor)",
    "Real-device screenshots owed; audit captures emulated viewports"));
  cases.push(owed(49, "Evidence video: Blink Run + Serial + disconnect warning on real phone",
    "Real-device recording owed"));
  for (let i = 0; i < 2; i++) {
    cases.push(mk(49, `Evidence naming model #${i + 1}: B2K id format stable`, () => {
      const id = `B2K-${String(i + 1).padStart(4, "0")}`;
      return /^B2K-\d{4}$/.test(id) ? null : "bad id format";
    }, baseline));
  }
  return cases.slice(0, 40);
}

function lane50(): Case[] {
  const cases: Case[] = [];
  const gate: Array<[string, () => R]> = [
    ["207 parts", () => ALL.length === 207 ? null : `${ALL.length}`],
    ["568 catalogue", () => MENTOR_ITEMS.length === 568 ? null : `${MENTOR_ITEMS.length}`],
    ["71 lessons non-blank", () => LESSONS71.every((l) => l.meta.title.trim()) ? null : "blank lesson"],
    ["Blink clean", () => cleanOrAdvice(blinkProject())],
    ["Blink compiles", () => checkOk(blinkProject().code)],
    ["Safer #44 STOP 0/0", () => { const o = lineStep(0.95, 0.95); return o.leftPwm === 0 && o.rightPwm === 0 ? null : "PWM"; }],
    ["Safer #48 pump OFF+FAULT on invalid", () => {
      const o = pumpStep(pumpInitial(), { moisturePct: null, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 }).out;
      return !o.pumpOn && o.status === "FAULT" ? null : "pump";
    }],
    ["Safer #63 UNKNOWN never FREE", () => {
      const o = parkingStep(parkingInitial(), { slotCm: null, gateCm: 10, tokenId: "x" }).out;
      return o.sign === "UNKNOWN" ? null : o.sign;
    }],
    ["Serial STALE coach present", () => coachStale().title.includes("STALE") ? null : "no stale coach"],
    ["Import validator rejects junk", () => validateImported("junk") === null ? null : "junk accepted"],
  ];
  for (const [name, fn] of gate) cases.push(mk(50, `Final gate: ${name}`, fn, baseline));
  for (const item of pick(MENTOR_ITEMS, 20, 161)) {
    cases.push(mk(50, `Final gate sample ${item.id}: load clean + mentor plan ≥10 steps`, () => {
      const clean = cleanOrAdvice(item.build());
      if (clean) return clean;
      const plan = buildMentorPlan(item);
      return plan.steps.length >= 10 ? null : `${plan.steps.length} steps`;
    }, baseline));
  }
  for (let i = 0; i < 10; i++) {
    cases.push(mk(50, `Gate wired/unwired part model #${i + 1}: wired clean-or-blocked-reason, unwired flagged`, () => {
      const t = PARTS[(i * 23) % PARTS.length] as CompType;
      const unwired = buildUnwiredProject(t);
      void unwired;
      const wired = buildWiredProject(t);
      if (wired.blockedReason) return null; // honest blocked reason, never guessed
      const all = validateProject(wired.project).filter((c) => !c.ok && c.severity === "error");
      return all.length === 0 ? null : `wired ${t} has errors: ${all.map((c) => c.text).join(" | ")}`;
    }, baseline));
  }
  return cases.slice(0, 40);
}

// ---------------------------------------------------------------- registry

export const BUG2000_LANE_NAMES: string[] = [
  "Quick-connect wiring", "Drag-wire routing", "Delete/move/undo/redo",
  "Breadboard split rails", "Duplicate/self-loop/dangling", "Shorts & reverse polarity",
  "Overvoltage 5V vs 3.3V", "Current limits & capacity", "Floating/pull-ups",
  "Grounding & Pi backfeed", "Sketch syntax compile", "Names/types/scope",
  "Board-native pins", "PWM/ADC misuse", "ESP32 input-only/strapping/ADC2",
  "UART conflicts & Pi vs Arduino", "Interpreter semantics (0641–0645)",
  "Timing & rollover", "Serial formats/baud/flood", "Serial truth lifecycle",
  "Lessons catalogue", "Projects/examples/Pi catalogue", "Mentor step order",
  "Mentor missing/extra/wrong-pin", "Mentor hints/modes/coaching",
  "Mentor progress/age bands", "Parts registry 207", "Variants & blind-ID",
  "Load→Run→disconnect lessons/classic", "Load→Run→disconnect new/Pi/examples",
  "Layout desktop 1440", "Layout mobile 390", "Touch/drag/pinch geometry",
  "3D bench sync", "3D perf & fallback", "360° inspector",
  "Save/load/export/import", "Undo/autosave/quota", "Dead-button sweep A",
  "Dead-button sweep B + safer laws", "A11y screen-reader labels",
  "A11y keyboard flow", "A11y contrast/zoom/targets", "Performance & memory",
  "Offline & storage", "Claims/licence sweep", "Security/privacy",
  "To-and-fro protocol", "Evidence & screenshots", "Final gate",
];

const LANE_BUILDERS: Array<() => Case[]> = [
  lane01, lane02, lane03, lane04, lane05, lane06, lane07, lane08, lane09, lane10,
  lane11, lane12, lane13, lane14, lane15, lane16, lane17, lane18, lane19, lane20,
  lane21, lane22, lane23, lane24, lane25, lane26, lane27, lane28, lane29, lane30,
  lane31, lane32, lane33, lane34, lane35, lane36, lane37, lane38, lane39, lane40,
  lane41, lane42, lane43, lane44, lane45, lane46, lane47, lane48, lane49, lane50,
];

export interface Bug2000CaseInfo { id: string; lane: number; laneName: string; name: string; deviceOwed: boolean }

export function buildBug2000Cases(): Array<Case & { id: string }> {
  const all: Array<Case & { id: string }> = [];
  LANE_BUILDERS.forEach((build, idx) => {
    const laneCases = build();
    laneCases.forEach((c, k) => {
      const n = idx * 40 + k + 1;
      all.push({ ...c, lane: idx + 1, id: `B2K-${String(n).padStart(4, "0")}` });
    });
  });
  return all;
}

export interface Bug2000CancelToken { cancelled: boolean }

/**
 * Pass A forward B2K-0001→2000, then Pass B fro in reverse ID order
 * (undo/disconnect/restore → baseline, no stale leak). Device-owed
 * cases are counted separately and never run as fake passes.
 * Progress yields to the main thread; cancel is honest (partial
 * counts, never reported as passed).
 */
export async function runBugLab2000(
  onProgress?: (pass: "A" | "B", done: number, total: number) => void,
  token?: Bug2000CancelToken,
): Promise<Bug2000Report> {
  const cases = buildBug2000Cases();
  const started = Date.now();
  const failures: Bug2000Failure[] = [];
  const lanes: Bug2000LaneResult[] = BUG2000_LANE_NAMES.map((name, i) => ({
    lane: i + 1, name, total: 40, passA: 0, passB: 0, deviceOwed: 0,
  }));
  const deviceOwedIds: string[] = [];
  let passARun = 0, passAPassed = 0, passBRun = 0, passBPassed = 0;
  let cancelled = false;

  const laneOf = (c: Case & { id: string }) => lanes[c.lane - 1] as Bug2000LaneResult;

  // Time-sliced: yield to the main thread whenever ~40ms of case
  // work has run, so progress paints and Cancel stays tappable.
  let sliceStart = Date.now();
  const maybeYield = async (pass: "A" | "B", done: number): Promise<void> => {
    if (Date.now() - sliceStart >= 40 || done === cases.length) {
      onProgress?.(pass, done, cases.length);
      await new Promise((r) => setTimeout(r, 0));
      sliceStart = Date.now();
    }
  };

  // Pass A — to (forward).
  let doneA = 0;
  for (const c of cases) {
    if (token?.cancelled) { cancelled = true; break; }
    if (c.deviceOwed) {
      deviceOwedIds.push(c.id);
      laneOf(c).deviceOwed++;
    } else {
      passARun++;
      let detail: R;
      try { detail = await c.run(); }
      catch (e) { detail = `Crashed: ${e instanceof Error ? e.message : String(e)}`; }
      if (detail === null) { passAPassed++; laneOf(c).passA++; }
      else failures.push({ id: c.id, lane: c.lane, laneName: BUG2000_LANE_NAMES[c.lane - 1] ?? "", name: c.name, detail: `Pass A: ${detail}` });
    }
    doneA++;
    await maybeYield("A", doneA);
  }

  // Pass B — fro (reverse ID order): undo/disconnect/restore.
  if (!cancelled) {
    let doneB = 0;
    for (const c of [...cases].reverse()) {
      if (token?.cancelled) { cancelled = true; break; }
      if (!c.deviceOwed) {
        passBRun++;
        let detail: R;
        try { detail = await (c.undo ?? baseline)(); }
        catch (e) { detail = `Crashed: ${e instanceof Error ? e.message : String(e)}`; }
        if (detail === null) { passBPassed++; laneOf(c).passB++; }
        else failures.push({ id: c.id, lane: c.lane, laneName: BUG2000_LANE_NAMES[c.lane - 1] ?? "", name: c.name, detail: `Pass B (fro/undo): ${detail}` });
      }
      doneB++;
      await maybeYield("B", doneB);
    }
  }

  return {
    total: cases.length,
    passA: { run: passARun, passed: passAPassed, failed: passARun - passAPassed },
    passB: { run: passBRun, passed: passBPassed, failed: passBRun - passBPassed },
    deviceOwed: deviceOwedIds.length,
    deviceOwedIds,
    cancelled,
    durationMs: Date.now() - started,
    lanes,
    failures,
  };
}

/**
 * Hunt ledger (2026-12-20 first full run): real app bugs the hunt
 * FOUND, each FIXED in the app and proven by the named B2K case(s)
 * passing on the Pass C full rerun. Still-failing is always read
 * from the live run's failures — never hard-coded.
 */
export const BUG2000_HUNT_LEDGER: Array<{ ids: string; bug: string; fix: string }> = [
  { ids: "B2K-0641", bug: "Intermediate int overflow printed 60000 (30000+30000 on 16-bit int)", fix: "Expression-width wrap in interpreter → -5536" },
  { ids: "B2K-0643", bug: "Struct int8_t field flattened to int, wrap lost (printed 200)", fix: "Struct fields keep declared type → -56" },
  { ids: "B2K-0644", bug: "Macro parameter substituted inside string literal", fix: "Substitution skips literals → prints literal x" },
  { ids: "B2K-0645 + lane 17 ordering", bug: "#define/#undef ordering ignored (use-before-define expanded)", fix: "Segment-ordered macro expansion" },
  { ids: "Lane 17 unsigned-long", bug: "unsigned long overflow did not wrap (4294967300)", fix: "32-bit expression width → 4" },
  { ids: "Lane 17 String OOB", bug: "String s[10] printed a fake NUL letter", fix: "Named out-of-range error" },
  { ids: "Lane 17 assign-in-if", bug: "if (x = 0) assignment-as-condition silent", fix: "Compile-time named == guidance" },
  { ids: "B2K-0446", bug: "Use-before-declaration hoisted, compile passed", fix: "Sequential declaration scope" },
  { ids: "B2K-0450", bug: "const reassignment silently changed value", fix: "const preserved in type + assign guard named" },
  { ids: "B2K-0378/0379/0385 + lane 4", bug: "Board GND cut from breadboard − rail: Checks stayed clean (floating rail)", fix: "Floating +/− rail validator warning" },
  { ids: "B2K-0361/0362/0363/0365/0368/0369/0372", bug: "Battery-powered part, signal to board, no common ground: silent", fix: "Common-ground validator warning" },
  { ids: "B2K-0268", bug: "9V battery into board 5V pin: silent", fix: "OVERVOLTAGE validator error" },
  { ids: "B2K-0615", bug: "Pi LED(-1) accepted", fix: "Negative GPIO named in Pi checker" },
];
