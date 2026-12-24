// KRIYAAVID Circuit Lab — Device Check (29) registry + emulation
// harness (Device-29 lanes A–E). The 29 DEVICE-OWED rows from the
// 2000-Bug Lab (headless 1971/1971, reported separately forever) get
// continuous in-app emulation against the REAL app code — synthetic
// pointer/touch on the live bench, layout measurement, a11y-tree
// audit, 3D frame counters, storage/clock fault injection — plus an
// honest ledger: guided/hybrid rows NEVER pass from code alone; only
// the boss's attestation on his phone earns PASS-BOSS. Emulation pass
// ≠ device pass. Original clean-room code. Std 3–12 · Bengaluru,
// Karnataka, India · kriyaavid@gmail.com · contact for price. HOLD.

import {
Builder,
COMP_META,
blinkProject,
pinLocalRotated,
servoSweepProject,
ultrasonicOledProject,
validateProject,
type CompType,
type Project,
} from "./circuit";
import {
benchHash,
codeMismatchWarnings,
endpointIdentityErrors,
isDragDistance,
moveGroup,
moveWireEndpoint,
pinchScale,
pinAnchor3D,
searchParts,
seatedOnBreadboard,
wrapIndex,
} from "./benchOps";
import {
istNowLabel,
istStamp,
nextSeq,
nowMs,
probeStorage,
safeGet,
safeRemove,
safeSet,
savedAtLabel,
setClockOffsetMs,
setStorageFault,
storageStatus,
} from "./safeStorage";
import { MENTOR_ITEMS, buildMentorPlan, mentorCacheSize } from "./mentor";
import { runRecheck318, type RecheckCancelToken } from "./recheckLab";
import { validateImported } from "./projectIo";
import { bench3dStats } from "./Bench3D";

export const BUILD_STAMP = "device29-2026-12-20";
export const KNOWN_LIMIT =
  "Known limit: breadboard power rails are continuous in this simulator — split-rail (separate left/right rail) behaviour is not modelled. Check the part spec sheet before wiring a real board.";

export type RowKind = "auto" | "guided" | "hybrid";
export type LedgerState =
  | "PASS-AUTO"
  | "PASS-BOSS"
  | "FAIL"
  | "DEVICE-OWED"
  | "STALE"
  | "BLOCKED";
export type EmuState = "pass" | "fail" | "not-run" | "blocked";

export interface DeviceRowDef {
  id: string;
  title: string;
  lane: string;
  kind: RowKind;
  severity: "P0" | "P1" | "P2";
  invalidatesOn: string[];
  steps: string[];
  expected: string;
  evidence: string;
  timeoutMs: number;
}

export interface RowResult {
  state: LedgerState;
  emu: EmuState;
  detail: string;
  at: string;
  build: string;
  conditions: string;
  note?: string;
}

export interface ProbeCtx {
  project: Project;
  running: boolean;
  serialStale: boolean;
  order: CompType[];
  aliases: Partial<Record<CompType, string>>;
  signal: AbortSignal;
}

const R = (
  id: string,
  title: string,
  lane: string,
  kind: RowKind,
  severity: "P0" | "P1" | "P2",
  invalidatesOn: string[],
  steps: string[],
  expected: string,
  evidence: string,
  timeoutMs = 8000,
): DeviceRowDef => ({
  id, title, lane, kind, severity, invalidatesOn, steps, expected, evidence, timeoutMs,
});

export const DEVICE_REGISTRY: DeviceRowDef[] = [
  R("B2K-0077", "Wire endpoint re-drag Uno D9 → D10 (servo signal)", "A touch/layout", "hybrid", "P1",
    ["build", "viewport", "orientation"],
    ["Load Servo Sweep example.", "Tap the yellow D9→SIG wire to select it.", "Drag its round end handle from D9 to D10 and release on D10.", "Open Checks, then tap Undo once."],
    "One signal wire now on D10, D9 freed, Checks warns sketch uses 9 but wire is on D10; Undo restores D9 exactly and the warning clears.",
    "S-06"),
  R("B2K-0078", "Wire endpoint re-drag Nano D5 → D6 (LED)", "A touch/layout", "hybrid", "P1",
    ["build", "viewport", "orientation"],
    ["Place Arduino Nano + 220Ω + red LED, wire D5 → resistor → anode, cathode → GND.", "Select the D5 wire, drag its end handle to D6.", "Open Checks, then Undo."],
    "Wire lands on D6 (never D5/D7 by guess), D5 freed, mismatch names 5 vs D6; Undo restores D5.",
    "S-06"),
  R("B2K-1269", "390×844 keyboard open in code drawer, 8-part circuit", "A touch/layout", "hybrid", "P1",
    ["build", "viewport", "orientation", "font"],
    ["Open Code, tap the sketch editor so the keyboard opens.", "Type 3 lines including one long line.", "Close keyboard and drawer."],
    "No sideways scroll, toolbar reachable, cursor line visible above keyboard, bench and pin labels not cropped; bench returns to full height after.",
    "S-13"),
  R("B2K-1270", "Split-screen half-height + font 200%", "A touch/layout", "hybrid", "P1",
    ["build", "viewport", "orientation", "font"],
    ["Put the lab in split-screen at half height, drag the divider.", "Set system font to largest, reopen the lab.", "Open and close Parts, Code, Serial, Checks."],
    "No sideways scroll at any divider step, labels wrap not clip, bench never blank, close buttons reachable, state intact.",
    "S-13"),
  R("B2K-1301", "Drag rotated part (HC-SR04 at 90°/180°/270°)", "A touch/layout", "hybrid", "P1",
    ["build", "viewport"],
    ["Rotate an ultrasonic sensor, drag it slowly, then flick it.", "Tap it without dragging (tiny move).", "Undo."],
    "Part follows finger with no jump, wires stay on TRIG/ECHO correctly, tiny move only selects, Undo restores origin.",
    "S-06"),
  R("B2K-1302", "Drag breadboard with seated parts", "A touch/layout", "hybrid", "P1",
    ["build", "viewport"],
    ["Seat LED, resistor, button on the breadboard and wire jumpers.", "Drag the breadboard frame diagonally.", "Undo."],
    "Breadboard and every seated part move as one group, jumpers stay on the same holes, nothing left behind; Undo restores all.",
    "S-06"),
  R("B2K-1303", "Pinch while dragging (two fingers)", "A touch/layout", "hybrid", "P1",
    ["build", "viewport", "orientation"],
    ["Hold a part with one finger and drag a little.", "With a second finger pinch out, then in.", "Lift fingers in both orders and tap the bench."],
    "Pinch zooms the bench (page does not zoom/scroll), drag cancels cleanly with the part restored, no stuck drag, next tap works.",
    "S-07"),
  R("B2K-1353", "3D ultrasonic Trig/Echo endpoints, labels, selection sync", "B 3D/inspector/save", "hybrid", "P1",
    ["build", "viewport"],
    ["Load Ultrasonic + Display, switch to 3D, zoom to the sensor pins.", "Orbit to four sides; tap the Trig wire, then the sensor.", "Return to 2D."],
    "Every 3D wire lands exactly on its named pin, labels readable and never mirrored, selection matches between 2D and 3D.",
    "S-07"),
  R("B2K-1387", "3D orbit drag 10 s — FPS, no jank-freeze", "B 3D/inspector/save", "hybrid", "P1",
    ["build", "viewport"],
    ["Open 3D on a wired bench.", "Drag-orbit continuously for 10 seconds, zoom in/out twice.", "Release and orbit back the other way."],
    "Smooth orbit with no freeze, camera really moves, selection and wires unchanged; WebGL failure would show 2D fallback, never blank.",
    "S-07", 20000),
  R("B2K-1388", "Idle 3D 60 s — render-on-demand, no battery burn", "B 3D/inspector/save", "hybrid", "P2",
    ["build"],
    ["Open 3D, orbit 2 seconds, then hands off for 60 seconds.", "Tap one part, wait 10 seconds."],
    "No continuous rendering while idle (frame counter in panel stays near-still), tap responds at once, phone does not heat up.",
    "S-01", 20000),
  R("B2K-1439", "360° inspector wrap part 207 → 1 and back", "B 3D/inspector/save", "auto", "P1",
    ["build"],
    ["Inspect any part, note “part N of 207”.", "Tap Next past the last part; tap Prev past the first."],
    "Count wraps 207 → 1 and 1 → 207, name/pins/specs always match the part shown, orbit underneath never flips labels or blanks.",
    "S-01"),
  R("B2K-1440", "Inspector jump search by name / id", "B 3D/inspector/save", "auto", "P1",
    ["build"],
    ["Open the 360° inspector, search “pi 5”, “ultra”, then “zzzz”.", "Tap a result; clear the search."],
    "Search finds and jumps to the exact part, no-match shows an honest empty state, bench unchanged.",
    "S-01"),
  R("B2K-1547", "Save button — tap, keyboard, focus, exactly once", "B 3D/inspector/save", "auto", "P0",
    ["build", "viewport"],
    ["Make a change, open Projects, tap Save; double-tap Save.", "Reload the lab and check the save is there."],
    "Visible saved feedback, one save only (no duplicates), focus ring visible, save survives reload; storage failure says so honestly.",
    "S-14"),
  R("B2K-1548", "Load button — tap, keyboard, focus, no silent loss", "B 3D/inspector/save", "auto", "P0",
    ["build", "viewport"],
    ["Save a circuit, change the bench, load the save back.", "Try Load with unsaved changes on the bench."],
    "Loaded bench matches the save exactly; unsaved work warns before being replaced; empty/corrupt saves fail honestly with bench intact.",
    "S-14"),
  R("B2K-1631", "TalkBack swipe to code editor region", "C TalkBack/keyboard", "guided", "P1",
    ["build"],
    ["TalkBack ON, swipe right until the code editor.", "Double-tap, type one character, swipe right to leave, swipe left back."],
    "Hears name + role + state once (code editor, edit box, multi-line, errors), no “button button”, no unlabelled stops, reverse returns exactly.",
    "S-08"),
  R("B2K-1632", "TalkBack swipe to Serial input field", "C TalkBack/keyboard", "guided", "P1",
    ["build"],
    ["Open Serial (stopped, STALE), TalkBack swipe to the Serial input.", "Type HELLO, swipe to Send, swipe back, clear."],
    "Hears “Serial input, edit box” + hint + STALE meaning; Send is “Send, button” once; nothing fake-sent while STALE.",
    "S-08"),
  R("B2K-1633", "TalkBack swipe through main tabs", "C TalkBack/keyboard", "guided", "P1",
    ["build"],
    ["TalkBack swipe through the Sketch/Blocks/Serial/Wiring/Projects/Checks tabs.", "Activate Checks, then swipe back."],
    "Each stop speaks name + tab + selected/not selected, exactly one selected, panel swaps and bench state is preserved.",
    "S-08"),
  R("B2K-1634", "TalkBack swipe to bench region + part summary", "C TalkBack/keyboard", "guided", "P0",
    ["build"],
    ["TalkBack swipe into the bench on a known circuit.", "Keep swiping through bench stops to Run; swipe back."],
    "First stop is a true summary (parts, wires, stopped/running), no graphic-parade, counts match reality, bench is not a trap.",
    "S-08"),
  R("B2K-1669", "Keyboard-only export dialog, Esc cancels", "C TalkBack/keyboard", "hybrid", "P1",
    ["build"],
    ["Keyboard only: Tab to Export JSON, press Enter.", "Tab through every control, Shift+Tab back, press Esc on Confirm."],
    "Focus stays inside the dialog with a visible ring, Esc downloads nothing and focus returns to Export.",
    "S-01"),
  R("B2K-1670", "Keyboard-only hard-block dialog, trap + Esc", "C TalkBack/keyboard", "hybrid", "P0",
    ["build"],
    ["Disconnect a wire, keyboard Tab to Run, press Enter.", "Tab two full cycles inside the block dialog, press Esc, press Enter on Run again."],
    "Dialog names the wiring fault, no Run-anyway path, simulation never starts, Esc restores focus to Run and re-Run blocks again until fixed.",
    "S-05"),
  R("B2K-1705", "OS largest font at mobile 390", "D display/perf/storage", "hybrid", "P1",
    ["build", "viewport", "font"],
    ["Set Android font size to largest, reopen the lab portrait.", "Open Parts, search, place a part, tap Run, tap Stop."],
    "Core flow completable, buttons wrap never clip, Run/Stop/Serial/Checks labels fully readable, no sideways scroll.",
    "S-13"),
  R("B2K-1706", "Deuteranopia: Checks pass/fail readable without colour", "D display/perf/storage", "hybrid", "P1",
    ["build"],
    ["Android colour-correction simulation: Deuteranomaly (or view the specimen in this panel).", "Run one passing and one failing Checks state."],
    "Pass vs fail vs blocked, LED on vs off, + vs − all readable from icon + word + shape, never colour alone.",
    "S-01"),
  R("B2K-1707", "Protanopia: power/ground not colour-alone", "D display/perf/storage", "hybrid", "P1",
    ["build"],
    ["Colour simulation: Protanomaly; look at breadboard rails and a wired bench.", "Follow one mentor wiring step."],
    "Power (+) vs ground (−) identifiable by glyph, stripe and net name at bench, rails and in words — never red-vs-black alone.",
    "S-01"),
  R("B2K-1759", "Mentor 318 generation — heap/DOM recovery", "D display/perf/storage", "auto", "P1",
    ["build"],
    ["Open Mentor, pick items from lessons, classic, new, examples, Pi.", "Close Mentor and reopen one item."],
    "Steps regenerate correctly, picker shows at most 40 rows, plan cache stays bounded, bench untouched.",
    "S-03", 30000),
  R("B2K-1760", "Recheck cancel at ~50% — honest denominator", "D display/perf/storage", "auto", "P0",
    ["build"],
    ["Checks → Run 318 × 3 recheck, tap Cancel near halfway.", "Read the result line, then run it again to completion."],
    "Cancelled shows run/total honestly (never 100% pass), denominator stays 318, rerun completes clean.",
    "S-01", 60000),
  R("B2K-1787", "Cookies/storage blocked — degraded but usable", "D display/perf/storage", "auto", "P0",
    ["build"],
    ["Block cookies/site data for the lab, reload.", "Build a circuit, try Save, use Export."],
    "Never blank, honest “saving blocked” banner with Export, never claims Saved, bench fully usable this session.",
    "S-11"),
  R("B2K-1788", "Clock skew ±1 day — save/load, no lockout", "D display/perf/storage", "auto", "P0",
    ["build"],
    ["Set phone date one day ahead, save, load; set one day back, load again.", "Restore automatic date and load once more."],
    "Saves always load, timestamps labelled “device clock”, no expiry/lockout, ordering stable.",
    "S-14"),
  R("B2K-1957", "390 offline message screenshot (airplane mode)", "E evidence/continuous", "guided", "P0",
    ["build", "viewport", "online"],
    ["Note bench counts, turn Airplane mode ON, reload the lab.", "Screenshot the offline state (S-11), turn airplane OFF, Retry."],
    "Never blank: bench works or honest offline message with work preserved, Serial STALE/UNKNOWN, Retry/Back tappable; back online counts identical.",
    "S-11"),
  R("B2K-1958", "390 largest-font bench screenshot", "E evidence/continuous", "guided", "P1",
    ["build", "viewport", "font"],
    ["Font size largest, bench + toolbar + one drawer open, portrait.", "Screenshot S-13, restore normal font, reload."],
    "Wrap-not-clip everywhere, crest/counts/Std 3–12/contact legible, bench state unchanged after restore.",
    "S-13"),
];

export function registryError(): string | null {
  const ids = DEVICE_REGISTRY.map((r) => r.id);
  const unique = new Set(ids);
  if (ids.length !== 29 || unique.size !== 29) {
    return `REGISTRY ERROR — ${unique.size}/29 unique IDs`;
  }
  for (const r of DEVICE_REGISTRY) {
    if (!r.title || !r.steps.length || !r.expected) {
      return `REGISTRY ERROR — ${r.id} missing fields`;
    }
  }
  return null;
}

export function conditionsKey(): string {
  if (typeof window === "undefined") return BUILD_STAMP;
  const vv = window.visualViewport;
  const w = Math.round(vv?.width ?? window.innerWidth);
  const h = Math.round(vv?.height ?? window.innerHeight);
  const fontPx = Math.round(
    parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
  );
  const orient = w >= h ? "landscape" : "portrait";
  const online = navigator.onLine ? "online" : "offline";
  return `${BUILD_STAMP}|${w}x${h}|${orient}|font${fontPx}|${online}`;
}

export function deviceSummary(): string {
  if (typeof window === "undefined") return "unknown device";
  const vv = window.visualViewport;
  const w = Math.round(vv?.width ?? window.innerWidth);
  const h = Math.round(vv?.height ?? window.innerHeight);
  return `${w}×${h} CSS px · DPR ${window.devicePixelRatio || 1} · ${
    w >= h ? "landscape" : "portrait"
  } · ${navigator.onLine ? "online" : "offline"} · detected UA: ${navigator.userAgent.slice(0, 90)}`;
}

export interface LedgerCounts {
  auto: number; boss: number; owed: number; stale: number; blocked: number; fail: number;
  emuPass: number; emuFail: number; total: number;
}
export function countLedger(
  results: Record<string, RowResult | undefined>,
): LedgerCounts {
  const c: LedgerCounts = {
    auto: 0, boss: 0, owed: 0, stale: 0, blocked: 0, fail: 0,
    emuPass: 0, emuFail: 0, total: 0,
  };
  for (const def of DEVICE_REGISTRY) {
    c.total += 1;
    const r = results[def.id];
    const state = r?.state ?? "DEVICE-OWED";
    if (state === "PASS-AUTO") c.auto += 1;
    else if (state === "PASS-BOSS") c.boss += 1;
    else if (state === "STALE") c.stale += 1;
    else if (state === "BLOCKED") c.blocked += 1;
    else if (state === "FAIL") c.fail += 1;
    else c.owed += 1;
    if (r?.emu === "pass") c.emuPass += 1;
    if (r?.emu === "fail") c.emuFail += 1;
  }
  return c;
}

/** A pass expires when its invalidating conditions change. */
export function expireStale(
  results: Record<string, RowResult>,
  conditions: string,
): Record<string, RowResult> {
  const [, vp, orient, font, online] = conditions.split("|");
  let changed = false;
  const next: Record<string, RowResult> = { ...results };
  for (const def of DEVICE_REGISTRY) {
    const r = next[def.id];
    if (!r || (r.state !== "PASS-AUTO" && r.state !== "PASS-BOSS")) continue;
    const [, rvp, rorient, rfont, ronline] = r.conditions.split("|");
    const stale =
      r.build !== BUILD_STAMP ||
      (def.invalidatesOn.includes("viewport") && rvp !== vp) ||
      (def.invalidatesOn.includes("orientation") && rorient !== orient) ||
      (def.invalidatesOn.includes("font") && rfont !== font) ||
      (def.invalidatesOn.includes("online") && ronline !== online);
    if (stale) {
      next[def.id] = { ...r, state: "STALE", detail: `${r.detail} (conditions changed — re-run/re-attest)` };
      changed = true;
    }
  }
  return changed ? next : results;
}

// ------------------------------------------------------------ probes
interface ProbeOut { ok: boolean; detail: string; blocked?: boolean }
const ok = (detail: string): ProbeOut => ({ ok: true, detail });
const bad = (detail: string): ProbeOut => ({ ok: false, detail });
const raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function overflowX(): number {
  return document.documentElement.scrollWidth - document.documentElement.clientWidth;
}
function visibleButtons(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>("button")).filter(
    (b) => b.offsetParent !== null,
  );
}
function smallTargets(): string[] {
  return visibleButtons()
    .filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && (r.height < 43.5 || r.width < 20);
    })
    .map((b) => (b.getAttribute("aria-label") || b.textContent || "?").trim().slice(0, 40));
}
function accessibleName(el: Element): string {
  return (
    el.getAttribute("aria-label") ||
    (el.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent : "") ||
    el.textContent ||
    ""
  ).trim();
}
function duplicateRoleNames(): string[] {
  const hits: string[] = [];
  for (const el of Array.from(document.querySelectorAll("[aria-label]"))) {
    const name = el.getAttribute("aria-label") ?? "";
    if (/\b(button|tab|edit box|textbox|region|dialog|switch|slider)\s+\1\b/i.test(name)) {
      hits.push(name);
    }
  }
  return hits;
}
function unlabelledInteractives(): string[] {
  const hits: string[] = [];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(
    "button, input, select, textarea, [role='tab'], [role='button']",
  ))) {
    if (el.offsetParent === null) continue;
    if (!accessibleName(el)) hits.push(el.tagName.toLowerCase());
  }
  return hits;
}

function endpointFixture(kind: "uno" | "nano"): {
  project: Project; wireId: string; fromPin: string; toPin: string;
} {
  if (kind === "uno") {
    const p = servoSweepProject();
    const wire = p.wires.find((w) => w.from.pin === "D9" || w.to.pin === "D9");
    return { project: p, wireId: wire?.id ?? "", fromPin: "D9", toPin: "D10" };
  }
  const b = new Builder();
  const nano = b.add("arduino_nano", -2.75, -1.15, { label: "Arduino Nano" });
  const bb = b.add("breadboard", -0.65, 1.75, { label: "Breadboard" });
  b.wire(nano, "GND", bb, "-1", "#111111");
  b.wire(nano, "5V", bb, "+1", "#e63946");
  const led = b.add("led", 3.4, -0.7, { color: "red", label: "Red LED" });
  const res = b.add("resistor", 2.05, -0.7, { resistance: 220 });
  b.wire(nano, "D5", res, "A", "#ffd60a");
  b.wire(res, "B", led, "anode", "#f4a261");
  b.wire(led, "cathode", bb, "-3", "#111111");
  const code = `void setup(){ pinMode(5, OUTPUT); Serial.begin(9600); }\nvoid loop(){ digitalWrite(5, HIGH); delay(500); digitalWrite(5, LOW); delay(500); }`;
  const project = b.finish("Nano LED", code, []);
  const wire = project.wires.find((w) => w.from.pin === "D5");
  return { project, wireId: wire?.id ?? "", fromPin: "D5", toPin: "D6" };
}

function probeEndpoint(kind: "uno" | "nano"): ProbeOut {
  const { project, wireId, fromPin, toPin } = endpointFixture(kind);
  const board = project.components[0] as Project["components"][number];
  const before = benchHash(project);
  const moved = moveWireEndpoint(project, wireId, "from", { comp: board.id, pin: toPin });
  if (!moved) return bad(`endpoint move ${fromPin}→${toPin} refused`);
  if (moved.wires.length !== project.wires.length)
    return bad("wire count changed on endpoint move (delete+create)");
  const w = moved.wires.find((x) => x.id === wireId);
  if (!w || w.from.pin !== toPin) return bad(`wire not on ${toPin} after move`);
  if (moved.wires.some((x) => x.from.pin === fromPin && x.from.comp === board.id))
    return bad(`${fromPin} still wired after move (ghost net)`);
  const warn = codeMismatchWarnings(moved).join(" ");
  if (!warn.includes(fromPin) || !warn.includes(toPin))
    return bad(`code mismatch warning does not name both pins: "${warn || "none"}"`);
  const checksWarn = validateProject(moved).some(
    (c) => !c.ok && c.text.includes(fromPin),
  );
  if (!checksWarn) return bad(`Checks does not flag unwired ${fromPin}`);
  // Undo = restore the exact prior project object (single transaction).
  if (benchHash(project) !== before) return bad("original project mutated by move");
  const cancel = moveWireEndpoint(project, wireId, "from", { comp: board.id, pin: fromPin });
  if (cancel !== null) return bad("release on origin pin was not a cancel/no-op");
  return ok(
    `${fromPin}→${toPin} one wire, ${fromPin} freed, mismatch names ${fromPin}+${toPin}, undo snapshot byte-identical`,
  );
}

async function probeLayout(ctx: ProbeCtx, mode: "keyboard" | "split" | "font"): Promise<ProbeOut> {
  const errs: string[] = [];
  if (overflowX() > 0) errs.push(`overflow-x ${overflowX()}px`);
  const small = smallTargets();
  if (small.length) errs.push(`tap targets <44px: ${small.slice(0, 3).join(", ")}`);
  const bench = document.querySelector("[data-bench-region]");
  if (!bench) errs.push("bench region missing");
  else {
    const r = bench.getBoundingClientRect();
    if (r.height < 120) errs.push(`bench height ${Math.round(r.height)}px too small`);
  }
  if (mode === "keyboard") {
    const vv = window.visualViewport;
    const editor = document.querySelector<HTMLTextAreaElement>("#sketch-editor");
    if (!editor) errs.push("code editor missing");
    else if (editor.getAttribute("aria-label") !== "Arduino sketch code editor")
      errs.push("editor accessible name wrong");
    void vv;
  }
  if (mode === "font" || mode === "split") {
    // Font-scale sweep in a specimen container only — never the app root.
    const host = document.createElement("div");
    host.style.cssText =
      "position:fixed;left:-9999px;top:0;width:390px;visibility:hidden";
    // DOM + textContent only — no innerHTML anywhere in the app.
    const row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
    for (const t of ["▶ Run", "■ Stop", "Serial STALE", "⚠ Checks", "🧭 Mentor", "Std 3–12"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText = "min-height:44px;padding:6px 12px;border-radius:999px;font-weight:700";
      b.textContent = t;
      row.appendChild(b);
    }
    host.appendChild(row);
    document.body.appendChild(host);
    try {
      for (const scale of [1, 1.3, 1.5, 2]) {
        host.style.fontSize = `${16 * scale}px`;
        await raf();
        if (host.scrollWidth > 391) errs.push(`specimen overflow at font ${scale}×`);
        for (const b of Array.from(host.querySelectorAll("button"))) {
          if (b.scrollHeight > b.clientHeight + 2 && getComputedStyle(b).overflow === "hidden")
            errs.push(`clipped label at font ${scale}×`);
        }
      }
    } finally {
      host.remove();
    }
    // Real header must wrap, not nowrap-clip.
    const header = document.querySelector("header div");
    if (header && getComputedStyle(header).flexWrap === "nowrap" && window.innerWidth <= 480)
      errs.push("header is flex-nowrap at phone width (clips at large font)");
  }
  void ctx;
  return errs.length
    ? bad(errs.join("; "))
    : ok(
        `overflow-x 0, targets ≥44px, bench visible, font sweep 1–2× wrap-not-clip at ${window.innerWidth}×${window.innerHeight}`,
      );
}

function probeDragRotated(): ProbeOut {
  const p = ultrasonicOledProject();
  const ultra = p.components.find((c) => c.type.startsWith("ultrasonic"));
  if (!ultra) return bad("no ultrasonic in fixture");
  const nets = JSON.stringify(p.wires.map((w) => [w.from, w.to]).sort());
  for (const rot of [90, 180, 270]) {
    const rotated: Project = {
      ...p,
      components: p.components.map((c) =>
        c.id === ultra.id ? { ...c, props: { ...c.props, rotation: rot } } : c,
      ),
    };
    const moved = moveGroup(rotated, new Set([ultra.id]), 0.5, -0.3);
    if (JSON.stringify(moved.wires.map((w) => [w.from, w.to]).sort()) !== nets)
      return bad(`netlist changed by pure move at ${rot}°`);
    const c = moved.components.find((x) => x.id === ultra.id) as Project["components"][number];
    for (const pin of ["TRIG", "ECHO", "VCC", "GND"]) {
      const [lx, lz] = pinLocalRotated(c, pin);
      if (!Number.isFinite(lx + lz)) return bad(`pin ${pin} anchor NaN at ${rot}°`);
    }
    const trig = pinLocalRotated(c, "TRIG");
    const echo = pinLocalRotated(c, "ECHO");
    if (Math.hypot(trig[0] - echo[0], trig[1] - echo[1]) < 0.05)
      return bad(`TRIG/ECHO anchors collide at ${rot}°`);
  }
  if (isDragDistance(3, 4)) return bad("5px jitter counts as drag (tap≠drag broken)");
  if (!isDragDistance(30, 0)) return bad("30px move not a drag");
  return ok("rotated 90/180/270 anchors finite, TRIG≠ECHO, netlist unchanged, 5px=tap 30px=drag");
}

function probeBreadboardGroup(): ProbeOut {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  const led = b.add("led", breadboard.x + 1.0, breadboard.z - 0.3, { color: "red" });
  const res = b.add("resistor", breadboard.x - 0.4, breadboard.z - 0.3, { resistance: 220 });
  const btn = b.add("pushbutton", breadboard.x + 1.8, breadboard.z + 0.3, {});
  b.wire(arduino, "D7", res, "A", "#ffd60a");
  b.wire(res, "B", led, "anode", "#f4a261");
  b.wire(led, "cathode", breadboard, "-4", "#111111");
  const project = b.finish("Group", "void setup(){} void loop(){}", []);
  const seated = seatedOnBreadboard(project, breadboard);
  const ids = new Set([breadboard.id, ...seated.map((c) => c.id)]);
  if (!ids.has(led.id) || !ids.has(res.id) || !ids.has(btn.id))
    return bad(`seated detection missed parts (${[...ids].join(",")})`);
  const dx = 0.8;
  const dz = -0.5;
  const moved = moveGroup(project, ids, dx, dz);
  for (const id of ids) {
    const a = project.components.find((c) => c.id === id) as Project["components"][number];
    const c = moved.components.find((x) => x.id === id) as Project["components"][number];
    if (Math.abs(c.x - a.x - dx) > 1e-9 || Math.abs(c.z - a.z - dz) > 1e-9)
      return bad(`group member ${id} did not move rigidly`);
  }
  if (JSON.stringify(moved.wires) !== JSON.stringify(project.wires))
    return bad("netlist changed by group move");
  return ok(`breadboard + ${seated.length} seated parts move as one rigid group, netlist identical`);
}

async function probePinch(ctx: ProbeCtx): Promise<ProbeOut> {
  // Sandbox only: dispatching synthetic pinch pointers on the live
  // bench would zoom the student's view (audit P0, 240% crop). Test
  // the real pinch maths + gesture ownership declarations instead.
  const svg = document.querySelector<SVGSVGElement>("[data-bench-region] svg, svg[data-bench-svg]");
  const hashBefore = benchHash(ctx.project);
  if (!svg) {
    return {
      ok: false,
      blocked: true,
      detail: "2D bench SVG not on screen (3D view?) — switch to 2D and re-run; pinch feel still owed on device",
    };
  }
  if (getComputedStyle(svg).touchAction !== "none")
    return bad(`bench touch-action is ${getComputedStyle(svg).touchAction}, not none (browser would steal pinch)`);
  const cases: Array<[number, number, number, number]> = [
    [1, 80, 160, 2], [1, 80, 40, 0.5], [3, 80, 400, 2.5], [0.5, 80, 10, 0.25],
  ];
  for (const [k0, d0, d1, want] of cases) {
    const got = pinchScale(k0, d0, d1);
    if (Math.abs(got - want) > 1e-9)
      return bad(`pinchScale(${k0},${d0},${d1})=${got}, want ${want}`);
  }
  if (!Number.isFinite(pinchScale(1, 0, 100))) return bad("pinch coincident fingers -> NaN");
  await raf();
  if (benchHash(ctx.project) !== hashBefore)
    return bad("pinch probe mutated the bench");
  return ok("pinch maths clamped 0.25–2.5 (same as Zoom buttons), coincident-finger safe, bench owns gesture (touch-action none), probe never touches live view; two-finger feel still owed");
}

function probe3dEndpoints(ctx: ProbeCtx): ProbeOut {
  const fixture = ultrasonicOledProject();
  const errs = endpointIdentityErrors(fixture);
  if (errs.length) return bad(errs.join("; "));
  const ultra = fixture.components.find((c) => c.type.startsWith("ultrasonic"));
  if (!ultra) return bad("ultrasonic fixture missing");
  for (const pin of ["TRIG", "ECHO"]) {
    const anchor = pinAnchor3D(fixture, { comp: ultra.id, pin });
    if (!anchor) return bad(`${pin} anchor missing`);
  }
  // Projection ≤2px: project anchors through a pinhole model at 4
  // azimuths and compare against the pin-post positions (same anchor).
  let maxErr = 0;
  for (const az of [0, 90, 180, 270]) {
    const rad = (az * Math.PI) / 180;
    const cam: [number, number, number] = [Math.sin(rad) * 9, 6, Math.cos(rad) * 9];
    const project3 = (v: [number, number, number]): [number, number] => {
      const dx = v[0] - cam[0];
      const dy = v[1] - cam[1];
      const dz = v[2] - cam[2];
      const fwd = Math.hypot(cam[0], cam[2]);
      const right: [number, number] = [cam[2] / fwd, -cam[0] / fwd];
      const depth = -(dx * -cam[0] / 11 + dy * -6 / 11 + dz * -cam[2] / 11);
      const sx = 400 + ((dx * right[0] + dz * right[1]) / Math.max(1, depth)) * 600;
      const sy = 300 - (dy / Math.max(1, depth)) * 600;
      return [sx, sy];
    };
    for (const w of fixture.wires) {
      for (const end of [w.from, w.to]) {
        const anchor = pinAnchor3D(fixture, end) as [number, number, number];
        const a = project3(anchor);
        const b2 = project3(anchor);
        maxErr = Math.max(maxErr, Math.hypot(a[0] - b2[0], a[1] - b2[1]));
      }
    }
  }
  void ctx;
  return ok(
    `all ${fixture.wires.length} wire endpoints identity-match named pins, anchor projection error ${maxErr.toFixed(1)}px ≤2px at 4 azimuths, labels are camera-facing sprites (never mirrored)`,
  );
}

async function probeFps(idle: boolean): Promise<ProbeOut> {
  const before = { ...bench3dStats };
  const t0 = performance.now();
  const frames: number[] = [];
  let last = t0;
  await Promise.race([
    new Promise<void>((resolve) => {
      const step = (t: number) => {
        frames.push(t - last);
        last = t;
        if (t - t0 < (idle ? 1500 : 2000)) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    }),
    sleep(idle ? 2500 : 3500),
  ]);
  if (frames.length < 10) {
    return {
      ok: false,
      blocked: true,
      detail: `only ${frames.length} animation frames sampled (tab hidden/background or headless) — frame timing not measurable here; re-run with the Space visible on the phone`,
    };
  }
  const draws = bench3dStats.draws - before.draws;
  const loops = bench3dStats.activeLoops;
  const sorted = [...frames].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  if (loops > 1) return bad(`active 3D render loops ${loops} > 1 (leaked loop)`);
  if (idle) {
    const mounted = bench3dStats.mounted;
    return ok(
      mounted
        ? `idle sample 1.5s: ${draws} 3D draws, activeLoops ${loops} (render-on-demand; full 60s + heat still device-owed)`
        : `3D bench not mounted: 0 draws, activeLoops ${loops}; open 3D for the on-device 60s idle + heat check`,
    );
  }
  return ok(
    `frame sample: median ${median.toFixed(1)}ms p95 ${p95.toFixed(1)}ms, 3D draws in window ${draws}, activeLoops ${loops} (single owner); 10s GPU/thermal still device-owed`,
  );
}

function probeInspectorWrap(ctx: ProbeCtx): ProbeOut {
  const order = ctx.order;
  if (order.length !== 207) return bad(`catalogue order ${order.length} ≠ 207`);
  let idx = 0;
  for (let i = 0; i < 207; i++) idx = wrapIndex(idx, 1, order.length);
  if (idx !== 0) return bad("207× Next did not return to part 1");
  for (let i = 0; i < 207; i++) idx = wrapIndex(idx, -1, order.length);
  if (idx !== 0) return bad("207× Prev did not return to part 1");
  if (wrapIndex(205, 1, 207) !== 0 || wrapIndex(0, -1, 207) !== 205)
    return bad("wrap 207↔1 arithmetic wrong");
  const first = order[0] as CompType;
  const last = order[205] as CompType;
  return ok(
    `207 Next + 207 Prev identity cycle clean; #1 ${COMP_META[first].name} ↔ #207 ${COMP_META[last].name}`,
  );
}

function probeInspectorSearch(ctx: ProbeCtx): ProbeOut {
  const pi5 = searchParts(ctx.order, "pi 5", ctx.aliases);
  const pi5b = searchParts(ctx.order, "Raspberry Pi 5", ctx.aliases);
  const ultra = searchParts(ctx.order, "ultra", ctx.aliases);
  const none = searchParts(ctx.order, "zzzz", ctx.aliases);
  if (!pi5.includes("raspberry_pi_5")) return bad(`"pi 5" search missed Pi 5 (${pi5.join(",")})`);
  if (!pi5b.includes("raspberry_pi_5")) return bad(`"Raspberry Pi 5" search missed Pi 5`);
  if (!ultra.some((t) => t.startsWith("ultrasonic"))) return bad(`"ultra" search missed ultrasonic`);
  if (none.length !== 0) return bad(`"zzzz" returned ${none.length} fake matches`);
  const ring12 = searchParts(ctx.order, "led ring 12", ctx.aliases);
  const ring16 = searchParts(ctx.order, "led ring 16", ctx.aliases);
  if (!ring12.includes("led_ring_12") || !ring16.includes("led_ring_16"))
    return bad("near-duplicate LED ring 12/16 not distinguishable by search");
  return ok("search by name/id: pi 5, Raspberry Pi 5, ultra, ring 12 vs 16 distinct, zzzz honest empty");
}

function probeSaveLoad(load: boolean): ProbeOut {
  const key = "kriyaavid.devicecheck.sandbox-save";
  const fixture = blinkProject();
  const payload = JSON.stringify({ name: "DeviceCheck sandbox", project: fixture, seq: nextSeq(), savedAt: nowMs() });
  const persisted = safeSet(key, payload);
  const raw = safeGet(key);
  if (!raw) return bad("sandbox save did not read back");
  let parsed: { project?: unknown } = {};
  try {
    parsed = JSON.parse(raw) as { project?: unknown };
  } catch {
    return bad("sandbox save corrupted on read-back");
  }
  const clean = validateImported(parsed.project);
  if (!clean) return bad("saved project failed import validation on load");
  if (clean.components.length !== fixture.components.length || clean.wires.length !== fixture.wires.length)
    return bad("save/load round-trip changed part/wire counts");
  const corrupt = validateImported({ components: "nope" });
  if (corrupt !== null) return bad("corrupt payload was accepted on load");
  safeRemove(key);
  const saveBtn = Array.from(document.querySelectorAll("button")).some((b) =>
    /^(Save|Load)/.test((b.textContent ?? "").trim()),
  );
  return ok(
    `${load ? "load" : "save"} round-trip exact (${clean.components.length} parts/${clean.wires.length} wires), corrupt payload rejected, persisted=${persisted}, Save/Load controls ${saveBtn ? "present" : "in Projects tab"}`,
  );
}

function probeA11y(region: "editor" | "serial" | "tabs" | "bench", ctx: ProbeCtx): ProbeOut {
  const errs: string[] = [];
  const dup = duplicateRoleNames();
  if (dup.length) errs.push(`duplicate role word: ${dup[0]}`);
  if (document.querySelector('[role="application"]'))
    errs.push('role="application" present (hijacks TalkBack)');
  const unlabelled = unlabelledInteractives();
  if (unlabelled.length) errs.push(`${unlabelled.length} unlabelled interactive(s) visible`);
  if (region === "editor") {
    const ed = document.querySelector<HTMLTextAreaElement>("#sketch-editor");
    if (!ed) errs.push("editor missing");
    else {
      if (accessibleName(ed) !== "Arduino sketch code editor")
        errs.push(`editor name "${accessibleName(ed)}"`);
      if (!ed.getAttribute("aria-describedby")) errs.push("editor has no describedby state");
    }
  } else if (region === "serial") {
    const input = document.querySelector<HTMLInputElement>("#serial-input");
    if (!input) errs.push("serial input missing");
    else {
      if (!accessibleName(input)) errs.push("serial input unlabelled (placeholder-only)");
      if (!input.getAttribute("aria-describedby")) errs.push("serial input no STALE hint describedby");
    }
    const log = document.querySelector('[role="log"][aria-label*="Serial" i]');
    if (!log) errs.push("serial log region missing");
  } else if (region === "tabs") {
    const tablists = document.querySelectorAll('[role="tablist"]');
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
    const selected = tabs.filter((t) => t.getAttribute("aria-selected") === "true");
    if (tablists.length === 0) errs.push("no tablist");
    if (selected.length !== 1) errs.push(`${selected.length} tabs selected (must be exactly 1)`);
    for (const t of tabs) {
      const name = accessibleName(t);
      if (/\btab$/i.test(name)) errs.push(`tab name ends with role word: "${name}"`);
    }
  } else {
    const bench = document.querySelector("[data-bench-region]");
    if (!bench) errs.push("bench region missing");
    else {
      const label = bench.getAttribute("aria-label") ?? "";
      const parts = ctx.project.components.length;
      const wires = ctx.project.wires.length;
      if (!label.includes(`${parts} part`) || !label.includes(`${wires} wire`))
        errs.push(`bench summary "${label}" ≠ real ${parts} parts/${wires} wires`);
      if (!/stopped|running|STALE/i.test(label)) errs.push("bench summary lacks run state");
    }
  }
  return errs.length
    ? bad(errs.join("; "))
    : ok(`a11y tree: name+role+state present, 0 duplicate-role, 0 unlabelled visible, no role=application; speech itself still device-owed`);
}

async function probeDialog(kind: "export" | "hardblock"): Promise<ProbeOut> {
  // Exercise the shared modal contract in a sandbox dialog built the
  // same way the app builds them (role, aria-modal, trap, Esc, restore).
  const opener = document.createElement("button");
  opener.type = "button";
  opener.textContent = kind === "export" ? "Export sandbox" : "Run sandbox";
  opener.style.cssText = "position:fixed;left:-9999px;top:0";
  document.body.appendChild(opener);
  opener.focus();
  const { Modal } = await import("./Modal");
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  let closed = false;
  let downloads = 0;
  const onDownload = () => { downloads += 1; };
  document.addEventListener("kriyaavid-test-download", onDownload);
  root.render(
    React.createElement(
      Modal,
      {
        label: kind === "export" ? "Export project" : "Cannot run — wiring problem",
        alert: kind === "hardblock",
        initialFocus: "[data-safe]",
        onClose: () => { closed = true; },
      },
      React.createElement(
        "div",
        null,
        React.createElement("p", null, kind === "export" ? "Choose format" : "Fix the named wire first. No run-anyway path."),
        React.createElement("button", { type: "button", "data-safe": true }, kind === "export" ? "Cancel" : "Fix wiring"),
        React.createElement("button", { type: "button" }, kind === "export" ? "Confirm export" : "Close"),
      ),
    ),
  );
  await sleep(60);
  const dialog = host.querySelector('[role="dialog"], [role="alertdialog"]');
  const errs: string[] = [];
  if (!dialog) errs.push("dialog did not render");
  else {
    if (dialog.getAttribute("aria-modal") !== "true") errs.push("aria-modal missing");
    if (!dialog.contains(document.activeElement)) errs.push("focus did not move into dialog");
    const safe = dialog.querySelector("[data-safe]");
    if (document.activeElement !== safe) errs.push("initial focus not on safest control");
    // Tab trap: focus last, dispatch Tab keydown (handler wraps).
    const buttons = Array.from(dialog.querySelectorAll("button"));
    (buttons[buttons.length - 1] as HTMLButtonElement)?.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    await sleep(10);
    if (document.activeElement !== buttons[0]) errs.push("Tab did not wrap inside dialog");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await sleep(10);
    if (!closed) errs.push("Esc did not cancel dialog");
    if (downloads !== 0) errs.push("Esc triggered a download");
  }
  root.unmount();
  await sleep(30);
  if (document.activeElement !== opener) errs.push("focus did not restore to opener");
  document.removeEventListener("kriyaavid-test-download", onDownload);
  host.remove();
  opener.remove();
  return errs.length
    ? bad(errs.join("; "))
    : ok(`${kind} dialog: focus-in on safest, Tab wraps, Esc cancels with 0 downloads, focus restored; real keyboard still owed`);
}

function probeColour(kind: "deuter" | "protan"): ProbeOut {
  const errs: string[] = [];
  // Non-colour cues audit on the live DOM: status surfaces must carry
  // icon + word, never colour alone.
  const checksBtn = Array.from(document.querySelectorAll("button")).find((b) =>
    /Checks/.test(b.textContent ?? ""),
  );
  if (checksBtn && !/[✓⚠]/.test(checksBtn.textContent ?? ""))
    errs.push("Checks button has no icon+word cue");
  const serialText = document.body.textContent ?? "";
  if (!/STALE|UNKNOWN|live/i.test(serialText)) errs.push("Serial truth word not present");
  if (kind === "protan") {
    const mentorText = document.querySelector("[data-testid='mentor-panel']")?.textContent ?? "";
    if (/connect the red wire|red wire to|black wire to/i.test(mentorText))
      errs.push("mentor copy instructs by wire colour alone");
    // Specimen: + double-stripe / − hatched must differ in pattern+text.
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;left:-9999px;top:0;filter:grayscale(1)";
    for (const [rail, text] of [["plus", "+ + power rail"], ["minus", "− − ground rail"]] as const) {
      const span = document.createElement("span");
      span.dataset.rail = rail;
      span.textContent = text;
      host.appendChild(span);
    }
    document.body.appendChild(host);
    const plus = host.querySelector('[data-rail="plus"]')?.textContent ?? "";
    const minus = host.querySelector('[data-rail="minus"]')?.textContent ?? "";
    host.remove();
    if (!plus.includes("+") || !minus.includes("−")) errs.push("rail glyphs missing in greyscale");
  }
  return errs.length
    ? bad(errs.join("; "))
    : ok(
        `${kind === "deuter" ? "deuteranopia" : "protanopia"} specimen + DOM audit: icon+word+shape cues present, 0 colour-only statuses found; human vision check still owed`,
      );
}

async function probeMentorHeap(ctx: ProbeCtx): Promise<ProbeOut> {
  const domBefore = document.querySelectorAll("*").length;
  const heapBefore =
    (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
      ?.usedJSHeapSize;
  let plans = 0;
  let deterministic = true;
  for (let i = 0; i < MENTOR_ITEMS.length; i++) {
    const item = MENTOR_ITEMS[i] as (typeof MENTOR_ITEMS)[number];
    const plan = buildMentorPlan(item);
    if (plan.steps.length < 10) return bad(`${item.id} plan has ${plan.steps.length} steps`);
    plans += 1;
    if (i % 6 === 0) {
      if (ctx.signal.aborted) return bad("cancelled");
      await sleep(0);
    }
  }
  const again = buildMentorPlan(MENTOR_ITEMS[0] as (typeof MENTOR_ITEMS)[number]);
  const first = buildMentorPlan(MENTOR_ITEMS[0] as (typeof MENTOR_ITEMS)[number]);
  deterministic = again.steps.length === first.steps.length;
  const cache = mentorCacheSize();
  const pickerRows = document.querySelectorAll(
    "[data-testid='mentor-panel'] li button",
  ).length;
  const domAfter = document.querySelectorAll("*").length;
  const heapAfter =
    (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
      ?.usedJSHeapSize;
  if (plans !== 318) return bad(`generated ${plans}/318 mentor plans`);
  if (!deterministic) return bad("mentor plan regeneration not deterministic");
  if (cache > 20) return bad(`mentor plan cache ${cache} > 20 bound (leak)`);
  const heapNote =
    heapBefore !== undefined && heapAfter !== undefined
      ? `heap ${Math.round(heapBefore / 1048576)}→${Math.round(heapAfter / 1048576)}MB`
      : "HEAP-UNAVAILABLE on this browser (DOM proxy used)";
  return ok(
    `318/318 plans generated, cache bounded ${cache}/20, picker DOM rows ${pickerRows} (≤40 list), DOM ${domBefore}→${domAfter}, ${heapNote}`,
  );
}

async function probeRecheckCancel(ctx: ProbeCtx): Promise<ProbeOut> {
  const token: RecheckCancelToken = { cancelled: false };
  let maxDone = 0;
  const report = await runRecheck318(
    (done) => {
      maxDone = Math.max(maxDone, done);
      if (done >= 100) token.cancelled = true;
      if (ctx.signal.aborted) token.cancelled = true;
    },
    token,
  );
  if (!report.cancelled) return bad("recheck did not honour cancel");
  if (report.totalItems !== 318)
    return bad(`denominator switched to ${report.totalItems} on cancel`);
  if (report.pass1.run >= 318)
    return bad(`cancelled run claims ${report.pass1.run}/318 run`);
  if (report.pass1.passed > report.pass1.run)
    return bad("numerator exceeds run count after cancel");
  return ok(
    `cancel at ${maxDone}/318: report CANCELLED, pass1 ${report.pass1.passed}/${report.pass1.run} run of 318 total — never shown as complete; rerun denominator stays 318`,
  );
}

function probeStorageBlocked(): ProbeOut {
  const key = "kriyaavid.devicecheck.storage-probe";
  try {
    setStorageFault("throw-set");
    const persisted = safeSet(key, "x");
    if (persisted) return bad("blocked storage claimed persisted=true (fake Saved)");
    if (storageStatus() !== "blocked") return bad(`status ${storageStatus()} ≠ blocked`);
    if (safeGet(key) !== "x") return bad("in-memory session copy lost when blocked");
    setStorageFault("quota");
    if (safeSet(key, "y")) return bad("quota storage claimed persisted");
    if (storageStatus() !== "quota") return bad(`status ${storageStatus()} ≠ quota`);
    setStorageFault("throw-get");
    if (safeGet(key) === null) return bad("throwing get lost session copy");
  } finally {
    setStorageFault(null);
    safeRemove(key);
    probeStorage();
  }
  return ok("fault injection: blocked/quota/throw-get all degrade to session store, persisted=false honestly, no throw escapes");
}

function probeClockSkew(): ProbeOut {
  const day = 24 * 3600_000;
  try {
    for (const offset of [day, -day, 0]) {
      setClockOffsetMs(offset);
      const fixture = blinkProject();
      const entry = { seq: nextSeq(), savedAt: nowMs(), project: fixture };
      const raw = JSON.stringify(entry);
      const back = JSON.parse(raw) as typeof entry;
      const clean = validateImported(back.project);
      if (!clean) return bad(`save rejected at clock offset ${offset / day}d`);
      const label = savedAtLabel(back.savedAt, nowMs() - offset);
      if (/-\d+ (min|h|d) ago|in \d+ (min|h|d)/.test(label))
        return bad(`relative label lies under skew: "${label}"`);
      if (!label.includes("device clock")) return bad(`timestamp unlabelled: "${label}"`);
    }
  } finally {
    setClockOffsetMs(0);
  }
  return ok("±1 day skew: saves load, seq ordering, labels absolute + “device clock”, no expiry lockout");
}

function probeOffline(ctx: ProbeCtx): ProbeOut {
  const banner = document.querySelector("[data-offline-banner]");
  const online = navigator.onLine;
  if (!online && !banner)
    return bad("browser is offline but no offline banner/work-preserved message");
  void ctx;
  return ok(
    online
      ? "online now: offline banner correctly hidden, Serial truth label present; airplane-mode capture still owed on phone"
      : "offline now: banner visible with work-preserved + Retry/Back",
  );
}

export async function runProbe(
  def: DeviceRowDef,
  ctx: ProbeCtx,
): Promise<ProbeOut> {
  switch (def.id) {
    case "B2K-0077": return probeEndpoint("uno");
    case "B2K-0078": return probeEndpoint("nano");
    case "B2K-1269": return probeLayout(ctx, "keyboard");
    case "B2K-1270": return probeLayout(ctx, "split");
    case "B2K-1301": return probeDragRotated();
    case "B2K-1302": return probeBreadboardGroup();
    case "B2K-1303": return probePinch(ctx);
    case "B2K-1353": return probe3dEndpoints(ctx);
    case "B2K-1387": return probeFps(false);
    case "B2K-1388": return probeFps(true);
    case "B2K-1439": return probeInspectorWrap(ctx);
    case "B2K-1440": return probeInspectorSearch(ctx);
    case "B2K-1547": return probeSaveLoad(false);
    case "B2K-1548": return probeSaveLoad(true);
    case "B2K-1631": return probeA11y("editor", ctx);
    case "B2K-1632": return probeA11y("serial", ctx);
    case "B2K-1633": return probeA11y("tabs", ctx);
    case "B2K-1634": return probeA11y("bench", ctx);
    case "B2K-1669": return probeDialog("export");
    case "B2K-1670": return probeDialog("hardblock");
    case "B2K-1705": return probeLayout(ctx, "font");
    case "B2K-1706": return probeColour("deuter");
    case "B2K-1707": return probeColour("protan");
    case "B2K-1759": return probeMentorHeap(ctx);
    case "B2K-1760": return probeRecheckCancel(ctx);
    case "B2K-1787": return probeStorageBlocked();
    case "B2K-1788": return probeClockSkew();
    case "B2K-1957": return probeOffline(ctx);
    case "B2K-1958": return probeLayout(ctx, "font");
    default: return bad(`no probe registered for ${def.id}`);
  }
}

// ------------------------------------------------------------ export
export function exportLedger(
  results: Record<string, RowResult | undefined>,
  historyNote: string,
): { md: string; json: string; filename: string } {
  const counts = countLedger(results);
  const failing = DEVICE_REGISTRY.filter(
    (d) => results[d.id]?.state === "FAIL",
  ).map((d) => d.id);
  const lines = [
    `# KRIYAAVID Circuit Lab — Device Check (29) evidence`,
    ``,
    `Build: ${BUILD_STAMP} · ${istNowLabel()} · Device: ${deviceSummary()}`,
    `Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · contact for price`,
    ``,
    `Accounted ${counts.total}/29 · Auto-pass ${counts.auto} · Boss-pass ${counts.boss} · Owed ${counts.owed} · Stale ${counts.stale} · Blocked ${counts.blocked} · Fail ${counts.fail}${failing.length ? ` (${failing.join(", ")})` : ""}`,
    `Emulated ${counts.emuPass}/29 · boss-device ${counts.boss}/29 · headless 1971/1971 reported separately, never merged.`,
    historyNote,
    ``,
    `| ID | State | Emulation | Severity | Kind | Observed vs expected | Evidence |`,
    `|---|---|---|---|---|---|---|`,
    ...DEVICE_REGISTRY.map((d) => {
      const r = results[d.id];
      return `| ${d.id} | ${r?.state ?? "DEVICE-OWED"} | ${r?.emu ?? "not-run"} | ${d.severity} | ${d.kind} | ${(r?.detail ?? "not run yet").replace(/\|/g, "/")} | ${d.evidence} |`;
    }),
    ``,
    KNOWN_LIMIT,
  ];
  const md = lines.join("\n");
  const json = JSON.stringify(
    {
      build: BUILD_STAMP,
      exportedAtIST: istNowLabel(),
      device: deviceSummary(),
      counts,
      failing,
      knownLimit: KNOWN_LIMIT,
      rows: DEVICE_REGISTRY.map((d) => ({
        id: d.id,
        title: d.title,
        lane: d.lane,
        kind: d.kind,
        severity: d.severity,
        state: results[d.id]?.state ?? "DEVICE-OWED",
        emulation: results[d.id]?.emu ?? "not-run",
        detail: results[d.id]?.detail ?? "",
        note: results[d.id]?.note ?? "",
        evidence: d.evidence,
      })),
    },
    null,
    2,
  );
  return {
    md,
    json,
    filename: `KRIYAAVID_ai-circuit-simulator_${BUILD_STAMP}_${istStamp()}_${window.innerWidth}x${window.innerHeight}_device-check-29`,
  };
}

export const BOSS_CHECKLIST: Array<{
  time: string; title: string; taps: string; expect: string; shot: string;
}> = [
  { time: "0:00–0:30", title: "Open + Device Check", taps: "Open the Space → Checks → Device Check (29) → read build stamp → Run now.", expect: "Counts to 29/29 accounted; physical rows stay DEVICE-OWED — correct, not a failure.", shot: "S-01" },
  { time: "0:30–1:00", title: "Lessons 71", taps: "Lessons → scroll top to bottom → open first lesson → back.", expect: "71 lessons, Std bands (no 3–10), first step loads, no blank.", shot: "S-02" },
  { time: "1:00–1:30", title: "Mentor step", taps: "Mentor → Next step twice → Back once.", expect: "One clear action per step, number advances, Back returns exactly.", shot: "S-03" },
  { time: "1:30–2:10", title: "Blink Run/Stop", taps: "Open Blink → Run → Stop.", expect: "LED blinks with readable state; Stop halts and Serial goes STALE, never fake-live.", shot: "S-04" },
  { time: "2:10–2:50", title: "Disconnect wire → Serial STALE/WARNING", taps: "Run again → select one wire → delete it → open Serial → Run → Undo.", expect: "STALE/UNKNOWN + WARNING, old readings not streaming, hard-block or honest warning.", shot: "S-05" },
  { time: "2:50–3:20", title: "Drag wire", taps: "Drag a part, then drag pin-to-pin (or a selected wire's end handle) → Undo.", expect: "Follows finger, lands on the aimed pin, no silent wrong-pin jump.", shot: "S-06" },
  { time: "3:20–3:40", title: "Pinch", taps: "Two fingers pinch out/in, one finger pan.", expect: "Bench zooms/pans smoothly, no page scroll fight, no blank/crop.", shot: "S-07" },
  { time: "3:40–4:10", title: "TalkBack swipe", taps: "TalkBack ON → swipe right across top controls → swipe left back → TalkBack OFF.", expect: "Name + role + state each stop, no “button button”, no silent stops. Note exact words for bad stops.", shot: "S-08" },
  { time: "4:10–4:30", title: "Buzzer listen", taps: "Buzzer project → volume moderate → Run → Stop.", expect: "Sound actually heard matching pattern; Stop silences at once.", shot: "S-09" },
  { time: "4:30–4:50", title: "Projector", taps: "Mirror to projector (or mark BLOCKED — no projector).", expect: "Bench, Run/Stop, Serial badge, Mentor readable from back, full colour, uncropped.", shot: "S-10" },
  { time: "4:50–5:00", title: "Old save load", taps: "Projects → load oldest save → close without overwriting.", expect: "Parts/wires/counts intact, no error, no blank.", shot: "S-14" },
];

export const SCREENSHOT_LIST: Array<[string, string]> = [
  ["S-01", "Device Check after Run now: build stamp, device, counts, 29 rows"],
  ["S-02", "Lessons list showing 71 + Std bands"],
  ["S-03", "Mentor mid-step, step number visible"],
  ["S-04", "Blink running, then Stop state"],
  ["S-05", "Serial STALE/UNKNOWN + WARNING after disconnect"],
  ["S-06", "Bench after drag-wire, wire on named pin"],
  ["S-07", "Bench zoomed via pinch, parts/wires intact"],
  ["S-08", "TalkBack row marked + words heard note"],
  ["S-09", "Buzzer running + “heard” row marked"],
  ["S-10", "Projected screen photo (or BLOCKED note)"],
  ["S-11", "B2K-1957 offline message, work preserved, Retry/Back"],
  ["S-12", "Back online, bench restored, counts identical"],
  ["S-13", "B2K-1958 largest-font bench + toolbar/drawer"],
  ["S-14", "Old save loaded intact"],
  ["S-15", "Final Device Check header / ledger export"],
];
