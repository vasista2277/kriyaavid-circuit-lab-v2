// Fit framing — the whole circuit, never cropped.
// On load / example-load / explicit Fit, the union bounding box of every
// part body, wire curve, breadboard and pin/part label is framed fully
// inside the unobscured bench viewport with a small margin, at the largest
// fitting scale, centred. Pure maths so it is headless-testable at
// 1440×900, 1280×720 and 390px before it ever reaches a screen.

import { COMP_META, pinDefs, pinLocalRotated, type Project } from "./circuit";
import { planLabels, routeAllWiresFast, routeAndLabelCached } from "./layoutEngine";

export interface BBox { minX: number; maxX: number; minZ: number; maxZ: number }
export interface FitView { x: number; y: number; k: number }

/** Default breadboard-zone framing for an empty bench. */
export const EMPTY_BENCH_BBOX: BBox = { minX: -3.4, maxX: 3.4, minZ: -2.1, maxZ: 2.1 };

function grow(box: BBox, x: number, z: number): void {
  if (x < box.minX) box.minX = x;
  if (x > box.maxX) box.maxX = x;
  if (z < box.minZ) box.minZ = z;
  if (z > box.maxZ) box.maxZ = z;
}

/** Union bbox of parts + wires + labels, in bench units.
 *  Uses the ACTUAL settled geometry (routeAndLabel, geometry-cached):
 *  every part body, routed wire point, pin-label box and part-name
 *  label box. The old approximation centred name labels on their part,
 *  so a label the placer had moved sideways (the 2026-12-20
 *  "Left Motor" clip) fell outside the fitted frame and was cut off
 *  at the bench edge despite a "collision-free" plan. */
export function circuitBBox(project: Project): BBox {
  if (project.components.length === 0) return { ...EMPTY_BENCH_BBOX };
  const box: BBox = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const c of project.components) {
    const m = COMP_META[c.type];
    const rot90 = ((c.props.rotation ?? 0) % 180 + 180) % 180 === 90;
    const hw = (rot90 ? m.d : m.w) / 2;
    const hd = (rot90 ? m.w : m.d) / 2;
    // Body + problem badge (r 0.23 on the corner, ±0.42 on tiny
    // parts) + face text just outside the body. Padding is the
    // REAL reach (0.18), not a blanket 0.3–0.95: the old padding
    // inflated every fit until circuits framed tiny (boss Fire
    // video, 34%). Sensor/module live badge sits top-left of the
    // body, ~0.55 wide — cover that side only.
    const badgeReach = (m.kind === "sensor" || m.kind === "module") ? 0.55 : 0.18;
    grow(box, c.x - Math.max(hw, 0.42) - badgeReach, c.z - Math.max(hd, 0.42) - 0.18);
    grow(box, c.x + Math.max(hw, 0.42) + 0.18, c.z + Math.max(hd, 0.42) + 0.18);
    // Servo horn sweep + LED glow reach past the body.
    if (c.type === "servo" || c.type === "servo_mg996r" || c.type === "servo_fs90r") {
      grow(box, c.x - 1.35, c.z - 1.7);
      grow(box, c.x + 1.35, c.z + 0.6);
    }
    if (c.type === "led" || c.type === "rgb_led") {
      grow(box, c.x - 1.05, c.z - 1.2);
      grow(box, c.x + 1.05, c.z + 0.85);
    }
    if (c.type === "buzzer" || c.type === "speaker"
      || c.type === "potentiometer" || c.type === "ultrasonic_hcsr04") {
      grow(box, c.x - 0.75, c.z - 0.95);
      grow(box, c.x + 0.75, c.z + 0.6);
    }
    // Every pin dot itself is part of the whole picture (live-tab
    // error 2026-12-24: "See whole" cut breadboard rows f-j + minus
    // rail). Frame all pin positions, plus the breadboard side
    // letters / rail marks printed outside the body.
    for (const pin of pinDefs(c.type)) {
      const [lx, lz] = pinLocalRotated(c, pin);
      grow(box, c.x + lx - 0.12, c.z + lz - 0.12);
      grow(box, c.x + lx + 0.12, c.z + lz + 0.12);
    }
    if (c.type === "breadboard") {
      const rot90 = ((c.props.rotation ?? 0) % 180 + 180) % 180 === 90;
      const ex = rot90 ? 1.4 : 3.15;
      const ez = rot90 ? 3.15 : 1.4;
      grow(box, c.x - ex, c.z - ez);
      grow(box, c.x + ex, c.z + ez);
    }
  }
  // Never route synchronously for a fit (boss: load stuck seconds):
  // settled geometry when cached, else fast routes + labels + pad.
  // The async settle swaps lanes in afterwards, inside this frame.
  const settled = routeAndLabelCached(project, { pxPerUnit: 55 });
  const routes = settled?.routes ?? routeAllWiresFast(project);
  const plan = settled?.plan ?? planLabels(project, routes, { pxPerUnit: 55 });
  for (const r of routes.values()) {
    for (const [x, z] of r.points) grow(box, x, z);
  }
  // Label boxes the calm overview actually shows: part names and
  // connected/power pin names. The plan also staggers EVERY board
  // pin (zoom-reveal set) far above the board — framing those made
  // the fit tiny while they are not even on screen. Name boxes are
  // clipped to their owner's halo + 0.4 so a name the placer slid
  // sideways cannot stretch the frame either.
  const POWER = /^(VCC|VDD|VS|5V|\+5V|3V3|3\.3V|3Vo|1V8|GND|GND2|S-GND|LED-GND|VIN|VBUS|\+|-)$/i;
  const compOf = new Map(project.components.map((c) => [c.id, c]));
  // Rendered pin pills sit OUTSIDE the body and dense headers turn
  // vertical, reaching ~0.9–1.45 units past the edge — deeper than
  // the plan's staggered box. Reserve that depth in the fit or the
  // end pill clips at the bench edge (boss 2026-12-21, 25 browser:
  // labels clip). Sparse pins stay horizontal (~0.4 deep).
  const edgeCount = new Map<string, number>();
  for (const l of plan.pins) {
    if (!l.connected && !POWER.test(l.pin)) continue;
    const c = compOf.get(l.compId);
    if (!c) continue;
    const dx = l.pinX - c.x; const dz = l.pinZ - c.z;
    const edge = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? "L" : "R") : (dz < 0 ? "T" : "B");
    edgeCount.set(`${l.compId}:${edge}`, (edgeCount.get(`${l.compId}:${edge}`) ?? 0) + 1);
  }
  for (const l of plan.pins) {
    if (!l.connected && !POWER.test(l.pin)) continue;
    const c = compOf.get(l.compId);
    grow(box, l.box.minX - 0.06, l.box.minZ - 0.06);
    grow(box, l.box.maxX + 0.06, l.box.maxZ + 0.06);
    if (!c) continue;
    const dx = l.pinX - c.x; const dz = l.pinZ - c.z;
    const horiz = Math.abs(dx) <= Math.abs(dz);
    const edge = horiz ? (dz < 0 ? "T" : "B") : (dx < 0 ? "L" : "R");
    const dense = (edgeCount.get(`${l.compId}:${edge}`) ?? 0) >= 4;
    const depth = dense ? Math.min(1.45, 0.45 + l.text.length * 0.13) : 0.45;
    const m = COMP_META[c.type];
    const rot90 = ((c.props.rotation ?? 0) % 180 + 180) % 180 === 90;
    const hw = (rot90 ? m.d : m.w) / 2;
    const hd = (rot90 ? m.w : m.d) / 2;
    if (edge === "T") grow(box, l.pinX, Math.min(c.z - hd, l.pinZ) - depth);
    else if (edge === "B") grow(box, l.pinX, Math.max(c.z + hd, l.pinZ) + depth);
    else if (edge === "L") grow(box, Math.min(c.x - hw, l.pinX) - depth, l.pinZ);
    else grow(box, Math.max(c.x + hw, l.pinX) + depth, l.pinZ);
  }
  for (const l of plan.names) {
    // Whole-fit law (boss Crane screenshot): a part NAME is part of
    // the circuit picture — frame its full box, never clip it to the
    // owner's halo. Halo-clipping cut "Magnet LED" at the bench edge
    // while the fit claimed 91% whole. A name the placer slid
    // sideways shrinks the fit a little; a cut name is worse.
    if (!compOf.has(l.compId)) continue;
    grow(box, l.box.minX - 0.06, l.box.minZ - 0.06);
    grow(box, l.box.maxX + 0.06, l.box.maxZ + 0.06);
  }
  // Small breathing pad so nothing sits flush on the bench edge.
  const pad = settled ? 0.08 : 0.4;
  box.minX -= pad; box.maxX += pad; box.minZ -= pad; box.maxZ += pad;
  return box;
}

/**
 * Largest fitting scale + centred offset for a bbox inside the bench
 * viewBox (width vbW, height vbH bench units), leaving `marginFrac` of the
 * viewport empty on each side (~4% desktop, ~3% at 390px). Fit always
 * wins over label size: there is no minimum-scale floor that could crop.
 * The only cap is an upper bound so one tiny part does not become a giant
 * shape filling the bench.
 */
export interface FitOptions { floorK?: number; ceilK?: number }
export function fitViewForBBox(box: BBox, vbW: number, vbH: number, marginFrac: number, opts: FitOptions = {}): FitView {
  const bw = Math.max(0.5, box.maxX - box.minX);
  const bh = Math.max(0.5, box.maxZ - box.minZ);
  const usable = Math.max(0.5, 1 - 2 * marginFrac);
  // Deep-fix fit law (2026-12-20): default = whole circuit inside
  // the bench, automatic scale never above 100%, big circuits fit
  // smaller and say so. Manual zoom may pass 100% truthfully.
  const floorK = opts.floorK ?? 0;
  const ceilK = opts.ceilK ?? 1;
  const k = Math.max(floorK, Math.min((vbW * usable) / bw, (vbH * usable) / bh, ceilK));
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  return { x: -k * cx, y: -k * cz, k };
}

export function fitView(project: Project, vbW: number, vbH: number, marginFrac: number, opts: FitOptions = {}): FitView {
  // Empty bench opens at a sensible, truthful 100% (centred) at every
  // width — never an arbitrary 139%/149% from fitting an empty box.
  if (project.components.length === 0) return { x: 0, y: 0, k: 1 };
  return fitViewForBBox(circuitBBox(project), vbW, vbH, marginFrac, opts);
}

/** Clamp a manual pan/zoom view so the circuit can never be lost
 *  off-edge: at least `keep` viewBox units of the circuit bbox must
 *  stay inside the viewport on each axis. Zooming in on one part is
 *  still allowed; panning the whole circuit away is not. */
export function clampViewToBBox(
  view: FitView, box: BBox, vbW: number, vbH: number, keep = 0.9,
): FitView {
  const left = view.x + view.k * box.minX;
  const right = view.x + view.k * box.maxX;
  const top = view.y + view.k * box.minZ;
  const bottom = view.y + view.k * box.maxZ;
  let { x, y } = view;
  if (right < -vbW / 2 + keep) x += (-vbW / 2 + keep) - right;
  if (left > vbW / 2 - keep) x -= left - (vbW / 2 - keep);
  if (bottom < -vbH / 2 + keep) y += (-vbH / 2 + keep) - bottom;
  if (top > vbH / 2 - keep) y -= top - (vbH / 2 - keep);
  return { x, y, k: view.k };
}

/** Screen-space check used by verification: does the framed bbox sit fully
 *  inside the viewport (with the margin) at this bench pixel size? */
export function framedInside(
  box: BBox, view: FitView, vbW: number, vbH: number, marginFrac: number,
): boolean {
  const eps = 1e-6;
  const left = view.x + view.k * box.minX;
  const right = view.x + view.k * box.maxX;
  const top = view.y + view.k * box.minZ;
  const bottom = view.y + view.k * box.maxZ;
  return (
    left >= -vbW / 2 + vbW * marginFrac - eps &&
    right <= vbW / 2 - vbW * marginFrac + eps &&
    top >= -vbH / 2 + vbH * marginFrac - eps &&
    bottom <= vbH / 2 - vbH * marginFrac + eps
  );
}

/** Pan-only reframing: keep the student's zoom exactly, shift the
 *  view the minimum amount so the whole bbox is inside again.
 *  Returns null when the bbox cannot fit at this zoom (caller fits). */
export function panToFrame(
  view: FitView, box: BBox, vbW: number, vbH: number, marginFrac = 0.02,
): FitView | null {
  const bw = (box.maxX - box.minX) * view.k;
  const bh = (box.maxZ - box.minZ) * view.k;
  if (bw > vbW * (1 - 2 * marginFrac) || bh > vbH * (1 - 2 * marginFrac)) return null;
  let { x, y } = view;
  const left = x + view.k * box.minX;
  const right = x + view.k * box.maxX;
  const top = y + view.k * box.minZ;
  const bottom = y + view.k * box.maxZ;
  if (left < -vbW / 2 + vbW * marginFrac) x += (-vbW / 2 + vbW * marginFrac) - left;
  else if (right > vbW / 2 - vbW * marginFrac) x -= right - (vbW / 2 - vbW * marginFrac);
  if (top < -vbH / 2 + vbH * marginFrac) y += (-vbH / 2 + vbH * marginFrac) - top;
  else if (bottom > vbH / 2 - vbH * marginFrac) y -= bottom - (vbH / 2 - vbH * marginFrac);
  return { x, y, k: view.k };
}
