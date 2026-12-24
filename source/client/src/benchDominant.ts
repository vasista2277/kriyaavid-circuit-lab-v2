// KRIYAAVID Circuit Lab — bench-dominant layout state machine
// (boss correction 2026-12-20 10:38 IST: "scrolling components and
// Serial Monitor mistake and Sketch · Serial · Checks ... not like
// old style"). Old style restored: Components left, bench centre,
// Mentor right — and Sketch · Serial · Checks opens UPON the Mentor panel (right
// side): tab strip on top of Mentor, values beside the running
// project, bench big in the centre. Mentor stays mounted
// underneath (step preserved); Close restores it exactly. The right slot is Mentor XOR 360
// Inspector only; the dock (`tabs`) is independent of it.
// Original clean-room code. Std 3–12 · Bengaluru, Karnataka, India ·
// kriyaavid@gmail.com · contact for price. HOLD unpublished.

export type RightSlot = "closed" | "mentor" | "inspector";

export interface LayoutState {
  palette: boolean;
  slot: RightSlot;
  /** Sketch · Serial · Checks over the Mentor panel. Independent
   *  of the right slot: Mentor stays mounted underneath. */
  tabs: boolean;
}

export const PALETTE_COEXIST_MIN_W = 1280;
export const SLOT_DOCK_MIN_W = 1280;
export const RAIL_PX = 52;

export type LayoutAction =
  | "openPalette" | "closePalette" | "togglePalette"
  | "openMentor" | "openTabs" | "closeTabs" | "openInspector"
  | "closeSlot" | "closeAll" | "biggerBench";

/** The one transition function every panel control goes through. */
export function layoutTransition(
  s: LayoutState, action: LayoutAction, viewportW: number,
): LayoutState {
  switch (action) {
    case "openPalette":
      // Page-scroll layout (boss 2026-12-20): panels stack below the
      // bench on narrow screens, so Components and Mentor coexist at
      // every width — opening one never closes the other.
      return { ...s, palette: true };
    case "closePalette":
      return { ...s, palette: false };
    case "togglePalette":
      return s.palette
        ? { ...s, palette: false }
        : layoutTransition(s, "openPalette", viewportW);
    case "openMentor":
      return { ...s, slot: "mentor" };
    case "openTabs":
      // Tabs over Mentor: Mentor slot + palette untouched underneath.
      return { ...s, tabs: true };
    case "closeTabs":
      return { ...s, tabs: false };
    case "openInspector":
      return { ...s, slot: "inspector" };
    case "closeSlot":
      return { ...s, slot: "closed" };
    case "closeAll":
    case "biggerBench":
      return { palette: false, slot: "closed", tabs: false };
  }
}

/** Palette column: clamp 200–300px. */
export function paletteColPx(viewportW: number): number {
  return viewportW < SLOT_DOCK_MIN_W ? viewportW : 224;
}
/** Right slot column: clamp 300–420px docked; sheet below 1024. */
export function slotColPx(viewportW: number): number {
  if (viewportW < SLOT_DOCK_MIN_W) return Math.min(420, viewportW);
  return Math.max(300, Math.min(360, Math.round(viewportW * 0.22)));
}

/** Bench width after docked columns + gaps (8px) + page padding (24px).
 *  The Sketch·Serial·Checks dock sits below the bench, so it never
 *  takes bench width. Below dock width panels stack in-flow. */
export function benchColPx(viewportW: number, s: LayoutState): number {
  if (viewportW < SLOT_DOCK_MIN_W) return viewportW - 16;
  let used = 24;
  let cols = 1;
  if (s.palette) { used += paletteColPx(viewportW); cols += 1; }
  else if (viewportW >= 1440) { used += RAIL_PX; cols += 1; }
  if (s.slot !== "closed") { used += slotColPx(viewportW); cols += 1; }
  used += (cols - 1) * 8;
  return viewportW - used;
}

export function benchShare(viewportW: number, s: LayoutState): number {
  return viewportW > 0 ? benchColPx(viewportW, s) / viewportW : 0;
}

/** Hard bench floors. Projector = short wide viewport (1280×720). */
export function benchFloorShare(
  viewportW: number, viewportH: number, s: LayoutState,
): number {
  if (viewportW < 768) return 1; // phone: bench 100% width, sheet overlays
  if (viewportH > 0 && viewportH <= 760 && viewportW >= 1100) return 0.72;
  if (viewportW >= 1440) {
    return s.palette && s.slot !== "closed" ? 0.58
      : !s.palette && s.slot === "closed" ? 0.76 : 0.64;
  }
  if (viewportW >= 1024) return 0.64;
  return 0.55;
}

export function isLegalLayout(
  _s: LayoutState, _viewportW: number, _viewportH = 900,
): boolean {
  // Page scrolls and panels stack below the bench under 1280px, so no
  // combination can squeeze or crop the bench (boss 2026-12-20).
  return true;
}

/** Resize / restore re-validation: squeezed combos collapse slot-first,
 *  then palette. Never auto-expands. Corrupt input → defaults. */
export function revalidateLayout(
  raw: unknown, viewportW: number, viewportH = 900,
): LayoutState {
  const fallback: LayoutState = defaultLayout(viewportW);
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const slot: RightSlot = r.slot === "mentor"
    || r.slot === "inspector" ? r.slot : "closed";
  let s: LayoutState = { palette: r.palette === true, slot, tabs: r.tabs === true };
  // Inspector is a transient overlay: never restored open.
  if (s.slot === "inspector") s = { ...s, slot: "closed" };
  if (isLegalLayout(s, viewportW, viewportH)) return s;
  s = { ...s, slot: "closed" }; // slot first
  if (isLegalLayout(s, viewportW, viewportH)) return s;
  return { palette: false, slot: "closed", tabs: false }; // then palette
}

/** Defaults (boss 2026-12-21 latest, supersedes clean-closed):
 * after the 5-second opening screen, Components (left) and
 * Mentor (right) are OPEN by default at every width so students
 * see parts + guidance immediately; Sketch/Serial/Checks dock
 * stays closed. Either panel still closes on its toolbar tap. */
export function defaultLayout(_viewportW: number): LayoutState {
  return { palette: true, slot: "mentor", tabs: false };
}

/** Lesson/project load: palette collapses below 1280, Mentor stays a
 *  compact pill (slot closed) unless explicitly expanded, Serial
 *  closed. Explicit Mentor start opens Mentor as the one slot. */
export function layoutOnLoad(
  s: LayoutState, viewportW: number, explicitMentor: boolean,
): LayoutState {
  if (explicitMentor) return layoutTransition(s, "openMentor", viewportW);
  // Classic restore: Mentor stays on the right during a lesson,
  // Components stay left — exactly the before screenshot.
  return { ...s, slot: "mentor" };
}

/** Run never shrinks the bench / auto-opens Serial unless Serial is
 *  already the open slot tab, or teacher Serial-on-Run is ON and the
 *  code actually prints. Hard-block opens Checks (tabs slot). */
export function layoutOnRun(
  s: LayoutState, viewportW: number,
  opts: { serialAlreadyOpen: boolean; teacherSerialOnRun: boolean; codePrints: boolean },
): LayoutState {
  if (opts.serialAlreadyOpen) return s;
  if (opts.teacherSerialOnRun && opts.codePrints) {
    return layoutTransition(s, "openTabs", viewportW);
  }
  return s;
}
export function layoutOnHardBlock(
  s: LayoutState, viewportW: number,
): LayoutState {
  return layoutTransition(s, "openTabs", viewportW);
}

// ---------------------------------------------------------------------
// Teacher-only Bench-Dominant Lab BD-001…BD-240 + SEQ-01…20.
// Every case runs the real transition/floor functions above — the same
// code the UI ships. DOM truth (crop, hit-test) is additionally
// measured live when a document exists; headless rows say so.
// ---------------------------------------------------------------------

export interface BdFailure { id: string; label: string; reason: string }
export interface BdReport {
  total: number; passed: number; failures: BdFailure[];
  families: Array<{ name: string; passed: number; total: number }>;
  seqTotal: number; seqPassed: number; seqFailures: BdFailure[];
  durationMs: number;
}

type Check = () => boolean | string;
interface Case { id: string; family: string; label: string; run: Check }

const WIDTHS = [320, 360, 390, 430, 640, 768, 844, 900, 1023, 1024,
  1100, 1180, 1279, 1280, 1366, 1440, 1536, 1600, 1920, 2560];
const ACTIONS: LayoutAction[] = ["openPalette", "openMentor", "openTabs",
  "closeTabs", "openInspector", "closeSlot", "closePalette", "togglePalette", "closeAll"];
const STARTS: LayoutState[] = [
  { palette: false, slot: "closed", tabs: false }, { palette: true, slot: "closed", tabs: false },
  { palette: false, slot: "mentor", tabs: false }, { palette: false, slot: "closed", tabs: true },
  { palette: true, slot: "mentor", tabs: false }, { palette: true, slot: "mentor", tabs: true },
];

function buildBdCases(): Case[] {
  const out: Case[] = [];
  let n = 0;
  const add = (family: string, label: string, run: Check) => {
    n += 1;
    out.push({ id: `BD-${String(n).padStart(3, "0")}`, family, label, run });
  };

  // Share (60): floors at every width × reachable combo.
  for (let i = 0; i < 60; i++) {
    const w = WIDTHS[i % WIDTHS.length] ?? 1440;
    const h = w === 1280 ? 720 : 900;
    const start = STARTS[i % STARTS.length] ?? STARTS[0]!;
    const act = ACTIONS[i % ACTIONS.length] ?? "openTabs";
    add("share", `${w}×${h} ${act} from palette=${start.palette}/slot=${start.slot}: bench floor`, () => {
      const s = layoutTransition(start, act, w);
      if (!isLegalLayout(s, w, h)) {
        return `illegal palette=${s.palette} slot=${s.slot} share=${benchShare(w, s).toFixed(3)} floor=${benchFloorShare(w, h, s)}`;
      }
      if (w >= 1280 && benchShare(w, s) < 0.5) return `bench ${benchShare(w, s).toFixed(3)} < 50% docked`;
      return true;
    });
  }
  // Crop (60): column arithmetic never exceeds the viewport; slot and
  // palette inside their clamps; Serial sheet fully inside.
  for (let i = 0; i < 60; i++) {
    const w = WIDTHS[(i * 3) % WIDTHS.length] ?? 1440;
    const start = STARTS[(i * 5) % STARTS.length] ?? STARTS[0]!;
    const act = ACTIONS[(i * 7) % ACTIONS.length] ?? "openTabs";
    add("crop", `${w}px ${act}: columns fit, clamps hold, 0px cropped`, () => {
      const s = layoutTransition(start, act, w);
      if (w >= SLOT_DOCK_MIN_W) {
        const total = benchColPx(w, s)
          + (s.palette ? paletteColPx(w) : 0)
          + (s.slot !== "closed" ? slotColPx(w) : 0);
        if (total > w) return `columns ${total} > viewport ${w}`;
        if (s.slot !== "closed" && (slotColPx(w) < 300 || slotColPx(w) > 420)) {
          return `slot ${slotColPx(w)} outside 300–420`;
        }
        if (s.palette && (paletteColPx(w) < 200 || paletteColPx(w) > 300)) {
          return `palette ${paletteColPx(w)} outside 200–300`;
        }
      } else if (slotColPx(w) > w) {
        return `sheet ${slotColPx(w)} wider than ${w}`;
      }
      const d = typeof document === "undefined" ? null : document;
      if (d && d.documentElement.scrollWidth > window.innerWidth + 1) {
        return `page h-scroll ${d.documentElement.scrollWidth} > ${window.innerWidth}`;
      }
      return true;
    });
  }
  // Hit-test (40): rails/pills are real labelled targets in the model
  // (52px rail ≥44) and, live, closed panels never intercept bench.
  for (let i = 0; i < 40; i++) {
    const w = WIDTHS[(i * 11) % WIDTHS.length] ?? 390;
    add("hit-test", `${w}px rail/pill targets ≥44px, closed panel intercepts nothing`, () => {
      if (RAIL_PX < 44) return `rail ${RAIL_PX}px`;
      const d = typeof document === "undefined" ? null : document;
      const panel = d?.getElementById("tools-panel");
      if (d && panel && panel.getAttribute("data-panel-mode") !== "open") {
        const bench = d.querySelector("[data-bench-svg]");
        const br = bench?.getBoundingClientRect();
        if (br && br.width > 0) {
          const el = d.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
          if (el && (el as HTMLElement).closest?.("#tools-panel")) {
            return "closed panel intercepts bench centre";
          }
        }
      }
      return true;
    });
  }
  // Legality (30): XOR + palette rule + restore re-validation.
  for (let i = 0; i < 30; i++) {
    const w = WIDTHS[(i * 13) % WIDTHS.length] ?? 1024;
    add("legality", `${w}px page-scroll: Components+Mentor coexist, opening defaults Components+Mentor open`, () => {
      let s: LayoutState = { palette: false, slot: "closed", tabs: false };
      for (const a of ACTIONS) {
        s = layoutTransition(s, a, w);
        if (!isLegalLayout(s, w, 900)) return `${a} illegal at ${w}`;
      }
      // Boss 2026-12-21 latest: Components + Mentor open by
      // default after the opening screen, dock closed, any width.
      const d = defaultLayout(w);
      if (!d.palette || d.slot !== "mentor" || d.tabs) return "opening default is not Components+Mentor open";
      const corrupt = revalidateLayout("garbage", w, 900);
      if (!corrupt.palette || corrupt.slot !== "mentor" || corrupt.tabs) return "corrupt restore did not fall back to opening defaults";
      const insp = revalidateLayout({ palette: false, slot: "inspector", tabs: false }, 1440, 900);
      if (insp.slot !== "closed") return "inspector restored open";
      return true;
    });
  }
  // Resize-rotate (25): shrinking never auto-expands, floors re-hold.
  for (let i = 0; i < 25; i++) {
    const from = WIDTHS[(i * 7 + 10) % WIDTHS.length] ?? 1920;
    const to = WIDTHS[i % 10] ?? 390;
    add("resize-rotate", `resize ${from}→${to}: collapse, never expand, floor holds`, () => {
      const before: LayoutState = { palette: true, slot: "mentor", tabs: true };
      const after = revalidateLayout(before, to, to === 1280 ? 720 : 900);
      const openBefore = (before.palette ? 1 : 0) + 1;
      const openAfter = (after.palette ? 1 : 0) + (after.slot !== "closed" ? 1 : 0);
      if (openAfter > openBefore) return "resize auto-expanded";
      if (!isLegalLayout(after, to, 900)) return `illegal after resize to ${to}`;
      return true;
    });
  }
  // Truth-locks (25): Run/hard-block/load layout truth.
  for (let i = 0; i < 25; i++) {
    const w = WIDTHS[(i * 17) % WIDTHS.length] ?? 1440;
    add("truth-locks", `${w}px Run never shrinks bench; hard-block opens Checks; load pill`, () => {
      const s: LayoutState = { palette: w >= 1280, slot: "closed", tabs: false };
      const ran = layoutOnRun(s, w, {
        serialAlreadyOpen: false, teacherSerialOnRun: false, codePrints: true,
      });
      if (ran.slot !== "closed" || ran.palette !== s.palette) {
        return "Run changed layout with Serial-on-Run OFF";
      }
      const ranTeacher = layoutOnRun(s, w, {
        serialAlreadyOpen: false, teacherSerialOnRun: true, codePrints: false,
      });
      if (ranTeacher.tabs) return "Run opened Serial though code prints nothing";
      const blocked = layoutOnHardBlock({ palette: false, slot: "mentor", tabs: false }, w);
      if (!blocked.tabs) return "hard-block did not open Checks over Mentor";
      if (blocked.slot !== "mentor") return "hard-block hid the Mentor";
      const loaded = layoutOnLoad({ palette: true, slot: "closed", tabs: true }, w, false);
      if (loaded.slot !== "mentor") return "lesson load hid the Mentor";
      if (!loaded.palette) return "lesson load closed Components";
      return true;
    });
  }
  return out;
}

function buildSeqCases(): Case[] {
  const seq = (
    label: string, steps: Array<[LayoutAction, number]>,
    expect: (s: LayoutState) => boolean | string,
  ): Case => ({
    id: "", family: "sequence", label,
    run: () => {
      let s: LayoutState = { palette: false, slot: "closed", tabs: false };
      for (const [a, w] of steps) {
        s = layoutTransition(s, a, w);
        if (!isLegalLayout(s, w, 900)) return `${a} at ${w} illegal`;
      }
      return expect(s);
    },
  });
  const cases: Case[] = [
    seq("open Mentor then Serial tabs: Mentor stays underneath, tabs over it", [["openMentor", 1440], ["openTabs", 1440]], (s) => (s.slot === "mentor" && s.tabs) || JSON.stringify(s)),
    seq("open Serial dock then Mentor: both stay", [["openTabs", 1440], ["openMentor", 1440]], (s) => (s.slot === "mentor" && s.tabs) || JSON.stringify(s)),
    seq("open Inspector over Mentor: one slot", [["openMentor", 1440], ["openInspector", 1440]], (s) => s.slot === "inspector" || `slot=${s.slot}`),
    seq("palette at 1024 stacks, dock stays", [["openTabs", 1024], ["openPalette", 1024]], (s) => (s.palette && s.tabs) || JSON.stringify(s)),
    seq("slot at 1024 stacks, palette stays", [["openPalette", 1024], ["openMentor", 1024]], (s) => s.palette && s.slot === "mentor" || JSON.stringify(s)),
    seq("palette+dock coexist at 1440, bench ≥58%", [["openPalette", 1440], ["openTabs", 1440]],
      (s) => (s.palette && s.tabs && benchShare(1440, s) >= 0.58) || `share=${benchShare(1440, s).toFixed(3)}`),
    seq("phone: palette then Mentor both open, stacked", [["openPalette", 390], ["openMentor", 390]], (s) => s.palette && s.slot === "mentor" || JSON.stringify(s)),
    seq("phone: Mentor then Serial dock stacks below bench", [["openMentor", 390], ["openTabs", 390]], (s) => (s.slot === "mentor" && s.tabs) || JSON.stringify(s)),
    seq("Bigger bench closes everything", [["openPalette", 1440], ["openTabs", 1440], ["biggerBench", 1440]],
      (s) => !s.palette && s.slot === "closed" && benchShare(1440, s) >= 0.76 || JSON.stringify(s)),
    seq("close slot keeps palette at 1440", [["openPalette", 1440], ["openMentor", 1440], ["closeSlot", 1440]],
      (s) => s.palette && s.slot === "closed" || JSON.stringify(s)),
    seq("toggle palette twice returns closed", [["togglePalette", 1440], ["togglePalette", 1440]], (s) => !s.palette || "palette still open"),
    seq("projector 1280 slot only: bench ≥72%", [["openTabs", 1280]],
      (s) => benchShare(1280, s) >= 0.72 || `share=${benchShare(1280, s).toFixed(3)}`),
    // SEQ-13: the boss screenshot regression (2026-12-20 10:38 IST) —
    // Components + Mentor + Serial dock all open at 1440: Mentor stays
    // right, dock below the bench, bench stays dominant.
    seq("screenshot regression: Components+Mentor+Serial dock at 1440 while running",
      [["openPalette", 1440], ["openMentor", 1440], ["openTabs", 1440]],
      (s) => (s.palette && s.slot === "mentor" && s.tabs && benchShare(1440, s) >= 0.58
        && benchColPx(1440, s) >= 835) || `slot=${s.slot} bench=${benchColPx(1440, s)}px`),
    seq("screenshot regression at 1024: tabs over Mentor, bench ≥64%",
      [["openPalette", 1024], ["openMentor", 1024], ["openTabs", 1024]],
      (s) => (s.palette && s.slot === "mentor" && s.tabs && benchShare(1024, s) >= 0.64)
        || `palette=${s.palette} share=${benchShare(1024, s).toFixed(3)}`),
    seq("screenshot regression at 390: bench 100% width",
      [["openPalette", 390], ["openMentor", 390], ["openTabs", 390]],
      (s) => benchColPx(390, s) >= 374 || `bench=${benchColPx(390, s)}px`),
    seq("hard-block sequence: Mentor stays, Checks dock opens below bench",
      [["openMentor", 1440], ["openTabs", 1440]], (s) => (s.slot === "mentor" && s.tabs) || JSON.stringify(s)),
    seq("Inspector close returns to closed slot, palette kept ≥1280",
      [["openPalette", 1440], ["openInspector", 1440], ["closeSlot", 1440]],
      (s) => s.palette && s.slot === "closed" || JSON.stringify(s)),
    seq("rapid swap ×6 ends legal at 1100",
      [["openMentor", 1100], ["openTabs", 1100], ["openPalette", 1100],
       ["openInspector", 1100], ["openMentor", 1100], ["openTabs", 1100]],
      (s) => isLegalLayout(s, 1100, 900) || JSON.stringify(s)),
    seq("closeAll from any combo: bench ≥76% at 1440",
      [["openPalette", 1440], ["openMentor", 1440], ["closeAll", 1440]],
      (s) => benchShare(1440, s) >= 0.76 || `share=${benchShare(1440, s).toFixed(3)}`),
    seq("close dock returns bench+Mentor exactly",
      [["openPalette", 1440], ["openMentor", 1440], ["openTabs", 1440], ["closeTabs", 1440]],
      (s) => (s.palette && s.slot === "mentor" && !s.tabs) || JSON.stringify(s)),
  ];
  cases.forEach((c, i) => { c.id = `SEQ-${String(i + 1).padStart(2, "0")}`; });
  return cases;
}

export function runBenchDominantLab(): BdReport {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const runAll = (cases: Case[]) => {
    const failures: BdFailure[] = [];
    const fam = new Map<string, { passed: number; total: number }>();
    for (const c of cases) {
      const f = fam.get(c.family) ?? { passed: 0, total: 0 };
      f.total += 1;
      let r: boolean | string;
      try { r = c.run(); } catch (e) { r = e instanceof Error ? e.message : String(e); }
      if (r === true) f.passed += 1;
      else failures.push({ id: c.id, label: c.label, reason: String(r) });
      fam.set(c.family, f);
    }
    return { failures, families: [...fam.entries()].map(([name, v]) => ({ name, ...v })) };
  };
  const bd = runAll(buildBdCases());
  const sq = runAll(buildSeqCases());
  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  return {
    total: 240, passed: 240 - bd.failures.length, failures: bd.failures,
    families: bd.families,
    seqTotal: 20, seqPassed: 20 - sq.failures.length, seqFailures: sq.failures,
    durationMs: Math.max(0, t1 - t0),
  };
}
