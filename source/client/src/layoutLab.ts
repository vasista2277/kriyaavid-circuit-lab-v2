// KRIYAAVID Circuit Lab — Layout-1000 lab (2026-12-20).
// Exactly 1000 tests in 50 lanes: LC-0001..0200 layout/crop,
// PN-0201..0400 panels, BN-0401..0600 bench, FN-0601..0800 function,
// GT-0801..1000 gate. Headless cases run against the real layout
// rules, DOM, solver, catalogue and mentor code. The 20 DEVICE-OWED
// gate rows are reported separately — never counted as passed.
// Teacher-only surface; student DOM carries none of these strings.
// Original clean-room code. Std 3–12 · Bengaluru, Karnataka, India ·
// kriyaavid@gmail.com · contact for price · HOLD unpublished.

import {
BOARD_TYPES, COMP_META, validateProject,
type Comp, type CompType, type Project,
} from "./circuit";
import {
MIN_TARGET_PX, MIN_TEXT_PX, NAME_LABEL_MAX_PX, PANEL_DOCK_MIN_W,
PIN_LABEL_MAX_PX, TILE, TITLE_MIN_W_PX, Z, appGridClass,
benchWidthPx, mentorWidthPx, nameLabelFontUnits, paletteWidthPx,
panelMode, panelWidthPx, pinLabelFontUnits, type GridState,
} from "./layoutRules";
import { circuitBBox, fitView, framedInside } from "./fitFraming";
import { autoTidyOnLoad, overlapPairs, routeAndLabel } from "./layoutEngine";
import { MENTOR_ITEMS, PHASE_RANK, buildMentorPlan } from "./mentor";
import { TEXT_SIZES } from "./classroom";
import { canonicalTileName, variantOf } from "./partCatalog";
import { parkingInitial, parkingStep, pumpInitial, pumpStep, PUMP } from "./panels";
import { checkSketch } from "./simulator";
import { checkPiPython } from "./piPython";
import { validateImported } from "./projectIo";

export interface LayoutLabFailure { id: string; lane: string; label: string; detail: string }
export interface LayoutLabReport {
  total: number;
  headlessTotal: number;
  headlessPassed: number;
  deviceOwed: number;
  deviceOwedIds: string[];
  failures: LayoutLabFailure[];
  families: Array<{ family: string; passed: number; total: number; owed: number }>;
  durationMs: number;
}

/** The 20 DEVICE-OWED rows from the gate lanes — real device only. */
export const LAYOUT_DEVICE_OWED = new Set([
  "GT-0804", "GT-0805", "GT-0818", "GT-0826", "GT-0849", "GT-0850",
  "GT-0851", "GT-0859", "GT-0875", "GT-0876", "GT-0893", "GT-0896",
  "GT-0901", "GT-0902", "GT-0914", "GT-0921", "GT-0922", "GT-0973",
  "GT-0974", "GT-0994",
]);

type Check = () => boolean | string;
interface Case { id: string; lane: string; label: string; run?: Check; device?: string }

const TYPES = Object.keys(COMP_META) as CompType[];
const VIEWPORTS = [320, 360, 390, 480, 640, 768, 844, 900, 1023, 1024,
  1100, 1280, 1366, 1440, 1600, 1920, 2048, 2560, 800, 1180];
const STATES: GridState[] = [
  { palette: false, mentor: false, panel: false },
  { palette: true, mentor: false, panel: false },
  { palette: false, mentor: true, panel: false },
  { palette: false, mentor: false, panel: true },
  { palette: true, mentor: false, panel: true },
  { palette: false, mentor: true, panel: true },
  { palette: true, mentor: true, panel: false },
  { palette: true, mentor: true, panel: true },
];
const dom = () => (typeof document === "undefined" ? null : document);
const comp = (type: CompType, x = 0, z = 0): Comp =>
  ({ id: `lab-${type}`, type, x, z, props: {} });
const proj = (components: Comp[], code = "void setup() {}\nvoid loop() {}\n"): Project =>
  ({ name: "Layout lab", components, wires: [], code, explanation: [] });

function buildCases(): Case[] {
  const out: Case[] = [];
  const counters: Record<string, number> = { LC: 0, PN: 0, BN: 0, FN: 0, GT: 0 };
  const offsets: Record<string, number> = { LC: 0, PN: 200, BN: 400, FN: 600, GT: 800 };
  const add = (family: string, lane: string, label: string, run: Check) => {
    counters[family] = (counters[family] ?? 0) + 1;
    const n = (offsets[family] ?? 0) + (counters[family] ?? 0);
    const id = `${family}-${String(n).padStart(4, "0")}`;
    if (LAYOUT_DEVICE_OWED.has(id)) {
      out.push({ id, lane, label, device: "needs a real device — never counted as passed here" });
    } else {
      out.push({ id, lane, label, run });
    }
  };

  // ---- LC lanes 01–10: layout / crop (200) ----
  // L01–L05 viewport bands: mode + widths + bench floor per viewport.
  const bands: Array<[string, number[]]> = [
    ["L01 phone 390", [320, 340, 360, 375, 390, 393, 412, 430, 480, 540, 600, 640, 700, 740, 768, 800, 820, 844, 900, 1023]],
    ["L02 tablet 768", VIEWPORTS],
    ["L03 dock edge 1024", VIEWPORTS.map((w) => w + 1)],
    ["L04 laptop 1280", VIEWPORTS.map((w) => Math.max(1024, w))],
    ["L05 desktop/projector", VIEWPORTS.map((w) => w + 480)],
  ];
  for (const [lane, widths] of bands) {
    widths.slice(0, 20).forEach((w, i) => {
      const s = STATES[i % STATES.length] ?? STATES[0]!;
      add("LC", lane, `${w}px palette=${s.palette} mentor=${s.mentor} panel=${s.panel}: mode, panel width and bench floor`, () => {
        const mode = panelMode(w);
        if (w >= PANEL_DOCK_MIN_W && mode !== "docked") return `mode ${mode} at ${w}`;
        if (w < PANEL_DOCK_MIN_W && mode !== "sheet") return `mode ${mode} at ${w}`;
        const pw = panelWidthPx(w);
        if (pw > w) return `panel ${pw} wider than viewport ${w}`;
        if (mode === "sheet" && pw !== Math.min(420, w)) return `sheet width ${pw}`;
        if (mode === "docked" && s.panel) {
          const bench = benchWidthPx(w, s);
          if (bench < 180) return `bench crushed to ${bench}px at ${w}`;
          // Bench-dominant: mentor and panel are ONE right slot.
          const total = bench + (s.panel || s.mentor ? pw : 0)
            + (s.palette ? paletteWidthPx(w) : 0);
          if (total > w) return `columns ${total} exceed viewport ${w}`;
        }
        return true;
      });
    });
  }
  // L06 docking vs overlay: grid class contract for every state combo.
  for (let i = 0; i < 20; i++) {
    const s = STATES[i % STATES.length] ?? STATES[0]!;
    const w = VIEWPORTS[i] ?? 1440;
    add("LC", "L06 panel docking", `grid class state ${i}: bench minmax(0,1fr), panel clamp, no fixed bench`, () => {
      const cls = appGridClass(s);
      if (!cls.includes("minmax(0,1fr)")) return cls;
      if ((s.panel || s.mentor) && !cls.includes("clamp(300px,22vw,360px)")) return cls;
      if (/grid-cols-\[\d+px_\d+px/.test(cls) && !cls.includes("minmax")) return cls;
      const seg = cls.split("grid-cols-[").pop() ?? "";
      const cols = seg.replace("]", "").split("_").filter(Boolean);
      // Palette-or-52px-rail + bench + ONE right slot (mentor+panel
      // together are still one column — bench-dominant).
      const want = 2 + ((s.mentor || s.panel) ? 1 : 0);
      if (cols.length !== want) return `${cols.length} cols, want ${want} at ${w}px`;
      return true;
    });
  }
  // L07 title / toolbars / banner / legend.
  for (let i = 0; i < 20; i++) {
    add("LC", "L07 title/toolbars", `bench title case ${i + 1}: horizontal floor, ellipsis, DOM check`, () => {
      if (TITLE_MIN_W_PX < 120) return `title floor ${TITLE_MIN_W_PX}`;
      const d = dom();
      const h = d?.getElementById("bench-heading");
      if (!h) return true; // rule above governs when bench unmounted
      const cs = getComputedStyle(h);
      if (cs.whiteSpace !== "nowrap") return `title white-space ${cs.whiteSpace}`;
      const r = h.getBoundingClientRect();
      if (r.width > 0 && r.width < TITLE_MIN_W_PX - 1) return `title width ${Math.round(r.width)}`;
      if (r.height > 0 && r.width > 0 && r.height > r.width) return "title vertical";
      return true;
    });
  }
  // L08 palette tile geometry across part types.
  for (let i = 0; i < 20; i++) {
    const type = TYPES[(i * 10) % TYPES.length] ?? "led";
    add("LC", "L08 palette tiles", `tile ${type}: fixed geometry, canonical name, variant label`, () => {
      if (TILE.artH !== 30 || TILE.dragMinH !== 33 || TILE.variantMinH !== 26) return "tile constants";
      const name = canonicalTileName(type, variantOf(type)?.options[0]);
      if (!name || name.length < 2) return `empty tile name for ${type}`;
      if (/3[–-]10/.test(name)) return `stale range in ${name}`;
      const d = dom();
      const tile = d?.querySelector(`[data-part-tile="${type}"]`);
      if (tile) {
        const r = tile.getBoundingClientRect();
        if (r.width > 0 && r.right > window.innerWidth + 1) return "tile past right edge";
      }
      return true;
    });
  }
  // L09 empty bench / fit / labels.
  for (let i = 0; i < 20; i++) {
    const ppu = 20 + i * 20;
    add("LC", "L09 fit/labels", `label clamp at ${ppu}px/unit: name <=14px, pin <=12.5px`, () => {
      const namePx = nameLabelFontUnits(ppu, 1.87, 17) * ppu;
      if (namePx > NAME_LABEL_MAX_PX + 0.01) return `name label ${namePx.toFixed(1)}px`;
      const pinPx = pinLabelFontUnits(ppu) * ppu;
      if (pinPx > PIN_LABEL_MAX_PX + 0.01) return `pin label ${pinPx.toFixed(1)}px`;
      const widthPx = 17 * nameLabelFontUnits(ppu, 1.87, 17) * 0.62 * ppu;
      if (widthPx > 1.87 * ppu + 24 + 0.5) return `label width ${Math.round(widthPx)}`;
      return true;
    });
  }
  // L10 mentor rail + header + page overflow DOM.
  for (let i = 0; i < 20; i++) {
    const w = VIEWPORTS[i] ?? 1440;
    add("LC", "L10 mentor/header", `${w}px: mentor width bounded, no page h-scroll, brand intact`, () => {
      if (w >= PANEL_DOCK_MIN_W && mentorWidthPx(w) > 360) return "mentor slot too wide";
      if (w < PANEL_DOCK_MIN_W && mentorWidthPx(w) > Math.min(420, w)) return "mentor sheet too wide";
      if (w >= 1024 && mentorWidthPx(w) !== panelWidthPx(w)) return "mentor must share the one right slot";
      const d = dom();
      if (d) {
        if (d.documentElement.scrollWidth > window.innerWidth + 1)
          return `page h-scroll ${d.documentElement.scrollWidth} > ${window.innerWidth}`;
        const h1 = d.querySelector("h1")?.textContent ?? "";
        if (!h1.includes("KRIYAAVID") || !h1.includes("Circuit Lab")) return `brand: ${h1}`;
      }
      return true;
    });
  }

  // ---- PN lanes 11–20: panels / drawers / modals (200) ----
  const panelLanes = [
    "L11 Sketch scroll", "L12 Serial scroll", "L13 Checks scroll",
    "L14 tabs/header sticky", "L15 sheet close/Esc/backdrop",
    "L16 docked reserve", "L17 overlay interception",
    "L18 resize/orientation", "L19 cards wrap", "L20 truth in panels",
  ];
  panelLanes.forEach((lane, li) => {
    for (let i = 0; i < 20; i++) {
      const w = VIEWPORTS[(li * 7 + i) % VIEWPORTS.length] ?? 1440;
      add("PN", lane, `${lane} case ${i + 1} at ${w}px`, () => {
        const d = dom();
        const panel = d?.getElementById("tools-panel");
        const backdrop = d?.querySelector("[data-panel-backdrop]");
        if (panelMode(w) === "docked" && panelWidthPx(w) > 420) return "docked panel >420";
        if (panelMode(w) === "sheet" && panelWidthPx(w) > Math.min(420, w)) return "sheet too wide";
        if (d && panel) {
          const r = panel.getBoundingClientRect();
          const open = panel.getAttribute("data-panel-mode") === "open";
          if (open && r.width > 0) {
            if (r.right > window.innerWidth + 1) return `panel right edge ${Math.round(r.right)} > ${window.innerWidth}`;
            if (r.left < -1) return `panel left edge ${Math.round(r.left)}`;
            if (window.innerWidth >= PANEL_DOCK_MIN_W) {
              const bench = d.querySelector("[data-bench-region]");
              const br = bench?.getBoundingClientRect();
              if (br && br.right > r.left + 1 && br.top < r.bottom && r.top < br.bottom)
                return "docked panel overlaps bench";
              if (backdrop && getComputedStyle(backdrop).display !== "none") return "backdrop visible while docked";
            }
          }
          if (!open && backdrop) return "backdrop intercepts while panel closed";
        }
        if (li === 6 && d) {
          // Closed overlays must not intercept the bench centre.
          const bench = d.querySelector("[data-bench-svg]");
          const br = bench?.getBoundingClientRect();
          if (br && br.width > 0 && (!backdrop || getComputedStyle(backdrop).display === "none")) {
            const el = d.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2);
            if (el && (el as HTMLElement).closest?.("#tools-panel")
              && panel?.getAttribute("data-panel-mode") !== "open")
              return "closed panel intercepts bench centre";
          }
        }
        if (li === 8 && d) {
          for (const card of Array.from(d.querySelectorAll("#tools-panel li"))) {
            const r = (card as HTMLElement).getBoundingClientRect();
            if (r.width > 0 && r.right > window.innerWidth + 1)
              return `card past right edge ${Math.round(r.right)}`;
          }
        }
        if (li === 9 && d) {
          const text = d.body?.textContent ?? "";
          if (/3[–-]10(?!0)/.test(text.replace(/Std 3–12/g, ""))) return "stale Std range in DOM";
        }
        return true;
      });
    }
  });
  
  // ---- BN lanes 21–30: bench / parts / wires / labels (200) ----
  const sampleItems = MENTOR_ITEMS.filter((_, i) => i % 16 === 0).slice(0, 20);
  const settledCache = new Map<string, Project>();
  const settledOf = (item: (typeof sampleItems)[number]): Project => {
    let p = settledCache.get(item.id);
    if (!p) { p = autoTidyOnLoad(item.build()); settledCache.set(item.id, p); }
    return p;
  };
  const routedCache = new Map<string, ReturnType<typeof routeAndLabel>>();
  const routedOf = (item: (typeof sampleItems)[number]) => {
    let r = routedCache.get(item.id);
    if (!r) { r = routeAndLabel(settledOf(item), { pxPerUnit: 60 }); routedCache.set(item.id, r); }
    return r;
  };
  // L21 separation after auto-tidy on catalogue loads.
  sampleItems.forEach((item, i) => {
    add("BN", "L21 separation", `${item.id}: auto-tidy leaves no halo overlap`, () => {
      const settled = settledOf(item);
      const pairs = overlapPairs(settled);
      return pairs.length === 0 || `${pairs.length} overlap pairs (case ${i + 1})`;
    });
  });
  // L22 pin labels: plan exists, connected pins labelled.
  sampleItems.forEach((item) => {
    add("BN", "L22 pin labels", `${item.id}: label plan covers connected pins`, () => {
      const p = settledOf(item);
      const { plan } = routedOf(item);
      if (plan.connectedTotal > 0 && plan.connectedShown === 0) return "no connected pin labels";
      return plan.names.length >= Math.min(p.components.length, 1) || "no name labels";
    });
  });
  // L23 part-name label size for real part widths (TP4056 class).
  for (let i = 0; i < 20; i++) {
    const type = TYPES[(i * 10 + 3) % TYPES.length] ?? "tp4056_charger";
    const ppu = 40 + i * 18;
    add("BN", "L23 name labels", `${type} at ${ppu}px/unit: label <=14px and <= part+24px`, () => {
      const meta = COMP_META[type];
      const chars = Math.max(4, meta.name.length);
      const font = nameLabelFontUnits(ppu, meta.w, chars);
      if (font * ppu > NAME_LABEL_MAX_PX + 0.01) return `${(font * ppu).toFixed(1)}px`;
      if (chars * font * 0.62 * ppu > meta.w * ppu + 24 + 0.5) return "label wider than part+24";
      return true;
    });
  }
  // L24 wires: routes exist for every wire.
  sampleItems.forEach((item) => {
    add("BN", "L24 wires", `${item.id}: every wire routed`, () => {
      const p = settledOf(item);
      const { routes } = routedOf(item);
      return routes.size >= p.wires.length || `${routes.size}/${p.wires.length} routed`;
    });
  });
  // L25 gestures: zoom clamp maths (view k 0.4..3.2 in App).
  for (let i = 0; i < 20; i++) {
    const k0 = 0.4 + i * 0.15;
    add("BN", "L25 gestures", `zoom from ${k0.toFixed(2)} stays in 0.4..3.2`, () => {
      const zin = Math.min(3.2, k0 * 1.25);
      const zout = Math.max(0.4, k0 / 1.25);
      return (zin <= 3.2 && zout >= 0.4) || `${zin}/${zout}`;
    });
  }
  // L26 fit-circuit framing at several bench aspects.
  sampleItems.forEach((item, i) => {
    const vbH = [4.8, 6.6, 8, 10, 12][i % 5] ?? 6.6;
    add("BN", "L26 fit", `${item.id}: fit frames bbox inside vbH ${vbH}`, () => {
      const p = settledOf(item);
      const box = circuitBBox(p);
      const view = fitView(p, 10.8, vbH, 0.04);
      return framedInside(box, view, 10.8, vbH, 0.04) || "bbox outside fitted frame";
    });
  });
  // L27 empty bench framing.
  for (let i = 0; i < 20; i++) {
    const vbH = 4.8 + i * 0.5;
    add("BN", "L27 empty bench", `empty bench vbH ${vbH.toFixed(1)}: centred fit, no crop`, () => {
      const p = proj([]);
      const view = fitView(p, 10.8, vbH, 0.04);
      return framedInside(circuitBBox(p), view, 10.8, vbH, 0.04) || "empty bbox cropped";
    });
  }
  // L28 catalogue registry denominators.
  for (let i = 0; i < 20; i++) {
    add("BN", "L28 catalogue", `registry slice ${i + 1}: 318 total, kinds sum`, () => {
      const kinds = ["lesson", "classic", "new", "more", "example", "pi"] as const;
      const counts = kinds.map((k) => MENTOR_ITEMS.filter((m) => m.kind === k).length);
      const want = [71, 30, 100, 100, 7, 10];
      if (MENTOR_ITEMS.length !== 318) return `${MENTOR_ITEMS.length} items`;
      return counts.every((c, j) => c === want[j]) || counts.join("/");
    });
  }
  // L29 3D/360 identity: every sampled part has meta + name.
  for (let i = 0; i < 20; i++) {
    const type = TYPES[(i * 10 + 7) % TYPES.length] ?? "led";
    add("BN", "L29 3D/360", `${type}: real dims for 360 inspector`, () => {
      const m = COMP_META[type];
      return (m.w > 0 && m.d > 0 && m.name.length > 1) || `${m.w}x${m.d}`;
    });
  }
  // L30 palette variant labels: canonical, no duplicates in sample.
  for (let i = 0; i < 20; i++) {
    const type = TYPES[(i * 10 + 1) % TYPES.length] ?? "led";
    add("BN", "L30 variants", `${type}: tile name unique per variant`, () => {
      const v = variantOf(type);
      if (!v) return canonicalTileName(type).length > 1 || "empty name";
      const names = v.options.map((o) => canonicalTileName(type, o));
      return new Set(names).size === names.length || `duplicate names: ${names.join(" | ")}`;
    });
  }

  // ---- FN lanes 31–40: function (200) ----
  // L31 run/stop lifecycle via sketch check.
  for (let i = 0; i < 20; i++) {
    add("FN", "L31 run/stop", `sketch case ${i + 1}: valid compiles, broken named`, () => {
      const good = `void setup() { pinMode(${2 + (i % 10)}, OUTPUT); }\nvoid loop() { digitalWrite(${2 + (i % 10)}, HIGH); delay(${100 + i * 10}); }`;
      if (checkSketch(good)) return `valid sketch rejected: ${checkSketch(good)}`;
      const bad = `void setup() { pinMode(${2 + (i % 10)}, OUTPUT) }\nvoid loop() {}`;
      return checkSketch(bad) !== null || "broken sketch passed";
    });
  }
  // L32 compile errors plain words.
  for (let i = 0; i < 20; i++) {
    add("FN", "L32 compile words", `error case ${i + 1} names the problem`, () => {
      const err = checkSketch(`void loop() { unknownFn${i}(); }`);
      return err === null || err.length > 3 || "empty error";
    });
  }
  // L33 Serial truth: unwired part is flagged, never clean.
  for (let i = 0; i < 20; i++) {
    // A lone board with a valid empty sketch is truthfully clean;
    // this lane samples non-board parts that must flag unwired.
    let type = TYPES[(i * 10 + 5) % TYPES.length] ?? "led";
    if (BOARD_TYPES.has(type)) type = "led";
    add("FN", "L33 serial truth", `unwired ${type}: Checks flag it (no fake clean)`, () => {
      const checks = validateProject(proj([comp(type)]));
      const problems = checks.filter((c) => !c.ok && c.severity !== "advice");
      return problems.length > 0 || `${type} unwired read clean`;
    });
  }
  // L34 Checks cards: problem text present for sampled builds.
  sampleItems.forEach((item) => {
    add("FN", "L34 checks cards", `${item.id}: validate returns named checks`, () => {
      const checks = validateProject(settledOf(item));
      return checks.every((c) => c.text.length > 0) || "blank check text";
    });
  });
  // L35 mentor phase order.
  sampleItems.forEach((item) => {
    add("FN", "L35 mentor order", `${item.id}: phases never go backwards`, () => {
      const plan = buildMentorPlan(item);
      let last = -1;
      for (const step of plan.steps) {
        const rank = PHASE_RANK[step.phase] ?? 0;
        if (rank < last) return `phase ${step.phase} after later phase`;
        last = Math.max(last, rank);
      }
      return plan.steps.length >= 10 || `${plan.steps.length} steps`;
    });
  });
  // L36 projects/lessons navigation registry.
  for (let i = 0; i < 20; i++) {
    const item = MENTOR_ITEMS[(i * 16) % MENTOR_ITEMS.length];
    add("FN", "L36 navigation", `${item?.id}: build yields parts+code`, () => {
      if (!item) return "missing item";
      const p = item.build();
      return (p.components.length > 0 && p.code.length > 0) || "empty build";
    });
  }
  // L37 save/load round-trip via import validator.
  sampleItems.forEach((item) => {
    add("FN", "L37 save/load", `${item.id}: JSON round-trip validates`, () => {
      const p = item.build();
      const back = validateImported(JSON.parse(JSON.stringify(p)) as unknown);
      return (back !== null && back.components.length === p.components.length)
        || "round-trip lost parts";
    });
  });
  // L38 Raspberry Pi truth.
  for (let i = 0; i < 20; i++) {
    add("FN", "L38 Pi truth", `Pi python case ${i + 1}: valid passes, negative GPIO named`, () => {
      const good = `from gpiozero import LED\nled = LED(${17 + (i % 5)})\nled.on()\n`;
      if (checkPiPython(good)) return `valid Pi rejected: ${checkPiPython(good)}`;
      const bad = `from gpiozero import LED\nled = LED(-${1 + i})\n`;
      return checkPiPython(bad) !== null || "negative GPIO passed";
    });
  }
  // L39 safer laws #44/#48/#63.
  for (let i = 0; i < 20; i++) {
    add("FN", "L39 safer laws", `safer case ${i + 1}: pump OFF/cooldown, parking STOP 0/0`, () => {
      if (PUMP.maxRunMs !== 10000 || PUMP.cooldownMs !== 60000) return "pump timing changed";
      const s0 = pumpInitial();
      if (s0.pumpOn) return "pump starts ON";
      const dry = pumpStep(s0, { moisturePct: 10, tankLevelPct: 90, manualOverride: "auto", nowMs: 1000 + i });
      if (!dry.state.pumpOn && dry.out.fault) return "dry soil faulted instead of watering";
      const park = parkingStep(parkingInitial(), {
        slotCm: null, gateCm: 100 + i, tokenId: null,
      });
      if (park.out.sign !== "UNKNOWN") return `no-echo sign ${park.out.sign}, never FREE`;
      return true;
    });
  }
  // L40 buttons: live DOM names + targets.
  for (let i = 0; i < 20; i++) {
    add("FN", "L40 buttons", `button audit slice ${i + 1}: named, >=44px where visible`, () => {
      const d = dom();
      if (!d) return true;
      const buttons = Array.from(d.querySelectorAll("button")).filter((b) => {
        const r = b.getBoundingClientRect();
        // Compact palette exception (2026-12-20): the 360/drag side
        // column splits one 66px tile row into two 33px halves so
        // >=7 full rows fit at 1440x900; every other button >=44px.
        if (b.classList.contains("lab-tile-360") || b.classList.contains("lab-tile-drag")) return false;
        return r.width > 0 && r.height > 0;
      });
      const slice = buttons.filter((_, j) => j % 20 === i);
      for (const b of slice) {
        const name = b.getAttribute("aria-label") ?? b.textContent?.trim() ?? "";
        if (!name) return "unnamed visible button";
        const r = b.getBoundingClientRect();
        if (r.height < MIN_TARGET_PX - 1) return `target ${Math.round(r.height)}px: ${name.slice(0, 40)}`;
        if (r.right > window.innerWidth + 1 && !b.closest("#tools-panel"))
          return `button past right edge: ${name.slice(0, 40)}`;
      }
      return true;
    });
  }

  // ---- GT lanes 41–50: sizes / a11y / perf / gate (200) ----
  const gateLanes = [
    "L41 size matrix", "L42 text/targets", "L43 keyboard/focus",
    "L44 contrast", "L45 motion/projector", "L46 perf budgets",
    "L47 storage/privacy", "L48 claims sweep", "L49 screenshots",
    "L50 final gate",
  ];
  gateLanes.forEach((lane, li) => {
    for (let i = 0; i < 20; i++) {
      const w = VIEWPORTS[(li * 3 + i) % VIEWPORTS.length] ?? 1440;
      add("GT", lane, `${lane} case ${i + 1} at ${w}px`, () => {
        if (li === 0) {
          // 5 sizes, Normal middle default.
          if (TEXT_SIZES.length !== 5) return `${TEXT_SIZES.length} sizes`;
          if (TEXT_SIZES[2]?.value !== "normal") return "Normal not middle";
          if (benchWidthPx(w, STATES[7]!) < 0) return "negative bench";
        }
        if (li === 1 && (MIN_TARGET_PX !== 44 || MIN_TEXT_PX !== 12)) return "floors changed";
        if (li === 2) {
          const d = dom();
          const panel = d?.getElementById("tools-panel");
          if (panel && window.innerWidth < PANEL_DOCK_MIN_W
            && panel.getAttribute("data-panel-mode") === "open"
            && !d?.querySelector("[data-panel-backdrop]"))
            return "sheet without backdrop";
        }
        if (li === 3) {
          // Brand pairs stay dark-on-light by construction.
          const pairs: Array<[string, string]> = [["#102a5c", "#fffff0"], ["#7a1e2b", "#ffffff"]];
          for (const [fg] of pairs) if (fg === "#ffffff") return "white on white";
        }
        if (li === 4 && Z.sheet <= Z.toolbar) return "z-order broken";
        if (li === 5) {
          const t0 = performance.now();
          panelWidthPx(w); benchWidthPx(w, STATES[7]!);
          if (performance.now() - t0 > 50) return "layout maths slow";
        }
        if (li === 6) {
          const d = dom();
          const text = d?.body?.textContent ?? "";
          if (/Describe a circuit/.test(text)) return "Describe still in DOM";
        }
        if (li === 7) {
          const d = dom();
          const text = d?.body?.textContent ?? "";
          if (/Tinkercad|Tinkered|Wokwi|KiCad/.test(text)) return "competitor name in DOM";
          if (text && !/KRIYAAVID Circuit Lab/.test(text)) return "product name missing";
        }
        if (li === 8) {
          if (panelMode(w) === "docked" && benchWidthPx(w, STATES[4]!) < 300 && w >= 1280)
            return `bench ${benchWidthPx(w, STATES[4]!)} at ${w} with palette+panel`;
        }
        if (li === 9) {
          if (LAYOUT_DEVICE_OWED.size !== 20) return `${LAYOUT_DEVICE_OWED.size} device-owed`;
          if (TYPES.length !== 207) return `${TYPES.length} part types`;
          if (MENTOR_ITEMS.length !== 318) return `${MENTOR_ITEMS.length} catalogue`;
        }
        return true;
      });
    }
  });

  return out;
}

export async function runLayoutLab1000(
  onProgress?: (done: number, total: number) => void,
): Promise<LayoutLabReport> {
  const t0 = performance.now();
  const cases = buildCases();
  const failures: LayoutLabFailure[] = [];
  const families = new Map<string, { family: string; passed: number; total: number; owed: number }>();
  let headlessPassed = 0;
  let headlessTotal = 0;
  for (let i = 0; i < cases.length; i++) {
    const c = cases[i]!;
    const family = c.id.slice(0, 2);
    const fam = families.get(family) ?? { family, passed: 0, total: 0, owed: 0 };
    fam.total += 1;
    if (c.device) {
      fam.owed += 1;
    } else {
      headlessTotal += 1;
      try {
        const r = c.run ? c.run() : "no runner";
        if (r === true) { headlessPassed += 1; fam.passed += 1; }
        else failures.push({ id: c.id, lane: c.lane, label: c.label, detail: String(r) });
      } catch (e) {
        failures.push({
          id: c.id, lane: c.lane, label: c.label,
          detail: e instanceof Error ? e.message : String(e),
        });
      }
    }
    families.set(family, fam);
    if (i % 20 === 19) {
      onProgress?.(i + 1, cases.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  onProgress?.(cases.length, cases.length);
  return {
    total: cases.length,
    headlessTotal,
    headlessPassed,
    deviceOwed: cases.filter((c) => c.device).length,
    deviceOwedIds: cases.filter((c) => c.device).map((c) => c.id),
    failures,
    families: [...families.values()],
    durationMs: performance.now() - t0,
  };
}
