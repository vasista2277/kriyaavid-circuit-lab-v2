// KRIYAAVID Circuit Lab — Mentor engine (original clean-room code).
// One registry adapter normalises all 318 catalogue items (71 lessons +
// 30 classic + 100 new + 100 more + 7 examples + 10 Raspberry Pi pack,
// labelled separately). Steps are DERIVED from each item's real build() output —
// real parts, real wires (power → ground → signal → load) — never
// hand-written wiring. READY-CODE LAW (boss 2026-12-21: "dont give
// the coding to students for all existing projects just keep ready
// codes by defalt"): every one of the 318 catalogue projects loads
// with its ready code already in place, in every Mentor mode, and
// Mentor has NO coding/typing steps — students understand, collect
// parts, place, wire, check, Run and observe. Blocks + Code is
// visible and editable for students (boss final form): changing
// the present ready code is optional, never required, with
// Restore ready code; own new projects are fully editable too.
// The BenchDiff
// reads the live bench (placed/missing/extra parts, correct/missing/
// wrong-pin wires by net equivalence, Checks, code, run freshness) so
// the mentor only ever says "done" when the bench proves it.
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import {
BOARD_TYPES, COMP_META, EXAMPLES, PI_TYPES, boardLayout, buildGraph, expectedConnection,
logicalBoardPin, validateProject,
type Check, type Comp, type CompType, type Project,
} from "./circuit";
import { exactPartName, exactPartSpec, partMatchesExact } from "./partCatalog";
import { LESSONS71 } from "./lessons71";
import { PROJECTS30, type Project30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PI_PROJECTS } from "./piProjects";
import { PROJECTS_MORE100 } from "./projectsMore100";
import { NOCODE250 } from "./nocode250";
import { checkSketch } from "./simulator";
import { checkPiPython } from "./piPython";
import { safeGet, safeSet } from "./safeStorage";

export type ItemKind = "lesson" | "classic" | "new" | "more" | "example" | "pi" | "nocode";

export interface MentorItem {
  id: string;
  kind: ItemKind;
  kindLabel: string;
  title: string;
  band: string;
  goal: string;
  predict?: string;
  challenge?: string;
  expected?: string;
  model: "wired" | "simulated";
  safety?: string;
  isPi: boolean;
  build: () => Project;
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

function fromProject30(p: Project30, kind: ItemKind, kindLabel: string, i: number): MentorItem {
  return {
    id: `${kind}-${i + 1}-${slug(p.title)}`,
    kind, kindLabel,
    title: p.title,
    band: p.band,
    goal: p.goal,
    challenge: p.challenge,
    expected: p.expected,
    model: "wired",
    isPi: kind === "pi" || p.title.startsWith("Pi "),
    build: p.build,
  };
}

/** THE registry: 71 + 30 + 100 + 100 + 7 + 10 + 250 no-code = 568. Asserted in verify. */
export const MENTOR_ITEMS: MentorItem[] = [
  ...LESSONS71.map((l): MentorItem => ({
    id: `lesson-${l.meta.no}`,
    kind: "lesson",
    kindLabel: `Lesson #${l.meta.no}`,
    title: l.meta.title,
    band: `Std ${l.meta.band.replace("-", "–")}`,
    goal: l.goal,
    predict: l.predict,
    challenge: l.reflect,
    model: l.model,
    safety: l.meta.safety,
    isPi: false,
    build: l.build,
  })),
  ...PROJECTS30.map((p, i) => fromProject30(p, "classic", `Classic Project ${i + 1} of 30`, i)),
  ...PROJECTS100.map((p, i) => fromProject30(p, "new", `New Project ${i + 1} of 100`, i)),
  ...PROJECTS_MORE100.map((p, i) => fromProject30(p, "more", `100 More Project ${i + 1} of 100`, i)),
  ...EXAMPLES.map((e, i): MentorItem => ({
    id: `example-${slug(e.name)}`,
    kind: "example",
    kindLabel: `Example ${i + 1} of 7`,
    title: e.name,
    band: "Std 3–12",
    goal: `Build “${e.name}” from an empty bench and make it run.`,
    challenge: "Change one input (slider, button or switch), predict what changes, then Run again.",
    expected: "Run → the example circuit works on the bench and Serial shows live values.",
    model: "wired",
    isPi: false,
    build: e.build,
  })),
  ...PI_PROJECTS.map((p, i) => fromProject30(p, "pi", `Raspberry Pi ${i + 1} of 10`, i)),
  // 250 no-microcontroller / no-computer battery circuits (2026-12-23).
  ...NOCODE250.map((p, i) => fromProject30(p, "nocode", `No-Code Project ${i + 1} of 250 · ${p.family}`, i)),
];

export const mentorItemById = (id: string): MentorItem | undefined =>
  MENTOR_ITEMS.find((i) => i.id === id);

/** Mentor sync law (boss screenshot 2026-12-20 22:42 IST: Crane bench,
 *  Blink mentor): the mentor item must follow the LOADED project, on
 *  every path — catalogue load, saved load, import, undo, and the
 *  autosaved bench restored at startup. Project names carry a "#3 "
 *  lesson prefix or a collection prefix; strip those and match the
 *  catalogue title exactly. No match = student's own bench, keep the
 *  current mentor item (never guess). */
export function mentorItemIdForProjectName(name: string): string | null {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const bare = norm(name.replace(/^#\d+\s+/, ""));
  if (!bare || bare === "my circuit") return null;
  const hit = MENTOR_ITEMS.find((i) => norm(i.title) === bare);
  if (hit) return hit.id;
  // Example builds carry a longer bench name than their catalogue
  // title ("Blink + Button" bench, "Button LED" title). Without this
  // alias a restored/imported example bench kept the previous mentor
  // item — the Crane/Blink class of bug. Proof v3 link table checks
  // all 318 build names resolve to their own mentor id.
  const BUILD_NAME_ALIAS: Record<string, string> = {
    "blink + button": "example-button-led",
    "traffic light + pedestrian button": "example-traffic-light",
    "ultrasonic + oled": "example-ultrasonic-display",
  };
  return BUILD_NAME_ALIAS[bare] ?? null;
}

/** Find the mentor item a loaded Project30/example/lesson belongs to. */
export function mentorIdForProject30(p: Project30): string {
  const all: Array<[Project30[], ItemKind]> = [
    [NOCODE250, "nocode"], [PROJECTS_MORE100, "more"], [PROJECTS100, "new"], [PROJECTS30, "classic"], [PI_PROJECTS, "pi"],
  ];
  for (const [list, kind] of all) {
    const i = list.indexOf(p);
    if (i >= 0) return `${kind}-${i + 1}-${slug(p.title)}`;
  }
  const ex = EXAMPLES.findIndex((e) => e.name === p.title);
  if (ex >= 0) return `example-${slug(p.title)}`;
  return MENTOR_ITEMS[0]?.id ?? "lesson-1";
}

// ---------------------------------------------------------------- steps

export type Phase =
  | "goal" | "safety" | "parts" | "place" | "wire"
  | "check" | "run" | "observe" | "test" | "try" | "troubleshoot";

export const PHASE_LABEL: Record<Phase, string> = {
  goal: "Goal", safety: "Safety", parts: "Parts", place: "Place", wire: "Wire",
  check: "Check", run: "Run", observe: "Observe", test: "Test", try: "Try a change",
  troubleshoot: "Troubleshoot",
};

/** Canonical top-level rank: understand/goal → safety → parts → build
 *  (place/wire sub-phases, per-part micro-cycles) → check
 *  → run → observe → test → try-change → troubleshoot. No Code phase:
 *  the ready code is loaded by default (ready-code law). The learner UI
 *  shows ONE Build phase; place/wire live inside it. */
export const PHASE_RANK: Record<Phase, number> = {
  goal: 0, safety: 1, parts: 2, place: 3, wire: 3,
  check: 4, run: 5, observe: 6, test: 7, try: 8, troubleshoot: 9,
};

export interface MentorStep {
  id: string;
  phase: Phase;
  /** Derived from phase via PHASE_RANK — never hand-set. */
  phaseRank: number;
  /** Build sub-phase only: place | wire. */
  subphase?: "place" | "wire";
  /** 1..M position of this part in build order (build steps). */
  componentIndex?: number;
  title: string;
  body: string;
  why?: string;
  hints: [string, string, string];
  /** Solution component this step is about (for highlight matching). */
  solCompId?: string;
  compType?: CompType;
  /** Wire step endpoints in solution terms. */
  wire?: { fromComp: string; fromPin: string; toComp: string; toPin: string; color: string };
}

export interface MentorPlan {
  item: MentorItem;
  solution: Project;
  steps: MentorStep[];
  partsList: Array<{ type: CompType; name: string; spec: string; count: number; labels: string[]; solIds: string[] }>;
}

const WIRE_COLOR_NAME: Record<string, string> = {
  "#e63946": "red", "#f4a261": "orange", "#ffd60a": "yellow",
  "#2ec46b": "green", "#2d7bff": "blue", "#9b5de5": "purple",
  "#111111": "black", "#f1fa8c": "pale yellow",
};
export const wireColorName = (hex: string) => WIRE_COLOR_NAME[hex.toLowerCase()] ?? "coloured";

/** Legacy saved variants for fixed-identity LED families are
 *  never shown as a selector value (count = identity). */
const FIXED_IDENTITY = new Set<string>([
  "rgb_led", "neopixel_strip", "led_ring_12", "led_ring_16",
  "traffic_light_module",
]);
export const variantShown = (type: CompType) => !FIXED_IDENTITY.has(type);

const KIND_ORDER: Record<string, number> = {
  board: 0, power: 1, input: 2, sensor: 3, passive: 4, module: 5, actuator: 6, display: 7,
};

function zoneHint(c: Comp, all: Comp[]): string {
  const xs = all.map((x) => x.x), zs = all.map((x) => x.z);
  const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const midZ = (Math.min(...zs) + Math.max(...zs)) / 2;
  const lr = c.x < midX - 0.4 ? "left" : c.x > midX + 0.4 ? "right" : "middle";
  const tb = c.z < midZ - 0.3 ? "top" : c.z > midZ + 0.3 ? "bottom" : "centre";
  return tb === "centre" && lr === "middle" ? "centre of the bench" : `${tb}-${lr} of the bench`;
}

/** Wire teaching order: power rails → part power → ground → signal → load. */
function wireRank(pinA: string, pinB: string): number {
  const pins = [pinA, pinB];
  const isRail = (p: string) => /^[+-]\d+$/.test(p);
  if (pins.some((p) => p === "5V" || p === "3V3" || p === "VIN") && pins.some(isRail)) return 0;
  if (pins.some((p) => p === "GND") && pins.some(isRail)) return 1;
  if (pins.some((p) => p === "VCC" || p === "3V3" || p === "VIN" || p === "+")) return 2;
  if (pins.some((p) => p === "GND" || p === "-")) return 3;
  if (pins.some((p) => /^(SDA|SCL|TX|RX|TRIG|ECHO|OUT|SIG|DATA|DIN)$/.test(p))) return 4;
  return 5;
}

/** Bounded LRU plan cache (Device-29 B2K-1759): generating all 318
 *  plans must not retain all 318 solutions/steps in heap forever. */
const PLAN_CACHE_MAX = 20;
const planCache = new Map<string, MentorPlan>();
export function mentorCacheSize(): number {
  return planCache.size;
}
export function clearMentorCache(): void {
  planCache.clear();
}

export function buildMentorPlan(item: MentorItem): MentorPlan {
  const cached = planCache.get(item.id);
  if (cached) {
    planCache.delete(item.id);
    planCache.set(item.id, cached); // LRU touch
    return cached;
  }
  const solution = item.build();
  const byId = new Map(solution.components.map((c) => [c.id, c]));
  const steps: MentorStep[] = [];
  const add = (s: Omit<MentorStep, "id" | "phaseRank">) =>
    steps.push({
      ...s, phaseRank: PHASE_RANK[s.phase],
      id: `${item.id}#${steps.length}-${s.phase}`,
    });

  // Parts grouped by EXACT variant (boss 2026-12-24: resistor ohm,
  // battery volts, switch rating, LED colour must show at the
  // beginning so students take the correct component first).
  const grouped = new Map<string, Comp[]>();
  for (const c of solution.components) {
    const key = exactPartName(c);
    const list = grouped.get(key) ?? [];
    list.push(c);
    grouped.set(key, list);
  }
  const partsList = [...grouped.values()]
    .sort((a, b) => (KIND_ORDER[COMP_META[a[0]!.type].kind] ?? 9) - (KIND_ORDER[COMP_META[b[0]!.type].kind] ?? 9))
    .map((list) => ({
      type: list[0]!.type, name: exactPartName(list[0]!), spec: exactPartSpec(list[0]!),
      count: list.length, labels: list.map((c) => exactPartName(c)),
      solIds: list.map((c) => c.id),
    }));

  add({
    phase: "goal",
    title: `Goal: ${item.title}`,
    // Prediction-leak fix (10-lane register 2026-12-24): the expected
    // output is NOT in the Goal body — a student must predict before
    // Mentor reveals what "working" looks like (Run/Observe steps).
    body: `${item.goal}${item.predict ? `\n\nPredict first: ${item.predict}` : ""}${item.model === "simulated" ? "\n\nThis is a simulated model — virtual parts and sliders teach the logic safely. No real network, account or hazard." : ""}${item.isPi ? "\n\nRaspberry Pi truth: GPIO is 3.3V only (5V into a GPIO pin damages a real Pi), there is no analog input, and the program is Python (gpiozero), not an Arduino sketch." : ""}`,
    why: item.kind === "nocode"
      ? "No microcontroller, no computer, no code in this project. Battery/solar power, a switch/button/sensor and wires do all the work. Low-voltage, teacher-supervised."
      : item.safety ? `Safety: ${item.safety}. Low-voltage, teacher-supervised. When you start this project, its ready code loads by default — coding is optional, never required.` : "Low-voltage bench work, teacher-supervised. When you start this project, its ready code loads by default. Your job: build, wire, Run, observe. Blocks + Code is editable only if you want.",
    hints: ["Read the goal out loud.", "Say what you think will happen when you press Run.", "Look at the parts list next — every part has one job in this goal."],
  });

  // Explicit Safety step for every one of the 568 (10-lane register:
  // safety was only a line inside Goal). Specifics follow the real
  // parts in this build — motor/buzzer/relay/battery/laser/Pi.
  {
    const types = new Set(solution.components.map((c) => c.type));
    const has = (...ts: string[]) => ts.some((t) => types.has(t as CompType));
    const lines = [
      "• Low-voltage only: battery / board 5V / 3.3V. NEVER mains (wall-socket) wiring, never a bare LiPo cell without its protection board, and a teacher checks the real circuit before power.",
      "• Power off while wiring. Check + and − twice — a reversed battery or a + wire touching a − rail is a short circuit.",
    ];
    if (has("dc_motor", "dc_gear_motor", "fan", "water_pump", "water_pump_12v", "peristaltic_pump", "air_pump", "servo", "servo_mg996r", "servo_fs90r", "stepper_motor", "stepper_nema17", "vibration_motor", "brushless_motor"))
      lines.push("• Motors/fans/pumps: keep fingers, hair and wires clear of moving parts; a motor needs its driver/transistor + flyback diode on a real bench — never straight from a board pin.");
    if (has("buzzer", "speaker"))
      lines.push("• Buzzer/speaker: it can be loud close to ears — hold it away, and stop if it hurts.");
    if (has("relay", "relay_2channel", "relay_4channel", "solenoid"))
      lines.push("• Relay/solenoid: the coil side is low-voltage here; NEVER switch mains loads with it in class.");
    if (has("laser_module_ky008"))
      lines.push("• Laser module: simulation only — never aim a real laser at eyes.");
    if (item.isPi)
      lines.push("• Raspberry Pi GPIO is 3.3V only: 5V into a GPIO pin damages a real Pi.");
    if (item.safety) lines.push(`• This project: ${item.safety}.`);
    add({
      phase: "safety",
      title: "Safety first — read before you build",
      body: lines.join("\n"),
      why: "Real labs check safety before parts. This step finishes only when you tap that you read it.",
      hints: ["Read every line out loud.", "Find the + and − on your power part.", "Teacher-supervised, low-voltage only — always."],
    });
  }

  add({
    phase: "parts",
    title: `Collect ${solution.components.length} parts`,
    body: partsList.map((p) => `• ${p.count}× ${p.name} — take exactly: ${p.spec}`).join("\n"),
    why: "Take the exact variant first: resistor ohm, battery volts, switch rating and LED colour must match the list — a wrong variant is the wrong part. Tap ＋ Parts, search the part, set its variant, then place it.",
    hints: ["Open ＋ Parts and search each exact name.", "Check ohm / volts / colour / rating before placing.", "The checklist ticks itself only when the exact part lands on your bench."],
  });

  // Build phase = per-part micro-cycles (place → wire → check it
  // in your head, next part), board + breadboard first. Place and
  // wire are SUB-phases of Build (one learner-facing phase), so
  // top-level rank stays monotonic while a Std 3 learner finishes
  // one part at a time. Invariants: a wire is emitted only after
  // BOTH endpoint parts are placed (orderAudit proves it).
  const placeOrder = [...solution.components].sort(
    (a, b) => (KIND_ORDER[COMP_META[a.type].kind] ?? 9) - (KIND_ORDER[COMP_META[b.type].kind] ?? 9));
  const placedIds = new Set<string>();
  const emittedWires = new Set<string>();
  let wireNo = 0;
  const emitWire = (w: (typeof solution.wires)[number]) => {
    if (emittedWires.has(w.id)) return;
    emittedWires.add(w.id);
    wireNo++;
    const f = byId.get(w.from.comp), t = byId.get(w.to.comp);
    const fName = f ? exactPartName(f) : "?", tName = t ? exactPartName(t) : "?";
    const rank = wireRank(w.from.pin, w.to.pin);
    const kindWord = rank <= 1 ? "power rail" : rank === 2 ? "power" : rank === 3 ? "ground" : rank === 4 ? "signal" : "load";
    add({
      phase: "wire", subphase: "wire",
      componentIndex: Math.max(1, placedIds.size),
      title: `Wire ${wireNo}/${solution.wires.length}: ${fName} ${w.from.pin} → ${tName} ${w.to.pin}`,
      body: `Connect ${fName} pin ${w.from.pin} to ${tName} pin ${w.to.pin} with a ${wireColorName(w.color)} wire (${kindWord} wire). Drag from one pin dot to the other, or tap the first pin then tap the second. Check: the wire must touch both pins.${/^[+-]\d+$/.test(w.from.pin) || /^[+-]\d+$/.test(w.to.pin) ? " Breadboard rail holes with the same sign (+ or −) are all one connection — any hole on that rail counts." : ""}${/^\d+[a-j]$/.test(w.from.pin) || /^\d+[a-j]$/.test(w.to.pin) ? " Breadboard row holes: a–e in one numbered row are joined, f–j are joined, and the centre gap separates them — same row + same side counts, across the gap does not." : ""}${[w.from.pin, w.to.pin].some((p) => p === "GND" || /^-\d+$/.test(p)) ? " Ground is ground: an equivalent ground hole also counts — controller GND, battery −, or any − rail hole (once the − rail is wired to ground)." : ""}${[w.from.pin, w.to.pin].some((p) => p === "5V" || /^\+\d+$/.test(p)) ? " 5V is 5V: an equivalent 5V hole also counts — board 5V or any + rail hole (once the + rail is wired to 5V). Never 3.3V instead of 5V." : ""}`,
      why: `${w.from.pin} expects ${expectedConnection(w.from.pin)}; ${w.to.pin} expects ${expectedConnection(w.to.pin)}.`,
      hints: [
        `Find ${fName} and its ${w.from.pin} pin — tap "Show me where".`,
        `Drag from ${fName} ${w.from.pin} to ${tName} ${w.to.pin}. Wrong end? Tap the wire and delete it, then retry.`,
        `Or select ${fName} and use ⚡ Quick connect — it makes a real wire in the netlist, same as dragging.`,
      ],
      solCompId: w.from.comp, compType: f?.type,
      wire: { fromComp: w.from.comp, fromPin: w.from.pin, toComp: w.to.comp, toPin: w.to.pin, color: w.color },
    });
  };
  for (const c of placeOrder) {
    const meta = COMP_META[c.type];
    add({
      phase: "place", subphase: "place",
      componentIndex: placedIds.size + 1,
      title: `Place: ${exactPartName(c)}`,
      body: `Build · part ${placedIds.size + 1} of ${placeOrder.length}: add one ${exactPartName(c)} to the ${zoneHint(c, solution.components)}. Take exactly: ${exactPartSpec(c)}. Place this part, wire it next, check it, then the next part.`,
      why: meta.kind === "board"
        ? "The board is the brain — the ready code runs here and every signal wire ends here."
        : meta.kind === "power"
          ? "Power parts feed the circuit. Check + and − before wiring."
          : `This part's job: ${meta.spec}.`,
      hints: [
        `Search "${meta.name}" in ＋ Parts, then set the exact variant: ${exactPartSpec(c)}.`,
        `Tap the ${meta.name} tile — it lands on the bench, then drag it to the ${zoneHint(c, solution.components)}.`,
        "Exact position does not matter — only the wiring matters. Place it anywhere with room for wires.",
      ],
      solCompId: c.id, compType: c.type,
    });
    placedIds.add(c.id);
    const mine = solution.wires
      .filter((w) => (w.from.comp === c.id || w.to.comp === c.id) &&
        placedIds.has(w.from.comp) && placedIds.has(w.to.comp))
      .sort((a, b) => wireRank(a.from.pin, a.to.pin) - wireRank(b.from.pin, b.to.pin));
    for (const w of mine) emitWire(w);
  }
  // Safety net: any wire not yet emitted (both ends placed by now).
  for (const w of solution.wires) emitWire(w);

  // Ready-code law: NO code steps here. The project's ready code is
  // loaded by default in every mode (see startMentorItem / catalogue
  // loads in App.tsx); Mentor goes straight from Build to Check.

  add({
    phase: "check",
    title: "Check my build",
    body: item.kind === "nocode"
      ? "Tap “Check my build” below. The mentor compares your bench with the goal circuit — missing parts, missing wires, wrong pins — and Checks verifies battery power, ground and shorts. There is no code in this project: Run simply powers the circuit."
      : "Tap “Check my build” below. The mentor compares your bench with the goal circuit — missing parts, missing wires, wrong pins — and Checks verifies power, ground and shorts. The ready code loads by default with this project, so coding is never required — Blocks + Code is editable only if you want, with Restore ready code. Run stays blocked while real problems exist, so Serial can never show fake readings.",
    why: "Checking before power is the real-lab habit: teacher verifies wiring, then power.",
    hints: ["Fix one problem at a time, top first.", "A red problem names the exact part and pin.", "Advice notes are real-life safety tips — they do not block Run."],
  });
  add({
    phase: "run",
    title: "Press ▶ Run",
    body: `Press the big ▶ Run button at the top. It starts in its normal/rest state first — alarm and motor projects do not start triggered. ${item.expected ? `Watch for: ${item.expected}` : solution.explanation?.length ? `Watch for: ${solution.explanation.slice(0, 2).join(" ")}` : "Watch the bench parts and the Serial Monitor."} ${(() => {
      const sliders = solution.components.filter((c) => c.props.unit || c.type === "potentiometer");
      const switches = solution.components.filter((c) => ["switch", "toggle_switch", "microswitch", "tilt_switch", "reed_switch", "limit_switch", "float_switch", "magnetic_door_sensor"].includes(c.type));
      const buttons = solution.components.filter((c) => c.type === "pushbutton" || c.type === "arcade_button");
      const ultras = solution.components.filter((c) => c.type === "ultrasonic_hcsr04");
      const swParts = solution.components.filter((c) => c.type === "joystick" || c.type === "rotary_encoder");
      const names = [
        ...buttons.map((c) => `press/hold the ${c.props.label ?? "button"} button under the bench (release before pressing again)`),
        ...switches.map((c) => `flip ${c.props.label ?? c.type} ON/OFF (on the bench or in the controls bar under the bench)`),
        ...ultras.map((c) => `slide the ${c.props.label ?? "Ultrasonic"} distance slider under the bench`),
        ...swParts.map((c) => `press the ${c.props.label ?? c.type} SW button under the bench`),
        ...sliders.map((c) => `slide the ${c.props.label ?? c.type} slider${c.props.unit ? ` (${c.props.unit})` : ""} in the controls bar under the bench`),
      ];
      return names.length
        ? `Your exact controls for this build: ${names.join("; ")}. A switch OFF, button released, or slider in the normal zone means output OFF/rest — that is correct, not broken.${item.kind === "nocode" ? " There is no code and no Serial in this project — the battery, wires and your hands do all the work." : " Serial names the exact next action."}`
        : item.kind === "nocode"
          ? "This build runs by itself once powered — watch the bench output."
          : "This build runs by itself — watch the bench and Serial.";
    })()}`,
    why: item.kind === "nocode"
      ? "Run powers the battery circuit. Switches, buttons and sliders then change the output live — that is the whole lesson, no code anywhere."
      : "Run starts the simulated board. Editing wiring or code while running stops it and marks Serial STALE — old readings are never shown as new.",
    hints: ["Run button is top-left, always visible.", "Blocked? Checks opened with the reason — fix that wire first.", "Nothing moves? Check the Observe step — it routes you to fixes."],
  });
  add({
    phase: "observe",
    title: "Observe: does it match?",
    body: `Compare what you see with your prediction.${item.expected ? ` Expected: ${item.expected}` : solution.explanation?.length ? ` Expected: ${solution.explanation.slice(0, 2).join(" ")}` : ""} First check the normal/rest state, then use the exact control named in the Run step and watch the output change.${item.kind === "nocode" ? " No code, no Serial — the output part itself (LED, buzzer, motor) is your reading." : " Read the Serial Monitor: live values only while running; STALE means you changed something after Run; UNKNOWN means a sensor is not connected — never a made-up number."}`,
    why: "Scientists compare prediction vs observation. A mismatch is information, not failure.",
    hints: item.kind === "nocode"
      ? ["Move one switch/button/slider and watch the output change.", "Output OFF at rest is correct — trigger the control named in Run.", "Nothing changes? Check my build names the missing wire."]
      : ["Move one slider/button and watch Serial change.", "STALE? Press Run again for fresh readings.", "UNKNOWN? A sensor wire is missing — Check my build names it."],
  });
  // Explicit Test step for every project (10-lane register): trigger
  // the input, watch the output, return to rest — a build that only
  // works in one state is not tested yet.
  add({
    phase: "test",
    title: "Test it: trigger, then back to rest",
    body: item.kind === "nocode"
      ? "Test both states: (1) rest state — switch OFF / button released / slider normal: output must be OFF/rest. (2) trigger state — flip/hold/move the exact control named in the Run step: output must change. (3) back to rest: output must return. All three correct = tested. Then tap “I tested both states” below."
      : "Test both states while it runs: (1) rest state — button released / slider normal: output and Serial must show the normal state. (2) trigger state — use the exact control named in the Run step: output and Serial must change. (3) back to rest: both must return. All three correct = tested. Then tap “I tested both states” below.",
    why: "Engineers test rest AND triggered states. An alarm that never turns off, or a motor that never stops, fails the test even if it once worked.",
    hints: ["Rest first, trigger second, rest again.", "Watch the output part itself, not just Serial.", "Stuck ON or stuck OFF? Troubleshoot step names the fix order."],
  });
  add({
    phase: "try",
    title: "Try one change",
    // Ready-code law: Mentor never requires a code edit here.
    // The experiment is one change — a real input on the bench,
    // or an optional Blocks + Code edit — then Run and observe.
    body: item.kind === "nocode"
      ? "Change ONE thing — flip a switch, hold/release a button, move a sensor slider, swap the LED colour in its part card, or change one wire's colour (tap the wire, pick a colour — that counts as your change). First say your prediction, then watch the output change live.\n\nOne change at a time — that is how you know what caused what. There is no code to edit in this project."
      : "Change ONE thing — move a slider, press or release a button, flip a switch, cover/uncover a sensor, change a part setting (like LED colour) in its part card, change one wire's colour (tap the wire, pick a colour — that counts), or, only if you want, edit one thing in Blocks + Code. First say your prediction, then press ▶ Run and watch the bench and Serial.\n\nOne change at a time — that is how you know what caused what. Coding is optional: the ready code works as it is, and Restore ready code brings it back.",
    why: "Changing one variable is the core experiment skill, Std 3 to Std 12.",
    hints: ["Pick the smallest change you can think of.", "Say your prediction before pressing Run.", "Undo (Ctrl+Z) brings your working build back."],
  });
  add({
    phase: "troubleshoot",
    title: "If it does not work",
    // No-code projects have no board, code or Serial: troubleshoot
    // the battery circuit itself (power rail, switch/sensor, load).
    body: item.kind === "nocode" ? [
      "• Output does nothing → battery + wire to the breadboard + rail, or battery − to the − rail, is missing or swapped. Power first, ground second, switch/sensor third.",
      "• LED dark → polarity (+ leg through the exact resistor from Get these parts, − leg to the − rail) or the switch/button/sensor is still in its rest state — trigger the exact control named in the Run step.",
      "• Buzzer/motor silent → its + wire must reach the switch/sensor output and its − wire the − rail; check the part is the exact variant from Get these parts (for example Buzzer · active 5V on a Battery Pack 5V).",
      "• Works only sometimes → a wire is on the wrong breadboard rail hole, or the slider (sunlight/sensor/knob) is at its rest end. Move one control at a time and watch.",
      "• Still stuck → tap “I'm stuck” below: the mentor re-checks your whole build and jumps to the first real problem. Teacher checks the real battery circuit before power — low-voltage only, never mains.",
    ].join("\n") : [
      "• Part does nothing → its VCC/power or GND wire is missing or swapped. Power first, ground second, signal third.",
      "• LED dark → polarity (+ leg to signal through a 220Ω resistor, − leg to GND) or its wire is on the wrong pin for the ready code.",
      "• Serial UNKNOWN / 0 → sensor signal wire missing or on the wrong pin. Reconnect, then Run again — readings never resume by themselves.",
      "• Serial STALE → you edited after Run. Press Run for fresh, truthful readings.",
      item.isPi
        ? "• Pi GPIO silent → check your wire is on the GPIO pin the ready Python program uses, and never feed 5V into a GPIO (3.3V only, no analog input). I2C on Pi is SDA→GPIO2, SCL→GPIO3."
        : solution.components.some((c) => c.type === "esp32" || c.type === "esp32_s3_board")
          ? "• I2C display blank → ESP32 SDA→GPIO21, SCL→GPIO22 (never input-only GPIO36/39), plus VCC and GND."
          : "• I2C display blank → SDA→A4, SCL→A5 on Uno (swapped SDA/SCL is the classic), plus VCC and GND.",
      "• Still stuck → tap “I'm stuck” below: the mentor re-checks your whole build and jumps to the first real problem.",
    ].join("\n"),
    why: item.kind === "nocode"
      ? "Every fault has a cause you can find: battery power, ground rail, switch/sensor, load — in that order."
      : "Every fault has a cause you can find: power, ground, signal, ready-code pin, in that order.",
    hints: ["Check power and ground before anything clever.", "Compare each wire pin with the pin Mentor named for it, one by one.", "Use Check my build — it names the exact part and pin."],
  });

  const plan: MentorPlan = { item, solution, steps, partsList };
  planCache.set(item.id, plan);
  while (planCache.size > PLAN_CACHE_MAX) {
    const oldest = planCache.keys().next().value;
    if (oldest === undefined) break;
    planCache.delete(oldest);
  }
  return plan;
}

// ------------------------------------------------------------- BenchDiff

export interface WireVerdict {
  stepId: string;
  status: "correct" | "missing" | "wrong-pin";
  detail: string;
}

export interface BenchDiff {
  placed: Array<{ type: CompType; name: string; have: number; need: number; extra: number; solIds: string[] }>;
  missingParts: string[];
  extraParts: string[];
  wires: WireVerdict[];
  wiresCorrect: number;
  wiresTotal: number;
  /** Live wires that are not part of the goal circuit (boss live-tab
   *  error 2026-12-24: Lesson 3 said "all 18 wires correct" with 21
   *  wires on the bench). Named so the student can remove exactly
   *  those. Electrically-equivalent ground/rail/row-junction wires
   *  are accounted, never listed here. */
  extraWires: string[];
  problems: Check[];
  codeError: string | null;
  codeMatches: boolean;
  checksClean: boolean;
}

const railSign = (pin: string): string | null =>
  /^\+/.test(pin) ? "+" : /^-/.test(pin) ? "-" : null;

/** Canonical pin class: breadboard rail sign, breadboard row bank
 *  (a–e joined, f–j joined, centre gap separates), duplicate ground/
 *  common holes, and logical board pin (GND2→GND, VIN→5V, SDA→A4…). */
function pinClass(type: CompType, pin: string): string {
  if (type === "breadboard") {
    const sign = railSign(pin);
    if (sign) return `${sign}rail`;
    const m = /^(\d+)([a-j])$/.exec(pin);
    if (m) return `${m[1]}${"abcde".includes(m[2] ?? "a") ? "L" : "R"}`;
    return pin;
  }
  if (pin === "GND2" || pin === "S-GND" || pin === "LED-GND") return "GND";
  if (pin === "COM2") return "COM";
  return logicalBoardPin(type, pin);
}

/** Pin equivalence: same canonical class (rail, row bank, logical). */
function pinEq(type: CompType, a: string, b: string): boolean {
  return pinClass(type, a) === pinClass(type, b);
}

export function diffBench(plan: MentorPlan, live: Project): BenchDiff {
  const sol = plan.solution;
  const solById = new Map(sol.components.map((c) => [c.id, c]));
  const liveById = new Map(live.components.map((c) => [c.id, c]));
  const liveByType = new Map<CompType, Comp[]>();
  for (const c of live.components) {
    const l = liveByType.get(c.type) ?? [];
    l.push(c);
    liveByType.set(c.type, l);
  }

  // Net equivalence: reachable node set per live pin (wires +
  // breadboard rails/rows only — traversing resistors/buttons would
  // let a missing wire pass through other parts).
  const graph = buildGraph(live, new Set());
  const reachCache = new Map<string, Set<string>>();
  const reach = (node: string): Set<string> => {
    let hit = reachCache.get(node);
    if (!hit) {
      hit = new Set<string>();
      const queue = [node];
      while (queue.length) {
        const cur = queue.pop() as string;
        if (hit.has(cur)) continue;
        hit.add(cur);
        for (const e of graph.get(cur) ?? []) {
          if (e.via !== "wire" && e.via !== "breadboard") continue;
          if (!hit.has(e.to)) queue.push(e.to);
        }
      }
      reachCache.set(node, hit);
    }
    return hit;
  };
  const nodeOf = (c: Comp, pin: string) => `${c.id}:${logicalBoardPin(c.type, pin)}`;
  /** Every graph node that is electrically this terminal: the pin
   *  itself plus same-rail / same-row-bank breadboard holes. */
  const terminalNodes = (c: Comp, pin: string): string[] => {
    if (c.type !== "breadboard") return [nodeOf(c, pin)];
    const sign = railSign(pin);
    if (sign) return Array.from({ length: 14 }, (_, i) => `${c.id}:${sign}${i + 1}`);
    const m = /^(\d+)([a-j])$/.exec(pin);
    if (m) {
      const bank = "abcde".includes(m[2] ?? "a") ? "abcde" : "fghij";
      return bank.split("").map((ch) => `${c.id}:${m[1]}${ch}`);
    }
    return [nodeOf(c, pin)];
  };
  const wireSteps = plan.steps.filter((s) => s.phase === "wire" && s.wire);
  const wireConnected = (
    assign: ReadonlyMap<string, string>,
    w: NonNullable<MentorStep["wire"]>,
    expand?: (c: Comp, pin: string) => string[],
  ): boolean => {
    const fromLive = liveById.get(assign.get(w.fromComp) ?? "");
    const toLive = liveById.get(assign.get(w.toComp) ?? "");
    if (!fromLive || !toLive) return false;
    const fromNodes = expand ? expand(fromLive, w.fromPin) : terminalNodes(fromLive, w.fromPin);
    const toNodes = new Set(expand ? expand(toLive, w.toPin) : terminalNodes(toLive, w.toPin));
    return fromNodes.some((n) => {
      const net = reach(n);
      return [...toNodes].some((t) => net.has(t));
    });
  };

  // Instance assignment (boss live-tab error 2026-12-24): duplicate
  // parts (two amber LEDs, step lights) were matched by TYPE, so a
  // later duplicate's wire read "correct" before it was made and an
  // earlier wire triggered false wrong-pin messages. Now each
  // solution part is assigned ONE distinct placed instance (exact
  // variant only), chosen to maximise correct wires, and every wire
  // verdict judges its own assigned instances.
  const candidates = new Map<string, Comp[]>();
  for (const sc of sol.components) {
    candidates.set(sc.id, (liveByType.get(sc.type) ?? [])
      .filter((lc) => partMatchesExact(lc, sc)));
  }
  const wiresBySolComp = new Map<string, number[]>();
  wireSteps.forEach((s, i) => {
    const w = s.wire as NonNullable<MentorStep["wire"]>;
    for (const end of [w.fromComp, w.toComp]) {
      const l = wiresBySolComp.get(end) ?? [];
      if (!l.includes(i)) l.push(i);
      wiresBySolComp.set(end, l);
    }
  });
  const order = [...sol.components]
    .sort((a, b) => (candidates.get(a.id)?.length ?? 0) - (candidates.get(b.id)?.length ?? 0));
  let bestAssign = new Map<string, string>();
  let bestAssigned = -1;
  let bestCorrect = -1;
  let nodes = 0;
  const NODE_CAP = 80000;
  const dfs = (
    idx: number,
    assign: Map<string, string>,
    used: Set<string>,
    assigned: number,
    correct: number,
    counted: Set<number>,
  ): void => {
    if (nodes++ > NODE_CAP) return;
    if (idx >= order.length) {
      if (assigned > bestAssigned || (assigned === bestAssigned && correct > bestCorrect)) {
        bestAssigned = assigned;
        bestCorrect = correct;
        bestAssign = new Map(assign);
      }
      return;
    }
    // Branch-and-bound: cannot beat the best assignment found.
    const remaining = order.length - idx;
    if (assigned + remaining < bestAssigned) return;
    if (assigned + remaining === bestAssigned
      && correct + (wireSteps.length - counted.size) <= bestCorrect) return;
    const sc = order[idx] as Comp;
    const cands = (candidates.get(sc.id) ?? []).filter((lc) => !used.has(lc.id));
    if (cands.length === 0) {
      dfs(idx + 1, assign, used, assigned, correct, counted);
      return;
    }
    for (const lc of cands) {
      assign.set(sc.id, lc.id);
      used.add(lc.id);
      let gained = 0;
      const newly: number[] = [];
      for (const wi of wiresBySolComp.get(sc.id) ?? []) {
        if (counted.has(wi)) continue;
        const w = wireSteps[wi]?.wire as NonNullable<MentorStep["wire"]>;
        if (assign.has(w.fromComp) && assign.has(w.toComp)) {
          counted.add(wi);
          newly.push(wi);
          if (wireConnected(assign, w)) gained++;
        }
      }
      dfs(idx + 1, assign, used, assigned + 1, correct + gained, counted);
      for (const wi of newly) counted.delete(wi);
      assign.delete(sc.id);
      used.delete(lc.id);
      if (nodes > NODE_CAP) return;
    }
  };
  dfs(0, new Map(), new Set(), 0, 0, new Set());
  const assign = bestAssign;
  const assignedLive = new Set(assign.values());
  const solOfLive = new Map([...assign.entries()].map(([s, l]) => [l, s]));

  const placed = plan.partsList.map((p) => {
    const have = p.solIds.filter((id) => assign.has(id)).length;
    const typeTotal = liveByType.get(p.type)?.length ?? 0;
    return { type: p.type, name: p.name, have, need: p.count, extra: Math.max(0, typeTotal - p.count), solIds: p.solIds };
  });
  const missingParts = placed.filter((p) => p.have < p.need)
    .map((p) => `${p.name} (${p.have}/${p.need} placed)`);
  const extraParts = live.components
    .filter((c) => !assignedLive.has(c.id))
    .map((c) => exactPartName(c));

  // Ground / 5V equivalence terminals (step text promises these
  // count): a ground step is satisfied by controller GND, battery −
  // or any − rail hole; a 5V step by board 5V or any + rail hole.
  const groundNodes: string[] = [];
  const supply5Nodes: string[] = [];
  for (const [solId, liveId] of assign) {
    const sc = solById.get(solId);
    const lc = liveById.get(liveId);
    if (!sc || !lc) continue;
    if (BOARD_TYPES.has(sc.type)) {
      groundNodes.push(nodeOf(lc, "GND"));
      supply5Nodes.push(nodeOf(lc, "5V"));
    } else if (sc.type === "breadboard") {
      groundNodes.push(...terminalNodes(lc, "-1"));
      supply5Nodes.push(...terminalNodes(lc, "+1"));
    } else if (sc.type === "battery" || sc.type === "aa_battery_pack"
      || sc.type === "nine_volt_battery" || sc.type === "solar_panel") {
      groundNodes.push(nodeOf(lc, "-"));
    }
  }
  const isGroundPin = (type: CompType, pin: string) =>
    pinClass(type, pin) === "GND" || pinClass(type, pin) === "-rail";
  const isSupply5Pin = (type: CompType, pin: string) =>
    pinClass(type, pin) === "5V" || pinClass(type, pin) === "+rail";
  const terminalNodesFull = (c: Comp, pin: string): string[] => {
    const base = terminalNodes(c, pin);
    if (isGroundPin(c.type, pin)) return [...base, ...groundNodes];
    if (isSupply5Pin(c.type, pin)) return [...base, ...supply5Nodes];
    return base;
  };

  const wires: WireVerdict[] = wireSteps.map((step) => {
    const w = step.wire as NonNullable<MentorStep["wire"]>;
    const solFrom = solById.get(w.fromComp), solTo = solById.get(w.toComp);
    if (!solFrom || !solTo) return { stepId: step.id, status: "missing", detail: "Solution wire unavailable." };
    const label = `${exactPartName(solFrom)} ${w.fromPin} → ${exactPartName(solTo)} ${w.toPin}`;
    const fromLive = liveById.get(assign.get(w.fromComp) ?? "");
    const toLive = liveById.get(assign.get(w.toComp) ?? "");
    if (!fromLive || !toLive) {
      const missing = !fromLive ? exactPartName(solFrom) : exactPartName(solTo);
      return { stepId: step.id, status: "missing", detail: `${label} — place ${missing} first.` };
    }
    if (wireConnected(assign, w, terminalNodesFull)) {
      return { stepId: step.id, status: "correct", detail: `${label} ✓ connected.` };
    }
    // Wrong-pin: a wire touches THIS assigned instance but lands on
    // a wrong pin while its other end is the assigned partner.
    for (const lw of live.wires) {
      const ends = [lw.from, lw.to];
      for (const end of ends) {
        const other = ends.find((e) => e !== end);
        if (!other) continue;
        if (end.comp === fromLive.id && !pinEq(solFrom.type, end.pin, w.fromPin)
          && other.comp === toLive.id && pinEq(solTo.type, other.pin, w.toPin)) {
          return {
            stepId: step.id, status: "wrong-pin",
            detail: `${exactPartName(solFrom)} should use pin ${w.fromPin}, yours is on ${end.pin} — move that wire end to ${w.fromPin}.`,
          };
        }
        if (end.comp === toLive.id && !pinEq(solTo.type, end.pin, w.toPin)
          && other.comp === fromLive.id && pinEq(solFrom.type, other.pin, w.fromPin)) {
          return {
            stepId: step.id, status: "wrong-pin",
            detail: `${exactPartName(solTo)} should use pin ${w.toPin}, yours is on ${end.pin} — move that wire end to ${w.toPin}.`,
          };
        }
      }
    }
    return { stepId: step.id, status: "missing", detail: `${label} — not connected yet.` };
  });

  // Extra wires: partition solution terminals into required nets;
  // a live wire joining two different required nets (or dangling to
  // an unused hole/pin/extra part) is not part of the goal circuit.
  const parent = new Map<string, string>();
  const findRoot = (x: string): string => {
    let r = x;
    while (parent.get(r) && parent.get(r) !== r) r = parent.get(r) as string;
    return r;
  };
  const termKey = (solId: string, pin: string) => {
    const sc = solById.get(solId);
    return `${solId}:${sc ? pinClass(sc.type, pin) : pin}`;
  };
  for (const w of sol.wires) {
    const a = termKey(w.from.comp, w.from.pin);
    const b = termKey(w.to.comp, w.to.pin);
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    parent.set(findRoot(a), findRoot(b));
  }
  const endpointNet = (end: { comp: string; pin: string }): string | null => {
    const solId = solOfLive.get(end.comp);
    if (!solId) return null;
    const key = termKey(solId, end.pin);
    return parent.has(key) ? findRoot(key) : null;
  };
  const junctionKey = (end: { comp: string; pin: string }): string | null => {
    const lc = liveById.get(end.comp);
    return lc?.type === "breadboard" ? `${end.comp}:${pinClass(lc.type, end.pin)}` : null;
  };
  // Breadboard row/rail used purely as a junction (two goal wires
  // meeting in one row bank) is electrically equivalent — accounted.
  const junctionWires = new Map<string, number[]>();
  live.wires.forEach((lw, i) => {
    for (const end of [lw.from, lw.to]) {
      if (endpointNet(end) === null) {
        const jk = junctionKey(end);
        if (jk) {
          const l = junctionWires.get(jk) ?? [];
          if (!l.includes(i)) l.push(i);
          junctionWires.set(jk, l);
        }
      }
    }
  });
  const extraWires: string[] = [];
  live.wires.forEach((lw, i) => {
    const aNet = endpointNet(lw.from);
    const bNet = endpointNet(lw.to);
    let extra: boolean;
    if (aNet && bNet) {
      extra = aNet !== bNet;
    } else if ((aNet && !bNet) || (!aNet && bNet)) {
      const net = (aNet ?? bNet) as string;
      const jk = junctionKey(aNet ? lw.to : lw.from);
      if (!jk) {
        extra = true; // dangling to an unused pin / extra part
      } else {
        const touching = junctionWires.get(jk) ?? [i];
        if (touching.length < 2) {
          extra = true; // lone wire into an unused hole (Lesson 3)
        } else {
          const netsThrough = touching
            .flatMap((wi) => {
              const w2 = live.wires[wi];
              return w2 ? [endpointNet(w2.from), endpointNet(w2.to)] : [];
            })
            .filter((n): n is string => n !== null);
          // First wire through the junction establishes its net; a
          // later wire bringing a different net is the extra one.
          extra = netsThrough.length > 0 && net !== netsThrough[0];
        }
      }
    } else {
      extra = true; // neither end belongs to the goal circuit
    }
    if (extra) {
      const fc = liveById.get(lw.from.comp);
      const tc = liveById.get(lw.to.comp);
      extraWires.push(
        `${fc ? exactPartName(fc) : lw.from.comp} ${lw.from.pin} → ${tc ? exactPartName(tc) : lw.to.comp} ${lw.to.pin}`);
    }
  });

  const problems = validateProject(live).filter((c) => !c.ok && c.severity !== "advice");
  const isPiLive = live.components.some((c) => PI_TYPES.has(c.type)) || plan.item.isPi;
  const codeError = plan.item.kind === "nocode"
    ? null // no microcontroller, no code — nothing to compile
    : live.code.trim()
      ? (isPiLive ? checkPiPython(live.code)
        : checkSketch(live.code, boardLayout(live.components.find((c) => BOARD_TYPES.has(c.type))?.type ?? "arduino_uno")?.pwm))
      : "No code yet — the editor is empty.";
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  const codeMatches = norm(live.code) === norm(sol.code);

  return {
    placed, missingParts, extraParts, wires,
    wiresCorrect: wires.filter((w) => w.status === "correct").length,
    wiresTotal: wires.length,
    extraWires,
    problems, codeError, codeMatches,
    checksClean: problems.length === 0,
  };
}


export interface StepVerdict { status: "done" | "todo" | "fix"; message: string }

export function stepVerdict(
  plan: MentorPlan, step: MentorStep, _live: Project, diff: BenchDiff,
  run: { running: boolean; ranFresh: boolean; serialStale: boolean },
  acked: ReadonlySet<string>,
): StepVerdict {
  switch (step.phase) {
    case "goal":
      // Permission law (boss 2026-12-21): Next unlocks only after
      // this step is finished — for Goal that is picking a
      // prediction (or the explicit read-ack when a teacher turned
      // predictions off). Tapping Next itself never finishes a step.
      return acked.has(step.id)
        ? { status: "done", message: "Goal read, prediction saved. Parts next." }
        : { status: "todo", message: "Read the goal and pick your prediction — Next unlocks only after that." };
    case "safety":
      return acked.has(step.id)
        ? { status: "done", message: "Safety read ✓. Low-voltage, teacher-supervised — collect your parts next." }
        : { status: "todo", message: "Read every safety line, then tap “I read the safety rules” below — Next unlocks only after that." };
    case "parts": {
      const missing = diff.missingParts;
      const have = diff.placed.reduce((s, p) => s + p.have, 0);
      const need = diff.placed.reduce((s, p) => s + p.need, 0);
      return missing.length === 0
        ? { status: "done", message: `All ${plan.solution.components.length} parts are on your bench. Well collected.` }
        : { status: "todo", message: `${have} of ${need} parts on your bench. Still to collect: ${missing.join(", ")}.` };
    }
    case "place": {
      const row = diff.placed.find((p) => step.solCompId && p.solIds.includes(step.solCompId))
        ?? diff.placed.find((p) => p.type === step.compType);
      if (!row) return { status: "todo", message: "Place this exact part from ＋ Parts." };
      const nth = step.solCompId ? row.solIds.indexOf(step.solCompId) + 1 : 1;
      return row.have >= nth
        ? { status: "done", message: `${row.name} placed (${row.have}/${row.need}).` }
        : { status: "todo", message: `Place ${row.name} — exact variant, ${row.have}/${row.need} on the bench so far.` };
    }
    case "wire": {
      const v = diff.wires.find((w) => w.stepId === step.id);
      if (!v) return { status: "todo", message: "Make this wire." };
      if (v.status === "correct") return { status: "done", message: v.detail };
      if (v.status === "wrong-pin") return { status: "fix", message: v.detail };
      return { status: "todo", message: v.detail };
    }
    case "check":
      return diff.checksClean && diff.wiresCorrect === diff.wiresTotal
          && diff.missingParts.length === 0 && diff.extraWires.length === 0
        ? { status: "done", message: `Checks clean, all ${diff.wiresTotal} wires correct, no extra wires. Ready to Run.` }
        : {
            status: diff.problems.length || diff.extraWires.length ? "fix" : "todo",
            message: [
              diff.missingParts.length ? `Missing parts: ${diff.missingParts.join(", ")}` : "",
              diff.wiresCorrect < diff.wiresTotal ? `Wires ${diff.wiresCorrect}/${diff.wiresTotal} correct` : "",
              diff.extraWires.length ? `Extra wire${diff.extraWires.length > 1 ? "s" : ""} to remove: ${diff.extraWires.join("; ")}` : "",
              diff.problems.length ? `${diff.problems.length} Checks problem(s): ${diff.problems[0]?.text ?? ""}` : "",
            ].filter(Boolean).join(" · "),
          };
    case "run":
      if (run.running) return { status: "done", message: "Running — watch the bench and Serial." };
      if (run.ranFresh) return { status: "done", message: "You ran this exact build. Observe next." };
      if (run.serialStale) return { status: "fix", message: "You changed the build after running — Serial is STALE. Press ▶ Run again for fresh readings." };
      return { status: "todo", message: "Press ▶ Run at the top." };
    case "observe": {
      // Finished = answered what you saw AND a fresh Run of a
      // build that really works (all parts, all wires, Checks
      // clean). A wrong prediction on a working build still
      // finishes — that mismatch is the lesson. "Nothing
      // happened" on a broken build never unlocks Next.
      const buildOk = diff.checksClean && diff.wiresCorrect === diff.wiresTotal
        && diff.missingParts.length === 0 && diff.extraWires.length === 0;
      const ran = run.ranFresh || run.running;
      if (acked.has(step.id) && ran && buildOk)
        return { status: "done", message: "Observed and compared with your prediction — and the build really works ✓." };
      if (acked.has(step.id) && !ran)
        return { status: "todo", message: "Press ▶ Run, watch the bench + Serial, then observe — Next unlocks after a fresh Run." };
      if (acked.has(step.id) && ran && !buildOk)
        return {
          status: "fix",
          message: `Not working yet — wires ${diff.wiresCorrect}/${diff.wiresTotal} correct${diff.problems.length ? `, ${diff.problems.length} Checks problem(s)` : ""}${diff.missingParts.length ? `, missing: ${diff.missingParts.join(", ")}` : ""}${diff.extraWires.length ? `, extra wires to remove: ${diff.extraWires.join("; ")}` : ""}. Fix one thing, Run again, observe again. Next stays locked.`,
        };
      return ran
        ? { status: "todo", message: "Compare bench + Serial with your prediction, then tap what you saw below — Next unlocks after that." }
        : { status: "todo", message: "Run first, then observe — no fake readings here." };
    }
    case "test": {
      const buildOk = diff.checksClean && diff.wiresCorrect === diff.wiresTotal
        && diff.missingParts.length === 0 && diff.extraWires.length === 0;
      const ran = run.ranFresh || run.running;
      if (acked.has(step.id) && ran && buildOk)
        return { status: "done", message: "Tested both states — rest, triggered, back to rest ✓." };
      if (acked.has(step.id) && !ran)
        return { status: "todo", message: "Press ▶ Run, test rest → trigger → rest, then this step finishes." };
      if (acked.has(step.id) && ran && !buildOk)
        return { status: "fix", message: `Not passing yet — wires ${diff.wiresCorrect}/${diff.wiresTotal} correct${diff.extraWires.length ? `, extra wires to remove: ${diff.extraWires.join("; ")}` : ""}${diff.problems.length ? `, ${diff.problems.length} Checks problem(s)` : ""}. Fix, Run, test again.` };
      return { status: "todo", message: "Test rest, then trigger, then back to rest — then tap “I tested both states” below." };
    }
    case "try":
      // Acked by the panel only when a real change was made AND
      // run fresh (bench-proven, never by tapping Next).
      return acked.has(step.id)
        ? { status: "done", message: "Change tried, run, and observed ✓." }
        : { status: "todo", message: "Change one thing (slider, button, switch, sensor, LED colour, or one wire's colour) — or optionally one Blocks + Code edit — press ▶ Run, watch what changes. Next unlocks after your change runs." };
    case "troubleshoot":
      return acked.has(step.id)
        ? { status: "done", message: "You know the fix order: power → ground → signal → ready-code pin." }
        : { status: "todo", message: "Read the fix order — power → ground → signal → ready-code pin — then tap “I read the fix order” below to finish." };
  }
}

// ---------------------------------------------------------- error coach

export interface Coached { title: string; cause: string; fix: string; raw: string }

export function coachCheck(check: Check): Coached {
  const t = check.text;
  const raw = t;
  if (/short/i.test(t)) return { title: "Short circuit — power touching ground", cause: "5V and GND are connected directly. A real board would heat up and could be damaged, so Run is blocked.", fix: "Find the wire joining + rail to − rail (or 5V to GND) and remove it. Power and ground must only meet through a part.", raw };
  if (/5V.*GPIO|GPIO.*5V|3\.3V/i.test(t)) return { title: "5V into a Pi GPIO — danger", cause: "Raspberry Pi GPIO pins accept 3.3V only. 5V can permanently damage a real Pi.", fix: "Move that wire to a 3.3V source or a GPIO-to-GPIO signal. Pi has no analog input either.", raw };
  if (/UNKNOWN|not connected|disconnected|no echo/i.test(t)) return { title: "Sensor not connected — UNKNOWN", cause: "The board cannot hear this sensor, so its reading is UNKNOWN. We never invent a number.", fix: "Wire VCC→5V (or 3.3V), GND→GND, signal→the pin named in your code. Then press Run again.", raw };
  if (/SDA|SCL|I2C/i.test(t)) return { title: "I2C wires (SDA/SCL)", cause: "I2C displays need SDA (data) and SCL (clock) the right way round, plus power.", fix: "Uno SDA→A4/SCL→A5, ESP32 SDA→GPIO21/SCL→GPIO22, Pi SDA→GPIO2/SCL→GPIO3, plus VCC and GND. Swapped SDA/SCL = blank display.", raw };
  if (/TX|RX/i.test(t)) return { title: "Serial TX/RX crossed?", cause: "TX (talk) must go to RX (listen) and RX to TX — like two people facing each other.", fix: "Module TX → board RX pin in code; module RX → board TX pin. Plus VCC and GND.", raw };
  if (/resistor/i.test(t) && /LED/i.test(t)) return { title: "LED needs its resistor", cause: "An LED without a 220Ω resistor takes too much current and can burn out.", fix: "Wire signal pin → 220Ω resistor → LED + leg; LED − leg → GND.", raw };
  if (/polarity|reversed|anode|cathode/i.test(t)) return { title: "Polarity — part is backwards", cause: "This part only works one way round (+ and − matter).", fix: "Swap its two legs: + to signal/power through its resistor, − to GND.", raw };
  if (/capacity|too much current|overload|mA/i.test(t)) return { title: "Too much load for one pin", cause: "Motors, pumps and many LEDs draw more current than a board pin can safely give.", fix: "Use a driver/transistor and a separate supply for the load; the pin only sends the signal. Teacher checks real builds.", raw };
  if (/VCC|power|5V|3V3/i.test(t)) return { title: "Power wire missing", cause: "This part has signal but no power, so it stays OFF even when code says ON.", fix: "Wire its VCC pin to the + rail (5V) — or 3V3 if the part says 3.3V only.", raw };
  if (/GND|ground/i.test(t)) return { title: "Ground wire missing", cause: "Electricity needs a return path. Without GND the circuit is open and nothing flows.", fix: "Wire its GND pin to the − rail, and the − rail to board GND.", raw };
  if (/pin/i.test(t)) return { title: "Wrong pin", cause: "The wire and the code disagree about which pin this part uses.", fix: "Move the wire to exactly the pin Mentor named for this part — the ready code already uses that pin — then re-check.", raw };
  return { title: "Checks found a problem", cause: t, fix: "Tap the problem to locate the part, fix that one wire, then Check my build again.", raw };
}

export function coachCodeError(err: string, isPi: boolean): Coached {
  const raw = err;
  if (/setup|loop/i.test(err) && !isPi) return { title: "Sketch needs setup() and loop()", cause: "Every Arduino sketch needs setup() (runs once) and loop() (runs forever). One is missing or misspelled.", fix: "Check the exact spelling: void setup() { } and void loop() { } — capital letters matter.", raw };
  if (/;|semicolon/i.test(err)) return { title: "Missing semicolon ;", cause: "Most Arduino lines must end with a semicolon — it is the full stop of code.", fix: "Look at the line named in the error and the line above it; add ; at the end.", raw };
  if (/brace|}|{/i.test(err)) return { title: "Curly braces do not match", cause: "Every { needs a matching }. One is missing or extra.", fix: "Count braces in setup() and loop() separately — each function opens and closes its own pair.", raw };
  if (/not declared|undeclared|NameError/i.test(err)) return { title: "Name not defined", cause: "The code uses a name that was never created — often a spelling difference (ledPin vs ledpin).", fix: "Compare the spelling with where you defined it. Computers are picky: capitals count.", raw };
  if (/indent/i.test(err)) return { title: "Python indentation", cause: "Python uses spaces to group lines. Lines inside while/if must line up.", fix: "Use 4 spaces for each level, and keep lines in the same block aligned.", raw };
  if (/baud|Serial\.begin/i.test(err)) return { title: "Serial speed (baud)", cause: "Serial.begin(9600) sets the talking speed; the monitor must match.", fix: "Keep Serial.begin(9600) in setup() and read the Serial Monitor here.", raw };
  return { title: isPi ? "Python problem" : "Code problem", cause: err, fix: "Fix the first named line, then Check my build again — one fix at a time.", raw };
}

export const coachStale = (): Coached => ({
  title: "Serial is STALE",
  cause: "You changed wiring or code after the last Run, so old readings no longer describe this build. They are hidden, never shown as new.",
  fix: "Press ▶ Run again for fresh, truthful readings.",
  raw: "STALE",
});

// ------------------------------------------------------------ age bands

export type AgeBand = "3-5" | "6-8" | "9-10" | "11-12";

export function ageBandFor(band: string): AgeBand {
  const nums = band.match(/\d+/g)?.map(Number) ?? [6];
  const lo = Math.min(...nums);
  if (lo <= 5) return "3-5";
  if (lo <= 8) return "6-8";
  if (lo <= 10) return "9-10";
  return "11-12";
}

/** Plain-English rendering per age band (same truth, simpler words). */
export function bandText(text: string, age: AgeBand): string {
  if (age !== "3-5") return text;
  return text
    .replace(/circuit/gi, "build")
    .replace(/component/gi, "part")
    .replace(/observe/gi, "look")
    .replace(/prediction/gi, "guess")
    .replace(/predict/gi, "guess first")
    .replace(/connect/gi, "join")
    .replace(/decide/gi, "choose")
    .replace(/actuator/gi, "action part")
    .replace(/simulated model/gi, "practice model")
    .replace(/virtual parts and sliders teach the logic safely/gi, "practice parts and sliders keep it safe")
    .replace(/Collect/g, "Get")
    .replace(/collect/g, "get");
}

/** Std-3 simple mode: one action, short sentences (<=12 words each),
 * picture-first. Same truth, easy words. Used for ALL 318 items. */
export function simpleStepText(step: MentorStep): { icon: string; lines: string[] } {
  const icons: Record<Phase, string> = {
    goal: "🎯", safety: "🦺", parts: "🧺", place: "👆", wire: "🔌",
    check: "✅", run: "▶️", observe: "👀", test: "🧪", try: "✨", troubleshoot: "🛠️",
  };
  const short = (t: string) => t.split(/(?<=[.!?])\s+/).map((sent) => {
    const words = sent.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    return words.length <= 12 ? sent.trim() : words.slice(0, 12).join(" ") + "…";
  }).filter(Boolean).slice(0, 3);
  const lead: Record<Phase, string> = {
    goal: "Look at the goal.", safety: "Be safe first.", parts: "Get these parts.", place: "Put one part down.",
    wire: "Join one wire.", check: "Check your build.",
    run: "Press Run now.", observe: "Look. What happened?", test: "Test both ways.", try: "Try one change.",
    troubleshoot: "Do not worry. Fix one thing.",
  };
  const titleLines = short(bandText(step.title, "3-5"))
    // No echo: "Get these parts. Get 6 parts" confused small children.
    .filter((l) => !/^(get|collect) \d+ parts\.?$/i.test(l.trim()));
  return { icon: icons[step.phase], lines: [lead[step.phase], ...titleLines] };
}

/** Readability proof: every simple line <=12 words. */
export function simpleLinesOk(lines: string[]): boolean {
  return lines.every((l) => l.split(/\s+/).filter(Boolean).length <= 12);
}

// ------------------------------------------------------------- progress

export interface MentorProgress {
  step: number;
  mode: "scratch" | "guided" | "challenge";
  acked: string[];
  assisted: boolean;
  completed: boolean;
  updatedAt: number;
}

const LS_KEY = "kriyaavid-mentor-progress-v1";

export function loadProgress(itemId: string): MentorProgress | null {
  try {
    const raw = safeGet(LS_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, MentorProgress>;
    return all[itemId] ?? null;
  } catch { return null; }
}

export function saveProgress(itemId: string, p: MentorProgress): void {
  try {
    const raw = safeGet(LS_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, MentorProgress>) : {};
    all[itemId] = p;
    safeSet(LS_KEY, JSON.stringify(all));
  } catch { /* storage blocked — mentor still works this session */ }
}

// -------------------------------------------------------------- verify

export interface MentorVerifyReport {
  registry: number;
  byKind: Record<ItemKind, number>;
  plansOk: number;
  minSteps: number;
  mentorFollowOk: number;
  lessonsRegistry: number;
  failures: string[];
  durationMs: number;
}

/**
 * Headless mentor proof for all 568 (318 coded + 250 no-code): registry counts, plan derivation
 * (≥10 steps, every wire step traced to solution, NO code steps —
 * ready code is loaded by default), and
 * mentor-step-follow from a blank bench — applying each step's own
 * instruction (place part, make wire; ready code already loaded) must reach
 * Checks-clean with every wire verdict correct.
 */
export async function verifyMentor318(
  onProgress?: (done: number, total: number) => void,
): Promise<MentorVerifyReport> {
  const t0 = Date.now();
  const failures: string[] = [];
  const byKind: Record<ItemKind, number> = { lesson: 0, classic: 0, new: 0, more: 0, example: 0, pi: 0, nocode: 0 };
  for (const i of MENTOR_ITEMS) byKind[i.kind]++;
  let plansOk = 0, followOk = 0, minSteps = Infinity;

  for (let idx = 0; idx < MENTOR_ITEMS.length; idx++) {
    const item = MENTOR_ITEMS[idx] as MentorItem;
    try {
      const plan = buildMentorPlan(item);
      minSteps = Math.min(minSteps, plan.steps.length);
      const wireSteps = plan.steps.filter((s) => s.phase === "wire").length;
      const phases = new Set(plan.steps.map((s) => s.phase));
      const needPhases: Phase[] = ["goal", "safety", "parts", "place", "wire", "check", "run", "observe", "test", "try", "troubleshoot"];
      if (plan.steps.length < 10) failures.push(`${item.id}: only ${plan.steps.length} steps`);
      else if (wireSteps !== plan.solution.wires.length)
        failures.push(`${item.id}: wire steps ${wireSteps} != solution wires ${plan.solution.wires.length}`);
      else if (!needPhases.every((p) => phases.has(p)))
        failures.push(`${item.id}: missing phase ${needPhases.find((p) => !phases.has(p))}`);
      else if (orderAudit(plan).length)
        failures.push(`${item.id}: order audit: ${orderAudit(plan).join("; ")}`);
      else plansOk++;

      // Mentor-follow from blank: place every part (fresh ids, student
      // order reversed), make every wire step, load code → diff clean.
      const idMap = new Map<string, string>();
      const comps: Comp[] = [...plan.solution.components].reverse().map((c, i) => {
        const nid = `student-${i}-${c.type}`;
        idMap.set(c.id, nid);
        return { ...c, id: nid, props: { ...c.props } };
      });
      const wires = plan.steps
        .filter((s) => s.phase === "wire" && s.wire)
        .map((s, i) => {
          const w = s.wire as NonNullable<MentorStep["wire"]>;
          return {
            id: `student-wire-${i}`,
            from: { comp: idMap.get(w.fromComp) ?? "", pin: w.fromPin },
            to: { comp: idMap.get(w.toComp) ?? "", pin: w.toPin },
            color: w.color,
          };
        });
      const student: Project = {
        name: item.title, components: comps, wires,
        code: plan.solution.code, explanation: [],
      };
      const diff = diffBench(plan, student);
      if (diff.wiresCorrect === diff.wiresTotal && diff.missingParts.length === 0 && diff.extraWires.length === 0 && diff.checksClean && !diff.codeError) {
        followOk++;
      } else {
        failures.push(
          `${item.id}: mentor-follow wires ${diff.wiresCorrect}/${diff.wiresTotal}` +
          ` missing=${diff.missingParts.join(",") || "none"} extraWires=${diff.extraWires.join(";") || "none"}` +
          ` problems=${diff.problems.map((p) => p.text).join(" | ") || "none"}` +
          ` code=${diff.codeError ?? "ok"}`);
      }
    } catch (e) {
      failures.push(`${item.id}: THROW ${e instanceof Error ? e.message : String(e)}`);
    }
    onProgress?.(idx + 1, MENTOR_ITEMS.length);
    if (idx % 20 === 19) await new Promise((r) => setTimeout(r, 0));
  }

  return {
    registry: MENTOR_ITEMS.length,
    byKind,
    plansOk,
    minSteps: minSteps === Infinity ? 0 : minSteps,
    mentorFollowOk: followOk,
    lessonsRegistry: LESSONS71.length,
    failures,
    durationMs: Date.now() - t0,
  };
}

/**
 * Stricter-than-flat order audit (lanes 21–30 invariants):
 * top-level phaseRank non-decreasing; understand/goal first;
 * every wire after BOTH endpoint places; no place of an
 * already-wired part; NO code phase (ready code by default); check
 * before run before observe; all 9 phases present; ≥10 steps;
 * every step has why + 3 hints. Returns failure strings.
 */
export function orderAudit(plan: MentorPlan): string[] {
  const fails: string[] = [];
  const steps = plan.steps;
  if (steps.length < 10) fails.push(`only ${steps.length} steps`);
  if (steps[0]?.phase !== "goal") fails.push("first step is not goal/understand");
  let lastRank = -1;
  const placedAt = new Map<string, number>();
  const wiredComps = new Set<string>();
  let lastBuild = -1, checkAt = -1, runAt = -1, observeAt = -1;
  steps.forEach((step, i) => {
    if (step.phaseRank !== PHASE_RANK[step.phase])
      fails.push(`step ${step.id} phaseRank ${step.phaseRank} != ${PHASE_RANK[step.phase]}`);
    if (step.phaseRank < lastRank)
      fails.push(`phase ${step.phase} (rank ${step.phaseRank}) after rank ${lastRank} at step ${i}`);
    lastRank = Math.max(lastRank, step.phaseRank);
    if (!step.why?.trim()) fails.push(`step ${step.id} has no why`);
    if (step.hints.length !== 3 || step.hints.some((h) => !h.trim()))
      fails.push(`step ${step.id} hints incomplete`);
    if (step.phase === "place" && step.solCompId) {
      if (wiredComps.has(step.solCompId))
        fails.push(`place of already-wired part ${step.solCompId}`);
      if (placedAt.has(step.solCompId))
        fails.push(`duplicate place of ${step.solCompId}`);
      placedAt.set(step.solCompId, i);
      lastBuild = i;
    }
    if (step.phase === "wire" && step.wire) {
      for (const end of [step.wire.fromComp, step.wire.toComp]) {
        if (!placedAt.has(end))
          fails.push(`wire ${step.id} before place of ${end}`);
        wiredComps.add(end);
      }
      lastBuild = i;
    }
    if (step.phase === "check") checkAt = i;
    if (step.phase === "run") runAt = i;
    if (step.phase === "observe") observeAt = i;
  });
  for (const c of plan.solution.components)
    if (!placedAt.has(c.id)) fails.push(`part ${c.id} never placed`);
  const wireSteps = steps.filter((s) => s.phase === "wire").length;
  if (wireSteps !== plan.solution.wires.length)
    fails.push(`wire steps ${wireSteps} != solution wires ${plan.solution.wires.length}`);
  if (checkAt >= 0 && checkAt < lastBuild)
    fails.push("check step before build completes");
  if (!(checkAt >= 0 && runAt > checkAt && observeAt > runAt))
    fails.push("check → run → observe order broken");
  const phases = new Set(steps.map((s) => s.phase));
  for (const need of Object.keys(PHASE_RANK) as Phase[])
    if (!phases.has(need)) fails.push(`missing phase ${need}`);
  return fails;
}

/** Back-compat alias (catalogue is now 318). */
export const verifyMentor218 = verifyMentor318;
