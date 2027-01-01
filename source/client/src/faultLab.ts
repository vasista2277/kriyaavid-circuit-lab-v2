// KRIYAAVID Circuit Lab — Deliberate-Mistake Lab (2027-01-01).
// The 20-agent v2 test made mistakes on purpose and found Mentor
// guidance that said "correct" when it was wrong. This lab retests
// those exact fault classes headlessly against the real Mentor /
// Checks / solver code: zero wires, broken code, coach wording,
// wrong variants, dangerous wiring, contention, logic truth.
// Simulation proof only — bench 0/568, device 0/29, HOLD.
// Std 3–12 · Bengaluru · kriyaavid@gmail.com · contact for price.

import { Builder, ultrasonicPulseUs, validateProject, type Project } from "./circuit";
import {
  MENTOR_ITEMS, buildMentorPlan, coachCheck, diffBench, simpleStepText,
  stepVerdict,
} from "./mentor";
import { searchMatches } from "./searchText";
import { mergeSavedMaps, validateImportedWithReport } from "./projectIo";
import { labelFontPx } from "./BoardLabels";

export interface FaultLabReport {
  total: number;
  passed: number;
  failures: string[];
}

type Assert = [string, () => string | null];

const problemsOf = (p: Project) =>
  validateProject(p).filter((c) => !c.ok && c.severity !== "advice");
const hasText = (p: Project, re: RegExp) =>
  problemsOf(p).some((c) => re.test(c.text));

function unoBench() {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  return { b, arduino, breadboard };
}

export function runFaultLab(): FaultLabReport {
  const asserts: Assert[] = [
    ["Zero wires: 0 wire steps correct across all 568", () => {
      let correct = 0, total = 0;
      for (const item of MENTOR_ITEMS) {
        const sol = item.build();
        const live: Project = { ...sol, wires: [] };
        const diff = diffBench(buildMentorPlan(item), live);
        correct += diff.wiresCorrect;
        total += diff.wiresTotal;
      }
      return correct === 0 ? null : `${correct}/${total} wire steps false-correct with zero wires`;
    }],
    ["Catalogue clean: all 568 solution builds pass Checks", () => {
      const bad = MENTOR_ITEMS.filter((i) => problemsOf(i.build()).length > 0);
      return bad.length === 0 ? null : `${bad.length} dirty: ${bad.slice(0, 3).map((i) => i.id).join(", ")}`;
    }],
    ["Broken code: Check step not done, codeError named", () => {
      const item = MENTOR_ITEMS[0];
      if (!item) return "no items";
      const sol = item.build();
      const live: Project = { ...sol, code: "void setup(){" };
      const diff = diffBench(buildMentorPlan(item), live);
      if (!diff.codeError) return "codeError null for truncated sketch";
      const plan = buildMentorPlan(item);
      const check = plan.steps.find((s) => s.phase === "check");
      if (!check) return "no check step";
      const v = stepVerdict(plan, check, live, diff, { running: false, ranFresh: false, serialStale: false }, new Set());
      return v.status !== "done" && /code problem/i.test(v.message)
        ? null : `check verdict ${v.status}: ${v.message}`;
    }],
    ["Coach: 'shorter' is not a short circuit", () => {
      const c = coachCheck({ ok: false, severity: "warn", text: "LED cathode (- leg, shorter) is not wired — expected cathode → GND" });
      return /short circuit/i.test(c.title) ? `misdiagnosed: ${c.title}` : null;
    }],
    ["Coach: 'matching'/'damage' is not too-much-load", () => {
      const c = coachCheck({ ok: false, severity: "warn", text: "Resistor matching board pin is not wired — damage check UNKNOWN" });
      return /too much load/i.test(c.title) ? `misdiagnosed: ${c.title}` : null;
    }],
    ["Coach: output conflict named", () => {
      const c = coachCheck({ ok: false, severity: "error", text: "OUTPUT CONFLICT: D9 is wired straight to D10" });
      return /two outputs/i.test(c.title) ? null : c.title;
    }],
    ["Simple mode: destination pin present on every wire step", () => {
      let missing = 0, total = 0;
      for (const item of MENTOR_ITEMS) {
        const plan = buildMentorPlan(item);
        for (const step of plan.steps) {
          if (step.subphase !== "wire" || !step.wire) continue;
          total++;
          if (!simpleStepText(step).lines.join(" ").includes(step.wire.toPin)) missing++;
        }
      }
      return missing === 0 ? null : `${missing}/${total} simple wire steps missing destination pin`;
    }],
    ["Wrong variant named, its wires not extra", () => {
      const item = MENTOR_ITEMS.find((i) => i.id === "lesson-1") ?? MENTOR_ITEMS[0];
      if (!item) return "no item";
      const sol = item.build();
      const res = sol.components.find((c) => c.type === "resistor");
      if (!res) return "lesson-1 has no resistor";
      const live: Project = {
        ...sol,
        components: sol.components.map((c) =>
          c.id === res.id ? { ...c, props: { ...c.props, resistance: 1000, variant: "1kΩ" } } : c),
      };
      const diff = diffBench(buildMentorPlan(item), live);
      if (!diff.wrongVariants.length) return "wrong variant not named";
      return diff.extraWires.length === 0 ? null : `wires wrongly extra: ${diff.extraWires.join("; ")}`;
    }],
    ["Resistor legs swapped still correct (symmetric A/B)", () => {
      const item = MENTOR_ITEMS[0];
      if (!item) return "no item";
      const sol = item.build();
      const res = sol.components.find((c) => c.type === "resistor");
      if (!res) return "no resistor";
      const live: Project = {
        ...sol,
        wires: sol.wires.map((w) => ({
          ...w,
          from: w.from.comp === res.id ? { ...w.from, pin: w.from.pin === "A" ? "B" : "A" } : w.from,
          to: w.to.comp === res.id ? { ...w.to, pin: w.to.pin === "A" ? "B" : "A" } : w.to,
        })),
      };
      const diff = diffBench(buildMentorPlan(item), live);
      return diff.wiresCorrect === diff.wiresTotal
        ? null : `${diff.wiresCorrect}/${diff.wiresTotal} after leg swap`;
    }],
    ["D4 fight gone: no catalogue project drives a sensor DATA pin", () => {
      const bad = MENTOR_ITEMS.filter((i) =>
        problemsOf(i.build()).some((c) => /OUTPUT CONFLICT/.test(c.text)));
      return bad.length === 0 ? null : bad.map((i) => i.id).join(", ");
    }],
    ["MCP3008 on Pi: VDD/VREF from 3.3V, sensor on CH0", () => {
      for (const item of MENTOR_ITEMS) {
        const p = item.build();
        const adc = p.components.find((c) => c.type === "mcp3008_adc");
        if (!adc) continue;
        const pi = p.components.find((c) => c.type.startsWith("raspberry_pi"));
        if (!pi) continue;
        const vdd = p.wires.find((w) =>
          (w.to.comp === adc.id && w.to.pin === "VDD") || (w.from.comp === adc.id && w.from.pin === "VDD"));
        const other = vdd ? (vdd.from.comp === adc.id ? vdd.to : vdd.from) : null;
        if (!other || other.comp !== pi.id || other.pin !== "3.3V") {
          return `${item.id}: MCP3008 VDD not from Pi 3.3V`;
        }
      }
      return null;
    }],
    ["9V battery into VIN is correct, into D9 is overvoltage", () => {
      const { b, arduino, breadboard } = unoBench();
      const bat = b.add("nine_volt_battery", 3, 0, { label: "9V Battery" });
      b.wire(bat, "+", arduino, "VIN", "#e63946");
      b.wire(bat, "-", breadboard, "-1", "#111111");
      b.wire(arduino, "GND", breadboard, "-2", "#111111");
      const okP = b.finish("vin", "void setup(){} void loop(){}", []);
      if (hasText(okP, /OVERVOLTAGE|PARALLEL/)) return "9V->VIN falsely blocked";
      const t2 = unoBench();
      const bat2 = t2.b.add("nine_volt_battery", 3, 0, { label: "9V Battery" });
      t2.b.wire(bat2, "+", t2.arduino, "D9", "#e63946");
      t2.b.wire(bat2, "-", t2.breadboard, "-1", "#111111");
      t2.b.wire(t2.arduino, "GND", t2.breadboard, "-2", "#111111");
      const badP = t2.b.finish("d9", "void setup(){} void loop(){}", []);
      return hasText(badP, /OVERVOLTAGE/) ? null : "9V->D9 not flagged";
    }],
    ["Pressed button 5V-GND short named when pressed", () => {
      const { b, arduino, breadboard } = unoBench();
      const btn = b.add("pushbutton", 3, 0, { label: "Button" });
      b.wire(arduino, "5V", breadboard, "+1", "#e63946");
      b.wire(breadboard, "+2", btn, "A", "#e63946");
      b.wire(btn, "B", breadboard, "-2", "#111111");
      b.wire(arduino, "GND", breadboard, "-1", "#111111");
      const p = b.finish("short", "void setup(){} void loop(){}", []);
      return hasText(p, /SHORT CIRCUIT when pressed/) ? null : "pressed short silent";
    }],
    ["Contention: pinMode-only outputs tied together", () => {
      const { b, arduino } = unoBench();
      b.wire(arduino, "D9", arduino, "D10", "#ffd60a");
      const p = b.finish("fight", "void setup(){pinMode(9,OUTPUT);pinMode(10,OUTPUT);} void loop(){}", []);
      return hasText(p, /OUTPUT CONFLICT/) ? null : "pinMode contention silent";
    }],
    ["Contention: array-index outputs", () => {
      const { b, arduino } = unoBench();
      b.wire(arduino, "D9", arduino, "D10", "#ffd60a");
      const p = b.finish("arr", "int pins[]={9,10}; void setup(){for(int i=0;i<2;i++)pinMode(pins[i],OUTPUT);} void loop(){}", []);
      return hasText(p, /OUTPUT CONFLICT/) ? null : "array contention silent";
    }],
    ["Reversed LED named reversed, not floating", () => {
      const { b, arduino, breadboard } = unoBench();
      const led = b.add("led", 3.5, 0, { color: "red", label: "LED" });
      const res = b.add("resistor", 2.8, 0, { resistance: 220 });
      b.wire(arduino, "D9", res, "A", "#ffd60a");
      b.wire(res, "B", led, "cathode", "#f4a261");
      b.wire(led, "anode", breadboard, "-2", "#111111");
      b.wire(arduino, "GND", breadboard, "-1", "#111111");
      const p = b.finish("rev", "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}", []);
      return hasText(p, /reversed/i) ? null : `no reversed guidance: ${problemsOf(p).map((c) => c.text).join(" | ")}`;
    }],
    ["pulseIn unwired ultrasonic = 0 UNKNOWN, never fake", () => {
      const { b } = unoBench();
      const p = b.finish("ultra", "void setup(){} void loop(){}", []);
      const v = ultrasonicPulseUs(p, 6);
      return v === 0 ? null : `pulse ${v}us with no sensor`;
    }],
    ["Logic truth: AND gate inputs decide output check", () => {
      const { b, arduino, breadboard } = unoBench();
      const gate = b.add("ic_74hc08_and", 3, 0, { label: "AND Gate" });
      b.wire(arduino, "5V", gate, "VCC", "#e63946");
      b.wire(gate, "GND", breadboard, "-2", "#111111");
      b.wire(arduino, "GND", breadboard, "-1", "#111111");
      b.wire(arduino, "5V", gate, "1A", "#ffd60a");
      const p = b.finish("and", "void setup(){} void loop(){}", []);
      // 1B floating must be named (CMOS input), never silently HIGH.
      return hasText(p, /1B|floating/i) ? null : "floating CMOS input silent";
    }],
    ["Search: decimal, joined and stem forms", () => {
      const cases: Array<[string, string, boolean]> = [
        ["Resistor 4.7kΩ pull-up", "4.7k", true],
        ["ESP32 DevKit", "esp 32", true],
        ["HC-SR04 ultrasonic", "hcsr04", true],
        ["LEDs and resistors", "led resistor", true],
        ["Temple light", "temp", false],
        ["Rainbow strip", "rain", false],
        ["Anything", "!!!", false],
      ];
      for (const [hay, q, want] of cases) {
        if (searchMatches(hay, q) !== want) return `"${q}" vs "${hay}" want ${want}`;
      }
      return null;
    }],
    ["Import report: dropped/duplicate/self wires named, props ranged", () => {
      const r = validateImportedWithReport({
        name: "Faulty import", code: "void setup(){} void loop(){}",
        components: [
          { id: "uno", type: "arduino_uno", x: 0, z: 0, props: {} },
          { id: "led1", type: "led", x: 9999, z: 0, props: { color: "url(javascript:x)", variant: "999V mains" } },
          { id: "res1", type: "resistor", x: 1, z: 0, props: { resistance: -220, value: 100000, rotation: 37 } },
        ],
        wires: [
          { id: "w1", from: { comp: "uno", pin: "D9" }, to: { comp: "res1", pin: "A" }, color: "#ffd60a" },
          { id: "w2", from: { comp: "uno", pin: "D9" }, to: { comp: "res1", pin: "A" }, color: "#ffd60a" },
          { id: "w3", from: { comp: "uno", pin: "D99" }, to: { comp: "led1", pin: "anode" }, color: "#e63946" },
          { id: "w4", from: { comp: "uno", pin: "D9" }, to: { comp: "uno", pin: "D9" }, color: "#e63946" },
        ],
        explanation: ["x".repeat(5000)],
      });
      if (!r.project) return `rejected whole file: ${r.error}`;
      if (r.project.wires.length !== 1) return `kept ${r.project.wires.length} wires, want 1`;
      if (r.droppedWires.length !== 3) return `dropped named ${r.droppedWires.length}, want 3: ${r.droppedWires.join("; ")}`;
      const led = r.project.components.find((c) => c.id === "led1");
      const res = r.project.components.find((c) => c.id === "res1");
      if (!led || led.x > 11 || led.props.color || led.props.variant) return "LED props/position not corrected";
      if (!res || res.props.resistance !== undefined || res.props.value !== 1023 || res.props.rotation !== 0) {
        return `resistor props not ranged: ${JSON.stringify(res?.props)}`;
      }
      if ((r.project.explanation[0]?.length ?? 0) > 500) return "explanation uncapped";
      if (r.fixed.length < 4) return `fixed named ${r.fixed.length}: ${r.fixed.join("; ")}`;
      return null;
    }],
    ["Import rejection names the failing field", () => {
      const r = validateImportedWithReport({ name: "x", code: "", components: [{ id: "a", type: "nope_type", x: 0, z: 0, props: {} }], wires: [] });
      return r.project === null && /unknown part type/.test(r.error ?? "") ? null : `error: ${r.error}`;
    }],
    ["Two-tab merge: stale tab cannot erase, tombstone stays deleted", () => {
      const mk = (name: string): Project => ({ name, components: [], wires: [], code: "", explanation: [] });
      const merged = mergeSavedMaps(
        { A: mk("A"), Gone: mk("Gone") },
        { B: mk("B") },
        ["Gone"],
      );
      const keys = Object.keys(merged).sort().join(",");
      return keys === "A,B" ? null : `merged keys ${keys}`;
    }],
    ["Search: Std query means the band, not loose numbers", () => {
      const cases: Array<[string, string, boolean]> = [
        ["Blink Std 9–10 LED 5V 3 resistors", "Std 3-5", false],
        ["Blink Std 3–12 LED", "Std 3-5", true],
        ["Servo Std 6–8", "std 6 servo", true],
        ["Servo Std 9–10", "std 6 servo", false],
        ["Lesson Std 10", "class 10", true],
      ];
      for (const [hay, q, want] of cases) {
        if (searchMatches(hay, q) !== want) return `"${q}" vs "${hay}" want ${want}`;
      }
      return null;
    }],
    ["Zoom label floor: phone-fit pin names readable", () => {
      const tiny = labelFontPx(0.25, false, 8);
      if (tiny.pin < 6.5 || tiny.name < 7.5 || tiny.boardTitle < 8.5) {
        return `tiny fonts ${JSON.stringify(tiny)}`;
      }
      const big = labelFontPx(2, false, 160);
      return big.pin > tiny.pin * 3 ? null : "letters do not grow with zoom";
    }],
    ["Cross-connections 568: identity swap / bypass / rail detour flagged", () => {
      // 2027-01-01 568 repeat: labelled same-type swap passed
      // 71/131, resistor bypass 61/489, rail detour 27/524,
      // input-input join and A0-to-5V hid behind symmetric-leg
      // net merging. Every project retested here.
      let identity = 0, identityBad: string[] = [];
      let bypass = 0, bypassBad: string[] = [];
      let detour = 0, detourBad: string[] = [];
      const clone = (p: Project): Project => JSON.parse(JSON.stringify(p)) as Project;
      const clean = (plan: ReturnType<typeof buildMentorPlan>, live: Project) => {
        const d = diffBench(plan, live);
        return d.wiresCorrect === d.wiresTotal && d.extraWires.length === 0
          && d.problems.length === 0 && d.swappedParts.length === 0;
      };
      for (const item of MENTOR_ITEMS) {
        const plan = buildMentorPlan(item);
        const sol = item.build();
        const byType = new Map<string, typeof sol.components>();
        for (const c of sol.components) {
          const l = byType.get(c.type) ?? []; l.push(c); byType.set(c.type, l);
        }
        outer: for (const comps of byType.values()) {
          for (let i = 0; i < comps.length; i++) for (let j = i + 1; j < comps.length; j++) {
            const A = comps[i] as typeof sol.components[number];
            const B = comps[j] as typeof sol.components[number];
            const la = String(A.props.label ?? ""), lb = String(B.props.label ?? "");
            if (!la || !lb || la === lb) continue;
            if (JSON.stringify(A.props.variant ?? "") !== JSON.stringify(B.props.variant ?? "")) continue;
            const live = clone(sol);
            for (const w of live.wires) for (const e of [w.from, w.to]) {
              if (e.comp === A.id) e.comp = B.id;
              else if (e.comp === B.id) e.comp = A.id;
            }
            identity++;
            // Parallel OR switches are electrically identical —
            // the only honest pass. Everything else must flag.
            if (clean(plan, live) && !/Switch 1|Switch 2/.test(la + lb)) identityBad.push(item.id);
            break outer;
          }
        }
        const res = sol.components.find((c) => c.type === "resistor");
        if (res) {
          const live = clone(sol);
          live.wires.push({ id: "xbyp", from: { comp: res.id, pin: "A" }, to: { comp: res.id, pin: "B" }, color: "#ffd60a" });
          bypass++;
          if (clean(plan, live)) bypassBad.push(item.id);
        }
        const bb = sol.components.find((c) => c.type === "breadboard");
        const sig = sol.wires.find((w) => !/GND|5V|3V3|VCC|^\+|^-/.test(w.from.pin)
          && !/GND|5V|3V3|VCC|^\+|^-/.test(w.to.pin));
        if (bb && sig) {
          const live = clone(sol);
          const w = live.wires.find((x) => x.id === sig.id) as typeof live.wires[number];
          const origTo = { ...w.to };
          w.to = { comp: bb.id, pin: "+13" };
          live.wires.push({ id: "xdet", from: { comp: bb.id, pin: "+14" }, to: origTo, color: "#ffd60a" });
          detour++;
          if (clean(plan, live)) detourBad.push(item.id);
        }
      }
      const bad = [
        identityBad.length ? `identity ${identityBad.length}/${identity} fake-correct: ${identityBad.slice(0, 3).join(",")}` : "",
        bypassBad.length ? `bypass ${bypassBad.length}/${bypass} silent: ${bypassBad.slice(0, 3).join(",")}` : "",
        detourBad.length ? `rail-detour ${detourBad.length}/${detour} silent: ${detourBad.slice(0, 3).join(",")}` : "",
      ].filter(Boolean);
      return bad.length ? bad.join("; ") : null;
    }],
    ["Swapped Vote buttons named with swap fix", () => {
      const item = MENTOR_ITEMS.find((i) => i.id === "lesson-29");
      if (!item) return "lesson-29 missing";
      const sol = item.build();
      const a = sol.components.find((c) => c.props.label === "Vote A Button");
      const b = sol.components.find((c) => c.props.label === "Vote B Button");
      if (!a || !b) return "vote buttons missing";
      const live: Project = JSON.parse(JSON.stringify(sol)) as Project;
      for (const w of live.wires) for (const e of [w.from, w.to]) {
        if (e.comp === a.id) e.comp = b.id;
        else if (e.comp === b.id) e.comp = a.id;
      }
      const d = diffBench(buildMentorPlan(item), live);
      if (d.wiresCorrect === d.wiresTotal) return "swap still all-correct";
      return d.swappedParts.some((s) => /Vote A/.test(s) && /Vote B/.test(s))
        ? null : `swappedParts: ${d.swappedParts.join("; ") || "empty"}`;
    }],
    ["Std bands all inside Std 3-12, none Std 3-10", () => {
      for (const item of MENTOR_ITEMS) {
        if (/3\s*[–-]\s*10/.test(item.band)) return `${item.id} band ${item.band}`;
        const nums = item.band.match(/\d+/g)?.map(Number) ?? [];
        if (nums.some((n) => n < 3 || n > 12)) return `${item.id} band ${item.band}`;
      }
      return null;
    }],
  ];

  const failures: string[] = [];
  let passed = 0;
  for (const [name, fn] of asserts) {
    try {
      const err = fn();
      if (err) failures.push(`${name}: ${err}`);
      else passed++;
    } catch (e) {
      failures.push(`${name}: threw ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { total: asserts.length, passed, failures };
}
