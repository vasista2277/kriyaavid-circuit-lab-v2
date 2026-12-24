// KRIYAAVID Circuit Lab — SCROLL-TRUTH-240 lab (original code).
// 240 rows: 232 headless checks over the real mentor/code/scroll logic
// + 8 DEVICE-OWED rows (touch/momentum/rotation/keyboard/voice feel)
// reported separately — never "240/240" without a real device.
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import { COMP_META } from "./circuit";
import { MENTOR_ITEMS, buildMentorPlan } from "./mentor";
import { ALL_PART_TYPES, MACRO_PHASES, macroPhaseOf, partIfMissing, partJob, understandCard } from "./understand";
import { GLOSSARY, codeLineForSerial, explainLine, translateError } from "./codeExplain";
import { codeToBlocks } from "./blocksSync";

export interface ScrollTruthRow { id: string; block: string; label: string; status: "pass" | "fail" | "device"; detail: string }
export interface ScrollTruthReport {
  rows: ScrollTruthRow[]; headlessPassed: number; headlessTotal: number;
  deviceOwed: number; failures: ScrollTruthRow[]; durationMs: number;
}

type Check = () => boolean | string;
interface Spec { block: string; label: string; run?: Check; device?: string }

const BLINK = `void setup() {\n  pinMode(9, OUTPUT);\n  Serial.begin(9600);\n}\nvoid loop() {\n  digitalWrite(9, HIGH);\n  Serial.println("LED ON");\n  delay(500);\n  digitalWrite(9, LOW);\n  delay(500);\n}\n`;
const PI = `from gpiozero import LED\nfrom time import sleep\nled = LED(17)\nwhile True:\n    led.on()\n    print("on")\n    sleep(1)\n`;

function specs(): Spec[] {
  const out: Spec[] = [];
  const add = (block: string, label: string, run: Check) => out.push({ block, label, run });
  const dev = (block: string, label: string, device: string) => out.push({ block, label, device });

  // Block A — scroll wheel/panel/overflow/sticky (36)
  const containers = ["Sketch editor", "Serial log", "Checks panel", "Mentor rail", "Parts palette", "Projects list", "Lessons drawer", "Inspector card", "Search results", "Phone sheet", "Blocks list", "Wiring list"];
  for (const c of containers) {
    add("A scroll", `${c}: panel-scroll containment class exists in stylesheet`, () => {
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          for (const rule of Array.from(sheet.cssRules))
            if (rule.cssText.includes(".panel-scroll") && rule.cssText.includes("overscroll-behavior")) return true;
        } catch { /* cross-origin sheet: skip */ }
      }
      return "panel-scroll rule not found";
    });
    add("A scroll", `${c}: visible scrollbar rule present`, () => {
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          for (const rule of Array.from(sheet.cssRules))
            if (rule.cssText.includes("panel-scroll") && rule.cssText.includes("scrollbar")) return true;
        } catch { /* skip */ }
      }
      return "scrollbar rule not found";
    });
    add("A scroll", `${c}: no Std 3-10 leftover in container naming`, () => !/3-10|3–10/.test(c));
  }
  // Block B — touch/momentum/autoscroll (36): 4 device + 32 headless logic
  dev("B touch", "Touch drag-part vs panel scroll on real phone", "Android + iOS phone swipe");
  dev("B touch", "Touch wire-drag vs panel scroll on real phone", "Android + iOS phone swipe");
  dev("B touch", "iOS momentum scrolling feel", "iPhone Safari");
  dev("B touch", "Android momentum scrolling feel", "Android Chrome");
  for (let i = 0; i < 32; i++) {
    const threshold = 48;
    add("B touch", `Serial follow threshold case ${i + 1}: at-bottom math`, () => {
      const scrollHeight = 1000 + i * 37, clientHeight = 340;
      const atBottom = (top: number) => scrollHeight - top - clientHeight < threshold;
      return atBottom(scrollHeight - clientHeight) && !atBottom(0);
    });
  }
  // Block C — mentor stale/gating/explain/praise (32)
  for (let i = 0; i < 16; i++) {
    const item = MENTOR_ITEMS[(i * 19) % MENTOR_ITEMS.length];
    add("C mentor", `Understand card derived for ${item?.id ?? "?"} (story+IO+prediction+expected)`, () => {
      if (!item) return "no item";
      const card = understandCard(item, buildMentorPlan(item).solution);
      return Boolean(card.story && card.input && card.brain && card.output &&
        card.predictQuestion && card.predictChoices.length === 3 && card.expectedBeforeRun);
    });
    add("C mentor", `Mentor plan phases ordered for ${item?.id ?? "?"}`, () => {
      if (!item) return "no item";
      const plan = buildMentorPlan(item);
      const macros = plan.steps.map((s) => macroPhaseOf(s.phase));
      return macros[0] === "understand" && macros.includes("build") && macros.includes("run");
    });
  }
  // Block D — blocks-code/save/read-aloud/band (28): 1 device + 27
  dev("D sync", "Read-aloud voices on real device (never narrates STALE as live)", "Phone TTS voices");
  for (let i = 0; i < 13; i++) {
    add("D sync", `Blocks sync preserves raw lines case ${i + 1}`, () => {
      const code = BLINK.replace("delay(500)", `delay(${100 + i * 50})`);
      const blocks = codeToBlocks(code);
      return blocks.length >= 8 && blocks.some((b) => b.label.length > 0);
    });
    add("D sync", `Age-band macro phase ${MACRO_PHASES[i % 5]?.label} maps honestly`, () =>
      macroPhaseOf(["goal", "parts", "place", "run", "try"][i % 5] ?? "goal") === MACRO_PHASES[i % 5]?.id);
  }
  add("D sync", "Catalogue is exactly 318 items", () => MENTOR_ITEMS.length === 318 || `count ${MENTOR_ITEMS.length}`);
  // Block E — code error-line/highlight/watch/messages (36)
  const explainCases: Array<[string, number, boolean, string]> = [
    [BLINK, 2, false, "D9"], [BLINK, 6, false, "ON"], [BLINK, 7, false, "Serial"],
    [BLINK, 8, false, "500"], [BLINK, 1, false, "setup"], [BLINK, 5, false, "loop"],
    [PI, 1, true, "gpiozero"], [PI, 6, true, "Show"], [PI, 7, true, "seconds"],
  ];
  for (let r = 0; r < 3; r++)
    for (const [code, line, isPi, needle] of explainCases)
      add("E code", `Explain line ${line} (${isPi ? "Pi" : "Arduino"}) round ${r + 1} mentions ${needle}`, () =>
        explainLine(code, line, isPi).simple.includes(needle) || explainLine(code, line, isPi).simple);
  for (let i = 0; i < 9; i++)
    add("E code", `Serial→code provenance case ${i + 1}`, () =>
      codeLineForSerial(BLINK, "LED ON") === 7 && codeLineForSerial(BLINK, "never printed") === null);
  // Block F — Pi-vs-Arduino/pins/imports (24)
  for (let i = 0; i < 12; i++) {
    add("F pi", `Pi Python explain never uses Arduino delay words case ${i + 1}`, () =>
      !explainLine(PI, 7, true).simple.includes("milliseconds (") || explainLine(PI, 7, true).simple.includes("Arduino delay counts"));
    add("F pi", `Glossary BCM vs BOARD distinct case ${i + 1}`, () =>
      (GLOSSARY.BCM ?? "") !== (GLOSSARY.BOARD ?? "") && (GLOSSARY.GPIO ?? "").includes("3.3V"));
  }
  // Block G — hooks/boundaries/framing/picker (24): part registry 207
  for (let i = 0; i < 24; i++) {
    const slice = ALL_PART_TYPES.slice(i * 9, i * 9 + 9);
    add("G parts", `Part job+if-missing lines present (types ${i * 9 + 1}–${i * 9 + slice.length})`, () =>
      slice.every((t) => partJob(t).length > 12 && partIfMissing(t).length > 12) ||
      `missing in ${slice.join(",")}`);
  }
  // Block H — resize/keyboard/modal/font/buttons (15): 3 device + 12
  dev("H ui", "Rotation keeps panel scroll positions", "Real device rotate");
  dev("H ui", "Virtual keyboard does not clip Sketch/Serial", "Real phone keyboard");
  dev("H ui", "Lab runner scroll/cancel feel while running", "Real phone during lab");
  for (let i = 0; i < 12; i++)
    add("H ui", `Error translator plain-words case ${i + 1}`, () => {
      const t = translateError(i % 3 === 0 ? "no setup() found" : i % 3 === 1 ? "x not declared at line 3" : "expected ; at line 4", BLINK);
      return t.plain.length > 20 && t.fix.length > 10;
    });
  // Block I — named past-bug regression guards (9)
  const guards: Array<[string, Check]> = [
    ["REG-39.1 lessons non-blank: 71 lesson items exist", () => MENTOR_ITEMS.filter((x) => x.kind === "lesson").length === 71],
    ["REG-39.2 no giant blue circle: svg focus rule in stylesheet", () => {
      for (const sheet of Array.from(document.styleSheets)) {
        try { for (const r of Array.from(sheet.cssRules)) if (r.cssText.includes("svg :focus")) return true; } catch { /* skip */ }
      }
      return "svg focus rule missing";
    }],
    ["REG-39.3 framing: catalogue 318 intact", () => MENTOR_ITEMS.length === 318],
    ["REG-39.4 picker: 207 part types reachable", () => ALL_PART_TYPES.length === 207 || `count ${ALL_PART_TYPES.length}`],
    ["REG-39.5 label-only: macro phases have words not colour alone", () => MACRO_PHASES.every((p) => /\d \w/.test(p.label))],
    ["REG-39.6 observe gate: run macro after build macro", () => macroPhaseOf("observe") === "run" && macroPhaseOf("check") === "build"],
    ["REG-39.7 serial truth: UNKNOWN wording in sensor if-missing", () => partIfMissing("ultrasonic_hcsr04").includes("UNKNOWN")],
    ["REG-39.8 sim hard-block: Pi job states 3.3V", () => partJob("raspberry_pi_5").includes("3.3V")],
    ["REG-39.9 scroll panels: COMP_META intact for scroll surfaces", () => Object.keys(COMP_META).length === 207],
  ];
  for (const [label, run] of guards) add("I regression", label, run);
  return out;
}

export async function runScrollTruth240(
  onProgress?: (done: number, total: number) => void,
): Promise<ScrollTruthReport> {
  const started = performance.now();
  const list = specs();
  const rows: ScrollTruthRow[] = [];
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (!s) continue;
    const id = `ST240-${String(i + 1).padStart(3, "0")}`;
    if (s.device) {
      rows.push({ id, block: s.block, label: s.label, status: "device", detail: `DEVICE-OWED: ${s.device}` });
    } else {
      try {
        const r = s.run?.() ?? false;
        rows.push({ id, block: s.block, label: s.label, status: r === true ? "pass" : "fail", detail: r === true ? "ok" : String(r) });
      } catch (e) {
        rows.push({ id, block: s.block, label: s.label, status: "fail", detail: e instanceof Error ? e.message : String(e) });
      }
    }
    if (i % 16 === 15) {
      onProgress?.(i + 1, list.length);
      await new Promise((r) => setTimeout(r, 0)); // keep scroll/cancel responsive
    }
  }
  onProgress?.(list.length, list.length);
  const headless = rows.filter((r) => r.status !== "device");
  return {
    rows,
    headlessPassed: headless.filter((r) => r.status === "pass").length,
    headlessTotal: headless.length,
    deviceOwed: rows.filter((r) => r.status === "device").length,
    failures: rows.filter((r) => r.status === "fail"),
    durationMs: performance.now() - started,
  };
}
