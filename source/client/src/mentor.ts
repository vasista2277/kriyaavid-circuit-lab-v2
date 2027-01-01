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
  parts?: string[];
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
    parts: p.parts,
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
    parts: l.meta.parts,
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
  board: 0, power: 1, input: 3, sensor: 4, passive: 5, module: 6, actuator: 7, display: 8,
};
/** Breadboard is infrastructure, not a passive load: board, then
 *  breadboard, then power source, before any part that plugs in
 *  (lane05/15: sensors were placed before the board they plug into). */
const placeRank = (c: Comp): number =>
  c.type === "breadboard" ? 1.5 : (KIND_ORDER[COMP_META[c.type].kind] ?? 9);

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
    .sort((a, b) => placeRank(a[0]!) - placeRank(b[0]!))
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
  const placeOrder = [...solution.components].sort((a, b) => placeRank(a) - placeRank(b));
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
  /** Same-type part placed with the WRONG exact variant, named with
   *  the required variant (lane14 B1: Mentor must say "change the
   *  variant", never "place first / remove correct wires"). */
  wrongVariants: string[];
  /** Labelled same-type parts wired in each other's place (2027-01-01
   *  568 repeat, Band B: Vote A↔Vote B, East↔West LDR passed
   *  all-correct 71/131). Named with the exact swap fix. */
  swappedParts: string[];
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
  // Symmetric two-leg parts: legs have no polarity, swapping them
  // is electrically identical and must tick done (lane05 B6).
  if ((type === "resistor" || type === "pushbutton" || type === "arcade_button"
    || type === "fuse_glass" || type === "inductor_10uh" || type === "ntc_thermistor"
    || type === "ldr" || type === "flex_sensor" || type === "force_sensor_fsr") && (pin === "A" || pin === "B"))
    return "AB";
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
    if (c.type !== "breadboard") {
      if (pinClass(c.type, pin) === "AB") return [nodeOf(c, "A"), nodeOf(c, "B")];
      return [nodeOf(c, pin)];
    }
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
  // Identity law (2027-01-01 568 repeat): a placed part carrying
  // another solution part's exact label (Vote B Button, West LDR)
  // can never stand in for this one — swapping two labelled
  // same-type parts must read wrong, never all-correct. Fresh
  // palette parts carry no project label and stay assignable.
  const solLabelsByType = new Map<CompType, Set<string>>();
  for (const sc of sol.components) {
    const l = String(sc.props.label ?? "").trim();
    if (!l) continue;
    const s = solLabelsByType.get(sc.type) ?? new Set<string>();
    s.add(l);
    solLabelsByType.set(sc.type, s);
  }
  const candidates = new Map<string, Comp[]>();
  for (const sc of sol.components) {
    const ownLabel = String(sc.props.label ?? "").trim();
    candidates.set(sc.id, (liveByType.get(sc.type) ?? [])
      .filter((lc) => partMatchesExact(lc, sc))
      .filter((lc) => {
        const ll = String(lc.props.label ?? "").trim();
        return !ll || ll === ownLabel || !solLabelsByType.get(sc.type)?.has(ll);
      }));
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

  // Ground / 5V equivalence (FIXED lane03/05/15 P0): a module
  // ground/power step also counts when that pin's live net reaches
  // the real source (board GND/5V or battery -/+), e.g. module GND
  // wired straight to board GND instead of the - rail. The old code
  // expanded BOTH ends to every ground/5V node unconditionally, so
  // 1,513/6,381 steps ticked correct with ZERO wires. Now: exact
  // terminal intersection, or the non-source end reaching the
  // source through live wires. Board/battery -> rail steps are
  // exact-only (the source reaching itself proves nothing).
  const sourceGroundNodes: string[] = [];
  const sourceSupplyNodes: string[] = [];
  for (const [solId, liveId] of assign) {
    const sc = solById.get(solId);
    const lc = liveById.get(liveId);
    if (!sc || !lc) continue;
    if (BOARD_TYPES.has(sc.type)) {
      sourceGroundNodes.push(nodeOf(lc, "GND"));
      sourceSupplyNodes.push(nodeOf(lc, "5V"));
    } else if (sc.type === "battery" || sc.type === "aa_battery_pack"
      || sc.type === "nine_volt_battery" || sc.type === "solar_panel"
      || sc.type === "lipo_battery_37v") {
      sourceGroundNodes.push(nodeOf(lc, "-"));
      sourceSupplyNodes.push(nodeOf(lc, "+"));
    }
  }
  const isGroundPin = (type: CompType, pin: string) =>
    pinClass(type, pin) === "GND" || pinClass(type, pin) === "-rail" || pin === "-";
  const isSupply5Pin = (type: CompType, pin: string) =>
    pinClass(type, pin) === "5V" || pinClass(type, pin) === "+rail"
    || pin === "VCC" || pin === "3V3" || pin === "+";
  const isSourceComp = (c: Comp) => BOARD_TYPES.has(c.type) || c.type === "breadboard"
    || c.type === "battery" || c.type === "aa_battery_pack"
    || c.type === "nine_volt_battery" || c.type === "solar_panel"
    || c.type === "lipo_battery_37v";
  const reachesAny = (nodes: string[], targets: string[]): boolean =>
    nodes.some((n) => { const net = reach(n); return targets.some((t) => net.has(t)); });
  const wireStepConnected = (
    w: NonNullable<MentorStep["wire"]>,
    fromLive: Comp, toLive: Comp,
  ): boolean => {
    const fromNodes = terminalNodes(fromLive, w.fromPin);
    const toNodes = terminalNodes(toLive, w.toPin);
    if (reachesAny(fromNodes, toNodes)) return true;
    const solFrom = solById.get(w.fromComp), solTo = solById.get(w.toComp);
    if (!solFrom || !solTo) return false;
    // Module pin wired to an equivalent source instead of the rail.
    if (isGroundPin(solFrom.type, w.fromPin) && isGroundPin(solTo.type, w.toPin)) {
      if (!isSourceComp(solFrom) && reachesAny(fromNodes, sourceGroundNodes)) return true;
      if (!isSourceComp(solTo) && reachesAny(toNodes, sourceGroundNodes)) return true;
    }
    if (isSupply5Pin(solFrom.type, w.fromPin) && isSupply5Pin(solTo.type, w.toPin)
      && w.fromPin !== "3V3" && w.toPin !== "3V3") {
      if (!isSourceComp(solFrom) && reachesAny(fromNodes, sourceSupplyNodes)) return true;
      if (!isSourceComp(solTo) && reachesAny(toNodes, sourceSupplyNodes)) return true;
    }
    return false;
  };

  // Wrong-variant instances: unassigned same-type parts standing in
  // for a missing exact part. Named, never called "fine", and their
  // correctly-placed wires are not "extra wires to remove".
  const unassignedLive = live.components.filter((c) => !assignedLive.has(c.id));
  const wrongVariantBySol = new Map<string, Comp>();
  for (const sc of sol.components) {
    if (assign.has(sc.id)) continue;
    const wrong = unassignedLive.find((lc) => lc.type === sc.type
      && ![...wrongVariantBySol.values()].some((v) => v.id === lc.id));
    if (wrong) wrongVariantBySol.set(sc.id, wrong);
  }
  const wrongVariants = [...wrongVariantBySol.entries()].map(([solId, lc]) => {
    const sc = solById.get(solId) as Comp;
    return `Wrong variant: you placed ${exactPartName(lc)}, this project needs ${exactPartName(sc)} — tap that part and change its variant to ${exactPartName(sc)} (your wires stay), or remove it and place ${exactPartName(sc)}`;
  });

  // Swapped labelled parts, named with the fix: the part labelled
  // "Vote A Button" is wired exactly where "Vote B Button" belongs.
  const expectedEnds = (solId: string): Set<string> => {
    const sc = solById.get(solId) as Comp;
    const out = new Set<string>();
    for (const w of sol.wires) {
      for (const [end, other] of [[w.from, w.to], [w.to, w.from]] as const) {
        if (end.comp !== solId) continue;
        const oc = solById.get(other.comp);
        if (oc) out.add(`${pinClass(sc.type, end.pin)}->${other.comp}:${pinClass(oc.type, other.pin)}`);
      }
    }
    return out;
  };
  const swappedParts: string[] = [];
  const swappedSeen = new Set<string>();
  for (const sc of sol.components) {
    const label = String(sc.props.label ?? "").trim();
    const liveId = assign.get(sc.id);
    if (!label || !liveId) continue;
    const lc = liveById.get(liveId);
    if (!lc || String(lc.props.label ?? "").trim() !== label) continue;
    const actual = new Set<string>();
    for (const w of live.wires) {
      for (const [end, other] of [[w.from, w.to], [w.to, w.from]] as const) {
        if (end.comp !== liveId) continue;
        const otherSol = solOfLive.get(other.comp);
        const oc = otherSol ? solById.get(otherSol) : undefined;
        if (otherSol && oc) actual.add(`${pinClass(sc.type, end.pin)}->${otherSol}:${pinClass(oc.type, other.pin)}`);
      }
    }
    if (actual.size === 0) continue;
    const own = expectedEnds(sc.id);
    if ([...actual].every((a) => own.has(a))) continue;
    for (const other of sol.components) {
      if (other.id === sc.id || other.type !== sc.type) continue;
      const otherLabel = String(other.props.label ?? "").trim();
      if (!otherLabel || otherLabel === label) continue;
      const theirs = expectedEnds(other.id);
      if (![...actual].every((a) => theirs.has(a))) continue;
      const key = [sc.id, other.id].sort().join("|");
      if (swappedSeen.has(key)) break;
      swappedSeen.add(key);
      swappedParts.push(
        `Parts swapped: ${label} is wired where ${otherLabel} belongs, and ${otherLabel} where ${label} belongs — swap their signal wires so each part connects to its own pins (Mentor names them step by step below).`);
      break;
    }
  }

  const wires: WireVerdict[] = wireSteps.map((step) => {
    const w = step.wire as NonNullable<MentorStep["wire"]>;
    const solFrom = solById.get(w.fromComp), solTo = solById.get(w.toComp);
    if (!solFrom || !solTo) return { stepId: step.id, status: "missing", detail: "Solution wire unavailable." };
    const named = (c: Comp) => {
      const l = String(c.props.label ?? "").trim();
      const exact = exactPartName(c);
      return l && !exact.includes(l) ? `${l} (${exact})` : exact;
    };
    const label = `${named(solFrom)} ${w.fromPin} → ${named(solTo)} ${w.toPin}`;
    const fromLive = liveById.get(assign.get(w.fromComp) ?? "");
    const toLive = liveById.get(assign.get(w.toComp) ?? "");
    if (!fromLive || !toLive) {
      const missingSol = !fromLive ? solFrom : solTo;
      const wrong = wrongVariantBySol.get(missingSol.id);
      return {
        stepId: step.id, status: "missing",
        detail: wrong
          ? `${label} — wrong variant placed: ${exactPartName(wrong)} is on the bench, this wire needs ${exactPartName(missingSol)}. Change that part's variant (wires stay) — do not remove its wires.`
          : `${label} — place ${exactPartName(missingSol)} first.`,
      };
    }
    if (wireStepConnected(w, fromLive, toLive)) {
      return { stepId: step.id, status: "correct", detail: `${label} ✓ connected.` };
    }
    // Wrong-pin: a wire touches THIS assigned instance but lands on
    // a wrong pin while its other end is the assigned partner, or
    // joins the same two parts on any pins (both ends wrong).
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
      const a = lw.from, b = lw.to;
      if ((a.comp === fromLive.id && b.comp === toLive.id)
        || (a.comp === toLive.id && b.comp === fromLive.id)) {
        const fromPinLive = a.comp === fromLive.id ? a.pin : b.pin;
        const toPinLive = a.comp === toLive.id ? a.pin : b.pin;
        if (!pinEq(solFrom.type, fromPinLive, w.fromPin) || !pinEq(solTo.type, toPinLive, w.toPin)) {
          return {
            stepId: step.id, status: "wrong-pin",
            detail: `${label} — your wire joins these parts on ${fromPinLive} → ${toPinLive}. Move it to ${w.fromPin} → ${w.toPin}.`,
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
    // Symmetric legs (resistor/button/FSR A-B) are interchangeable
    // for a wire step, but they are NOT the same net: keying both
    // legs "AB" merged the nets on either side, so a bypass wire
    // across a resistor, D2 joined to D3 through two buttons, and
    // A0 tied to 5V through an FSR all read "no extra wire"
    // (2027-01-01 568 repeat). Raw leg keys keep nets apart;
    // endpointNets below still accepts a leg swap.
    if (sc && pinClass(sc.type, pin) === "AB") return `${solId}:${pin}`;
    return `${solId}:${sc ? pinClass(sc.type, pin) : pin}`;
  };
  for (const w of sol.wires) {
    const a = termKey(w.from.comp, w.from.pin);
    const b = termKey(w.to.comp, w.to.pin);
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    parent.set(findRoot(a), findRoot(b));
  }
  const aliasOfLive = new Map<string, string>();
  for (const [solId, lc] of wrongVariantBySol) aliasOfLive.set(lc.id, solId);
  /** Goal nets this endpoint could belong to. A symmetric leg
   *  (A/B) may serve either side of its part, so both leg nets
   *  count — a leg swap is accounted, a bypass is not. */
  const endpointNets = (end: { comp: string; pin: string }): string[] => {
    const solId = solOfLive.get(end.comp) ?? aliasOfLive.get(end.comp);
    if (!solId) return [];
    const sc = solById.get(solId);
    const pins = sc && pinClass(sc.type, end.pin) === "AB" ? ["A", "B"] : [end.pin];
    const nets: string[] = [];
    for (const pin of pins) {
      const key = termKey(solId, pin);
      if (parent.has(key)) {
        const root = findRoot(key);
        if (!nets.includes(root)) nets.push(root);
      }
    }
    return nets;
  };
  const endpointNet = (end: { comp: string; pin: string }): string | null =>
    endpointNets(end)[0] ?? null;
  const junctionKey = (end: { comp: string; pin: string }): string | null => {
    const lc = liveById.get(end.comp);
    if (lc?.type !== "breadboard") return null;
    // Only a row bank may serve as a plain junction. Detouring a
    // signal through a power rail ticked the wire step done while
    // tying the signal to the supply (2027-01-01 repeat, Jason 1)
    // — a rail detour is an extra wire to remove, named as such.
    if (railSign(end.pin)) return null;
    return `${end.comp}:${pinClass(lc.type, end.pin)}`;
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
    const aNets = endpointNets(lw.from);
    const bNets = endpointNets(lw.to);
    const aNet = aNets[0] ?? null;
    const bNet = bNets[0] ?? null;
    let extra: boolean;
    if (lw.from.comp === lw.to.comp
      && !sol.wires.some((w) => w.from.comp === w.to.comp
        && solOfLive.get(lw.from.comp) === w.from.comp)) {
      extra = true; // bypass wire across one part's own legs
    } else if (aNet && bNet) {
      extra = !aNets.some((n) => bNets.includes(n));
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
              return w2 ? [...endpointNets(w2.from), ...endpointNets(w2.to)] : [];
            });
          // First wire through the junction establishes its net; a
          // later wire bringing a different net is the extra one.
          const ownNets = aNet ? aNets : bNets;
          extra = netsThrough.length > 0 && !ownNets.includes(netsThrough[0] as string)
            && net !== netsThrough[0];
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
    placed, missingParts, extraParts, wrongVariants, swappedParts, wires,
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
        ? { status: "done", message: "Goal read, prediction saved. Safety next." }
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
        : { status: diff.wrongVariants.length ? "fix" : "todo", message: `${have} of ${need} parts on your bench. Still to collect: ${missing.join(", ")}.${diff.wrongVariants.length ? ` ${diff.wrongVariants.join(" ")}` : ""}` };
    }
    case "place": {
      const row = diff.placed.find((p) => step.solCompId && p.solIds.includes(step.solCompId))
        ?? diff.placed.find((p) => p.type === step.compType);
      if (!row) return { status: "todo", message: "Place this exact part from ＋ Parts." };
      const nth = step.solCompId ? row.solIds.indexOf(step.solCompId) + 1 : 1;
      if (row.have >= nth)
        return { status: "done", message: `${row.name} placed (${row.have}/${row.need}).` };
      const wrongHere = diff.wrongVariants.find((v) => v.includes(row.name));
      return wrongHere
        ? { status: "fix", message: wrongHere }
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
          && !diff.codeError
        ? { status: "done", message: `Checks clean, all ${diff.wiresTotal} wires correct, no extra wires${plan.item.kind === "nocode" ? "" : ", ready code compiles"}. Ready to Run.` }
        : {
            status: diff.problems.length || diff.extraWires.length || diff.codeError || diff.wrongVariants.length ? "fix" : "todo",
            message: [
              diff.swappedParts.length ? diff.swappedParts.join(" ") : "",
              diff.wrongVariants.length ? diff.wrongVariants.join(" ") : "",
              diff.missingParts.length && !diff.wrongVariants.length ? `Missing parts: ${diff.missingParts.join(", ")}` : "",
              diff.wiresCorrect < diff.wiresTotal ? `Wires ${diff.wiresCorrect}/${diff.wiresTotal} correct` : "",
              diff.extraWires.length ? `Extra wire${diff.extraWires.length > 1 ? "s" : ""} to remove: ${diff.extraWires.join("; ")}` : "",
              diff.codeError ? `Code problem — not ready to Run: ${diff.codeError} Fix that line, or tap Restore ready code.` : "",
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
        && diff.missingParts.length === 0 && diff.extraWires.length === 0
        && !diff.codeError;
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
        && diff.missingParts.length === 0 && diff.extraWires.length === 0
        && !diff.codeError;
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
  // Ordered specific-before-generic, word boundaries everywhere
  // (lane03/05/08/09/10/13/15: /short/ matched "shorter", /mA/
  // matched "matching"/"damage", any "3.3V" coached as Pi danger,
  // UNKNOWN beat SDA/SCL). The raw Checks text is the exact
  // guidance and is always shown to students beside this coach.
  if (/OUTPUT CONFLICT/i.test(t)) return { title: "Two outputs are joined — they will fight", cause: "Two output pins are wired to the same wire. If one drives HIGH and the other LOW, they fight and can damage pins. One pin, one job.", fix: "Remove the wire joining the two outputs, or move one end to a free pin. Never join two outputs with a plain wire.", raw };
  if (/PARALLEL SUPPLIES/i.test(t)) return { title: "Two power supplies joined + to +", cause: "Two supplies wired + to + (or + to 5V) fight each other — never connect supplies in parallel like this.", fix: "Remove one supply wire. Power the circuit from ONE supply; join only the grounds (common GND).", raw };
  if (/OVERVOLTAGE|over-voltage/i.test(t)) return { title: "Voltage too high for this pin", cause: "This pin is being fed more volts than it can take. A real board/part can be damaged.", fix: "Remove that wire. Feed the pin only its rated voltage — use a divider or regulator named in the exact Checks text below.", raw };
  if (/SHORT CIRCUIT|\bshort(?:ed)?\b.*\b(?:5V|GND|rail|battery|supply)\b/i.test(t)) return { title: "Short circuit — power touching ground", cause: "Power and ground are connected with no part in between. A real board/battery would heat up and could be damaged, so Run is blocked.", fix: "Remove one wire on the exact path named below. Power and ground must only meet through a part (LED + resistor, motor driver, sensor).", raw };
  if (/(?:5V|five volts).*(?:into|to).*(?:GPIO|ESP32|Pi\b)|GPIO.*(?:5V|over)/i.test(t) && /GPIO|ESP32|Raspberry|\bPi\b/i.test(t))
    return { title: "5V into a 3.3V GPIO — danger", cause: "Raspberry Pi / ESP32 GPIO pins accept 3.3V only. 5V can permanently damage a real board.", fix: "Move that signal through a 1k/2k divider or level shifter, or power the part from 3.3V. Pi also has no analog input — use an ADC module.", raw };
  if (/SDA|SCL|I2C/i.test(t) && /swap|wrong|wired to|not wired|missing|blank/i.test(t))
    return { title: "I2C wires (SDA/SCL)", cause: "I2C parts need SDA (data) and SCL (clock) the right way round, on the board's I2C pins, plus power and ground.", fix: "Uno SDA→A4/SCL→A5, ESP32 SDA→GPIO21/SCL→GPIO22, Pi SDA→GPIO2/SCL→GPIO3, plus VCC and GND. Swapped SDA/SCL = blank display / UNKNOWN reading.", raw };
  if (/\bTX\b|\bRX\b|TXD|RXD/.test(t) && /swap|cross|wrong|not wired|missing/i.test(t))
    return { title: "Serial TX/RX crossed?", cause: "TX (talk) must go to RX (listen) and RX to TX — like two people facing each other.", fix: "Module TX → board RX pin in the ready code; module RX → board TX pin. Plus VCC and GND.", raw };
  if (/REVERSED|reversed|backwards|polarity|common anode|common cathode/i.test(t))
    return { title: "Polarity — part is backwards", cause: "This part only works one way round (+ and − matter).", fix: "Swap its two legs: + to signal/power through its resistor, − to GND. For RGB/common parts, follow the exact common-pin text below.", raw };
  if (/without a resistor|no series resistor|resistor.*too small|LED.*burn/i.test(t))
    return { title: "LED needs its resistor", cause: "An LED without the exact series resistor takes too much current and can burn out.", fix: "Wire signal pin → exact resistor from Get these parts → LED + leg; LED − leg → GND.", raw };
  if (/float/i.test(t))
    return { title: "Floating input — no defined level", cause: "When the button/switch is released this input pin connects to nothing, so it wanders between HIGH and LOW.", fix: "Use the ready code's INPUT_PULLUP with the button to GND, or add the exact pull-up/pull-down resistor named below.", raw };
  if (/VCC is wired to GND|power.*wired to GND|VCC.*wrong/i.test(t))
    return { title: "Power wire on the wrong rail", cause: "VCC is wired to GND (or GND to power) — remove that wrong wire first; it can short the supply.", fix: "Remove the wrong wire, then wire VCC to the + rail (or 3.3V if the part says 3.3V only) and GND to the − rail.", raw };
  if (/GND is wired to a power|ground.*power pin/i.test(t))
    return { title: "Ground wire on a power pin", cause: "GND is wired to a power pin instead of ground — remove that wrong wire first.", fix: "Move GND to the − rail / board GND, and check VCC goes to + (or 3.3V).", raw };
  if (/\bVCC\b.*not wired|power.*missing|not powered|unpowered/i.test(t))
    return { title: "Power wire missing", cause: "This part has signal but no power, so it stays OFF even when code says ON.", fix: "Wire its VCC pin to the + rail (5V) — or 3.3V only if the exact part says 3.3V. Check the exact text below for which.", raw };
  if (/\bGND\b.*not wired|ground.*missing|no ground|missing ground/i.test(t))
    return { title: "Ground wire missing", cause: "Electricity needs a return path. Without GND the circuit is open and nothing flows.", fix: "Wire its GND pin to the − rail, and the − rail to board GND (common ground).", raw };
  if (/too much current|overload|capacity|\b\d+\s*mA\b|heavy load|direct.*pin.*motor|motor.*direct/i.test(t))
    return { title: "Too much load for one pin", cause: "Motors, pumps and many LEDs draw more current than a board pin can safely give.", fix: "Use a driver/transistor and a separate supply for the load; the pin only sends the signal. Teacher checks real builds.", raw };
  if (/not wired|disconnected|UNKNOWN|no echo|not connected/i.test(t))
    return { title: "Not connected yet — UNKNOWN", cause: "The board cannot hear this part, so its reading is UNKNOWN. We never invent a number.", fix: "Wire the exact pin named below: power first, ground second, signal third — to the pin Mentor named. Then press Run again.", raw };
  if (/\bpin\b/i.test(t))
    return { title: "Wrong pin", cause: "The wire and the ready code disagree about which pin this part uses.", fix: "Move the wire to exactly the pin Mentor named for this part — the ready code already uses that pin — then re-check.", raw };
  return { title: "Checks found a problem", cause: t, fix: "Fix the exact wire named below, one thing at a time, then Check my build again.", raw };
}

export function coachCodeError(err: string, isPi: boolean): Coached {
  const raw = err;
  // Specific causes first (lane16 B1: /setup|loop/ and /;/ matched
  // the checker's own explanation and coached the wrong fix).
  if (/never set as an output|pinMode\([^)]*OUTPUT/i.test(err)) return { title: "Pin never set as OUTPUT", cause: "The code writes to a pin that was never set as an output, so the part stays OFF.", fix: "Add pinMode(pin, OUTPUT) in setup() for the exact pin named below — or tap Restore ready code.", raw };
  if (/analogRead|analog pin|not an analog/i.test(err)) return { title: "Analog pin problem", cause: "analogRead only works on analog pins (A0–A5 on Uno). Pi has no analog input at all.", fix: "Use the exact analog pin Mentor named, or Restore ready code.", raw };
  if (/delay.*negative|negative.*delay|sleep.*negative/i.test(err)) return { title: "Delay cannot be negative", cause: "delay()/sleep() needs 0 or more milliseconds/seconds.", fix: "Change the number to a positive wait, or Restore ready code.", raw };
  if (/needs both setup|setup\(\) is missing|loop\(\) is missing|missing.*setup\(\)|missing.*loop\(\)/i.test(err) && !isPi) return { title: "Sketch needs setup() and loop()", cause: "Every Arduino sketch needs setup() (runs once) and loop() (runs forever). One is missing or misspelled.", fix: "Check the exact spelling: void setup() { } and void loop() { } — capital letters matter.", raw };
  if (/expected ";|missing semicolon|semicolon/i.test(err)) return { title: "Missing semicolon ;", cause: "Most Arduino lines must end with a semicolon — it is the full stop of code.", fix: "Look at the line named in the error and the line above it; add ; at the end.", raw };
  if (/expected "}|brace|unmatched.*}|missing.*}/i.test(err)) return { title: "Curly braces do not match", cause: "Every { needs a matching }. One is missing or extra.", fix: "Count braces in setup() and loop() separately — each function opens and closes its own pair.", raw };
  if (/not declared|undeclared|NameError|is not defined/i.test(err)) return { title: "Name not defined", cause: "The code uses a name that was never created — often a spelling difference (ledPin vs ledpin).", fix: "Compare the spelling with where you defined it. Computers are picky: capitals count.", raw };
  if (/indent/i.test(err)) return { title: "Python indentation", cause: "Python uses spaces to group lines. Lines inside while/if must line up.", fix: "Use 4 spaces for each level, and keep lines in the same block aligned.", raw };
  if (/baud|Serial\.begin/i.test(err)) return { title: "Serial speed (baud)", cause: "Serial.begin(9600) sets the talking speed; the monitor must match.", fix: "Keep Serial.begin(9600) in setup() and read the Serial Monitor here.", raw };
  return { title: isPi ? "Python problem" : "Code problem", cause: err, fix: "Fix the first named line, then Check my build again — one fix at a time. Restore ready code always brings the working code back.", raw };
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
    .replace(/\bcircuit\b/gi, "build")
    .replace(/\bcomponent\b/gi, "part")
    .replace(/\bobserve\b/gi, "look")
    .replace(/\bprediction\b/gi, "guess")
    .replace(/\bpredict\b/gi, "guess first")
    .replace(/\bconnect\b/gi, "join")
    .replace(/\bdecide\b/gi, "choose")
    .replace(/\bactuator\b/gi, "action part")
    .replace(/simulated model/gi, "practice model")
    .replace(/virtual parts and sliders teach the logic safely/gi, "practice parts and sliders keep it safe")
    .replace(/\bCollect\b/g, "Get")
    .replace(/\bcollect\b/g, "get");
}

/** Std-3 simple mode: one action, short sentences (<=12 words each),
 * picture-first. Same truth, easy words. Used for ALL 318 items. */
export function simpleStepText(step: MentorStep): { icon: string; lines: string[] } {
  const icons: Record<Phase, string> = {
    goal: "🎯", safety: "🦺", parts: "🧺", place: "👆", wire: "🔌",
    check: "✅", run: "▶️", observe: "👀", test: "🧪", try: "✨", troubleshoot: "🛠️",
  };
  const lead: Record<Phase, string> = {
    goal: "Look at the goal.", safety: "Be safe first.", parts: "Get these parts.", place: "Put one part down.",
    wire: "Join one wire.", check: "Check your build.",
    run: "Press Run now.", observe: "Look. What happened?", test: "Test both ways.", try: "Try one change.",
    troubleshoot: "Do not worry. Fix one thing.",
  };
  // Wire steps: build from the structured endpoints in the title
  // ("Wire 3/8: A pin → B pin") and NEVER truncate the destination
  // pin away (lane05/15 P0: 4,285 steps lost it). Shorten part
  // names, keep both pins, split across lines if needed.
  if (step.phase === "wire" && step.wire) {
    const m = /^Wire (\d+)\/(\d+): (.+) → (.+)$/.exec(step.title);
    const shortName = (t: string) => {
      // Title end is "<exact part name> <pin>": keep the pin token,
      // shorten only the name (variant suffix after · is dropped).
      const pin = t.trim().split(/\s+/).pop() ?? "";
      const name = t.trim().slice(0, t.trim().length - pin.length)
        .replace(/ · [^·]*$/g, "")
        .replace(/\s*\([^)]*\)\s*/g, " ")
        .replace(/Arduino Uno R3 Board/g, "Arduino")
        .replace(/Raspberry Pi \d( Model B)?/g, "Pi")
        .replace(/\s+/g, " ").trim();
      return `${name} pin ${pin}`;
    };
    if (m) {
      const from = shortName(m[3] ?? ""), to = shortName(m[4] ?? "");
      return {
        icon: icons.wire,
        lines: [
          `Wire ${m[1]} of ${m[2]}. Join one wire.`,
          `From ${from}.`,
          `To ${to}.`,
          `${wireColorName(step.wire.color)} wire. Check both pins.`,
        ],
      };
    }
  }
  const short = (t: string) => t.split(/(?<=[.!?])\s+/).map((sent) => {
    const words = sent.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    return words.length <= 12 ? sent.trim() : words.slice(0, 12).join(" ") + "…";
  }).filter(Boolean).slice(0, 3);
  const titleLines = short(bandText(step.title, "3-5"))
    .filter((l) => !/^(get|collect) \d+ parts\.?$/i.test(l.trim()))
    .filter((l) => l.trim().toLowerCase().replace(/[.!?]+$/, "")
      !== lead[step.phase].toLowerCase().replace(/[.!?]+$/, ""));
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
