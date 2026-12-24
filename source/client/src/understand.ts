// KRIYAAVID Circuit Lab — Understand-first derivation (original code).
// For every one of the 318 catalogue items: story (the item's own goal),
// Input → Brain → Output derived from the item's REAL solution parts,
// prediction prompt, and expected output shown BEFORE Run. Part job +
// if-missing lines for all 207 part types from one registry.
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import { COMP_META, type CompType, type Project } from "./circuit";
import { exactPartName, exactPartSpec } from "./partCatalog";
import type { MentorItem } from "./mentor";

// Plain Std-3 words (boss 2026-12-21: "mentor confuses small
// children"): one short sentence, no decide/act/signals jargon.
const JOB_BY_KIND: Record<string, (name: string) => string> = {
  board: (n) => `${n} is the brain. The ready code runs inside it.`,
  power: (n) => `${n} gives power, like a battery.`,
  input: (n) => `You touch or move ${n}. It tells the brain.`,
  sensor: (n) => `${n} feels light, heat or distance. It tells the brain a number.`,
  passive: (n) => `${n} is a helper. It keeps the other parts safe.`,
  module: (n) => `${n} is a ready helper board. It does one job.`,
  actuator: (n) => `${n} does the action: light, move or sound.`,
  display: (n) => `${n} shows words and numbers for you to read.`,
};
const MISSING_BY_KIND: Record<string, string> = {
  board: "No brain = nothing works.",
  power: "No power = nothing works.",
  input: "No touch part = the brain cannot hear you.",
  sensor: "No sensor = the brain does not know. It must say UNKNOWN.",
  passive: "No helper = a part can get hurt.",
  module: "No helper board = that job does not happen.",
  actuator: "No action part = nothing lights, moves or sounds.",
  display: "No display = you cannot see the answer.",
};
const JOB_OVERRIDE: Partial<Record<CompType, string>> = {
  led: "LED is a tiny lamp. Long leg is +. Short leg is −.",
  resistor: "Resistor slows the power. It keeps the LED safe.",
  breadboard: "Breadboard has many holes. Parts plug in. No soldering.",
  raspberry_pi_4: "Raspberry Pi 4: a small computer. It runs Python and talks to parts through GPIO pins (3.3V).",
  raspberry_pi_5: "Raspberry Pi 5: a small computer. It runs Python and talks to parts through GPIO pins (3.3V).",
  buzzer: "Buzzer makes beep sounds.",
  servo: "Servo is a motor. It turns and stops where code says.",
  pushbutton: "Pushbutton: press = yes. Let go = no.",
};

export function partJob(type: CompType): string {
  const meta = COMP_META[type];
  return JOB_OVERRIDE[type] ?? (JOB_BY_KIND[meta.kind]?.(meta.name) ?? `${meta.name}: part of the circuit.`);
}
export function partIfMissing(type: CompType): string {
  return MISSING_BY_KIND[COMP_META[type].kind] ?? "Without it, the circuit is incomplete.";
}
export const ALL_PART_TYPES = Object.keys(COMP_META) as CompType[];

export interface UnderstandCard {
  story: string;
  input: string;
  brain: string;
  output: string;
  ioText: string;
  predictQuestion: string;
  predictChoices: string[];
  expectedBeforeRun: string;
  parts: Array<{ type: CompType; name: string; exact: string; count: number; job: string; ifMissing: string }>;
}

const INPUT_KINDS = new Set(["input", "sensor"]);
const OUTPUT_KINDS = new Set(["actuator", "display"]);

export function understandCard(item: MentorItem, solution: Project): UnderstandCard {
  // Exact variant names everywhere (boss 2026-12-24, all parts):
  // Input/Brain/Output name the exact part, not the generic family.
  const names = (pred: (t: CompType) => boolean) =>
    [...new Set(solution.components
      .filter((c) => pred(c.type))
      .map((c) => exactPartName(c)))].join(" + ");
  const brain = names((t) => COMP_META[t].kind === "board")
    || (item.kind === "nocode" ? "Battery + switch/sensor (no brain chip)" : "Controller board");
  const input = names((t) => INPUT_KINDS.has(COMP_META[t].kind))
    || (item.kind === "nocode" ? "Switch, button or slider" : "The ready code's timing");
  const output = names((t) => OUTPUT_KINDS.has(COMP_META[t].kind)) || "Serial Monitor words";
  const serialLines = [...solution.code.matchAll(/Serial\.println?\s*\(\s*"([^"]*)"/g)]
    .map((m) => m[1]).filter(Boolean).slice(0, 3);
  const expected = item.expected
    ?? `Watch the bench: ${output} should respond when ${input} changes.${serialLines.length ? ` Serial should print lines like "${serialLines[0]}".` : ""}`;
  const short = (x: string) => x.replace("Arduino Uno R3 Board", "Arduino Uno R3");
  return {
    story: item.goal,
    input: short(input), brain: short(brain), output: short(output),
    ioText: `Input: ${input}. Brain: ${brain}. Output: ${output}.`,
    predictQuestion: item.predict
      ?? `First guess: you press Run. What will happen?`,
    predictChoices: ["It will work", "Something else will happen", "I do not know yet"],
    expectedBeforeRun: expected,
    // Exact variant rows (boss 2026-12-24): group by the exact
    // take-this-part name, so 220 ohm vs 470 ohm resistors, red vs
    // green LEDs and 3V vs 9V batteries are separate rows a student
    // can collect correctly at the beginning.
    parts: (() => {
      const rows = new Map<string, { type: CompType; name: string; exact: string; count: number; job: string; ifMissing: string }>();
      for (const c of solution.components) {
        const name = exactPartName(c);
        const row = rows.get(name);
        if (row) row.count++;
        else rows.set(name, {
          type: c.type, name, exact: exactPartSpec(c), count: 1,
          job: partJob(c.type), ifMissing: partIfMissing(c.type),
        });
      }
      return [...rows.values()];
    })(),
  };
}

// Ready-code law (boss 2026-12-21): no Code phase for students —
// every existing project loads with ready code by default, so the
// learner journey is Understand → Parts → Build → Run → Reflect.
export const MACRO_PHASES = [
  { id: "understand", label: "1 Understand" },
  { id: "parts", label: "2 Parts" },
  { id: "build", label: "3 Build" },
  { id: "run", label: "4 Run" },
  { id: "reflect", label: "5 Reflect" },
] as const;
export type MacroPhase = (typeof MACRO_PHASES)[number]["id"];

export function macroPhaseOf(stepPhase: string): MacroPhase {
  switch (stepPhase) {
    case "goal": case "safety": return "understand";
    case "parts": return "parts";
    case "place": case "wire": case "check": return "build";
    case "run": case "observe": case "test": return "run";
    default: return "reflect";
  }
}
