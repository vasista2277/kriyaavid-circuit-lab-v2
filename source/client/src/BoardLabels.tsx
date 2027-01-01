// KRIYAAVID Circuit Lab — screen-space board/part/pin labels.
//
// Pin-name law (boss 2026-12-20 18:12 IST, My Circuit + Lesson #32
// screenshots): a pin name NEVER sits inside/over its controller or
// part. Every name sits OUTSIDE the part body, immediately beside
// its exact pin dot on that pin's own edge, in ONE neat row along
// the edge (boss 2026-12-20 19:03 IST: no stagger scatter — dense
// headers turn the pill vertical, like real silkscreen, still one
// aligned row), with a short tick from the name to
// the exact pin and a small ring marking the pin. Small navy pill, white text, like the
// 360 view boss approved 18:17 IST. Names never overlap a part body,
// another name, or (where a clean slot exists) a wire.
//
// Rendered-geometry law (boss 2026-12-21, 25 complex projects in
// browser: "labels offset/overlap/clip"): the rect the placer
// reasons about IS the rect the browser paints — text is measured
// (canvas, same font stack/weight), padding and line-height are in
// the box, height is explicit (never min-height), and placement
// searches outward / around / smaller until the painted rect
// clears every other label and part body and sits inside the
// bench. Optional zoom-only pins hide rather than garble;
// connected/power pins shrink rather than clip or overlap.
// placeBoardLabels is pure so the Drag-Zoom-25 lab audits the exact
// shipped placement for all 25 complex projects, headless + browser.
//
// Calm overview: only connected pins, power pins of wired parts and
// the tapped/hovered/wiring part's pins are named. Tapping or
// hovering a part, wiring from it, zooming in (>=90%) or projector
// mode reveals every pin name, still outside in one neat row.
// Original clean-room code. Std 3–12.

import { BOARD_TYPES, compLabel, pinEdge, type Project } from "./circuit";
import { partDims, type LabelPlan } from "./layoutEngine";

const POWER = /^(VCC|VDD|VS|5V|\+5V|3V3|3\.3V|3Vo|1V8|GND|GND2|S-GND|LED-GND|VIN|VBUS|\+|-)$/i;

export interface BoardLabelsProps {
  project: Project;
  plan: LabelPlan;
  view: { x: number; y: number; k: number };
  vbH: number;
  benchPx: { w: number; h: number };
  selectedId: string | null;
  focusedId: string | null;
  pendingCompId: string | null;
  projector: boolean;
  pinLabelsMode: string;
  partLabelsMode: string;
  /** Routed wire polylines in bench units, so names can avoid wires. */
  wirePaths?: Array<Array<[number, number]>>;
  onReadPins: (compId: string) => void;
  /** Dragging a part's name pill drags the part (browser-318:
   *  label drags panned the bench, breadboard centre started wires). */
  onNamePointerDown?: (compId: string, e: React.PointerEvent) => void;
}

interface Rect { x0: number; y0: number; x1: number; y1: number }
export interface PlacedLabel {
  key: string;
  kind: "name" | "pin";
  compId: string;
  text: string;
  lines: string[];
  fontPx: number;
  weight: number;
  power: boolean;
  board: boolean;
  selected: boolean;
  priority: number;
  anchorX: number; anchorY: number; // screen px (part/pin point)
  pinId?: string; edge?: string;
  x: number; y: number; // label centre screen px
  w: number; h: number;
  color: string;
  tickColor: string;
  vertical?: boolean;
}
type Item = PlacedLabel;

const rectOf = (cx: number, cy: number, w: number, h: number): Rect => ({
  x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2,
});
const overlapArea = (a: Rect, b: Rect): number => {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return ox > 0 && oy > 0 ? ox * oy : 0;
};
const inflate = (r: Rect, p: number): Rect => ({
  x0: r.x0 - p, y0: r.y0 - p, x1: r.x1 + p, y1: r.y1 + p,
});

/** Painted text width. Canvas with the exact font stack/weight the
 *  pill renders in; headless fallback uses wide per-char factors
 *  (caps/digits are ~0.72em bold — the old flat 0.62em estimate
 *  under-measured GPIO17/VIN- and the painted text spilled past
 *  its planned rect into neighbours and off the bench edge). */
const measureCache = new Map<string, number>();
let measureCtx: CanvasRenderingContext2D | null | undefined;
export function measureLabelText(text: string, fontPx: number, weight: number): number {
  const key = `${weight}|${fontPx.toFixed(2)}|${text}`;
  const hit = measureCache.get(key);
  if (hit !== undefined) return hit;
  let w: number;
  if (measureCtx === undefined) {
    try {
      measureCtx = typeof document !== "undefined"
        ? document.createElement("canvas").getContext("2d")
        : null;
    } catch { measureCtx = null; }
  }
  if (measureCtx) {
    measureCtx.font = `${weight} ${fontPx}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    w = measureCtx.measureText(text).width;
  } else {
    let em = 0;
    for (const ch of text) {
      if (ch === " ") em += 0.32;
      else if (/[A-Z0-9]/.test(ch)) em += 0.72;
      else if (/[a-z]/.test(ch)) em += 0.58;
      else if ("·/()+-".includes(ch)) em += 0.4;
      else em += 0.62;
    }
    w = em * fontPx;
  }
  w *= 1.03; // glyph side-bearing safety, never paint past the rect
  if (measureCache.size > 4000) measureCache.clear();
  measureCache.set(key, w);
  return w;
}

/** Label size IS bench units above a readability floor (boss
 *  2026-12-21 bench-units law; lane17 P2 floor 2027-01-01: pin
 *  text measured 3–6px on a phone at fit — unreadable for Std 3–5
 *  at the exact moment Mentor names the pin). Font = world size ×
 *  px-per-unit, zoom grows letters with the circuit, but never
 *  below pin/power 6.5px, name 7.5px, board title 8.5px on screen.
 *  Projector mode scales both world size and floor (×1.18).
 *  Dense benches (>7 parts) keep pure bench-unit size: measured
 *  Drag-Zoom-25, a floor there trades readable pins for label
 *  overlaps (24 → 56), while sparse Std 3–5 benches have the room.
 *  Crowded pills may still shrink to clear a neighbour. */
export function labelFontPx(zoomK: number, projector: boolean, pxPerUnit = 55, floor = true) {
  const scale = projector ? 1.18 : 1;
  void zoomK;
  const f = floor ? 1 : 0;
  return {
    boardTitle: Math.max(8.5 * scale * f, 0.34 * pxPerUnit * scale),
    name: Math.max(7.5 * scale * f, 0.27 * pxPerUnit * scale),
    // Pin pills smaller (2026-12-21 Lessons 57/60/63): at fit zoom
    // the old 0.25-unit vertical pills were towers as tall as the
    // part itself and covered neighbouring faces/wires.
    pin: Math.max(6.5 * scale * f, 0.215 * pxPerUnit * scale),
    power: Math.max(6.5 * scale * f, 0.215 * pxPerUnit * scale),
  };
}

/** Bench SVG meet-fit geometry, shared by the label overlay and the
 *  drag transform so letters can never detach from parts: the SVG
 *  viewBox is 10.8 × vbH with preserveAspectRatio="xMidYMid meet",
 *  so one uniform scale plus centred letterbox offsets maps bench
 *  units to overlay px. The old overlay stretched x and y
 *  independently (w/10.8, h/vbH), which detached every letter
 *  whenever vbH was clamped or the measured box lagged a resize.
 *  benchPx is the SVG content box (clientWidth/Height, border
 *  excluded) and the overlay is inset by the 1px border, so the
 *  overlay origin is the viewBox origin exactly — no 1–2px drift. */
export function benchMeetFit(benchPx: { w: number; h: number }, vbH: number) {
  const scale = Math.min(benchPx.w / 10.8, benchPx.h / Math.max(1, vbH));
  return {
    scale,
    offX: (benchPx.w - 10.8 * scale) / 2,
    offY: (benchPx.h - vbH * scale) / 2,
  };
}

/** World bench point -> overlay px under view {x,y,k} (the same
 *  translate+scale the SVG group uses, then the meet-fit). */
export function benchWorldToScreen(
  view: { x: number; y: number; k: number },
  vbH: number,
  benchPx: { w: number; h: number },
  wx: number, wz: number,
): [number, number] {
  const { scale, offX, offY } = benchMeetFit(benchPx, vbH);
  return [
    offX + (view.x + view.k * wx + 5.4) * scale,
    offY + (view.y + view.k * wz + vbH / 2) * scale,
  ];
}

/** Drag-frame transform for a name/pin pill. Pills are centred on
 *  their anchor by CSS translate(-50%,-50%); the drag write MUST
 *  keep that centring or every letter jumps half its own size
 *  down-right at drag start and snaps back on drop (the boss
 *  "letters don't move together" bug, 2026-12-21). */
export function labelDragTransform(px: number, py: number): string {
  return `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
}

/** Lane A pill fill by type, white text: power burgundy, GND
 *  near-black, comms teal, signal navy (360 look). Analog pins
 *  (A0–A5) are navy like digital — boss 2026-12-21 screenshot:
 *  the lone purple A0 pill read as a mistake beside D8/D9 navy. */
function pinColor(text: string): string {
  if (/^(GND|S-GND|LED-GND|-|−)$/i.test(text)) return "#111827";
  if (/^(VCC|VDD|VS|5V|\+5V|3\.?3V|3Vo|1V8|VIN|VBUS|\+)$/i.test(text)) return "#7f1d1d";
  if (/^(SDA|SCL|SIOD|SIOC|SDI|SDO|TX|RX|TXD|RXD|MOSI|MISO|SCK|SS)$/i.test(text)) return "#115e59";
  if (/^(EN|RST|RESET|BOOT)$/i.test(text)) return "#7f1d1d";
  return "#102a5c";
}

export interface PlacedLabels {
  placed: PlacedLabel[];
  pinItems: PlacedLabel[];
  collisions: number;
  clips: number;
  pinInsideBody: number;
  pxPerUnit: number;
  fonts: ReturnType<typeof labelFontPx>;
}

/** Pure placement: every painted label rect for this bench state.
 *  The component renders exactly these rects; the Drag-Zoom-25 lab
 *  audits them for overlap/clip across the 25 complex projects. */
export function placeBoardLabels(props: BoardLabelsProps): PlacedLabels {
  const { project, plan, view, vbH, benchPx } = props;
  const k = view.k;
  const fonts = labelFontPx(k, props.projector, benchMeetFit(benchPx, vbH).scale * k,
    project.components.length <= 7);
  const toScreen = (wx: number, wz: number): [number, number] =>
    benchWorldToScreen(view, vbH, benchPx, wx, wz);
  const pxPerUnit = benchMeetFit(benchPx, vbH).scale * k;
  const compOf = new Map(project.components.map((c) => [c.id, c]));
  const wiredComps = new Set<string>();
  for (const w of project.wires) {
    wiredComps.add(w.from.comp);
    wiredComps.add(w.to.comp);
  }
  // Every part body in screen px: pin names must clear all of them.
  const bodies = project.components.map((c) => {
    const { w, d } = partDims(c);
    const [cx, cy] = toScreen(c.x, c.z);
    return {
      id: c.id, type: c.type, cx, cy,
      rect: rectOf(cx, cy, w * pxPerUnit, d * pxPerUnit),
    };
  });
  const bodyOf = new Map(bodies.map((b) => [b.id, b]));

  const placed: Item[] = [];
  const placedRects: Rect[] = [];
  // Spatial grid so candidate search stays cheap on dense benches
  // (drag/zoom frames re-place labels; boss speed law).
  const CELL = 64;
  const grid = new Map<string, number[]>();
  const addPlacedRect = (r: Rect) => {
    const idx = placedRects.length;
    placedRects.push(r);
    for (let gx = Math.floor(r.x0 / CELL); gx <= Math.floor(r.x1 / CELL); gx++) {
      for (let gy = Math.floor(r.y0 / CELL); gy <= Math.floor(r.y1 / CELL); gy++) {
        const key = `${gx},${gy}`;
        const arr = grid.get(key) ?? [];
        arr.push(idx); grid.set(key, arr);
      }
    }
  };
  const labelOverlap = (r: Rect): number => {
    let sum = 0;
    const seen = new Set<number>();
    for (let gx = Math.floor((r.x0 - 2) / CELL); gx <= Math.floor((r.x1 + 2) / CELL); gx++) {
      for (let gy = Math.floor((r.y0 - 2) / CELL); gy <= Math.floor((r.y1 + 2) / CELL); gy++) {
        for (const idx of grid.get(`${gx},${gy}`) ?? []) {
          if (seen.has(idx)) continue;
          seen.add(idx);
          const b = placedRects[idx];
          if (b) sum += overlapArea(r, inflate(b, 4));
        }
      }
    }
    return sum;
  };
  // Face margin: drawn faces carry value text, servo arms, glow and
  // silkscreen just outside the recorded body rect, and the
  // breadboard face is a face too — a pill parked on any of them
  // reads as covering the part (Lessons 57/60/63). Every body,
  // breadboard included, is inflated by a real margin.
  const faceMargin = Math.max(3, 0.14 * pxPerUnit);
  const bodyOverlap = (r: Rect, exceptId?: string): number => {
    let hard = 0;
    for (const b of bodies) {
      if (exceptId && b.id === exceptId) continue;
      hard += overlapArea(r, inflate(b.rect, faceMargin));
    }
    return hard;
  };
  const outOfBench = (r: Rect): number =>
    Math.max(0, 2 - r.x0) + Math.max(0, r.x1 - (benchPx.w - 2))
    + Math.max(0, 2 - r.y0) + Math.max(0, r.y1 - (benchPx.h - 2));
  const clearInside = (r: Rect, exceptId?: string): boolean =>
    labelOverlap(r) <= 0.5 && bodyOverlap(r, exceptId) <= 0.5 && outOfBench(r) <= 0.5;

  // ---- pin names: outside the body, beside the exact pin ----
  const zoomReveal = k >= 0.55;
  interface PinJob {
    item: Item; edge: "top" | "bottom" | "left" | "right";
    mustShow: boolean; textW: number; baseFont: number;
  }
  const pinCountOf = new Map<string, number>();
  for (const x of plan.pins) pinCountOf.set(x.compId, (pinCountOf.get(x.compId) ?? 0) + 1);
  const jobs: PinJob[] = [];
  for (const p of plan.pins) {
    const comp = compOf.get(p.compId);
    const body = bodyOf.get(p.compId);
    if (!comp || !body) continue;
    const selected = p.compId === props.selectedId;
    const focused = p.compId === props.focusedId;
    const pending = p.compId === props.pendingCompId;
    const power = POWER.test(p.pin);
    const ownPart = selected || focused || pending;
    if (props.pinLabelsMode !== "always" && !selected && !pending) continue;
    // Calm overview (boss law): connected + power of a wired part +
    // the tapped/hovered/wiring part. Zoom/projector reveals all.
    // A part with no wires yet shows every pin name (the student is
    // about to wire it; hover does not exist on touch). Small wired
    // parts keep their pins too. Dense boards stay calm until
    // tapped/zoomed so the board is not a blanket of letters.
    const pinCount = pinCountOf.get(p.compId) ?? 0;
    const visible = ownPart || p.connected
      || !wiredComps.has(p.compId)
      || pinCount <= 6
      || (power && wiredComps.has(p.compId))
      || zoomReveal || props.projector;
    if (!visible) continue;
    const [ax, ay] = toScreen(p.pinX, p.pinZ);
    if (ax < -30 || ax > benchPx.w + 30 || ay < -30 || ay > benchPx.h + 30) continue;
    const edge = pinEdge(comp, p.pin);
    const fontPx = power ? fonts.power : fonts.pin;
    // LED/diode legs read + / − on the bench (boss 2026-12-21
    // screenshot): full "anode"/"cathode" turned vertical into two
    // long towers under the dome — the part read as a light bulb
    // and the towers pushed the Buzzer name away from its part.
    // Pin identity stays anode/cathode (pinId, Mentor, Checks,
    // part card all keep the full words); only the pill is short,
    // burgundy + / black − like the buzzer's own + / − pills.
    const pillText = p.pin === "anode" ? "+" : p.pin === "cathode" ? "−" : p.text;
    jobs.push({
      edge,
      mustShow: ownPart || p.connected || power || props.projector,
      textW: measureLabelText(pillText, fontPx, 800),
      baseFont: fontPx,
      item: {
        key: `pin-${p.compId}-${p.pin}`, kind: "pin", compId: p.compId,
        text: pillText, lines: [pillText], fontPx, weight: 800,
        power, board: BOARD_TYPES.has(comp.type), selected,
        priority: ownPart ? 90 : p.connected ? 80 : power ? 70 : 40,
        anchorX: ax, anchorY: ay, x: ax, y: ay, pinId: p.pin, edge,
        w: 0, h: 0, color: "#ffffff", tickColor: pinColor(pillText),
      },
    });
  }
  // PIN-TRUTH PLACEMENT (boss 2026-12-20 18:42 + 19:03 IST): every
  // pill sits in ONE neat row directly outside its exact pin dot —
  // same x for top/bottom pins, same y for left/right pins — with a
  // straight tick. Dense headers turn pills vertical like real
  // silkscreen so the single row fits the pin pitch; pills never
  // slide sideways along the edge (only a minimal inward shift if
  // the bench edge would clip the end pill, tick still exact).
  const groups = new Map<string, PinJob[]>();
  for (const job of jobs) {
    const key = `${job.item.compId}:${job.edge}`;
    const list = groups.get(key) ?? [];
    list.push(job);
    groups.set(key, list);
  }
  // Least freedom first: must-show dense headers claim their row,
  // optional pins settle (or hide) around them.
  const orderedGroups = [...groups.entries()].sort((a, b) => {
    const pa = Math.max(...a[1].map((j) => j.item.priority));
    const pb = Math.max(...b[1].map((j) => j.item.priority));
    return pb - pa || b[1].length - a[1].length || a[0].localeCompare(b[0]);
  });
  for (const [, list] of orderedGroups) {
    const edge = list[0]?.edge ?? "bottom";
    const horizontal = edge === "top" || edge === "bottom";
    const sorted = [...list].sort((a, b) => horizontal
      ? a.item.anchorX - b.item.anchorX
      : a.item.anchorY - b.item.anchorY);
    const along = sorted.map((j) => horizontal ? j.item.anchorX : j.item.anchorY);
    let spacing = Infinity;
    for (let i = 1; i < along.length; i++) {
      spacing = Math.min(spacing, Math.abs((along[i] ?? 0) - (along[i - 1] ?? 0)));
    }
    if (!Number.isFinite(spacing)) spacing = 999;
    const baseFont = Math.max(...sorted.map((j) => j.baseFont));
    // Painted pill width at a font: measured text scaled + 9px pad.
    const pillW = (job: PinJob, font: number) =>
      job.textW * (font / job.baseFont) + 9;
    const fitsRow = (font: number) => sorted.every((j, i) => {
      if (i === 0) return true;
      const prev = sorted[i - 1];
      if (!prev) return true;
      const need = horizontal
        ? (pillW(prev, font) + pillW(j, font)) / 2 + 3
        : font * 1.25 + 5;
      return need <= Math.abs((along[i] ?? 0) - (along[i - 1] ?? 0));
    });
    let font = baseFont;
    let vertical = false;
    if (!fitsRow(font)) {
      if (horizontal && sorted.length > 5) {
        vertical = true;
        // Vertical pill width = line-height + 2px pad; fit the pitch.
        font = Math.min(baseFont, Math.max((spacing - 4) / 1.25, baseFont * 0.3));
      } else {
        while (font > baseFont * 0.3 && !fitsRow(font)) font *= 0.92;
        if (horizontal && !fitsRow(font)) {
          vertical = true;
          font = Math.min(baseFont, Math.max((spacing - 4) / 1.25, baseFont * 0.3));
        }
      }
    }
    // Left/right mega-headers cannot fit one column at any readable
    // font: neat parallel columns in header order, never a scatter.
    const cols = !horizontal && spacing < font * 1.25 + 5
      ? Math.min(3, Math.ceil((font * 1.25 + 5) / Math.max(spacing, 0.01)))
      : 1;
    const colW = Math.max(...sorted.map((j) => pillW(j, font))) + 4;
    // ONE aligned row per edge (Lessons 57/60/63 fix): the whole
    // group shares one outward offset, searched together. The old
    // per-pill stepping staggered pills at different heights
    // (VCC/SDA far out, GND/SCL near) and parked lone pills over
    // neighbouring faces. Row offset + scale minimise the group's
    // total label/face overlap; pills stay glued to their pin x/y.
    const gap = Math.max(4, 0.11 * pxPerUnit);
    const stepPx = Math.max(7, 0.2 * pxPerUnit);
    interface Cand { job: PinJob; x: number; y: number; w: number; h: number; f: number }
    const candidate = (job: PinJob, idx: number, scale: number, step: number): Cand | null => {
      const { item } = job;
      const body = bodyOf.get(item.compId);
      if (!body) return null;
      const col = cols > 1 ? idx % cols : 0;
      const f = font * scale;
      const textW = job.textW * (f / job.baseFont);
      const w = vertical ? f * 1.25 + 2 : textW + 9;
      const h = vertical ? textW + 9 : f * 1.25 + 2;
      let x = item.anchorX; let y = item.anchorY;
      const out = step * stepPx;
      if (edge === "top") y = Math.min(body.rect.y0, item.anchorY) - gap - h / 2 - out;
      else if (edge === "bottom") y = Math.max(body.rect.y1, item.anchorY) + gap + h / 2 + out;
      else if (edge === "left") x = Math.min(body.rect.x0, item.anchorX) - gap - w / 2 - col * colW - out;
      else x = Math.max(body.rect.x1, item.anchorX) + gap + w / 2 + col * colW + out;
      // Minimal inward shift so an end pill is not clipped by the
      // bench edge (tick still points at the exact pin).
      if (horizontal) {
        x = Math.min(Math.max(x, w / 2 + 2), Math.max(w / 2 + 2, benchPx.w - w / 2 - 2));
      } else {
        y = Math.min(Math.max(y, h / 2 + 2), Math.max(h / 2 + 2, benchPx.h - h / 2 - 2));
      }
      return { job, x, y, w, h, f };
    };
    let bestRow: { cands: Cand[]; score: number } | null = null;
    // Shrink to clear neighbours, but never below ~7px effective
    // (lane17 floor): a 3px pin name is a missing pin name.
    for (const scale of [1, 0.85, 0.7, 0.55, 0.42, 0.34]) {
      for (let step = 0; step <= 28; step++) {
        const cands = sorted
          .map((job, idx) => candidate(job, idx, scale, step))
          .filter((c): c is Cand => c !== null);
        let score = step * 0.6 + (1 - scale) * 25;
        for (const c of cands) {
          const r = rectOf(c.x, c.y, c.w, c.h);
          score += (labelOverlap(r) * 3 + bodyOverlap(r) * 8) * 10
            + outOfBench(r) * 400;
        }
        // Pills in the same row must not overlap each other either
        // (bench-edge clamping can squeeze end pills together).
        for (let i = 0; i < cands.length; i++) {
          for (let j = i + 1; j < cands.length; j++) {
            const a = cands[i]; const b = cands[j];
            if (a && b) score += overlapArea(rectOf(a.x, a.y, a.w, a.h), rectOf(b.x, b.y, b.w, b.h)) * 10;
          }
        }
        if (!bestRow || score < bestRow.score) bestRow = { cands, score };
        if (score <= step * 0.6 + (1 - scale) * 25 + 0.5) break;
      }
      if (bestRow && bestRow.score <= 26) break;
    }
    for (const c of bestRow?.cands ?? []) {
      const { item } = c.job;
      const r = rectOf(c.x, c.y, c.w, c.h);
      // Optional zoom-only pins hide rather than garble or clip;
      // must-show pins stay (shrunk/stepped as far as needed).
      if (!c.job.mustShow && !clearInside(r)) continue;
      item.fontPx = c.f;
      item.vertical = vertical;
      item.w = c.w; item.h = c.h;
      item.x = c.x; item.y = c.y;
      placed.push(item);
      addPlacedRect(r);
    }
  }

  // ---- part names: plan position, searched into free space ----
  const nameItems: Item[] = [];
  for (const n of plan.names) {
    const comp = compOf.get(n.compId);
    if (!comp) continue;
    const selected = n.compId === props.selectedId;
    if (props.partLabelsMode !== "always" && !selected) continue;
    const board = BOARD_TYPES.has(comp.type);
    const fontPx = (board ? fonts.boardTitle : fonts.name) * (selected ? 1.12 : 1);
    const weight = board ? 800 : 750;
    const maxW = (board ? 4.4 : 3.1) * pxPerUnit;
    // Wrap by measured width, never by character count: a line the
    // browser wraps again grows taller than its rect and overlaps.
    const wrap = (linesIn: string[], font: number): string[] => {
      const out: string[] = [];
      for (const line of linesIn) {
        if (measureLabelText(line, font, weight) + 2 <= maxW) { out.push(line); continue; }
        let cur = "";
        for (const word of line.split(" ")) {
          const cand = cur ? `${cur} ${word}` : word;
          if (cur && measureLabelText(cand, font, weight) + 2 > maxW) {
            out.push(cur); cur = word;
          } else cur = cand;
        }
        if (cur) out.push(cur);
      }
      return out;
    };
    const lines = wrap(n.lines, fontPx);
    const textW = Math.max(...lines.map((l) => measureLabelText(l, fontPx, weight)));
    const w = textW + 2;
    const h = lines.length * fontPx * 1.15;
    const [x, y] = toScreen(n.x, n.z);
    const [ax, ay] = toScreen(n.anchorX, n.anchorZ);
    if (ax < -40 || ax > benchPx.w + 40 || ay < -40 || ay > benchPx.h + 40) continue;
    nameItems.push({
      key: `name-${n.compId}`, kind: "name", compId: n.compId,
      text: n.text, lines, fontPx, weight,
      power: false, board, selected,
      priority: selected ? 100 : board ? 60 : 50,
      anchorX: ax, anchorY: ay, x, y, w, h, color: "#102a5c", tickColor: "#102a5c",
    });
  }
  nameItems.sort((a, b) => b.priority - a.priority || a.key.localeCompare(b.key));
  for (const item of nameItems) {
    const body = bodyOf.get(item.compId);
    // Candidate offsets around the planned spot, nearest first,
    // with a penalty for drifting nearer another part than its own
    // (a name beside a neighbour reads as the neighbour's name).
    const gapTo = (r: Rect, b: Rect): number => Math.hypot(
      Math.max(b.x0 - r.x1, r.x0 - b.x1, 0),
      Math.max(b.y0 - r.y1, r.y0 - b.y1, 0),
    );
    const ownerPenalty = (r: Rect): number => {
      if (!body) return 0;
      const own = gapTo(r, body.rect);
      let other = Infinity;
      for (const b of bodies) {
        if (b.id === item.compId || b.type === "breadboard") continue;
        other = Math.min(other, gapTo(r, b.rect));
      }
      // A name nearer a neighbour than its own part reads as the
      // neighbour's name (boss Lesson-2: both LED names stacked
      // beside the red LED, green LED nameless below). Price that
      // drift hard; shrinking beside home beats fleeing.
      return Math.max(0, own - other) * 6 + own * 0.8;
    };
    // Hard near-home bound: the name box stays within ~1.1 bench
    // units of its own body (board titles a little more for pin
    // rows). The old 4.2-unit search radius let names flee across
    // the bench to dodge a wire/overlap.
    const maxOwnGap = (item.board ? 1.35 : 1.1) * pxPerUnit;
    let best: { x: number; y: number; w: number; h: number; font: number; score: number } | null = null;
    const baseW = item.w; const baseH = item.h; const baseFont = item.fontPx;
    for (const scale of [1, 0.88, 0.76, 0.64, 0.52, 0.42, 0.34]) {
      const w = baseW * scale; const h = baseH * scale;
      const tryAt = (x: number, y: number): boolean => {
        const r = rectOf(x, y, w, h);
        if (body && gapTo(r, body.rect) > maxOwnGap) return false;
        // The breadboard's own name may sit on its face edge; counting
        // its huge inflated body pushed the name off-bench/clipped.
        const except = body?.type === "breadboard" ? item.compId : undefined;
        const score = (labelOverlap(r) + bodyOverlap(r, except) * 8) * 10
          + outOfBench(r) * 400 + Math.hypot(x - item.x, y - item.y) * 0.8
          + ownerPenalty(r) + (1 - scale) * 60;
        if (!best || score < best.score) {
          best = { x, y, w, h, font: baseFont * scale, score };
        }
        return clearInside(r, body?.type === "breadboard" ? item.compId : undefined);
      };
      if (tryAt(item.x, item.y)) break;
      const stepPx = Math.max(4, 0.08 * pxPerUnit);
      const radius = 2.2 * pxPerUnit;
      const offsets: Array<[number, number, number]> = [];
      for (let dx = -radius; dx <= radius; dx += stepPx) {
        for (let dy = -radius; dy <= radius; dy += stepPx) {
          const d = Math.hypot(dx, dy);
          if (d > radius || d < stepPx * 0.5) continue;
          offsets.push([dx, dy, d]);
        }
      }
      offsets.sort((a, b) => a[2] - b[2]);
      let found = false;
      for (const [dx, dy] of offsets) {
        if (tryAt(item.x + dx, item.y + dy)) { found = true; break; }
      }
      if (found) break;
    }
    // Never drop a name: if every near-home slot was rejected, the
    // planned spot at the smallest scale still names its part.
    if (!best) {
      const s = 0.34;
      best = {
        x: item.x, y: item.y, w: baseW * s, h: baseH * s,
        font: baseFont * s, score: Infinity,
      };
    }
    const chosen = best as { x: number; y: number; w: number; h: number; font: number } | null;
    if (!chosen) continue;
    item.x = chosen.x; item.y = chosen.y;
    item.w = chosen.w; item.h = chosen.h; item.fontPx = chosen.font;
    placed.push(item);
    addPlacedRect(rectOf(item.x, item.y, item.w, item.h));
  }

  let collisions = 0;
  let clips = 0;
  let pinInsideBody = 0;
  for (let i = 0; i < placed.length; i++) {
    const a = placed[i];
    if (!a) continue;
    const ra = rectOf(a.x, a.y, a.w, a.h);
    if (outOfBench(ra) > 1) clips += 1;
    if (a.kind === "pin" && bodies.some((b) =>
      overlapArea(ra, b.rect) > 0.5)) pinInsideBody += 1;
    for (let j = i + 1; j < placed.length; j++) {
      const b = placed[j];
      if (b && overlapArea(ra, rectOf(b.x, b.y, b.w, b.h)) > 0.5) collisions += 1;
    }
  }
  const pinItems = placed.filter((i) => i.kind === "pin");
  return { placed, pinItems, collisions, clips, pinInsideBody, pxPerUnit, fonts };
}

export function BoardLabels(props: BoardLabelsProps) {
  const { project, benchPx } = props;
  const { placed, pinItems, collisions, clips, pinInsideBody, pxPerUnit, fonts } =
    placeBoardLabels(props);
  const compOf = new Map(project.components.map((c) => [c.id, c]));

  return (
    <div className="lab-board-labels" data-board-labels="true"
      data-label-collisions={collisions}
      data-label-clips={clips}
      data-pin-labels={pinItems.length}
      data-pin-inside-body={pinInsideBody}
      data-px-per-unit={pxPerUnit.toFixed(2)}
      data-name-px={fonts.name} data-board-title-px={fonts.boardTitle}
      data-pin-px={fonts.pin} data-power-px={fonts.power}
      style={{ left: 1, top: 1, width: benchPx.w, height: benchPx.h }}
      aria-hidden={false}>
      {/* Short tick from each pin name to its exact pin dot, with a
          small ring marking the pin — the name is outside the part,
          the tick says exactly which pin it belongs to. */}
      <svg className="lab-label-leaders" width={benchPx.w} height={benchPx.h}
        viewBox={`0 0 ${benchPx.w} ${benchPx.h}`} aria-hidden="true">
        {pinItems.map((i) => {
          const tx = Math.min(Math.max(i.anchorX, i.x - i.w / 2), i.x + i.w / 2);
          const ty = Math.min(Math.max(i.anchorY, i.y - i.h / 2), i.y + i.h / 2);
          return (
            <g key={`tick-${i.key}`} data-pin-tick={i.text} data-tick-comp={i.compId}>
              <line x1={i.anchorX} y1={i.anchorY} x2={tx} y2={ty}
                stroke={i.tickColor} strokeWidth={0.024 * pxPerUnit} opacity={0.8}
                strokeLinecap="round" />
              <circle cx={i.anchorX} cy={i.anchorY} r={0.062 * pxPerUnit} fill="none"
                stroke={i.tickColor} strokeWidth={0.024 * pxPerUnit} opacity={0.9} />
            </g>
          );
        })}
      </svg>
      {placed.map((i) => {
        const style: React.CSSProperties = {
          left: i.x, top: i.y, width: i.w, height: i.h,
          fontSize: i.fontPx, fontWeight: i.weight, color: i.color,
          lineHeight: i.kind === "pin" ? 1.25 : 1.15,
          letterSpacing: 0, boxSizing: "border-box",
          ...(i.kind === "pin" ? { ["--pill-bg" as string]: i.tickColor } as React.CSSProperties : {}),
        };
        if (i.kind === "name" && i.board) {
          const comp = compOf.get(i.compId);
          return (
            <button key={i.key} type="button" style={style} data-label-comp={i.compId}
              data-label-kind="name"
              className="lab-name-pill lab-board-title-pill"
              aria-label={`Read pins on ${comp ? compLabel(comp) : i.text}`}
              title={`${i.text} — tap to read pins, drag to move`}
              onPointerDown={(e) => props.onNamePointerDown?.(i.compId, e)}
              onClick={(e) => { e.stopPropagation(); props.onReadPins(i.compId); }}>
              {i.lines.map((line, li) => <span key={li} className="block">{line}</span>)}
            </button>
        );
        }
        return (
          <div key={i.key} style={style} aria-hidden="true" data-label-comp={i.compId}
            onPointerDown={i.kind === "name" ? (e) => props.onNamePointerDown?.(i.compId, e) : undefined}
            data-label-kind={i.kind}
            data-pin-name={i.kind === "pin" ? i.text : undefined}
            data-pin-id={i.kind === "pin" ? i.pinId : undefined}
            data-pin-comp={i.kind === "pin" ? i.compId : undefined}
            data-pin-edge={i.kind === "pin" ? i.edge : undefined}
            data-anchor-x={i.kind === "pin" ? i.anchorX.toFixed(1) : undefined}
            data-anchor-y={i.kind === "pin" ? i.anchorY.toFixed(1) : undefined}
            data-pill-x={i.kind === "pin" ? i.x.toFixed(1) : undefined}
            data-pill-y={i.kind === "pin" ? i.y.toFixed(1) : undefined}
            data-pin-vertical={i.kind === "pin" && i.vertical ? "true" : undefined}
            className={i.kind === "name" ? "lab-name-pill" : i.vertical ? "lab-pin-pill lab-pin-pill-vertical" : "lab-pin-pill"}>
            {i.lines.map((line, li) => <span key={li} className="block">{line}</span>)}
          </div>
        );
      })}
    </div>
  );
}
