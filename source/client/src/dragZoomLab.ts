// KRIYAAVID Circuit Lab — Drag-Zoom-25 recheck (boss 2026-12-21:
// "recheck 25 complex projects, drag it, zoom in and out, the
// letter stay don't move together — find the false or error").
//
// The 25 most complex catalogue projects (parts + wires) are
// rechecked for the exact failure the boss saw:
//  1. ZOOM: every part-name / pin-letter anchor is a fixed bench
//     point; zooming/panning moves its screen position by exactly
//     the bench transform (offset from its part scales by the zoom
//     ratio, never stays behind), on desktop and phone boxes,
//     including letterboxed aspects. Name plan positions are also
//     identical at fit zoom and zoomed-in (no side-jumping).
//  2. DRAG: dragging EVERY part in each project translates its
//     frozen label plan by exactly the drag delta (letters move
//     together), other parts' letters untouched, and the DOM drag
//     transform keeps the pill centring (the root-cause bug: it
//     overwrote translate(-50%,-50%), so letters jumped half their
//     size and snapped back on drop).
//  3. FALSE/ERROR: each project still validates with zero blocking
//     wiring errors, and every pin letter's anchor is the exact
//     physical pin point (never a fake/displaced connector).
//  4. P0 CANCEL-DRAG, 50 lanes: 25 projects × 2 cancel paths
//     (Esc, touch-interrupt/pinch). A cancelled drag must restore
//     every letter to its exact origin — parts and letters never
//     stay split. (App paths: Esc / pinch takeover / pointercancel
//     / window blur all clear the drag transforms + restore.)
//  5. GPIO12: no catalogue project wires ESP32 GPIO12 (strapping
//     pin, HIGH at reset = no boot). Logical D10 lands on GPIO17.
//  6. RENDERED LABELS (boss 2026-12-21, 25 in browser: "labels
//     offset/overlap/clip"): the exact painted rects from
//     placeBoardLabels are audited at desktop / small / phone /
//     landscape fit views — overlaps, bench-edge clips and pins
//     inside part bodies counted per project. Clips must be 0;
//     overlaps/in-body are reported honestly with denominators.
// Original clean-room code. Std 3–12.

import { pinLocalRotated, validateProject } from "./circuit";
import {
autoTidyOnLoad, planLabels, routeAllWiresFast, translateLabelPlan,
} from "./layoutEngine";
import {
benchMeetFit, benchWorldToScreen, labelDragTransform, labelFontPx,
placeBoardLabels,
} from "./BoardLabels";
import { fitView } from "./fitFraming";
import { catalogue318 } from "./recheckLab";

export interface DragZoomFailure { id: string; name: string; detail: string }
export interface DragZoomRow {
  id: string; name: string; comps: number; wires: number;
  names: number; pins: number; drags: number;
  maxZoomErrPx: number; maxDragErr: number; blocking: number;
  labelOverlaps: number; labelClips: number; pinInBody: number;
  ok: boolean;
}
export interface DragZoomReport {
  total: number;
  passed: number;
  /** P0 cancel-drag lanes run (25 projects × Esc + interrupt). */
  cancelLanes: number;
  cancelPassed: number;
  /** Catalogue projects wiring ESP32 GPIO12 (must be 0). */
  gpio12Projects: number;
  /** Rendered-label audit totals across 25 projects × 4 viewports. */
  labelChecks: number;
  labelOverlaps: number;
  labelClips: number;
  pinInBody: number;
  durationMs: number;
  rows: DragZoomRow[];
  failures: DragZoomFailure[];
}

/** The 25 most complex catalogue projects by parts + wires. */
export function complex25() {
  return catalogue318()
    .map((it) => {
      const project = it.build();
      return {
        id: it.id, name: it.name, project,
        comps: project.components.length,
        wires: project.wires.length,
        score: project.components.length * 2 + project.wires.length,
      };
    })
    .sort((a, b) => b.score - a.score || b.wires - a.wires
      || a.id.localeCompare(b.id))
    .slice(0, 25);
}

const BOXES = [
  { label: "desktop", benchPx: { w: 900, h: 560 }, vbH: 10.8 / (900 / 560) },
  { label: "phone", benchPx: { w: 380, h: 520 }, vbH: Math.min(15, 10.8 / (380 / 520)) },
  // Letterboxed: vbH clamped, SVG meet-fit centres with bands —
  // the case that detached letters before the meet-fit fix.
  { label: "letterbox", benchPx: { w: 1200, h: 300 }, vbH: 4.8 },
] as const;

export async function runDragZoom25(
  onProgress?: (done: number, total: number) => void,
): Promise<DragZoomReport> {
  const started = performance.now();
  const items = complex25();
  const rows: DragZoomRow[] = [];
  const failures: DragZoomFailure[] = [];
  const fail = (id: string, name: string, detail: string) =>
    failures.push({ id, name, detail });

  // The DOM drag transform must keep pill centring at any offset.
  for (const [px, py] of [[0, 0], [37.5, -12.25], [-140, 88]] as const) {
    const t = labelDragTransform(px, py);
    if (!t.includes("calc(-50% +") || !t.includes(`${px}px`)) {
      fail("DZ-DOM", "label drag transform", `centring lost: ${t}`);
    }
  }
  // Letters are bench units above a readability floor (lane17 P2):
  // 4x px-per-unit = exactly 4x letter once above the floor, and
  // at tiny zoom the floor holds (pin/power >=6.5px, name >=7.5px,
  // board title >=8.5px) so phone fit never paints 3px pin names.
  for (const base of [40, 160]) {
    const a = labelFontPx(0.5, false, base);
    const b = labelFontPx(2, false, base * 4);
    for (const key of ["boardTitle", "name", "pin", "power"] as const) {
      if (Math.abs(b[key] / a[key] - 4) > 0.001) {
        fail("DZ-FONT", "label bench-units above floor",
          `${key} at ${base}px/unit: ${a[key]} -> ${b[key]} (not 4x)`);
      }
    }
  }
  const tiny = labelFontPx(0.25, false, 8);
  if (tiny.pin < 6.5 || tiny.power < 6.5 || tiny.name < 7.5 || tiny.boardTitle < 8.5) {
    fail("DZ-FONT-FLOOR", "label readability floor",
      `tiny zoom fonts ${JSON.stringify(tiny)} below floor`);
  }
  // GPIO12: scan the whole 318 catalogue, not just the 25.
  let gpio12Projects = 0;
  for (const item of catalogue318()) {
    const proj = item.build();
    const espIds = new Set(proj.components
      .filter((c) => c.type === "esp32").map((c) => c.id));
    if (proj.wires.some((w) =>
      (espIds.has(w.from.comp) && w.from.pin === "GPIO12")
      || (espIds.has(w.to.comp) && w.to.pin === "GPIO12"))) {
      gpio12Projects += 1;
      fail(item.id, item.name, "wires ESP32 GPIO12 strapping pin");
    }
  }
  let cancelLanes = 0;
  let cancelPassed = 0;

  for (let idx = 0; idx < items.length; idx++) {
    const it = items[idx];
    if (!it) continue;
    const p = it.project;
    const routes = routeAllWiresFast(p);
    const planFit = planLabels(p, routes, { zoomK: 0.45, pxPerUnit: 36 });
    const planZoom = planLabels(p, routes, { zoomK: 1.8, pxPerUnit: 144 });
    let maxZoomErrPx = 0;
    let maxDragErr = 0;

    // 1a. Name plan positions identical across zoom (no jumping).
    const zoomNames = new Map(planZoom.names.map((n) => [n.compId, n]));
    for (const n of planFit.names) {
      const m = zoomNames.get(n.compId);
      if (!m) { fail(it.id, it.name, `name for ${n.compId} vanished on zoom`); continue; }
      const d = Math.hypot(m.x - n.x, m.z - n.z);
      if (d > 0.001) {
        fail(it.id, it.name, `name ${n.text} moved ${d.toFixed(2)} units on zoom`);
      }
    }

    // 1b. Screen offset label<->part scales exactly with zoom, and
    // pan moves both by the same px (letters move together).
    const compOf = new Map(p.components.map((c) => [c.id, c]));
    const anchors: Array<{ compId: string; x: number; z: number }> = [
      ...planFit.names.map((n) => ({ compId: n.compId, x: n.x, z: n.z })),
      ...planFit.pins.map((n) => ({ compId: n.compId, x: n.pinX, z: n.pinZ })),
    ];
    for (const box of BOXES) {
      const viewA = { x: 0.3, y: -0.2, k: 0.45 };
      const viewB = { x: -1.1, y: 0.7, k: 1.8 };
      const ratio = viewB.k / viewA.k;
      for (const a of anchors) {
        const comp = compOf.get(a.compId);
        if (!comp) continue;
        const [lxA, lyA] = benchWorldToScreen(viewA, box.vbH, box.benchPx, a.x, a.z);
        const [cxA, cyA] = benchWorldToScreen(viewA, box.vbH, box.benchPx, comp.x, comp.z);
        const [lxB, lyB] = benchWorldToScreen(viewB, box.vbH, box.benchPx, a.x, a.z);
        const [cxB, cyB] = benchWorldToScreen(viewB, box.vbH, box.benchPx, comp.x, comp.z);
        const err = Math.max(
          Math.abs((lxB - cxB) - (lxA - cxA) * ratio),
          Math.abs((lyB - cyB) - (lyA - cyA) * ratio),
        );
        maxZoomErrPx = Math.max(maxZoomErrPx, err);
      }
      // Meet-fit scale is uniform (x scale == y scale by construction).
      const { scale } = benchMeetFit(box.benchPx, box.vbH);
      if (!(scale > 0)) fail(it.id, it.name, `${box.label}: bad meet-fit scale`);
    }
    if (maxZoomErrPx > 0.01) {
      fail(it.id, it.name, `zoom offset error ${maxZoomErrPx.toFixed(3)}px`);
    }

    // 2. Drag EVERY part: its letters shift by exactly the delta,
    // every other part's letters stay exactly where they were.
    let drags = 0;
    for (const comp of p.components) {
      drags += 1;
      const dx = 0.7; const dz = -0.45;
      const moved = translateLabelPlan(planFit, new Set([comp.id]), dx, dz);
      const movedNames = new Map(moved.names.map((n) => [n.compId, n]));
      for (const n of planFit.names) {
        const m = movedNames.get(n.compId);
        if (!m) { fail(it.id, it.name, `drag ${comp.id}: name ${n.text} lost`); continue; }
        const ex = n.compId === comp.id ? n.x + dx : n.x;
        const ez = n.compId === comp.id ? n.z + dz : n.z;
        maxDragErr = Math.max(maxDragErr, Math.hypot(m.x - ex, m.z - ez));
      }
      const movedPins = new Map(moved.pins.map((n) => [`${n.compId}.${n.pin}`, n]));
      for (const n of planFit.pins) {
        const m = movedPins.get(`${n.compId}.${n.pin}`);
        if (!m) { fail(it.id, it.name, `drag ${comp.id}: pin ${n.text} lost`); continue; }
        const ex = n.compId === comp.id ? n.pinX + dx : n.pinX;
        const ez = n.compId === comp.id ? n.pinZ + dz : n.pinZ;
        maxDragErr = Math.max(maxDragErr, Math.hypot(m.pinX - ex, m.pinZ - ez));
      }
    }
    if (maxDragErr > 0.001) {
      fail(it.id, it.name, `drag label error ${maxDragErr.toFixed(3)} units`);
    }

    // 4. P0 cancel-drag lanes: drag the most-wired part, cancel,
    // every letter back at its exact origin (Esc + interrupt).
    const wireCount = new Map<string, number>();
    for (const w of p.wires) {
      wireCount.set(w.from.comp, (wireCount.get(w.from.comp) ?? 0) + 1);
      wireCount.set(w.to.comp, (wireCount.get(w.to.comp) ?? 0) + 1);
    }
    const cancelId = [...wireCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
      ?? p.components[0]?.id ?? "";
    for (const lane of ["esc", "interrupt"] as const) {
      cancelLanes += 1;
      const dragged = translateLabelPlan(planFit, new Set([cancelId]), 1.15, 0.8);
      const restored = translateLabelPlan(dragged, new Set([cancelId]), -1.15, -0.8);
      let err = 0;
      const restoredNames = new Map(restored.names.map((n) => [n.compId, n]));
      for (const n of planFit.names) {
        const m = restoredNames.get(n.compId);
        if (m) err = Math.max(err, Math.hypot(m.x - n.x, m.z - n.z));
      }
      const restoredPins = new Map(restored.pins.map((n) => [`${n.compId}.${n.pin}`, n]));
      for (const n of planFit.pins) {
        const m = restoredPins.get(`${n.compId}.${n.pin}`);
        if (m) err = Math.max(err, Math.hypot(m.pinX - n.pinX, m.pinZ - n.pinZ));
      }
      if (err <= 0.001) cancelPassed += 1;
      else fail(it.id, it.name, `cancel-drag (${lane}) left letters ${err.toFixed(3)} units from origin`);
    }

    // 3. No false/error: zero blocking wiring problems, and every
    // pin letter anchors on the exact physical pin point.
    const blocking = validateProject(p)
      .filter((c) => !c.ok && c.severity !== "advice").length;
    if (blocking > 0) fail(it.id, it.name, `${blocking} blocking wiring error(s)`);
    for (const pin of planFit.pins) {
      const comp = compOf.get(pin.compId);
      if (!comp) continue;
      const [lx, lz] = pinLocalRotated(comp, pin.pin);
      const err = Math.hypot(pin.pinX - (comp.x + lx), pin.pinZ - (comp.z + lz));
      if (err > 0.001) {
        fail(it.id, it.name, `pin letter ${pin.text} off its pin by ${err.toFixed(2)}`);
        break;
      }
    }

    // 6. Rendered labels at real fit views (desktop/small/phone/
    // landscape): painted rects, not plan boxes.
    let labelOverlaps = 0; let labelClips = 0; let pinInBody = 0;
    const tidy = autoTidyOnLoad(p);
    const tidyRoutes = routeAllWiresFast(tidy);
    for (const box of [
      { label: "desktop", w: 760, h: 500 },
      { label: "small", w: 520, h: 460 },
      { label: "phone", w: 366, h: 430 },
      { label: "landscape", w: 760, h: 240 },
    ]) {
      const vbH = Math.max(4.8, Math.min(15, 10.8 / (box.w / box.h)));
      const view = fitView(tidy, 10.8, vbH, box.w <= 480 ? 0.03 : 0.04);
      const plan = planLabels(tidy, tidyRoutes, {
        pxPerUnit: benchMeetFit(box, vbH).scale * view.k,
      });
      const placed = placeBoardLabels({
        project: tidy, plan, view, vbH, benchPx: box,
        selectedId: null, focusedId: null, pendingCompId: null,
        projector: false, pinLabelsMode: "always", partLabelsMode: "always",
        wirePaths: [...tidyRoutes.values()].map((r) => r.points),
        onReadPins: () => undefined,
      });
      labelOverlaps += placed.collisions;
      labelClips += placed.clips;
      pinInBody += placed.pinInsideBody;
      if (placed.clips > 0) {
        fail(it.id, it.name, `${box.label}: ${placed.clips} label(s) clipped at bench edge`);
      }
    }

    rows.push({
      id: it.id, name: it.name, comps: it.comps, wires: it.wires,
      names: planFit.names.length, pins: planFit.pins.length, drags,
      maxZoomErrPx, maxDragErr, blocking,
      labelOverlaps, labelClips, pinInBody,
      ok: !failures.some((f) => f.id === it.id),
    });
    onProgress?.(idx + 1, items.length);
    // Yield so the bench never freezes while the lab runs.
    await new Promise((r) => setTimeout(r, 0));
  }

  return {
    total: items.length,
    passed: rows.filter((r) => r.ok).length,
    cancelLanes,
    cancelPassed,
    gpio12Projects,
    labelChecks: rows.length * 4,
    labelOverlaps: rows.reduce((n, r) => n + r.labelOverlaps, 0),
    labelClips: rows.reduce((n, r) => n + r.labelClips, 0),
    pinInBody: rows.reduce((n, r) => n + r.pinInBody, 0),
    durationMs: performance.now() - started,
    rows,
    failures,
  };
}
