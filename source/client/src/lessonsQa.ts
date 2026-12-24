// KRIYAAVID Circuit Lab — Lessons-71 output-truth QA + No-Code-250 QA
// (2026-12-23). Real asserts, not a pass counter: every lesson is
// built, Checks-validated, code-checked and RUN through the real
// sketch interpreter under default / all-high / all-low / mixed
// inputs; polarity, impossible-state and hold-no-repeat spot asserts
// run the exact lessons the 2026-12-21 audit named. The 250 no-code
// circuits are validated and solved (no board, battery/solar source,
// interaction changes output) PLUS deliberate-mistake asserts for
// every one of the 250 (source disconnected = all OFF, reversed LED
// = dark, some reachable state = ON), NE555 astable asserts, Lesson
// 41 thin-lens optics asserts, and full 568 catalogue truth (unique
// titles, catalogue parts = bench parts, Checks clean, Mentor plan
// for every item). Simulation proof only — device/bench proof
// remains HOLD 0/29, bench proof 0/568.

import {
  BOARD_TYPES, COMP_META, analogReadValue, boardLayout, digitalReadValue,
  dhtReading, i2cSensorReading, keypadKeyReading, noCodeOutputs,
  pulseInValue, uartLinkReading, validateProject,
  type Comp, type CompType, type Project,
} from "./circuit";
import {
  applyVariantProps, exactPaletteVariant, exactPartName, exactPartSpec,
  numericVariantHelp, partMatchesExact, variantOf,
} from "./partCatalog";
import { PIN_MODE, checkSketch, runSketch } from "./simulator";
import { LESSONS71 } from "./lessons71";
import { CATALOGUE71 } from "./catalogue";
import { NOCODE250 } from "./nocode250";
import { MENTOR_ITEMS, buildMentorPlan, diffBench, stepVerdict } from "./mentor";
import { PROJECTS30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PROJECTS_MORE100 } from "./projectsMore100";
import { PI_PROJECTS } from "./piProjects";

export interface QaReport {
  durationMs: number;
  lessons: {
    total: number;
    checksClean: number;
    codeClean: number;
    defaultNormal: number;
    interactionWorks: number;
    oledFits: number;
    catalogueParity: number;
    noDuplicateCode: number;
    polarity: { passed: number; total: number };
    impossible: { passed: number; total: number };
    holdNoRepeat: { passed: number; total: number };
    statusCounts: Record<string, number>;
  };
  nocode: {
    total: number;
    uniqueTitles: number;
    noBoard: number;
    hasSource: number;
    checksClean: number;
    interactionChanges: number;
    mentorPlans: number;
    someStateOn: number;
    sourceRemovedOff: number;
    reversedLedOff: number;
    reversedLedTotal: number;
  };
  timer555: { passed: number; total: number };
  optics41: { passed: number; total: number };
  exactParts: { passed: number; total: number; components: number; types: number };
  liveErrors: { passed: number; total: number };
  catalogue: {
    total: number;
    uniqueTitles: number;
    partsParity: number;
    partsParityTotal: number;
    checksClean: number;
    mentorPlans: number;
    duplicateCodeGroups: number;
  };
  failures: string[];
}

interface RunOut { serial: string; oled: string; err: string; pins: string }

const PRESSABLE = ["pushbutton", "switch", "toggle_switch", "arcade_button",
  "limit_switch", "microswitch", "tilt_switch", "reed_switch",
  "float_switch", "magnetic_door_sensor"];

async function run(base: Project, mutate?: (p: Project) => Set<string>, ms = 7000): Promise<RunOut> {
  const p: Project = JSON.parse(JSON.stringify(base)) as Project;
  const pressed = mutate ? mutate(p) : new Set<string>();
  let serial = "", oled = "", err = "", vms = 0, running = true;
  const pinModes = new Map<number, number>();
  const pinValues: Record<string, number> = {};
  try {
    await runSketch(p.code, {
      pinMode: (pin, m) => pinModes.set(pin, m),
      digitalWrite: (pin, v) => { pinValues[`D${pin}`] = v ? 255 : 0; },
      analogWrite: (pin, v) => { pinValues[`D${pin}`] = v; },
      digitalRead: (pin) => digitalReadValue(p, pin >= 14 && pin <= 21 ? `A${pin - 14}` : `D${pin}`, pressed, pinModes.get(pin) === PIN_MODE.INPUT_PULLUP),
      analogRead: (pin) => {
        const raw = analogReadValue(p, pin >= 14 ? `A${pin - 14}` : `A${pin}`, pressed);
        const b = p.components.find((c) => BOARD_TYPES.has(c.type));
        const bits = b ? boardLayout(b.type)?.adcBits ?? 10 : 10;
        return bits === 12 ? Math.round((raw / 1023) * 4095) : raw;
      },
      adcBits: () => {
        const b = p.components.find((c) => BOARD_TYPES.has(c.type));
        return b ? boardLayout(b.type)?.adcBits ?? 10 : 10;
      },
      pulseIn: (pin) => pulseInValue(p, pin),
      dhtReading: (pin, k) => dhtReading(p, pin, k),
      i2cSensor: (t) => i2cSensorReading(p, t),
      uartLinkRaw: (rx, tx) => uartLinkReading(p, rx, tx),
      serial: (t, nl) => { serial += t + (nl ? "\n" : ""); },
      serialAvailable: () => 0, serialRead: () => -1, serialPeek: () => -1,
      oled: (t, nl) => { oled += t + (nl ? "\n" : ""); },
      oledClear: () => { oled += "\n[CLEAR]\n"; },
      tone: () => {}, noTone: () => {}, servoWrite: () => {},
      keypadKey: () => keypadKeyReading(p),
      delay: async (d) => { vms += d; if (vms > ms) running = false; },
      isRunning: () => running, nowMs: () => vms,
    });
  } catch (e) { err = e instanceof Error ? e.message : String(e); }
  return { serial, oled, err, pins: JSON.stringify(pinValues) };
}

const ALARM = /alarm|alert|warning|danger|fire|smoke found|crash|too close|too hot|soil dry|raining|motion!|woof|dispensing|watering this|sorting|sent via|tank full|hazard|intruder|leak|overflow|emergency|beam broken/i;
const ALARM_OK = /normal|ready|no |not |safe|press|slide|tap|hold|waiting|idle|off|clear|ok|quiet|happy|intact/i;

const normCode = (code: string) => code
  .replace(/\/\/.*$/gm, "").replace(/"[^"]*"/g, '""')
  .replace(/\b\d+(\.\d+)?\b/g, "N").replace(/\s+/g, " ").trim();

export async function runLessonsQa(
  onProgress?: (done: number, total: number) => void,
): Promise<QaReport> {
  const started = performance.now();
  const failures: string[] = [];
  const L = {
    total: LESSONS71.length, checksClean: 0, codeClean: 0,
    defaultNormal: 0, interactionWorks: 0, oledFits: 0,
    catalogueParity: 0, noDuplicateCode: 0,
    polarity: { passed: 0, total: 0 },
    impossible: { passed: 0, total: 0 },
    holdNoRepeat: { passed: 0, total: 0 },
    statusCounts: {} as Record<string, number>,
  };
  for (const m of CATALOGUE71) L.statusCounts[m.status] = (L.statusCounts[m.status] ?? 0) + 1;

  // (h) no identical normalized code between differently titled lessons
  const codeGroups = new Map<string, number[]>();
  for (const l of LESSONS71) {
    const k = normCode(l.build().code);
    codeGroups.set(k, [...(codeGroups.get(k) ?? []), l.meta.no]);
  }
  const dupLessons = new Set([...codeGroups.values()].filter((g) => g.length > 1).flat());
  L.noDuplicateCode = L.total - dupLessons.size;
  for (const g of codeGroups.values()) {
    if (g.length > 1) failures.push(`Lessons ${g.join(",")} share identical normalized code`);
  }

  const byNo = new Map(LESSONS71.map((l) => [l.meta.no, l]));
  const runs = new Map<number, { def: RunOut; hi: RunOut; lo: RunOut }>();

  for (let i = 0; i < LESSONS71.length; i++) {
    const lesson = LESSONS71[i];
    if (!lesson) continue;
    const no = lesson.meta.no;
    const p = lesson.build();
    // Checks + code clean
    const problems = validateProject(p).filter((c) => !c.ok && c.severity !== "advice");
    if (problems.length === 0) L.checksClean++;
    else failures.push(`Lesson ${no} Checks: ${problems[0]?.text}`);
    const board = p.components.find((c) => BOARD_TYPES.has(c.type));
    const codeErr = checkSketch(p.code, board ? boardLayout(board.type)?.pwm : undefined);
    if (!codeErr) L.codeClean++;
    else failures.push(`Lesson ${no} code: ${codeErr}`);
    // (g) catalogue parts = bench parts
    const benchParts = [...new Set(p.components.map((c) => exactPartName(c)))].sort();
    const catParts = [...lesson.meta.parts].sort();
    if (JSON.stringify(benchParts) === JSON.stringify(catParts)) L.catalogueParity++;
    else failures.push(`Lesson ${no} catalogue parts != bench parts`);
    // (a)(b)(f) runs
    const def = await run(p);
    const hi = await run(p, (q) => {
      q.components.forEach((c) => { c.props.value = 1023; c.props.value2 = 1023; c.props.distance = 15; });
      return new Set(q.components.filter((c) => PRESSABLE.includes(c.type)).map((c) => c.id));
    });
    const lo = await run(p, (q) => {
      q.components.forEach((c) => { c.props.value = 0; c.props.value2 = 0; c.props.distance = 200; });
      return new Set<string>();
    });
    // Mixed: dark + motion (stairs/classroom), dry + near, etc.
    const mixed = await run(p, (q) => {
      q.components.forEach((c) => {
        const unit = String(c.props.unit ?? "");
        c.props.value = /light|beam|clear|wet/.test(unit) ? 0 : 1023;
        c.props.distance = 15;
      });
      return new Set(q.components.filter((c) => PRESSABLE.includes(c.type)).map((c) => c.id));
    });
    runs.set(no, { def, hi, lo });
    const alarmLines = def.serial.split("\n").filter((x) => ALARM.test(x) && !ALARM_OK.test(x));
    if (alarmLines.length === 0 && !def.err) L.defaultNormal++;
    else failures.push(`Lesson ${no} default state: ${alarmLines[0] ?? def.err}`);
    const autoDemo = no === 1 || no === 2; // titled behaviour runs at Run
    const changed = hi.serial !== def.serial || lo.serial !== def.serial
      || mixed.serial !== def.serial || hi.pins !== def.pins || mixed.pins !== def.pins;
    if (changed || autoDemo) L.interactionWorks++;
    else failures.push(`Lesson ${no} interaction produced no change`);
    const longLines = [def, hi, lo].flatMap((r) => r.oled.split("\n").filter((x) => x.length > 21 && x !== "[CLEAR]"));
    if (longLines.length === 0) L.oledFits++;
    else failures.push(`Lesson ${no} OLED line too long: "${longLines[0]}"`);
    onProgress?.(i + 1, L.total + NOCODE250.length);
  }

  // (c) polarity spot asserts (audit-named lessons)
  const polarityChecks: Array<[number, string, boolean]> = [];
  const ser = (no: number, which: "def" | "hi" | "lo") => runs.get(no)?.[which].serial ?? "";
  polarityChecks.push([16, "soil dry (low) reads DRY, default happy",
    /DRY/.test(ser(16, "lo")) && /happy/i.test(ser(16, "def"))]);
  polarityChecks.push([25, "rain wet (high) reads RAINING, default dry",
    /RAINING/.test(ser(25, "hi")) && /No rain/i.test(ser(25, "def"))]);
  polarityChecks.push([45, "flame high alarms, dark/default normal (not inverted)",
    /ALERT/.test(ser(45, "hi")) && /normal/i.test(ser(45, "def")) && !/ALERT local/.test(ser(45, "lo"))]);
  polarityChecks.push([11, "IR near (high) barks, default no visitor",
    /WOOF/.test(ser(11, "hi")) && /No visitor/i.test(ser(11, "def"))]);
  polarityChecks.push([17, "beam blocked (dark) alarms, default intact",
    /BEAM BROKEN/.test(ser(17, "lo")) && /intact/i.test(ser(17, "def"))]);
  polarityChecks.push([35, "visitor counter: no phantom count at default",
    /Visitors: 0|Beam clear/.test(ser(35, "def"))]);
  for (const [no, name, ok] of polarityChecks) {
    L.polarity.total++;
    if (ok) L.polarity.passed++;
    else failures.push(`Lesson ${no} polarity: ${name}`);
  }

  // (d) impossible states
  const impossibleChecks: Array<[string, boolean]> = [];
  impossibleChecks.push(["49 sun 0% = 0 mA charge", /Charging 0 mA/.test(ser(49, "lo"))]);
  impossibleChecks.push(["56 sun 0% = 0 mA charge", /Charging 0 mA/.test(ser(56, "lo"))]);
  const ev52 = byNo.get(52);
  if (ev52) {
    const zero = await run(ev52.build(), (q) => {
      q.components.forEach((c) => { if (c.type === "potentiometer") c.props.value = 0; });
      return new Set<string>();
    });
    impossibleChecks.push(["52 throttle 0 = 0 A", /Current 0A/.test(zero.serial)]);
  }
  const sos = byNo.get(69);
  if (sos) {
    const noSignal = await run(sos.build(), (q) => {
      q.components.forEach((c) => { if (c.type === "lora_module") c.props.value = 0; });
      return new Set(q.components.filter((c) => c.type === "pushbutton").map((c) => c.id));
    });
    impossibleChecks.push(["69 SOS at 0% signal FAILS/queues, never sent",
      /FAILED|QUEUED/.test(noSignal.serial) && !/packet sent/.test(noSignal.serial)]);
    const goodSignal = await run(sos.build(), (q) => {
      q.components.forEach((c) => { if (c.type === "lora_module") c.props.value = 1023; });
      return new Set(q.components.filter((c) => c.type === "pushbutton").map((c) => c.id));
    });
    impossibleChecks.push(["69 SOS with signal sends (simulated)", /packet sent/.test(goodSignal.serial)]);
  }
  for (const [name, ok] of impossibleChecks) {
    L.impossible.total++;
    if (ok) L.impossible.passed++;
    else failures.push(`Impossible-state assert failed: ${name}`);
  }

  // (e) hold does not repeat edge actions
  const holdChecks: Array<[number, string, RegExp]> = [
    [5, "doorbell one ding-dong per hold", /Ding!/g],
    [7, "fan one speed step per hold", /Fan PWM speed/g],
    [54, "footstep one pulse per hold", /Energy pulse/g],
    [69, "SOS one packet per hold", /SOS packet|SOS FAILED/g],
  ];
  for (const [no, name, re] of holdChecks) {
    const lesson = byNo.get(no);
    if (!lesson) continue;
    const held = await run(lesson.build(), (q) =>
      new Set(q.components.filter((c) => c.type === "pushbutton").map((c) => c.id)), 12000);
    const count = (held.serial.match(re) ?? []).length;
    L.holdNoRepeat.total++;
    if (count === 1) L.holdNoRepeat.passed++;
    else failures.push(`Lesson ${no} hold-repeat: ${name} (saw ${count})`);
  }

  // ---- No-Code 250 ----
  const N = {
    total: NOCODE250.length,
    uniqueTitles: new Set(NOCODE250.map((p) => p.title)).size,
    noBoard: 0, hasSource: 0, checksClean: 0, interactionChanges: 0, mentorPlans: 0,
    someStateOn: 0, sourceRemovedOff: 0, reversedLedOff: 0, reversedLedTotal: 0,
  };
  const sig = (p: Project, pressed: Set<string>) =>
    noCodeOutputs(p, pressed).map((o) => `${o.label}:${o.on ? Math.round(o.level * 100) : 0}`).join("|");
  for (let i = 0; i < NOCODE250.length; i++) {
    const pr = NOCODE250[i];
    if (!pr) continue;
    const p = pr.build();
    if (!p.components.some((c) => BOARD_TYPES.has(c.type))) N.noBoard++;
    else failures.push(`No-Code ${i + 1} ${pr.title} contains a board`);
    if (p.components.some((c) => c.type.includes("battery") || c.type === "solar_panel")) N.hasSource++;
    else failures.push(`No-Code ${i + 1} ${pr.title} has no battery/solar source`);
    const problems = validateProject(p).filter((c) => !c.ok && c.severity !== "advice");
    if (problems.length === 0) N.checksClean++;
    else failures.push(`No-Code ${i + 1} ${pr.title} Checks: ${problems[0]?.text}`);
    const pressAll = new Set(p.components.filter((c) => PRESSABLE.includes(c.type)).map((c) => c.id));
    const hiP: Project = JSON.parse(JSON.stringify(p)) as Project;
    hiP.components.forEach((c) => {
      if (c.props.unit !== undefined || c.type === "solar_panel" || c.type === "dip_switch" || c.type === "potentiometer") c.props.value = 1023;
    });
    const loP: Project = JSON.parse(JSON.stringify(p)) as Project;
    loP.components.forEach((c) => {
      if (c.props.unit !== undefined || c.type === "solar_panel" || c.type === "dip_switch" || c.type === "potentiometer") c.props.value = 0;
    });
    const def = sig(p, new Set());
    if (sig(hiP, pressAll) !== def || sig(loP, new Set()) !== def || sig(hiP, pressAll) !== sig(loP, new Set())) {
      N.interactionChanges++;
    } else failures.push(`No-Code ${i + 1} ${pr.title} interaction changes nothing`);
    // Deliberate-mistake asserts (2026-12-23 fix-all): every one of
    // the 250 must (a) turn some output ON in a student-reachable
    // state, (b) go fully OFF with the source disconnected, and
    // (c) keep a reversed LED dark. A wrong wire really stays OFF.
    const states: Array<[Project, Set<string>]> = [
      [p, new Set()], [p, pressAll], [hiP, pressAll], [hiP, new Set()],
      [loP, new Set()], [loP, pressAll],
    ];
    if (states.some(([q, pr2]) => noCodeOutputs(q, pr2).some((o) => o.on))) N.someStateOn++;
    else failures.push(`No-Code ${i + 1} ${pr.title} never turns any output ON`);
    const noSrc: Project = JSON.parse(JSON.stringify(p)) as Project;
    const srcIds = new Set(noSrc.components
      .filter((c) => c.type.includes("battery") || c.type === "solar_panel").map((c) => c.id));
    noSrc.wires = noSrc.wires.filter((w) => !srcIds.has(w.from.comp) && !srcIds.has(w.to.comp));
    const noSrcStates: Array<[Project, Set<string>]> = [[noSrc, new Set()], [noSrc, pressAll]];
    if (!noSrcStates.some(([q, pr2]) => noCodeOutputs(q, pr2).some((o) => o.on))) N.sourceRemovedOff++;
    else failures.push(`No-Code ${i + 1} ${pr.title} output ON with source disconnected`);
    const led = p.components.find((c) => c.type === "led");
    if (led) {
      N.reversedLedTotal++;
      const rev: Project = JSON.parse(JSON.stringify(p)) as Project;
      for (const w of rev.wires) {
        for (const end of [w.from, w.to]) {
          if (end.comp === led.id) {
            end.pin = end.pin === "anode" ? "cathode" : end.pin === "cathode" ? "anode" : end.pin;
          }
        }
      }
      const revStates: Array<[Project, Set<string>]> = [
        [rev, new Set()], [rev, pressAll],
      ];
      const revHi: Project = JSON.parse(JSON.stringify(rev)) as Project;
      revHi.components.forEach((c) => {
        if (c.props.unit !== undefined || c.type === "solar_panel" || c.type === "potentiometer") c.props.value = 1023;
      });
      revStates.push([revHi, pressAll]);
      if (!revStates.some(([q, pr2]) => noCodeOutputs(q, pr2).some((o) => o.id === led.id && o.on))) {
        N.reversedLedOff++;
      } else failures.push(`No-Code ${i + 1} ${pr.title} reversed LED still lights`);
    }
    onProgress?.(L.total + i + 1, L.total + NOCODE250.length);
  }
  for (const item of MENTOR_ITEMS.filter((i) => i.kind === "nocode")) {
    try {
      const plan = buildMentorPlan(item);
      if (plan.steps.length >= 8) N.mentorPlans++;
      else failures.push(`No-Code mentor plan too short: ${item.title}`);
    } catch (e) {
      failures.push(`No-Code mentor plan failed: ${item.title} ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // ---- NE555 astable asserts ----
  const timer555 = { passed: 0, total: 0 };
  {
    const pr = NOCODE250.find((x) => x.title.startsWith("555"));
    const checks: Array<[string, boolean]> = [];
    if (pr) {
      const p = pr.build();
      const sw = p.components.find((c) => c.type === "switch");
      const timer = p.components.find((c) => c.type === "timer_ne555");
      const onAt = (q: Project, pressed: Set<string>, nowMs: number) =>
        noCodeOutputs(q, pressed, nowMs).some((o) => o.on);
      const pressed = new Set(sw ? [sw.id] : []);
      checks.push(["555 switch OFF = LED dark", !onAt(p, new Set(), 0)]);
      checks.push(["555 switch ON, HIGH half cycle = LED on", onAt(p, pressed, 0)]);
      checks.push(["555 LOW half cycle = LED dark (it blinks)", !onAt(p, pressed, 200)]);
      if (timer) {
        const resetLow: Project = JSON.parse(JSON.stringify(p)) as Project;
        const bb = resetLow.components.find((c) => c.type === "breadboard");
        const t2 = resetLow.components.find((c) => c.type === "timer_ne555");
        if (bb && t2) {
          resetLow.wires = resetLow.wires.filter((w) =>
            !(w.from.comp === t2.id && w.from.pin === "RESET") &&
            !(w.to.comp === t2.id && w.to.pin === "RESET"));
          resetLow.wires.push({
            id: "qa-reset-low",
            from: { comp: t2.id, pin: "RESET" }, to: { comp: bb.id, pin: "-5" }, color: "#111111",
          });
          checks.push(["555 RESET held LOW = LED dark", !onAt(resetLow, pressed, 0)]);
        }
        const unpowered: Project = JSON.parse(JSON.stringify(p)) as Project;
        const t3 = unpowered.components.find((c) => c.type === "timer_ne555");
        if (t3) {
          unpowered.wires = unpowered.wires.filter((w) =>
            !(w.from.comp === t3.id && w.from.pin === "VCC") &&
            !(w.to.comp === t3.id && w.to.pin === "VCC"));
          checks.push(["555 VCC unwired = LED dark", !onAt(unpowered, pressed, 0)]);
        }
      }
    } else {
      checks.push(["555 no-code project exists", false]);
    }
    for (const [name, ok] of checks) {
      timer555.total++;
      if (ok) timer555.passed++;
      else failures.push(`NE555 assert failed: ${name}`);
    }
  }

  // ---- Lesson 41 thin-lens optics asserts ----
  const optics41 = { passed: 0, total: 0 };
  {
    const lesson = byNo.get(41);
    const checks: Array<[string, boolean]> = [];
    if (lesson) {
      const def41 = await run(lesson.build());
      checks.push(["41 default SHARP 4.0x inverted at 40cm",
        /SHARP/.test(def41.serial) && /4\.0x inverted/.test(def41.serial)]);
      const blurred = await run(lesson.build(), (q) => {
        q.components.forEach((c) => {
          if (c.type === "potentiometer" && (c.props.label ?? "").includes("Lens")) c.props.value = 1023;
        });
        return new Set<string>();
      });
      checks.push(["41 screen at 60cm = BLURRY", /BLURRY/.test(blurred.serial)]);
      const dim = await run(lesson.build(), (q) => {
        q.components.forEach((c) => { if (c.type === "smartphone") c.props.value = 40; });
        return new Set<string>();
      });
      checks.push(["41 phone brightness low = dim image", /brightness [0-9]%/.test(dim.serial)]);
    } else {
      checks.push(["41 lesson exists", false]);
    }
    for (const [name, ok] of checks) {
      optics41.total++;
      if (ok) optics41.passed++;
      else failures.push(`Optics assert failed: ${name}`);
    }
  }

  // ---- Full 568 catalogue truth ----
  const catalogue = {
    total: MENTOR_ITEMS.length,
    uniqueTitles: new Set(MENTOR_ITEMS.map((i) => i.title.toLowerCase())).size,
    partsParity: 0, partsParityTotal: 0, checksClean: 0, mentorPlans: 0,
    duplicateCodeGroups: 0,
  };
  {
    const parityLists: Array<Array<{ title: string; parts: string[]; build: () => Project }>> = [
      LESSONS71.map((l) => ({ title: l.meta.title, parts: l.meta.parts, build: l.build })),
      PROJECTS30, PROJECTS100, PROJECTS_MORE100, PI_PROJECTS, NOCODE250,
    ];
    for (const list of parityLists) {
      for (const item of list) {
        catalogue.partsParityTotal++;
        const benchParts = [...new Set(item.build().components.map((c) => exactPartName(c)))].sort();
        const catParts = [...new Set(item.parts)].sort();
        if (JSON.stringify(benchParts) === JSON.stringify(catParts)) catalogue.partsParity++;
        else failures.push(`Catalogue parts != bench parts: ${item.title}`);
      }
    }
    const codedGroups = new Map<string, number>();
    for (const item of MENTOR_ITEMS) {
      const p = item.build();
      const problems = validateProject(p).filter((c) => !c.ok && c.severity !== "advice");
      if (problems.length === 0) catalogue.checksClean++;
      else failures.push(`Catalogue Checks: ${item.title}: ${problems[0]?.text}`);
      try {
        const plan = buildMentorPlan(item);
        if (plan.steps.length >= 8) catalogue.mentorPlans++;
        else failures.push(`Mentor plan too short: ${item.title}`);
      } catch (e) {
        failures.push(`Mentor plan failed: ${item.title} ${e instanceof Error ? e.message : String(e)}`);
      }
      if (item.kind !== "nocode") {
        const k = normCode(p.code);
        codedGroups.set(k, (codedGroups.get(k) ?? 0) + 1);
      }
    }
    // Shared template families (e.g. four Morse projects, analog
    // alert family) legitimately share normalised code with different
    // titles/parts/thresholds/messages — counted honestly here,
    // strict-zero only inside the 71 lessons above.
    catalogue.duplicateCodeGroups = [...codedGroups.values()].filter((n) => n > 1).length;
    if (catalogue.uniqueTitles !== catalogue.total) {
      failures.push(`Catalogue duplicate titles: ${catalogue.total - catalogue.uniqueTitles}`);
    }
  }

  // ---- Exact variant for ALL parts (boss 2026-12-24) ----
  // Every component in all 568 projects must carry an exact
  // take-this-part name + spec (never a bare generic family name),
  // every one of the 207 palette types must name its exact variant,
  // and deliberate wrong variants must not tick the checklist while
  // cosmetics/interchangeable forms still do.
  const exactParts = { passed: 0, total: 0, components: 0, types: 0 };
  {
    const BARE_GENERIC = new Set([
      "Capacitor", "Fan", "Speaker", "Joystick", "LCD Display", "Buzzer",
      "Battery Pack", "Breadboard", "Resistor", "LED · 5 mm", "Relay Module",
      "Water Pump + Reservoir", "DC Motor + Wheel", "DC Gear Motor + Wheel",
      "Slide Switch", "Pushbutton", "Potentiometer", "OLED SSD1306",
      "RGB LED · 5 mm", "Solenoid Lock / Valve", "Electromagnet Coil",
      "Vibration Motor", "Peristaltic Pump", "Current ACS712",
    ]);
    const assertExact = (ok: boolean, label: string) => {
      exactParts.total++;
      if (ok) exactParts.passed++;
      else failures.push(`Exact variant: ${label}`);
    };
    for (const item of MENTOR_ITEMS) {
      const plan = buildMentorPlan(item);
      const partsStep = plan.steps.find((st) => st.phase === "parts");
      for (const c of plan.solution.components) {
        exactParts.components++;
        const name = exactPartName(c);
        assertExact(!BARE_GENERIC.has(name) && exactPartSpec(c).length > 0,
          `${item.title}: ${c.type} bare/generic "${name}"`);
        // Boss 2026-12-24 Amber LED: a demanded exact variant the
        // Parts palette cannot supply strands the student at
        // "Still to collect (0/1 placed)" forever. Every demanded
        // variant must be a picker option (or custom-numeric entry)
        // and placing it must tick the checklist.
        const pv = exactPaletteVariant(c);
        const def = variantOf(c.type);
        if (pv && def) {
          assertExact(def.options.includes(pv) || numericVariantHelp(c.type) !== null,
            `${item.title}: ${name} variant "${pv}" not pickable in Parts`);
          const placed: Comp = {
            id: "qa-placed", type: c.type, x: 0, z: 0,
            props: { ...applyVariantProps(c.type, pv) },
          };
          assertExact(partMatchesExact(placed, c),
            `${item.title}: placing ${name} ("${pv}") does not tick exact`);
        }
      }
      for (const row of plan.partsList) {
        assertExact(Boolean(partsStep?.body.includes(row.name)
          && partsStep?.body.includes(row.spec)),
          `${item.title}: parts step missing exact row ${row.name}`);
      }
    }
    for (const type of Object.keys(COMP_META) as CompType[]) {
      exactParts.types++;
      const probe: Comp = { id: "qa", type, x: 0, z: 0, props: {} };
      assertExact(!BARE_GENERIC.has(exactPartName(probe)),
        `palette type ${type} exact name is bare "${exactPartName(probe)}"`);
    }
    const mk = (type: CompType, props: Comp["props"] = {}): Comp =>
      ({ id: "qa", type, x: 0, z: 0, props });
    const matchCases: Array<[string, Comp, Comp, boolean]> = [
      ["resistor 1k rejected for 220", mk("resistor", { variant: "1kΩ", resistance: 1000 }), mk("resistor", { resistance: 220 }), false],
      ["battery 9V rejected for 5V", mk("battery", { variant: "9V" }), mk("battery"), false],
      ["green LED rejected for red", mk("led", { variant: "green", color: "green" }), mk("led", { color: "red" }), false],
      ["12V coil rejected for 5V", mk("relay", { variant: "12V coil" }), mk("relay"), false],
      ["1k pot rejected for 10k", mk("potentiometer", { variant: "1kΩ" }), mk("potentiometer"), false],
      ["SPI OLED rejected for I2C", mk("oled_ssd1306", { variant: "0.96\" SPI" }), mk("oled_ssd1306"), false],
      ["1.3 I2C OLED accepted", mk("oled_ssd1306", { variant: "1.3\" I2C" }), mk("oled_ssd1306"), true],
      ["parallel LCD rejected", mk("lcd", { variant: "parallel" }), mk("lcd"), false],
      ["common anode rejected", mk("rgb_led", { variant: "Common anode" }), mk("rgb_led"), false],
      ["1uF rejected for storage 1000uF", mk("capacitor", { variant: "1µF" }), mk("capacitor", { label: "Storage Capacitor" }), false],
      ["1000uF accepted for storage", mk("capacitor", { variant: "1000µF" }), mk("capacitor", { label: "Storage Capacitor" }), true],
      ["12V fan rejected for 5V", mk("fan", { variant: "12V" }), mk("fan"), false],
      ["passive buzzer rejected", mk("buzzer", { variant: "passive (tone)" }), mk("buzzer"), false],
      ["mini breadboard rejected", mk("breadboard", { variant: "mini 170pt" }), mk("breadboard"), false],
      ["DHT22 rejected for DHT11", mk("dht11", { variant: "DHT22 (AM2302)" }), mk("dht11"), false],
      ["capacitive soil rejected", mk("soil_moisture", { variant: "capacitive" }), mk("soil_moisture"), false],
      ["12V stepper rejected", mk("stepper_motor", { variant: "28BYJ-48 12V" }), mk("stepper_motor"), false],
      ["blue cap colour accepted", mk("pushbutton", { variant: "blue" }), mk("pushbutton"), true],
      ["6V TT motor accepted", mk("dc_motor", { variant: "6V" }), mk("dc_motor"), true],
      ["12V motor rejected", mk("dc_motor", { variant: "12V" }), mk("dc_motor"), false],
      ["Pi5 4GB rejected for 8GB", mk("raspberry_pi_5", { variant: "4GB RAM" }), mk("raspberry_pi_5", { variant: "8GB RAM" }), false],
      ["5V solar rejected for 6V", mk("solar_panel", { variant: "5V 1W" }), mk("solar_panel"), false],
      ["6V solar accepted", mk("solar_panel", { variant: "6V 2W" }), mk("solar_panel"), true],
    ];
    for (const [label, live, sol, want] of matchCases) {
      assertExact(partMatchesExact(live, sol) === want, label);
    }
  }

  // ---- Live-tab errors 2026-12-24 (Lessons 1-10, 10 screens) ----
  // Extra wrong wires must block completion and be named; duplicate
  // parts are judged by instance, never by type; equivalent
  // ground/row holes count and are not "extra"; every plan carries
  // explicit Safety + Test steps; Goal never leaks the answer.
  const liveErrors = { passed: 0, total: 0 };
  {
    const assertLive = (ok: boolean, label: string) => {
      liveErrors.total++;
      if (ok) liveErrors.passed++;
      else failures.push(`Live-tab: ${label}`);
    };
    const clone = (p: Project): Project => JSON.parse(JSON.stringify(p)) as Project;
    const item3 = MENTOR_ITEMS.find((i) => i.id === "lesson-3");
    if (item3) {
      const plan3 = buildMentorPlan(item3);
      const sol = clone(plan3.solution);
      const bb = sol.components.find((c) => c.type === "breadboard");
      const mos = sol.components.find((c) => c.type === "mosfet_module_irf520");
      const servo = sol.components.find((c) => c.type === "servo");
      const led = sol.components.find((c) => c.type === "led");
      if (bb && mos && servo && led) {
        const withExtra: Project = { ...sol, wires: [...sol.wires,
          { id: "qa-x1", from: { comp: mos.id, pin: "GND" }, to: { comp: bb.id, pin: "5j" }, color: "#111111" },
          { id: "qa-x2", from: { comp: servo.id, pin: "GND" }, to: { comp: bb.id, pin: "8i" }, color: "#111111" },
          { id: "qa-x3", from: { comp: led.id, pin: "cathode" }, to: { comp: bb.id, pin: "10i" }, color: "#111111" }] };
        const d = diffBench(plan3, withExtra);
        assertLive(d.wiresCorrect === d.wiresTotal, "Lesson 3 extra wires: required wires still correct");
        assertLive(d.extraWires.length === 3, `Lesson 3 extra wires named (got ${d.extraWires.length}: ${d.extraWires.join("; ")})`);
        const checkStep = plan3.steps.find((st) => st.phase === "check");
        const observeStep = plan3.steps.find((st) => st.phase === "observe");
        const ctx = { running: true, ranFresh: true, serialStale: false };
        if (checkStep) assertLive(stepVerdict(plan3, checkStep, withExtra, d, ctx, new Set()).status !== "done",
          "Lesson 3 Check step not done with extra wires");
        if (observeStep) assertLive(stepVerdict(plan3, observeStep, withExtra, d, ctx, new Set([observeStep.id])).status !== "done",
          "Lesson 3 Observe not done with extra wires");
        const clean = diffBench(plan3, sol);
        assertLive(clean.extraWires.length === 0 && clean.wiresCorrect === clean.wiresTotal,
          "Lesson 3 clean solution: no extra wires");
      }
    }
    const item2 = MENTOR_ITEMS.find((i) => i.id === "lesson-2");
    if (item2) {
      const plan2 = buildMentorPlan(item2);
      const sol = clone(plan2.solution);
      const leds = sol.components.filter((c) => c.type === "led");
      const second = leds[1];
      if (second) {
        const partial: Project = { ...sol, wires: sol.wires.filter((w) => w.from.comp !== second.id && w.to.comp !== second.id) };
        const d = diffBench(plan2, partial);
        assertLive(d.wires.filter((w) => w.status === "correct").length === d.wiresTotal - 2,
          "Lesson 2 duplicate LEDs: unwired second LED wires not correct early");
        assertLive(d.wires.every((w) => w.status !== "wrong-pin"),
          "Lesson 2 duplicate LEDs: no false wrong-pin");
        assertLive(d.extraWires.length === 0, "Lesson 2 partial build: no extra wires");
      }
      // Equivalent ground: reroute a -rail wire straight to board GND.
      const board = sol.components.find((c) => BOARD_TYPES.has(c.type));
      const gi = sol.wires.findIndex((w) => /^-\d+$/.test(w.to.pin) && board && w.from.comp !== board.id);
      if (board && gi >= 0) {
        const equiv = clone(sol);
        const w = equiv.wires[gi];
        if (w) w.to = { comp: board.id, pin: "GND" };
        const d = diffBench(plan2, equiv);
        assertLive(d.wiresCorrect === d.wiresTotal && d.extraWires.length === 0,
          "Lesson 2 equivalent ground counts, not extra");
      }
    }
    for (const item of MENTOR_ITEMS) {
      const plan = buildMentorPlan(item);
      assertLive(plan.steps.some((st) => st.phase === "safety"), `${item.title}: Safety step present`);
      assertLive(plan.steps.some((st) => st.phase === "test"), `${item.title}: Test step present`);
      const goal = plan.steps.find((st) => st.phase === "goal");
      assertLive(Boolean(goal) && (!item.expected || !(goal?.body ?? "").includes(item.expected)),
        `${item.title}: Goal does not leak expected output`);
      const d = diffBench(plan, plan.solution);
      assertLive(d.extraWires.length === 0 && d.wiresCorrect === d.wiresTotal,
        `${item.title}: solution diff clean, no extra wires`);
    }
  }

  return {
    durationMs: performance.now() - started, lessons: L, nocode: N,
    timer555, optics41, exactParts, liveErrors, catalogue, failures,
  };
}
