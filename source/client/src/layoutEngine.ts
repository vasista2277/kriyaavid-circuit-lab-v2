// Separate-freely layout, label and wire-routing engine.
// Original clean-room code for KRIYAAVID Circuit Lab (Std 3–12).
//
// One promise: parts never sit "one on one". Every placed part owns a
// clearance halo; loading a crowded circuit spreads it before first
// paint without touching the netlist, dragging a part onto another
// slides the dropped part to free space, and Spread / Tidy separate
// everything on demand. Pin labels are staggered with leader lines,
// part names sit in free space, and wires route orthogonally in
// separate lanes behind the parts with visible endpoints.

import {
BOARD_TYPES, COMP_META, compLabel, displayPinName, pinDefs, pinEdge, pinLocalRotated,
type Comp, type CompType, type Project, type Wire, type WireEnd,
} from "./circuit";

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }
export type Pt = [number, number];

/** Halo padding (bench units) around a part body. Vertical padding is
 *  larger: it reserves the name-label strip so labels get free space. */
export function haloPad(c: Comp): { x: number; z: number; top: number; bottom: number } {
  // Asymmetric: the bottom pad reserves the name-label strip and the
  // staggered pin labels below the part; boards label both edges.
  if (BOARD_TYPES.has(c.type)) return { x: 0.4, z: 0.85, top: 0.85, bottom: 0.85 };
  if (c.type === "breadboard") return { x: 0.4, z: 0.7, top: 0.45, bottom: 0.7 };
  return { x: 0.33, z: 0.95, top: 0.62, bottom: 0.95 };
}

export function partDims(c: Comp): { w: number; d: number } {
  const m = COMP_META[c.type];
  const rot90 = (((c.props.rotation ?? 0) % 180) + 180) % 180 === 90;
  return rot90 ? { w: m.d, d: m.w } : { w: m.w, d: m.d };
}

export function partBox(c: Comp, pad = 0): Box {
  const { w, d } = partDims(c);
  return {
    minX: c.x - w / 2 - pad, maxX: c.x + w / 2 + pad,
    minZ: c.z - d / 2 - pad, maxZ: c.z + d / 2 + pad,
  };
}

export function haloBox(c: Comp): Box {
  const { w, d } = partDims(c);
  const p = haloPad(c);
  return {
    minX: c.x - w / 2 - p.x, maxX: c.x + w / 2 + p.x,
    minZ: c.z - d / 2 - p.top, maxZ: c.z + d / 2 + p.bottom,
  };
}

export function boxesOverlap(a: Box, b: Box): boolean {
  return a.minX < b.maxX - 1e-9 && b.minX < a.maxX - 1e-9
    && a.minZ < b.maxZ - 1e-9 && b.minZ < a.maxZ - 1e-9;
}

function overlapArea(a: Box, b: Box): number {
  const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  return ox > 0 && oz > 0 ? ox * oz : 0;
}

/** Small through-hole parts may sit plugged into the breadboard body.
 *  Nothing else is exempt — sensors, drivers and motors never are. */
const PLUGGED_TYPES = new Set<CompType>([
  "led", "rgb_led", "resistor", "pushbutton", "capacitor",
  "capacitor_ceramic_104", "capacitor_electrolytic_100uf",
  "diode_1n4007", "transistor_2n2222", "transistor_bc547",
  "mosfet_2n7000", "seven_segment", "ldr",
  "timer_ne555", "shift_register_74hc595", "optocoupler_pc817",
  "tilt_switch", "reed_switch", "inductor_10uh",
  "fuse_glass", "potentiometer", "trimmer_potentiometer",
]);

export function pluggedExempt(a: Comp, b: Comp): boolean {
  const bb = a.type === "breadboard" ? a : b.type === "breadboard" ? b : null;
  if (!bb) return false;
  const other = bb === a ? b : a;
  if (!PLUGGED_TYPES.has(other.type)) return false;
  const box = partBox(bb);
  return other.x >= box.minX && other.x <= box.maxX
    && other.z >= box.minZ && other.z <= box.maxZ;
}

export interface OverlapPair { a: string; b: string; aLabel: string; bLabel: string }

export function overlapPairs(project: Project): OverlapPair[] {
  const out: OverlapPair[] = [];
  const comps = project.components;
  for (let i = 0; i < comps.length; i++) {
    for (let j = i + 1; j < comps.length; j++) {
      const a = comps[i]; const b = comps[j];
      if (!a || !b || pluggedExempt(a, b)) continue;
      if (boxesOverlap(haloBox(a), haloBox(b))) {
        out.push({ a: a.id, b: b.id, aLabel: compLabel(a), bLabel: compLabel(b) });
      }
    }
  }
  return out;
}

/** Electrical identity: components (not positions) + wires. Layout
 *  changes must leave this byte-identical. */
export function netlistHash(project: Project): string {
  const comps = project.components
    .map((c) => `${c.id}|${c.type}|${JSON.stringify(c.props)}`)
    .sort().join(";");
  const wires = project.wires
    .map((w) => `${w.id}|${w.from.comp}.${w.from.pin}>${w.to.comp}.${w.to.pin}|${w.color}`)
    .sort().join(";");
  const s = `${comps}#${wires}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function cloneProject(p: Project): Project {
  return {
    ...p,
    components: p.components.map((c) => ({ ...c, props: { ...c.props } })),
    wires: p.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } })),
    explanation: [...p.explanation],
  };
}

function anchorWeight(c: Comp): number {
  if (BOARD_TYPES.has(c.type)) return 60;
  if (c.type === "breadboard") return 8;
  return 1;
}

/**
 * Spread: keep the author's rough layout and relative order, push
 * overlapping halos apart along the smaller penetration axis until
 * every pair is separate. Deterministic — same input, same output.
 * Falls back to the zone Tidy if the solver cannot converge.
 */
export function spreadProject(project: Project): Project {
  const next = cloneProject(project);
  const comps = next.components;
  for (let iter = 0; iter < 500; iter++) {
    let moved = false;
    for (let i = 0; i < comps.length; i++) {
      for (let j = i + 1; j < comps.length; j++) {
        const a = comps[i]; const b = comps[j];
        if (!a || !b || pluggedExempt(a, b)) continue;
        const ha = haloBox(a); const hb = haloBox(b);
        const ox = Math.min(ha.maxX, hb.maxX) - Math.max(ha.minX, hb.minX);
        const oz = Math.min(ha.maxZ, hb.maxZ) - Math.max(ha.minZ, hb.minZ);
        if (ox <= 0 || oz <= 0) continue;
        moved = true;
        const wa = anchorWeight(a); const wb = anchorWeight(b);
        const shareA = wb / (wa + wb);
        const shareB = wa / (wa + wb);
        if (ox <= oz) {
          const dir = b.x >= a.x ? 1 : -1;
          a.x -= dir * (ox + 0.012) * shareA;
          b.x += dir * (ox + 0.012) * shareB;
        } else {
          const dir = b.z >= a.z ? 1 : -1;
          a.z -= dir * (oz + 0.012) * shareA;
          b.z += dir * (oz + 0.012) * shareB;
        }
      }
    }
    if (!moved) return next;
  }
  return overlapPairs(next).length === 0 ? next : tidyProject(project);
}

const DRIVER_TYPES = new Set<CompType>([
  "motor_driver", "motor_driver_l298n", "motor_driver_tb6612",
  "motor_driver_a4988", "pca9685_servo_driver", "relay", "relay_2channel",
  "relay_4channel", "mosfet_module_irf520",
]);

export type Zone = "board" | "breadboard" | "sensor" | "display" | "input"
  | "module" | "driver" | "actuator" | "passive" | "power";

export function zoneOf(c: Comp): Zone {
  if (BOARD_TYPES.has(c.type)) return "board";
  if (c.type === "breadboard") return "breadboard";
  if (DRIVER_TYPES.has(c.type)) return "driver";
  const kind = COMP_META[c.type].kind;
  if (kind === "sensor") return "sensor";
  if (kind === "display") return "display";
  if (kind === "input") return "input";
  if (kind === "power") return "power";
  if (kind === "actuator") return "actuator";
  if (kind === "module") return "module";
  return "passive";
}

const ZONE_RANK: Record<Zone, number> = {
  sensor: 0, display: 1, input: 2, module: 3, driver: 4,
  actuator: 5, passive: 6, power: 7, board: 8, breadboard: 9,
};

/** Preferred home area for a newly added part (bench units). */
export function zoneAnchor(type: CompType): Pt {
  const probe: Comp = { id: "probe", type, x: 0, z: 0, props: {} };
  switch (zoneOf(probe)) {
    case "board": return [-3.1, -1.2];
    case "breadboard": return [-0.6, 1.9];
    case "sensor": return [2.6, -2.7];
    case "display": return [4.1, -1.2];
    case "input": return [1.2, 2.6];
    case "driver": return [2.4, 1.1];
    case "actuator": return [4.3, 1.3];
    case "power": return [-3.4, 2.6];
    case "module": return [2.6, -0.6];
    default: return [0.4, -2.4];
  }
}

const COL_GAP = 0.66;
const ROW_LABEL_STRIP = 0.86;

function shelfPack(parts: Comp[], targetW: number): { pos: Map<string, Pt>; w: number; h: number } {
  const pos = new Map<string, Pt>();
  let x = 0; let z = 0; let rowH = 0; let maxX = 0;
  for (const c of parts) {
    const { w, d } = partDims(c);
    if (x > 0 && x + w > targetW) {
      z += rowH + ROW_LABEL_STRIP;
      x = 0; rowH = 0;
    }
    pos.set(c.id, [x + w / 2, z + d / 2]);
    x += w + COL_GAP;
    maxX = Math.max(maxX, x - COL_GAP);
    rowH = Math.max(rowH, d);
  }
  return { pos, w: maxX, h: parts.length ? z + rowH : 0 };
}

/**
 * Tidy: predictable zone shelves a Std 3 child can learn — board left,
 * breadboard below it, sensors on the top shelf, displays/inputs next,
 * driver then actuators (left motor and right motor in distinct cells),
 * power last. Zero halo overlaps by construction.
 */
export function tidyProject(project: Project): Project {
  const next = cloneProject(project);
  // Multi-board bench (board-letters stress): shelf-pack every part
  // into a readable grid instead of one tall board column, so the
  // whole circuit frames near Overview 41% with label zones clear.
  const boardCount = next.components.filter((c) => zoneOf(c) === "board").length;
  if (boardCount >= 3) {
    const parts = [...next.components].sort((a, b) =>
      ZONE_RANK[zoneOf(a)] - ZONE_RANK[zoneOf(b)] || a.z - b.z || a.x - b.x);
    let best: { pos: Map<string, Pt>; w: number; h: number } | null = null;
    let bestScore = Infinity;
    for (let w = 6; w <= 16.01; w += 0.5) {
      const packed = shelfPack(parts, w);
      const aspect = packed.w / Math.max(1, packed.h);
      const score = packed.w * packed.h + Math.abs(aspect - 1.7) * 18;
      if (score < bestScore) { bestScore = score; best = packed; }
    }
    const packed = best ?? shelfPack(parts, 11);
    for (const c of next.components) {
      const pp = packed.pos.get(c.id);
      if (pp) { c.x = pp[0] - packed.w / 2; c.z = pp[1] - packed.h / 2; }
    }
    return next;
  }
  const left = next.components
    .filter((c) => zoneOf(c) === "board" || zoneOf(c) === "breadboard")
    .sort((a, b) => (zoneOf(a) === "board" ? 0 : 1) - (zoneOf(b) === "board" ? 0 : 1));
  const right = next.components
    .filter((c) => zoneOf(c) !== "board" && zoneOf(c) !== "breadboard")
    .sort((a, b) => ZONE_RANK[zoneOf(a)] - ZONE_RANK[zoneOf(b)]
      || a.z - b.z || a.x - b.x);

  const leftW = left.reduce((m, c) => Math.max(m, partDims(c).w), 0);
  let leftH = 0;
  const leftPos = new Map<string, Pt>();
  for (const c of left) {
    const { w, d } = partDims(c);
    leftPos.set(c.id, [w / 2, leftH + d / 2]);
    leftH += d + ROW_LABEL_STRIP + 0.25;
  }
  if (left.length) leftH -= ROW_LABEL_STRIP + 0.25;

  // Choose the right-shelf width that balances height against the left
  // column and keeps the whole circuit near a bench-like aspect.
  const minRightW = right.reduce((m, c) => Math.max(m, partDims(c).w), 0);
  let best: { pos: Map<string, Pt>; w: number; h: number } | null = null;
  let bestScore = Infinity;
  for (let w = Math.max(minRightW, 2.2); w <= 13.01; w += 0.45) {
    const packed = shelfPack(right, w);
    const totalW = (left.length ? leftW + 1.15 : 0) + packed.w;
    const totalH = Math.max(leftH, packed.h) + ROW_LABEL_STRIP;
    const aspect = totalW / Math.max(1, totalH);
    const score = totalW * totalH + Math.abs(aspect - 1.55) * 14;
    if (score < bestScore) { bestScore = score; best = packed; }
  }
  const packed = best ?? shelfPack(right, Math.max(minRightW, 4));
  const totalW = (left.length ? leftW + 1.15 : 0) + packed.w;
  const totalH = Math.max(leftH, packed.h);
  const ox = -totalW / 2;
  const oz = -totalH / 2;
  for (const c of next.components) {
    const lp = leftPos.get(c.id);
    if (lp) { c.x = ox + lp[0]; c.z = oz + lp[1]; continue; }
    const rp = packed.pos.get(c.id);
    if (rp) {
      c.x = ox + (left.length ? leftW + 1.15 : 0) + rp[0];
      c.z = oz + rp[1];
    }
  }
  return next;
}

/** Auto-tidy on load: only when parts actually overlap, before paint.
 *  Spread keeps the author's layout but can blow the circuit tall
 *  (Fire lesson: flame pushed 2.7 units up, fit fell to ~34–45%);
 *  when the zone Tidy frames materially tighter, load Tidy instead
 *  so the whole circuit fits readable (70–90%) on first paint. */
export function autoTidyOnLoad(project: Project): Project {
  if (overlapPairs(project).length === 0) return project;
  const spread = spreadProject(project);
  const bodyArea = (p: Project): number => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const c of p.components) {
      const b = haloBox(c);
      minX = Math.min(minX, b.minX); maxX = Math.max(maxX, b.maxX);
      minZ = Math.min(minZ, b.minZ); maxZ = Math.max(maxZ, b.maxZ);
    }
    return Math.max(0, maxX - minX) * Math.max(0, maxZ - minZ);
  };
  const tidy = tidyProject(project);
  // Separation law first: a clean layout always beats a compact
  // overlapping one (layout lab L21); area only breaks clean ties.
  const spreadPairs = overlapPairs(spread).length;
  const tidyPairs = overlapPairs(tidy).length;
  if (tidyPairs !== spreadPairs) return tidyPairs < spreadPairs ? tidy : spread;
  return bodyArea(tidy) < bodyArea(spread) * 0.88 ? tidy : spread;
}

function spotIsFree(project: Project, probe: Comp, ignoreIds: ReadonlySet<string>): boolean {
  for (const c of project.components) {
    if (ignoreIds.has(c.id) || c.id === probe.id) continue;
    if (pluggedExempt(probe, c)) continue;
    if (boxesOverlap(haloBox(probe), haloBox(c))) return false;
  }
  return true;
}

/**
 * Nearest free position to `desired` for one part (ring search outward).
 * Existing parts never move — only the dropped/added part slides.
 */
export function nearestFreeSpot(
  project: Project, comp: Comp, desired: Pt,
  ignoreIds: ReadonlySet<string> = new Set([comp.id]),
): Pt {
  const probe: Comp = { ...comp, x: desired[0], z: desired[1] };
  if (spotIsFree(project, probe, ignoreIds)) return desired;
  for (let radius = 0.18; radius <= 9.01; radius += 0.18) {
    const steps = Math.max(8, Math.round((2 * Math.PI * radius) / 0.18));
    let best: Pt | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = desired[0] + Math.cos(a) * radius;
      const z = desired[1] + Math.sin(a) * radius * 0.82;
      probe.x = x; probe.z = z;
      if (spotIsFree(project, probe, ignoreIds)) {
        const dist = Math.hypot(x - desired[0], z - desired[1]);
        if (dist < bestDist) { bestDist = dist; best = [x, z]; }
      }
    }
    if (best) return best;
  }
  return desired;
}

/** Free spot for a brand-new part, starting from its zone home. */
export function freeSpotForNewPart(project: Project, type: CompType): Pt {
  const probe: Comp = { id: "__new__", type, x: 0, z: 0, props: {} };
  return nearestFreeSpot(project, probe, zoneAnchor(type), new Set());
}

/** Resolve a drop: slide the dropped part (or breadboard group) only. */
export function resolveDrop(project: Project, movedIds: string[]): { project: Project; slid: boolean } {
  const ids = new Set(movedIds);
  const moved = project.components.filter((c) => ids.has(c.id));
  const clashes = moved.some((c) => !spotIsFree(project, c, ids));
  if (!clashes) return { project, slid: false };
  // Search a shared offset for the whole group so seated parts keep
  // their exact relative positions on the breadboard.
  for (let radius = 0.18; radius <= 9.01; radius += 0.18) {
    const steps = Math.max(8, Math.round((2 * Math.PI * radius) / 0.18));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const dx = Math.cos(a) * radius;
      const dz = Math.sin(a) * radius * 0.82;
      const ok = moved.every((c) => spotIsFree(
        project, { ...c, x: c.x + dx, z: c.z + dz }, ids,
      ));
      if (ok) {
        return {
          slid: true,
          project: {
            ...project,
            components: project.components.map((c) => (ids.has(c.id)
              ? { ...c, x: c.x + dx, z: c.z + dz } : c)),
          },
        };
      }
    }
  }
  return { project, slid: false };
}

// ---------------------------------------------------------------- wires

export function pinWorldOf(project: Project, end: WireEnd): Pt | null {
  const c = project.components.find((x) => x.id === end.comp);
  if (!c) return null;
  const [lx, lz] = pinLocalRotated(c, end.pin);
  return [c.x + lx, c.z + lz];
}

export function pinExitDir(project: Project, end: WireEnd): Pt {
  const c = project.components.find((x) => x.id === end.comp);
  if (!c) return [0, -1];
  const [lx, lz] = pinLocalRotated(c, end.pin);
  const { w, d } = partDims(c);
  if (Math.abs(lx) / (w / 2) > Math.abs(lz) / (d / 2)) return [Math.sign(lx) || 1, 0];
  return [0, Math.sign(lz) || -1];
}

function segIntersectsBox(a: Pt, b: Pt, box: Box): boolean {
  // Liang–Barsky against the open interior.
  const dx = b[0] - a[0]; const dz = b[1] - a[1];
  let t0 = 0; let t1 = 1;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-12) return q > 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return clip(-dx, a[0] - box.minX) && clip(dx, box.maxX - a[0])
    && clip(-dz, a[1] - box.minZ) && clip(dz, box.maxZ - a[1])
    && t1 - t0 > 1e-6;
}

function segCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const orient = (p: Pt, q: Pt, r: Pt) =>
    Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const o1 = orient(a, b, c); const o2 = orient(a, b, d);
  const o3 = orient(c, d, a); const o4 = orient(c, d, b);
  return o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0 && o1 !== o2 && o3 !== o4;
}

function samePt(a: Pt, b: Pt): boolean {
  return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
}

/** Proper crossings between two routed wires (shared endpoints excluded). */
export function wireCrossings(a: Pt[], b: Pt[]): number {
  let n = 0;
  for (let i = 0; i + 1 < a.length; i++) {
    for (let j = 0; j + 1 < b.length; j++) {
      const a1 = a[i]; const a2 = a[i + 1]; const b1 = b[j]; const b2 = b[j + 1];
      if (!a1 || !a2 || !b1 || !b2) continue;
      if (samePt(a1, b1) || samePt(a1, b2) || samePt(a2, b1) || samePt(a2, b2)) continue;
      if (segCross(a1, a2, b1, b2)) n += 1;
    }
  }
  return n;
}

/** Parallel runs closer than a lane pitch over a real length: the
 *  "thick rope" defect. Returns total stacked length in bench units. */
export function stackedLength(a: Pt[], b: Pt[]): number {
  let total = 0;
  for (let i = 0; i + 1 < a.length; i++) {
    for (let j = 0; j + 1 < b.length; j++) {
      const a1 = a[i]; const a2 = a[i + 1]; const b1 = b[j]; const b2 = b[j + 1];
      if (!a1 || !a2 || !b1 || !b2) continue;
      const aH = Math.abs(a1[1] - a2[1]) < 1e-9;
      const bH = Math.abs(b1[1] - b2[1]) < 1e-9;
      const aV = Math.abs(a1[0] - a2[0]) < 1e-9;
      const bV = Math.abs(b1[0] - b2[0]) < 1e-9;
      if (aH && bH && Math.abs(a1[1] - b1[1]) < 0.075) {
        const lo = Math.max(Math.min(a1[0], a2[0]), Math.min(b1[0], b2[0]));
        const hi = Math.min(Math.max(a1[0], a2[0]), Math.max(b1[0], b2[0]));
        if (hi - lo > 0.22) total += hi - lo;
      } else if (aV && bV && Math.abs(a1[0] - b1[0]) < 0.075) {
        const lo = Math.max(Math.min(a1[1], a2[1]), Math.min(b1[1], b2[1]));
        const hi = Math.min(Math.max(a1[1], a2[1]), Math.max(b1[1], b2[1]));
        if (hi - lo > 0.22) total += hi - lo;
      }
    }
  }
  return total;
}

function simplify(points: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (last && samePt(last, p)) continue;
    out.push(p);
    while (out.length >= 3) {
      const a = out[out.length - 3]; const b = out[out.length - 2]; const c = out[out.length - 1];
      if (!a || !b || !c) break;
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cross) < 1e-9) out.splice(out.length - 2, 1);
      else break;
    }
  }
  return out;
}

/** Orthogonal polyline → SVG path with rounded corners. */
export function roundedPath(points: Pt[], radius = 0.15): string {
  const pts = simplify(points);
  if (pts.length < 2) return "";
  const first = pts[0] ?? [0, 0];
  let d = `M ${first[0].toFixed(3)} ${first[1].toFixed(3)}`;
  for (let i = 1; i + 1 < pts.length; i++) {
    const prev = pts[i - 1]; const cur = pts[i]; const next = pts[i + 1];
    if (!prev || !cur || !next) continue;
    const d1 = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    const d2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
    const r = Math.min(radius, d1 / 2, d2 / 2);
    const ux = (cur[0] - prev[0]) / (d1 || 1); const uz = (cur[1] - prev[1]) / (d1 || 1);
    const vx = (next[0] - cur[0]) / (d2 || 1); const vz = (next[1] - cur[1]) / (d2 || 1);
    d += ` L ${(cur[0] - ux * r).toFixed(3)} ${(cur[1] - uz * r).toFixed(3)}`
      + ` Q ${cur[0].toFixed(3)} ${cur[1].toFixed(3)} ${(cur[0] + vx * r).toFixed(3)} ${(cur[1] + vz * r).toFixed(3)}`;
  }
  const last = pts[pts.length - 1] ?? first;
  d += ` L ${last[0].toFixed(3)} ${last[1].toFixed(3)}`;
  return d;
}

export interface RoutedWire { id: string; points: Pt[]; path: string; mid: Pt }

const POWER_COLORS = new Set(["#e63946", "#111111", "#000000"]);

function routeCandidates(
  project: Project, wire: Wire, laneOffset: number,
): Pt[][] {
  const a = pinWorldOf(project, wire.from);
  const b = pinWorldOf(project, wire.to);
  if (!a || !b) return [];
  const ea = pinExitDir(project, wire.from);
  const eb = pinExitDir(project, wire.to);
  const stub = 0.3;
  const aS: Pt = [a[0] + ea[0] * stub, a[1] + ea[1] * stub];
  const bS: Pt = [b[0] + eb[0] * stub, b[1] + eb[1] * stub];
  // Lane offset perpendicular to each exit so bundle wires fan out
  // into separate lanes instead of stacking into one thick rope.
  const a1: Pt = [aS[0] + -ea[1] * laneOffset, aS[1] + ea[0] * laneOffset];
  const b1: Pt = [bS[0] + -eb[1] * laneOffset, bS[1] + eb[0] * laneOffset];
  const head: Pt[] = [a, aS, a1];
  const tail: Pt[] = [b1, bS, b];
  const out: Pt[][] = [];
  const offsets = [0, 0.17, -0.17, 0.34, -0.34, 0.55, -0.55, 0.85, -0.85, 1.25, -1.25, 1.8, -1.8];
  const aH = ea[1] === 0; const bH = eb[1] === 0;
  if (aH && bH) {
    for (const o of offsets) {
      const midX = (a1[0] + b1[0]) / 2 + o;
      out.push([...head, [midX, a1[1]], [midX, b1[1]], ...tail]);
    }
    // Channel hugging either side (around a part between the pins).
    for (const cx of [Math.min(a1[0], b1[0]) - 0.6, Math.max(a1[0], b1[0]) + 0.6]) {
      out.push([...head, [cx, a1[1]], [cx, b1[1]], ...tail]);
    }
  } else if (!aH && !bH) {
    for (const o of offsets) {
      const midZ = (a1[1] + b1[1]) / 2 + o;
      out.push([...head, [a1[0], midZ], [b1[0], midZ], ...tail]);
    }
    for (const cz of [Math.min(a1[1], b1[1]) - 0.6, Math.max(a1[1], b1[1]) + 0.6]) {
      out.push([...head, [a1[0], cz], [b1[0], cz], ...tail]);
    }
  } else {
    for (const o of offsets) {
      out.push([...head, [b1[0] + o, a1[1]], [b1[0] + o, b1[1]], ...tail]);
      out.push([...head, [a1[0], b1[1] + o], [b1[0], b1[1] + o], ...tail]);
    }
  }
  return out.map(simplify);
}

/**
 * Route every wire orthogonally in its own lane. A grid A* search
 * (step = one lane pitch) per wire, in a fixed order (power first,
 * then signals), penalising crossings, stacked/parallel runs and
 * part-body crossings — so bundles fan out into separate lanes and
 * wires go around parts instead of hiding them. Deterministic.
 */
export interface LabelObstacle { box: Box; compId: string; pin?: string; cost?: number }

export interface RouteOptions {
  /** Explicit routing order (wire ids); unlisted wires route last. */
  orderIds?: string[];
  /** Already-routed wires that stay fixed: their lanes are seeded as
   *  occupied so re-routed wires avoid crossing/stacking on them.
   *  Wires present here are NOT re-routed. */
  fixedRoutes?: Map<string, RoutedWire>;
  /** Penalty per wire crossing (default 30). */
  crossingCost?: number;
  /** Grid step override (default 0.22 lane pitch). */
  step?: number;
}

export function routeAllWires(
  project: Project, labelObstacles: LabelObstacle[] = [], labelCostValue = 10,
  opts: RouteOptions = {},
): Map<string, RoutedWire> {
  const out = new Map<string, RoutedWire>();
  if (project.wires.length === 0 || project.components.length === 0) return out;
  const STEP = opts.step ?? 0.22;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const c of project.components) {
    const b = haloBox(c);
    minX = Math.min(minX, b.minX); maxX = Math.max(maxX, b.maxX);
    minZ = Math.min(minZ, b.minZ); maxZ = Math.max(maxZ, b.maxZ);
  }
  // Tight routing bounds (boss 2026-12-20 Fire video): outer detour
  // lanes inflated the fit bbox until the circuit framed at 34%.
  // Lanes stay close to the parts; escape room is 0.5, not 0.95.
  const bodyUnion = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const c of project.components) {
    const b = partBox(c, 0.35);
    bodyUnion.minX = Math.min(bodyUnion.minX, b.minX);
    bodyUnion.maxX = Math.max(bodyUnion.maxX, b.maxX);
    bodyUnion.minZ = Math.min(bodyUnion.minZ, b.minZ);
    bodyUnion.maxZ = Math.max(bodyUnion.maxZ, b.maxZ);
  }
  minX -= 0.5; maxX += 0.5; minZ -= 0.5; maxZ += 0.5;
  const W = Math.max(4, Math.ceil((maxX - minX) / STEP) + 1);
  const H = Math.max(4, Math.ceil((maxZ - minZ) / STEP) + 1);
  const nodeX = (i: number) => minX + (i % W) * STEP;
  const nodeZ = (i: number) => minZ + Math.floor(i / W) * STEP;
  const nearestNode = (p: Pt): number => {
    const gx = Math.max(0, Math.min(W - 1, Math.round((p[0] - minX) / STEP)));
    const gz = Math.max(0, Math.min(H - 1, Math.round((p[1] - minZ) / STEP)));
    return gz * W + gx;
  };
  // Obstacle cost per node (part bodies), recomputed per wire only for
  // the endpoint exemption.
  const baseCost = new Float32Array(W * H);
  const ownerCost = new Int16Array(W * H).fill(-1);
  const compIndex = new Map(project.components.map((c, i) => [c.id, i]));
  const paintBox = (box: Box, cost: number, owner?: string) => {
    const gx0 = Math.max(0, Math.floor((box.minX - minX) / STEP));
    const gx1 = Math.min(W - 1, Math.ceil((box.maxX - minX) / STEP));
    const gz0 = Math.max(0, Math.floor((box.minZ - minZ) / STEP));
    const gz1 = Math.min(H - 1, Math.ceil((box.maxZ - minZ) / STEP));
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const x = minX + gx * STEP; const z = minZ + gz * STEP;
        if (x <= box.minX || x >= box.maxX || z <= box.minZ || z >= box.maxZ) continue;
        const idx = gz * W + gx;
        if (cost > (baseCost[idx] ?? 0)) {
          baseCost[idx] = cost;
          ownerCost[idx] = owner ? (compIndex.get(owner) ?? -1) : -1;
        }
      }
    }
  };
  for (const c of project.components) {
    paintBox(partBox(c, 0.1), c.type === "breadboard" ? 2.2 : 70, c.id);
  }
  const labelCost = new Float32Array(W * H);
  const labelOwner = new Int16Array(W * H).fill(-1);
  labelObstacles.forEach((lo, loIdx) => {
    const box = {
      minX: lo.box.minX - 0.03, maxX: lo.box.maxX + 0.03,
      minZ: lo.box.minZ - 0.03, maxZ: lo.box.maxZ + 0.03,
    };
    const gx0 = Math.max(0, Math.floor((box.minX - minX) / STEP));
    const gx1 = Math.min(W - 1, Math.ceil((box.maxX - minX) / STEP));
    const gz0 = Math.max(0, Math.floor((box.minZ - minZ) / STEP));
    const gz1 = Math.min(H - 1, Math.ceil((box.maxZ - minZ) / STEP));
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = gz * W + gx;
        const c = lo.cost ?? labelCostValue;
        if (c > (labelCost[idx] ?? 0)) {
          labelCost[idx] = c;
          labelOwner[idx] = loIdx;
        }
      }
    }
  });
  const nets = wireNetRoots(project);
  // Typed-array lane occupancy (exact same costs as the old Map/string
  // version): edge id = horiz gz*(W-1)+gx, vert offset + gz*W+gx.
  // Net values are small indices; -1 = free, -2 = mixed nets.
  const netIndex = new Map<string, number>();
  const netIdxOf = (net: string): number => {
    let i = netIndex.get(net);
    if (i === undefined) { i = netIndex.size; netIndex.set(net, i); }
    return i;
  };
  const EDGE_COUNT = (W - 1) * H + W * (H - 1);
  const edgeUse = new Int32Array(EDGE_COUNT).fill(-1);
  const nodeAxisMask = new Uint8Array(W * H);
  const nodeAxisNet = new Int32Array(W * H).fill(-1);
  const edgeId = (gx: number, gz: number, nx: number, nz: number): number =>
    gz === nz ? gz * (W - 1) + Math.min(gx, nx)
      : (W - 1) * H + Math.min(gz, nz) * W + gx;
  const markEdge = (id: number, net: number) => {
    const prev = edgeUse[id] ?? -1;
    edgeUse[id] = prev !== -1 && prev !== net ? -2 : net;
  };
  const markNodeAxis = (node: number, horiz: boolean, net: number) => {
    nodeAxisMask[node] = (nodeAxisMask[node] ?? 0) | (horiz ? 1 : 2);
    const existing = nodeAxisNet[node] ?? -1;
    nodeAxisNet[node] = existing !== -1 && existing !== net ? -2 : net;
  };
  // Perimeter pull per node, precomputed once (was per neighbour).
  const perimeterCost = new Float32Array(W * H);
  for (let gz = 0; gz < H; gz++) {
    for (let gx = 0; gx < W; gx++) {
      const wx = minX + gx * STEP; const wz = minZ + gz * STEP;
      const outX = Math.max(bodyUnion.minX - wx, wx - bodyUnion.maxX, 0);
      const outZ = Math.max(bodyUnion.minZ - wz, wz - bodyUnion.maxZ, 0);
      if (outX > 0 || outZ > 0) perimeterCost[gz * W + gx] = 1.6 + 6 * Math.max(outX, outZ);
    }
  }
  const crossingCost = opts.crossingCost ?? 30;

  const fixedIds = new Set(opts.fixedRoutes ? [...opts.fixedRoutes.keys()] : []);
  const orderRank = new Map((opts.orderIds ?? []).map((id, i) => [id, i]));
  const order = [...project.wires]
    .filter((w) => !fixedIds.has(w.id))
    .sort((a, b) => {
      if (opts.orderIds) {
        return (orderRank.get(a.id) ?? 1e9) - (orderRank.get(b.id) ?? 1e9)
          || a.id.localeCompare(b.id);
      }
      const pa = POWER_COLORS.has(a.color.toLowerCase()) ? 0 : 1;
      const pb = POWER_COLORS.has(b.color.toLowerCase()) ? 0 : 1;
      return pa - pb || a.id.localeCompare(b.id);
    });
  // Seed fixed routes as occupied lanes (rip-up & re-route support):
  // rasterise each fixed segment onto grid nodes/edges.
  if (opts.fixedRoutes) {
    for (const r of opts.fixedRoutes.values()) {
      const net = netIdxOf(nets.get(r.id) ?? r.id);
      for (let i = 0; i + 1 < r.points.length; i++) {
        const p = r.points[i]; const q = r.points[i + 1];
        if (!p || !q) continue;
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const steps = Math.max(1, Math.ceil(len / (STEP / 2)));
        const horiz = Math.abs(p[1] - q[1]) < 1e-9;
        let prevNode = -1;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const node = nearestNode([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
          markNodeAxis(node, horiz, net);
          if (prevNode >= 0 && prevNode !== node) {
            const pgx = prevNode % W; const pgz = Math.floor(prevNode / W);
            const ngx = node % W; const ngz = Math.floor(node / W);
            if (Math.abs(pgx - ngx) + Math.abs(pgz - ngz) === 1) {
              markEdge(edgeId(pgx, pgz, ngx, ngz), net);
            }
          }
          prevNode = node;
        }
      }
    }
  }

  // Stub lines of every wire (pin exit direction, extended): grid
  // lanes must not run stacked on top of another net's stub.
  const stubLines: Array<{ net: string; horiz: boolean; at: number; lo: number; hi: number }> = [];
  project.wires.forEach((wire, i) => {
    const net = nets.get(wire.id) ?? wire.id;
    for (const end of [wire.from, wire.to]) {
      const p = pinWorldOf(project, end);
      if (!p) continue;
      const e = pinExitDir(project, end);
      const q: Pt = [p[0] + e[0] * 1.25, p[1] + e[1] * 1.25];
      const horiz = e[1] === 0;
      stubLines.push({
        net, horiz, at: horiz ? p[1] : p[0],
        lo: horiz ? Math.min(p[0], q[0]) : Math.min(p[1], q[1]),
        hi: horiz ? Math.max(p[0], q[0]) : Math.max(p[1], q[1]),
      });
      void i;
    }
  });

  // Precompute which grid edges run stacked on a stub line (exact
  // same predicate as the old per-neighbour stub-bin scan): count +
  // sole net, so a wire never pays for its own net's stub.
  const stubCount = new Int16Array(EDGE_COUNT);
  const stubNet = new Int32Array(EDGE_COUNT).fill(-1);
  const markStub = (id: number, net: number) => {
    stubCount[id] = (stubCount[id] ?? 0) + 1;
    const prev = stubNet[id] ?? -1;
    stubNet[id] = prev !== -1 && prev !== net ? -2 : net;
  };
  for (const sl of stubLines) {
    const net = netIdxOf(sl.net);
    if (sl.horiz) {
      const gzC = (sl.at - minZ) / STEP;
      for (let gz = Math.max(0, Math.floor(gzC) - 1); gz <= Math.min(H - 1, Math.ceil(gzC) + 1); gz++) {
        if (Math.abs(minZ + gz * STEP - sl.at) >= 0.09) continue;
        const gx0 = Math.max(0, Math.floor((sl.lo - minX) / STEP) - 1);
        const gx1 = Math.min(W - 2, Math.ceil((sl.hi - minX) / STEP) + 1);
        for (let gx = gx0; gx <= gx1; gx++) {
          const lo = minX + gx * STEP;
          if (Math.min(lo + STEP, sl.hi) - Math.max(lo, sl.lo) > 0.04) {
            markStub(gz * (W - 1) + gx, net);
          }
        }
      }
    } else {
      const gxC = (sl.at - minX) / STEP;
      for (let gx = Math.max(0, Math.floor(gxC) - 1); gx <= Math.min(W - 1, Math.ceil(gxC) + 1); gx++) {
        if (Math.abs(minX + gx * STEP - sl.at) >= 0.09) continue;
        const gz0 = Math.max(0, Math.floor((sl.lo - minZ) / STEP) - 1);
        const gz1 = Math.min(H - 2, Math.ceil((sl.hi - minZ) / STEP) + 1);
        for (let gz = gz0; gz <= gz1; gz++) {
          const lo = minZ + gz * STEP;
          if (Math.min(lo + STEP, sl.hi) - Math.max(lo, sl.lo) > 0.04) {
            markStub((W - 1) * H + gz * W + gx, net);
          }
        }
      }
    }
  }

  // Collinear facing pin stubs (two parts in a row, pins pointing at
  // each other on the same line) must not overlap into one thick
  // rope: cap each stub at half the pin gap. Same-direction collinear
  // stubs cap the trailing stub before it reaches the leading pin.
  const stubCap = new Map<string, number>();
  {
    interface End { key: string; net: string; p: Pt; e: Pt }
    const ends: End[] = [];
    for (const wire of project.wires) {
      const net = nets.get(wire.id) ?? wire.id;
      [wire.from, wire.to].forEach((end, side) => {
        const p = pinWorldOf(project, end);
        if (p) ends.push({ key: `${wire.id}:${side}`, net, p, e: pinExitDir(project, end) });
      });
    }
    const cap = (key: string, value: number) => {
      const capped = Math.max(0.16, value);
      const prev = stubCap.get(key);
      if (prev === undefined || capped < prev) stubCap.set(key, capped);
    };
    for (let i = 0; i < ends.length; i++) {
      for (let j = i + 1; j < ends.length; j++) {
        const A = ends[i]; const B = ends[j];
        if (!A || !B || A.net === B.net) continue;
        const horiz = A.e[1] === 0 && B.e[1] === 0;
        const vert = A.e[0] === 0 && B.e[0] === 0;
        if (horiz && Math.abs(A.p[1] - B.p[1]) < 0.075) {
          const dist = Math.abs(B.p[0] - A.p[0]);
          if (dist < 0.05 || dist > 1.4) continue;
          if (A.e[0] === -B.e[0]) { cap(A.key, dist / 2 - 0.045); cap(B.key, dist / 2 - 0.045); }
          else {
            const trailing = (B.p[0] - A.p[0]) * A.e[0] > 0 ? A : B;
            cap(trailing.key, dist - 0.045);
          }
        } else if (vert && Math.abs(A.p[0] - B.p[0]) < 0.075) {
          const dist = Math.abs(B.p[1] - A.p[1]);
          if (dist < 0.05 || dist > 1.4) continue;
          if (A.e[1] === -B.e[1]) { cap(A.key, dist / 2 - 0.045); cap(B.key, dist / 2 - 0.045); }
          else {
            const trailing = (B.p[1] - A.p[1]) * A.e[1] > 0 ? A : B;
            cap(trailing.key, dist - 0.045);
          }
        }
      }
    }
  }
  const wireRank = new Map(project.wires.map((w, i) => [w.id, i + 1]));
  for (const wire of order) {
    const wireIndex = wireRank.get(wire.id) ?? 1;
    const a = pinWorldOf(project, wire.from);
    const b = pinWorldOf(project, wire.to);
    if (!a || !b) continue;
    const ea = pinExitDir(project, wire.from);
    const eb = pinExitDir(project, wire.to);
    // Stub lengths vary by lane so elbow segments of neighbouring
    // wires never stack on the same line.
    const stubA = Math.min(0.28 + ((wireIndex * 7) % 5) * 0.085,
      stubCap.get(`${wire.id}:0`) ?? Infinity);
    const stubB = Math.min(0.28 + ((wireIndex * 11) % 5) * 0.085,
      stubCap.get(`${wire.id}:1`) ?? Infinity);
    const aS: Pt = [a[0] + ea[0] * stubA, a[1] + ea[1] * stubA];
    const bS: Pt = [b[0] + eb[0] * stubB, b[1] + eb[1] * stubB];
    const myNet = netIdxOf(nets.get(wire.id) ?? wire.id);
    const fromIdx = compIndex.get(wire.from.comp) ?? -2;
    const toIdx = compIndex.get(wire.to.comp) ?? -2;
    const start = nearestNode(aS);
    const goal = nearestNode(bS);
    const goalX = nodeX(goal); const goalZ = nodeZ(goal);
    // A* over (node, direction) so bends cost a little.
    const N = W * H;
    const dist = new Float64Array(N * 5).fill(Infinity);
    const prev = new Int32Array(N * 5).fill(-1);
    const startState = start * 5 + 4;
    dist[startState] = 0;
    // Binary heap of [f, state].
    const heapF: number[] = [0];
    const heapS: number[] = [startState];
    const heapPush = (f: number, s: number) => {
      heapF.push(f); heapS.push(s);
      let i = heapF.length - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if ((heapF[parent] ?? 0) <= (heapF[i] ?? 0)) break;
        [heapF[parent], heapF[i]] = [heapF[i] ?? 0, heapF[parent] ?? 0];
        [heapS[parent], heapS[i]] = [heapS[i] ?? 0, heapS[parent] ?? 0];
        i = parent;
      }
    };
    const heapPop = (): number => {
      const top = heapS[0] ?? -1;
      const lastF = heapF.pop() ?? 0; const lastS = heapS.pop() ?? -1;
      if (heapF.length > 0) {
        heapF[0] = lastF; heapS[0] = lastS;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1; const r = l + 1;
          let m = i;
          if (l < heapF.length && (heapF[l] ?? 0) < (heapF[m] ?? 0)) m = l;
          if (r < heapF.length && (heapF[r] ?? 0) < (heapF[m] ?? 0)) m = r;
          if (m === i) break;
          [heapF[m], heapF[i]] = [heapF[i] ?? 0, heapF[m] ?? 0];
          [heapS[m], heapS[i]] = [heapS[i] ?? 0, heapS[m] ?? 0];
          i = m;
        }
      }
      return top;
    };
    const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let goalState = -1;
    const closed = new Uint8Array(N * 5);
    while (heapF.length > 0) {
      const state = heapPop();
      if (state < 0 || closed[state]) continue;
      closed[state] = 1;
      const node = Math.floor(state / 5);
      const dir = state % 5;
      if (node === goal) { goalState = state; break; }
      const gx = node % W; const gz = Math.floor(node / W);
      const g = dist[state] ?? Infinity;
      for (let d = 0; d < 4; d++) {
        const [dx, dz] = DIRS[d] ?? [0, 0];
        const nx = gx + dx; const nz = gz + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const nNode = nz * W + nx;
        let cost = 0.55 + (perimeterCost[nNode] ?? 0);
        if (dir !== 4 && dir !== d) cost += 0.22;
        // Part bodies: hard to cross, except our own endpoint parts.
        let obstacle = baseCost[nNode] ?? 0;
        const owner = ownerCost[nNode] ?? -1;
        if (owner === fromIdx || owner === toIdx) obstacle = 0;
        cost += obstacle;
        const lc = labelCost[nNode] ?? 0;
        if (lc > 0) {
          const lo = labelObstacles[labelOwner[nNode] ?? -1];
          const ownLabel = lo && ((lo.compId === wire.from.comp && lo.pin === wire.from.pin)
            || (lo.compId === wire.to.comp && lo.pin === wire.to.pin));
          if (!ownLabel) cost += lc;
        }
        // Stacked on an existing wire = the thick-rope defect.
        const eid = edgeId(gx, gz, nx, nz);
        const usedBy = edgeUse[eid] ?? -1;
        if (usedBy !== -1 && usedBy !== myNet) cost += 90;
        // Stacked on another net's pin stub line.
        const stubN = stubCount[eid] ?? 0;
        if (stubN > 0 && stubNet[eid] !== myNet) cost += 60;
        // Parallel in the neighbouring lane is fine but slightly
        // discouraged so bundles spread over more lanes.
        const perp: [number, number] = dz === 0 ? [0, 1] : [1, 0];
        for (const sgn of [1, -1]) {
          const ax = gx + perp[0] * sgn; const az = gz + perp[1] * sgn;
          const bx = nx + perp[0] * sgn; const bz = nz + perp[1] * sgn;
          if (ax >= 0 && az >= 0 && ax < W && az < H && bx >= 0 && bz >= 0 && bx < W && bz < H) {
            const adj = edgeUse[edgeId(ax, az, bx, bz)] ?? -1;
            if (adj !== -1 && adj !== myNet) cost += 0.9;
          }
        }
        // Crossing an existing wire at this node.
        const axisMask = nodeAxisMask[nNode] ?? 0;
        if (axisMask !== 0 && nodeAxisNet[nNode] !== myNet
          && (axisMask & (dz === 0 ? 2 : 1)) !== 0) cost += crossingCost;
        const nState = nNode * 5 + d;
        const ng = g + cost;
        if (ng < (dist[nState] ?? Infinity)) {
          dist[nState] = ng;
          prev[nState] = state;
          const h = 0.55 * (Math.abs(nodeX(nNode) - goalX) + Math.abs(nodeZ(nNode) - goalZ)) / STEP;
          heapPush(ng + h, nState);
        }
      }
    }
    let points: Pt[];
    if (goalState >= 0) {
      const nodes: number[] = [];
      let s = goalState;
      while (s >= 0) {
        nodes.push(Math.floor(s / 5));
        s = prev[s] ?? -1;
      }
      nodes.reverse();
      const gridPts: Pt[] = nodes.map((n) => [nodeX(n), nodeZ(n)]);
      const g0 = gridPts[0] ?? aS;
      const gN = gridPts[gridPts.length - 1] ?? bS;
      const elbowA: Pt = ea[1] === 0 ? [g0[0], aS[1]] : [aS[0], g0[1]];
      const elbowB: Pt = eb[1] === 0 ? [gN[0], bS[1]] : [bS[0], gN[1]];
      points = simplify([a, aS, elbowA, ...gridPts, elbowB, bS, b]);
      for (let i = 0; i + 1 < nodes.length; i++) {
        const n1 = nodes[i]; const n2 = nodes[i + 1];
        if (n1 === undefined || n2 === undefined) continue;
        const g1x = n1 % W; const g1z = Math.floor(n1 / W);
        const g2x = n2 % W; const g2z = Math.floor(n2 / W);
        markEdge(edgeId(g1x, g1z, g2x, g2z), myNet);
        markNodeAxis(n1, g1z === g2z, myNet);
        markNodeAxis(n2, g1z === g2z, myNet);
      }
    } else {
      const cand = routeCandidates(project, wire, 0)[0];
      points = cand ?? [a, b];
    }
    const midSeg = Math.floor((points.length - 1) / 2);
    const p = points[midSeg] ?? points[0] ?? [0, 0];
    const q = points[midSeg + 1] ?? p;
    out.set(wire.id, {
      id: wire.id, points, path: roundedPath(points),
      mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
    });
  }
  return out;
}

/** Cheap orthogonal routing for live drag frames; the full lane
 *  router settles the geometry on drop. With onlyIds, lane offsets
 *  still come from every wire but only those wires are re-routed —
 *  dragging one part in a 60-wire lesson must not re-route all 60
 *  every frame (browser-318 Lesson 57/60/63 sticking). */
export function routeAllWiresFast(project: Project, onlyIds?: ReadonlySet<string>): Map<string, RoutedWire> {
  const out = new Map<string, RoutedWire>();
  const byPair = new Map<string, Wire[]>();
  for (const w of project.wires) {
    const key = [w.from.comp, w.to.comp].sort().join("|");
    const list = byPair.get(key) ?? [];
    list.push(w);
    byPair.set(key, list);
  }
  const laneOf = new Map<string, number>();
  for (const list of byPair.values()) {
    list.forEach((w, i) => laneOf.set(w.id, (i - (list.length - 1) / 2) * 0.17));
  }
  for (const wire of project.wires) {
    if (onlyIds && !onlyIds.has(wire.id)) continue;
    const cand = routeCandidates(project, wire, laneOf.get(wire.id) ?? 0)[0];
    if (!cand) continue;
    const midSeg = Math.floor((cand.length - 1) / 2);
    const p = cand[midSeg] ?? cand[0] ?? [0, 0];
    const q = cand[midSeg + 1] ?? p;
    out.set(wire.id, {
      id: wire.id, points: cand, path: roundedPath(cand),
      mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
    });
  }
  return out;
}

/** Legacy cubic route (pre-separation) sampled as a polyline — the
 *  honest "before" for crossing counts. */
export function legacyWirePoints(project: Project, wire: Wire): Pt[] {
  const a = pinWorldOf(project, wire.from);
  const b = pinWorldOf(project, wire.to);
  if (!a || !b) return [];
  const ea = pinExitDir(project, wire.from);
  const eb = pinExitDir(project, wire.to);
  const stub = 0.55;
  const a2: Pt = [a[0] + ea[0] * stub, a[1] + ea[1] * stub];
  const b2: Pt = [b[0] + eb[0] * stub, b[1] + eb[1] * stub];
  const dx = Math.max(0.7, Math.abs(b2[0] - a2[0]) * 0.4);
  const dir = b2[0] >= a2[0] ? 1 : -1;
  const p1: Pt = [a2[0] + dir * dx, a2[1]];
  const p2: Pt = [b2[0] - dir * dx, b2[1]];
  const pts: Pt[] = [a, a2];
  for (let i = 1; i < 16; i++) {
    const t = i / 16; const u = 1 - t;
    pts.push([
      u ** 3 * a2[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * b2[0],
      u ** 3 * a2[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * b2[1],
    ]);
  }
  pts.push(b2, b);
  return pts;
}

/** Net identity per wire: wires joined through other wires or the
 *  breadboard rails/rows are one net — crossing your own net is a
 *  junction, not a crossing. */
export function wireNetRoots(project: Project): Map<string, string> {
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    let root = k;
    while (parent.get(root) && parent.get(root) !== root) root = parent.get(root) ?? root;
    parent.set(k, root);
    return root;
  };
  const union = (a: string, b: string) => {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const ra = find(a); const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const w of project.wires) {
    union(`${w.from.comp}.${w.from.pin}`, `${w.to.comp}.${w.to.pin}`);
  }
  for (const c of project.components) {
    if (c.type !== "breadboard") continue;
    for (let i = 1; i < 15; i++) {
      union(`${c.id}.+${i}`, `${c.id}.+${i + 1}`);
      union(`${c.id}.-${i}`, `${c.id}.-${i + 1}`);
    }
    for (let r = 1; r <= 15; r++) {
      for (const bank of [["a", "b", "c", "d", "e"], ["f", "g", "h", "i", "j"]]) {
        for (let i = 0; i + 1 < bank.length; i++) {
          union(`${c.id}.${r}${bank[i]}`, `${c.id}.${r}${bank[i + 1]}`);
        }
      }
    }
  }
  const out = new Map<string, string>();
  for (const w of project.wires) out.set(w.id, find(`${w.from.comp}.${w.from.pin}`));
  return out;
}

export interface WireStats { crossings: number; stacked: number }

export function wireStats(
  project: Project, routes: Map<string, RoutedWire> | Pt[][],
): WireStats {
  const nets = wireNetRoots(project);
  const list: Array<{ id: string; points: Pt[] }> = routes instanceof Map
    ? [...routes.values()].map((r) => ({ id: r.id, points: r.points }))
    : routes.map((points, i) => ({ id: project.wires[i]?.id ?? String(i), points }));
  let crossings = 0; let stacked = 0;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]; const b = list[j];
      if (!a || !b) continue;
      if (nets.get(a.id) && nets.get(a.id) === nets.get(b.id)) continue;
      crossings += wireCrossings(a.points, b.points);
      stacked += stackedLength(a.points, b.points);
    }
  }
  return { crossings, stacked: Math.round(stacked * 100) / 100 };
}

// ---------------------------------------------------------------- labels

export interface PinLabel {
  compId: string; pin: string; text: string;
  x: number; z: number; box: Box;
  pinX: number; pinZ: number; leader: boolean; connected: boolean;
}
export interface NameLabel {
  compId: string; text: string; lines: string[];
  x: number; z: number; box: Box; side: string;
  /** Nearest point on the owning part's body; a leader line is drawn
   *  to it when the name sits away from the part, so a label can
   *  never be mistaken for a neighbouring part's name. */
  anchorX: number; anchorZ: number; leader: boolean;
}
export interface LabelPlan {
  pins: PinLabel[]; names: NameLabel[];
  connectedTotal: number; connectedShown: number;
  collisions: number; collisionDetail: string[];
}

/** Drag-frame label plan: the frozen plan translated with the
 *  dragged group, exactly (boss 2026-12-21: letters move together
 *  with the part while dragging — no replanning, no drift, other
 *  parts' letters untouched). Shared by App's drag frames and the
 *  Drag-Zoom-25 lab so the lab tests the shipped math. */
export function translateLabelPlan(
  plan: LabelPlan, groupIds: ReadonlySet<string>, dx: number, dz: number,
): LabelPlan {
  if (dx === 0 && dz === 0) return plan;
  const shiftBox = (b: Box): Box => ({
    minX: b.minX + dx, maxX: b.maxX + dx, minZ: b.minZ + dz, maxZ: b.maxZ + dz,
  });
  return {
    ...plan,
    pins: plan.pins.map((pp) => groupIds.has(pp.compId)
      ? { ...pp, x: pp.x + dx, z: pp.z + dz, pinX: pp.pinX + dx, pinZ: pp.pinZ + dz, box: shiftBox(pp.box) }
      : pp),
    names: plan.names.map((n) => groupIds.has(n.compId)
      ? { ...n, x: n.x + dx, z: n.z + dz, anchorX: n.anchorX + dx, anchorZ: n.anchorZ + dz, box: shiftBox(n.box) }
      : n),
  };
}

const PIN_FONT = 0.25;
const NAME_FONT = 0.3;
export const LABEL_FONTS = { pin: PIN_FONT, name: NAME_FONT };

function textBox(cx: number, cz: number, text: string, font: number): Box {
  const w = text.length * font * 0.62 + 0.1;
  const h = font * 1.3;
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - h / 2, maxZ: cz + h / 2 };
}

function segHitsBox(a: Pt, b: Pt, box: Box): boolean {
  return segIntersectsBox(a, b, box);
}

const POWER_PIN = /^(VCC|VDD|5V2?|3V3(_\d)?|3\.3V2?|GND\d?|AGND|VIN|VBUS|\+|-)$/i;

export interface LabelOptions {
  selectedId?: string | null;
  hoverWireId?: string | null;
  pending?: WireEnd | null;
  /** Screen px per bench unit at current zoom (label LOD). */
  pxPerUnit?: number;
  /** Board whose every pin must be labelled at any zoom (selected
   *  board, else the first board) — board-letters law 2026-12-20. */
  focusedId?: string | null;
  /** Bench zoom fraction (0.41 = 41%) for label LOD tiers. */
  zoomK?: number;
}

/**
 * Place pin + part-name labels collision-free: connected pins always
 * labelled, dense edges staggered with leader lines, names in the
 * nearest free space with a halo. Lower-priority labels hide rather
 * than collide; connected labels search deeper until they fit.
 */
export function planLabels(
  project: Project, routes: Map<string, RoutedWire>, opts: LabelOptions = {},
): LabelPlan {
  const connected = new Set<string>();
  for (const w of project.wires) {
    connected.add(`${w.from.comp}.${w.from.pin}`);
    connected.add(`${w.to.comp}.${w.to.pin}`);
  }
  const hoverEnds = new Set<string>();
  if (opts.hoverWireId) {
    const w = project.wires.find((x) => x.id === opts.hoverWireId);
    if (w) {
      hoverEnds.add(`${w.from.comp}.${w.from.pin}`);
      hoverEnds.add(`${w.to.comp}.${w.to.pin}`);
    }
  }
  const wireSegs: Array<[Pt, Pt]> = [];
  for (const r of routes.values()) {
    for (let i = 0; i + 1 < r.points.length; i++) {
      const p = r.points[i]; const q = r.points[i + 1];
      if (p && q) wireSegs.push([p, q]);
    }
  }
  const partBoxes = project.components.map((c) => ({ c, box: partBox(c, 0.02) }));
  const placed: Box[] = [];

  interface PinJob {
    comp: Comp; pin: string; priority: number; connected: boolean;
    px: number; pz: number; edge: "top" | "bottom" | "left" | "right";
    stagger: number;
  }
  const jobs: PinJob[] = [];
  let connectedTotal = 0;
  for (const c of project.components) {
    if (c.type === "breadboard") continue;
    const pins = pinDefs(c.type);
    // Edge groups for staggering: same-edge pins sorted along the edge.
    const edgeOf = new Map<string, PinJob["edge"]>();
    for (const pin of pins) edgeOf.set(pin, pinEdge(c, pin));
    const staggerOf = new Map<string, number>();
    for (const edge of ["top", "bottom", "left", "right"] as const) {
      const group = pins.filter((p) => edgeOf.get(p) === edge)
        .map((p) => ({ p, local: pinLocalRotated(c, p) }))
        .sort((a, b) => (edge === "top" || edge === "bottom"
          ? a.local[0] - b.local[0] : a.local[1] - b.local[1]));
      if (group.length < 2) { group.forEach((g) => staggerOf.set(g.p, 0)); continue; }
      const spacing = Math.abs(
        (edge === "top" || edge === "bottom"
          ? (group[group.length - 1]?.local[0] ?? 0) - (group[0]?.local[0] ?? 0)
          : (group[group.length - 1]?.local[1] ?? 0) - (group[0]?.local[1] ?? 0)),
      ) / (group.length - 1);
      const widest = Math.max(...group.map((g) => displayPinName(g.p).length)) * PIN_FONT * 0.62 + 0.12;
      const rows = spacing > 0.01 ? Math.min(3, Math.max(1, Math.ceil(widest / spacing))) : 3;
      group.forEach((g, i) => staggerOf.set(g.p, rows === 1 ? 0 : i % rows));
    }
    for (const pin of pins) {
      const key = `${c.id}.${pin}`;
      const isConnected = connected.has(key);
      if (isConnected) connectedTotal += 1;
      const isPower = POWER_PIN.test(pin);
      const isSelected = opts.selectedId === c.id;
      const isHover = hoverEnds.has(key);
      // Wiring reveals only the part being wired from — never every
      // pin on the bench (boss 18:12 IST: GPIO forest over the ESP32).
      const wiring = opts.pending?.comp === c.id;
      let priority = -1;
      if (isConnected || isHover) priority = 3;
      else if (isPower) priority = 2;
      // Tapped/hovered/wiring part: every pin labelled at any zoom.
      // Calm overview otherwise; zooming in (>=90%) reveals all pins.
      else if (isSelected || wiring || opts.focusedId === c.id) priority = 2;
      else if ((opts.zoomK ?? 1) >= 0.9) priority = 1;
      if (priority < 0) continue;
      const [lx, lz] = pinLocalRotated(c, pin);
      jobs.push({
        comp: c, pin, priority, connected: isConnected,
        px: c.x + lx, pz: c.z + lz,
        edge: edgeOf.get(pin) ?? "bottom",
        stagger: staggerOf.get(pin) ?? 0,
      });
    }
  }
  jobs.sort((a, b) => b.priority - a.priority
    || a.comp.id.localeCompare(b.comp.id) || a.pin.localeCompare(b.pin));

  const pinLabels: PinLabel[] = [];
  const overlapWithPlaced = (box: Box, ownId: string): number => {
    let total = 0;
    for (const b of placed) total += overlapArea(box, b);
    for (const { c, box: pb } of partBoxes) {
      if (c.id === ownId) continue;
      total += overlapArea(box, pb);
    }
    return total;
  };
  // Pin-name law: a name may never overlap ANY part body, its own
  // included (breadboard excepted — plugged parts sit on it).
  const bodyOverlapOf = (box: Box): number => {
    let total = 0;
    for (const { c, box: pb } of partBoxes) {
      if (c.type === "breadboard") continue;
      total += overlapArea(box, pb);
    }
    return total;
  };
  // Spatial index over wire segments (exact same hit counts): label
  // candidate search asks wireHits thousands of times per plan, and
  // scanning every segment each time was the drag-frame freeze.
  const SEG_CELL = 1;
  const segGrid = new Map<string, number[]>();
  wireSegs.forEach(([p, q], i) => {
    const gx0 = Math.floor(Math.min(p[0], q[0]) / SEG_CELL);
    const gx1 = Math.floor(Math.max(p[0], q[0]) / SEG_CELL);
    const gz0 = Math.floor(Math.min(p[1], q[1]) / SEG_CELL);
    const gz1 = Math.floor(Math.max(p[1], q[1]) / SEG_CELL);
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const key = `${gx},${gz}`;
        const arr = segGrid.get(key);
        if (arr) arr.push(i); else segGrid.set(key, [i]);
      }
    }
  });
  const segStamp = new Int32Array(wireSegs.length);
  let segQuery = 0;
  const wireHits = (box: Box): number => {
    let n = 0;
    segQuery += 1;
    const gx0 = Math.floor(box.minX / SEG_CELL);
    const gx1 = Math.floor(box.maxX / SEG_CELL);
    const gz0 = Math.floor(box.minZ / SEG_CELL);
    const gz1 = Math.floor(box.maxZ / SEG_CELL);
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        for (const i of segGrid.get(`${gx},${gz}`) ?? []) {
          if (segStamp[i] === segQuery) continue;
          segStamp[i] = segQuery;
          const seg = wireSegs[i];
          if (seg && segHitsBox(seg[0], seg[1], box)) n += 1;
        }
      }
    }
    return n;
  };

  const placePinJobs = (subset: PinJob[]) => {
    // PIN-TRUTH placement, same law as BoardLabels: label centred
    // exactly on its pin's axis, outside its own edge, stepping
    // straight out into further rows in physical edge order. Never
    // sideways — a displaced name reads as a fake connector.
    const groups = new Map<string, PinJob[]>();
    for (const job of subset) {
      const key = `${job.comp.id}:${job.edge}`;
      const list = groups.get(key) ?? [];
      list.push(job);
      groups.set(key, list);
    }
    for (const list of groups.values()) {
      const horizontal = list[0]?.edge === "top" || list[0]?.edge === "bottom";
      const sorted = [...list].sort((a, b) => horizontal ? a.px - b.px : a.pz - b.pz);
      const rowEnds: number[] = [];
      for (const job of sorted) {
        const text = displayPinName(job.pin);
        const labelW = text.length * PIN_FONT * 0.62 + 0.1;
        const labelH = PIN_FONT * 1.3;
        const start = horizontal ? job.px - labelW / 2 : job.pz - labelH / 2;
        const end = horizontal ? job.px + labelW / 2 : job.pz + labelH / 2;
        let row = rowEnds.findIndex((e) => e + 0.04 <= start);
        if (row < 0) { row = rowEnds.length; rowEnds.push(end); }
        else rowEnds[row] = end;
        const { w: bodyW, d: bodyD } = partDims(job.comp);
        let pick: { x: number; z: number; box: Box } | null = null;
        for (let r = row; r <= row + 6; r++) {
          let x = job.px; let z = job.pz;
          if (job.edge === "top") z = Math.min(job.comp.z - bodyD / 2, job.pz) - 0.05 - r * (labelH + 0.04) - labelH / 2;
          else if (job.edge === "bottom") z = Math.max(job.comp.z + bodyD / 2, job.pz) + 0.05 + r * (labelH + 0.04) + labelH / 2;
          else if (job.edge === "left") x = Math.min(job.comp.x - bodyW / 2, job.px) - 0.05 - r * (labelW + 0.06) - labelW / 2;
          else x = Math.max(job.comp.x + bodyW / 2, job.px) + 0.05 + r * (labelW + 0.06) + labelW / 2;
          const box = textBox(x, z, text, PIN_FONT);
          pick = { x, z, box };
          if (bodyOverlapOf(box) <= 0.004 && overlapWithPlaced(box, job.comp.id) <= 0.004) break;
        }
        if (!pick) continue;
        placed.push(pick.box);
        pinLabels.push({
          compId: job.comp.id, pin: job.pin, text, x: pick.x, z: pick.z, box: pick.box,
          pinX: job.px, pinZ: job.pz,
          leader: true, connected: job.connected,
        });
      }
    }
  };

  // Part names first (near-part bound below), then connected pins:
  // pin labels have leader lines and a deep staggered search, so
  // they settle around names instead of evicting a name into a wire.
  const names: NameLabel[] = [];
  for (const c of project.components) {
    // One pill carries name + value (browser-318: "Resistor" pill and
    // separate "220Ω" body text split apart and read as two parts).
    const raw = c.type === "resistor"
      ? (c.props.label ?? `${c.props.resistance ?? 220}Ω Resistor`)
      : compLabel(c);
    // Wrap, never truncate: a long name on one line spans the bench
    // and every vertical wire must cross it (lesson-45 "Alert Module
    // (virtual, offline)" was 5.3 units wide). Balanced two lines.
    const text = raw;
    let lines = [raw];
    // Also wrap a long name on a narrow part: one wide line cannot
    // sit beside its own part without reaching a neighbour (lesson-51
    // "Harvest Current" on a 1.35-wide sensor), two short lines can.
    const oneLineW = raw.length * NAME_FONT * 0.62 + 0.1;
    if (raw.length > 17 || oneLineW > partDims(c).w + 1.25) {
      let bestAt = -1; let bestDiff = Infinity;
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] !== " ") continue;
        const diff = Math.abs(i - (raw.length - i - 1));
        if (diff < bestDiff) { bestDiff = diff; bestAt = i; }
      }
      if (bestAt > 0) lines = [raw.slice(0, bestAt), raw.slice(bestAt + 1)];
    }
    const { w, d } = partDims(c);
    const isBoard = BOARD_TYPES.has(c.type);
    // Candidate search as a closure so a two-line wrap can be tried
    // when the one-line name cannot clear the wires (2026-12-20:
    // "Motor Driver" on dense benches — narrower two-line box fits
    // between lanes the wide one-line box cannot).
    const pickName = (linesIn: string[]) => {
    const lines = linesIn;
    const labelW = Math.max(...lines.map((l) => l.length)) * NAME_FONT * 0.62 + 0.1;
    // Several near rows per side so a clean slot exists between wire
    // lanes / pin stubs without fleeing the part (lane pitch 0.22:
    // row steps ~0.32 hop over a lane).
    // Intermediate rows (0.62/0.95/1.28) added 2026-12-20: on dense
    // motor-driver benches every coarse row was crossed by a wire
    // lane or blocked by a neighbour's name; half-lane rows find
    // the free slot between lanes.
    // First rows sit CLOSE to the body (boss 2026-12-21 screenshot:
    // "Buzzer" floated far above its part). Centre 0.37 from the
    // edge = ~0.2 units box-to-body gap; the old 0.46 left a
    // visible no-man's-land, worst on small round parts.
    const sideDefs = [
      { side: "below", x: c.x, z: c.z + d / 2 + 0.37, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 0.37, along: "x" as const },
      { side: "below", x: c.x, z: c.z + d / 2 + 0.54, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 0.54, along: "x" as const },
      { side: "below", x: c.x, z: c.z + d / 2 + 0.78, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 0.78, along: "x" as const },
      { side: "below", x: c.x, z: c.z + d / 2 + 0.95, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 0.95, along: "x" as const },
      { side: "below", x: c.x, z: c.z + d / 2 + 1.12, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 1.12, along: "x" as const },
      { side: "below", x: c.x, z: c.z + d / 2 + 1.28, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 1.28, along: "x" as const },
      { side: "below", x: c.x, z: c.z + d / 2 + 1.45, along: "x" as const },
      { side: "above", x: c.x, z: c.z - d / 2 - 1.45, along: "x" as const },
      { side: "right", x: c.x + w / 2 + labelW / 2 + 0.3, z: c.z, along: "z" as const },
      { side: "left", x: c.x - w / 2 - labelW / 2 - 0.3, z: c.z, along: "z" as const },
    ];
    const ordered = isBoard
      ? [sideDefs[1], sideDefs[0], sideDefs[3], sideDefs[2], sideDefs[5], sideDefs[4], sideDefs[7], sideDefs[6], sideDefs[9], sideDefs[8], sideDefs[11], sideDefs[10], sideDefs[13], sideDefs[12], sideDefs[14], sideDefs[15]]
      : sideDefs;
    type NamePick = { side: string; x: number; z: number; box: Box; score: number; hits: number; gap: number };
    // Owner-clear tiers: a name whose box is nearer another part than
    // its own reads as that part's name (2026-12-20 screenshot:
    // "Left Motor + Wheel" sat over the motor driver, "Scanner Servo"
    // beside the ESP32). Any owner-clear slot — even one briefly over
    // a wire, which the router then re-routes around — beats a
    // wire-free slot that belongs visually to a neighbour.
    const picks: {
      best: NamePick | null; clean: NamePick | null; crowded: NamePick | null;
      bestOwner: NamePick | null; cleanOwner: NamePick | null; crowdedOwner: NamePick | null;
    } = {
      best: null, clean: null, crowded: null,
      bestOwner: null, cleanOwner: null, crowdedOwner: null,
    };
    ordered.forEach((s, sideIdx) => {
      if (!s) return;
      // NEAR-PART INVARIANT (2026-12-20 "Left Motor" clip): a name
      // label never wanders from its part. Candidates stay within
      // 1.6 bench units of the part centre line, and distance costs
      // more than a wire crossing — a near label briefly over a wire
      // makes the router re-route the wire around it on the next
      // routeAndLabel pass, instead of the label fleeing to the bench
      // edge (was: offset ±3.75 at 0.45/unit vs wireHits×4, so
      // "Left Motor + Wheel" sat 3.75 units right of its motor and
      // clipped outside the fitted viewport).
      for (const off of [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4, 0.5, -0.5, 0.6, -0.6, 0.7, -0.7, 0.8, -0.8, 0.9, -0.9, 1, -1, 1.1, -1.1, 1.2, -1.2, 1.3, -1.3, 1.4, -1.4, 1.5, -1.5, 1.6, -1.6, 1.7, -1.7, 1.8, -1.8, 1.9, -1.9, 2, -2, 2.1, -2.1, 2.2, -2.2, 2.3, -2.3, 2.4, -2.4]) {
        // Centre-alignment bound: the name's centre stays over its
        // own part's span (plus a small slide), never centred over a
        // neighbour while only its box edge touches home.
        // Board titles stay centred over their board (boss Lesson-2:
        // "Controller Board" drifted right of the UNO); small parts
        // keep a little slide to dodge pin pills.
        if (Math.abs(off) > (s.along === "x" ? w : d) / 2 + (isBoard ? 0.3 : 0.85)) continue;
        const x = s.along === "x" ? s.x + off : s.x;
        const z = s.along === "z" ? s.z + off : s.z;
        const boxH = lines.length * NAME_FONT * 1.3;
        const box: Box = {
          minX: x - labelW / 2, maxX: x + labelW / 2,
          minZ: z - boxH / 2, maxZ: z + boxH / 2,
        };
        // Hard near-part bound on the true box-to-body gap (a long
        // label may slide further sideways while its box still sits
        // beside the part; a short one may not).
        const gapX = Math.max(c.x - w / 2 - box.maxX, box.minX - (c.x + w / 2), 0);
        const gapZ = Math.max(c.z - d / 2 - box.maxZ, box.minZ - (c.z + d / 2), 0);
        const ownGap = Math.hypot(gapX, gapZ);
        if (ownGap > 1.35) continue;
        // Exact prune: score >= this bound (wire hits only add), so a
        // candidate whose bound cannot beat any filled tier is dead.
        const bound = sideIdx * 0.9 + Math.abs(off) * (isBoard ? 4.2 : 2.6) + ownGap * 2.2;
        if (picks.best && picks.bestOwner && picks.clean && picks.cleanOwner
          && picks.crowded && picks.crowdedOwner
          && bound >= picks.best.score && bound >= picks.bestOwner.score
          && bound >= picks.clean.score && bound >= picks.cleanOwner.score
          && bound >= picks.crowded.score && bound >= picks.crowdedOwner.score) continue;
        // Nearest other part body to this label box.
        let otherGap = Infinity;
        for (const { c: oc, box: ob } of partBoxes) {
          if (oc.id === c.id) continue;
          const ogx = Math.max(ob.minX - box.maxX, box.minX - ob.maxX, 0);
          const ogz = Math.max(ob.minZ - box.maxZ, box.minZ - ob.maxZ, 0);
          otherGap = Math.min(otherGap, Math.hypot(ogx, ogz));
        }
        const ownerClear = ownGap <= otherGap + 0.08;
        const overlap = overlapWithPlaced(box, c.id);
        const hits = wireHits(box);
        // Centre penalty (boss screenshot: LED/Controller Board
        // labels stacked away from their parts): a name stays
        // centred beside its own part unless truly blocked.
        const score = hits * 6 + sideIdx * 0.9 + Math.abs(off) * (isBoard ? 4.2 : 2.6)
          + ownGap * 2.2;
        if (overlap <= 0.004) {
          if (!picks.best || score < picks.best.score) picks.best = { side: s.side, x, z, box, score, hits, gap: ownGap };
          if (ownerClear && (!picks.bestOwner || score < picks.bestOwner.score)) {
            picks.bestOwner = { side: s.side, x, z, box, score, hits, gap: ownGap };
          }
          // Wire-free tier (see pin labels): any near-part slot clear
          // of wires beats a nearer slot over a wire.
          if (hits === 0 && (!picks.clean || score < picks.clean.score)) {
            picks.clean = { side: s.side, x, z, box, score, hits, gap: ownGap };
          }
          if (hits === 0 && ownerClear
            && (!picks.cleanOwner || score < picks.cleanOwner.score)) {
            picks.cleanOwner = { side: s.side, x, z, box, score, hits, gap: ownGap };
          }
        } else {
          const crowdedScore = overlap * 30 + score;
          if (!picks.crowded || crowdedScore < picks.crowded.score) {
            picks.crowded = { side: s.side, x, z, box, score: crowdedScore, hits, gap: ownGap };
          }
          if (ownerClear && (!picks.crowdedOwner || crowdedScore < picks.crowdedOwner.score)) {
            picks.crowdedOwner = { side: s.side, x, z, box, score: crowdedScore, hits, gap: ownGap };
          }
        }
      }
    });
    // Nearest owner-clear slot wins by score (wire hits already cost
    // 6 each): a far wire-free side slot must not pull a board's name
    // across the bench — the router re-routes wires around names.
    // 2026-12-20 label close-out: when the nearest owner-clear slot
    // sits over a wire and a wire-free owner-clear slot exists within
    // a modest score margin, take the wire-free one — repair routing
    // could not clear 7/318 Motor Driver names, and a name over a
    // wire is exactly the garble the boss screenshotted.
    const chosen: NamePick | null =
      picks.bestOwner && picks.bestOwner.hits > 0 && picks.cleanOwner
        && picks.cleanOwner.score <= picks.bestOwner.score + 7
        ? picks.cleanOwner
        : picks.bestOwner && picks.bestOwner.hits > 0 && picks.clean
            && picks.clean.gap <= 0.65
            && picks.clean.score <= picks.bestOwner.score + 7
          ? picks.clean
          : picks.bestOwner ?? picks.cleanOwner
            ?? picks.best ?? picks.clean ?? picks.crowdedOwner ?? picks.crowded;
    return chosen;
    };
    let chosen = pickName(lines);
    if (chosen && chosen.hits > 0 && lines.length === 1 && raw.includes(" ")) {
      let bestAt = -1; let bestDiff = Infinity;
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] !== " ") continue;
        const diff = Math.abs(i - (raw.length - i - 1));
        if (diff < bestDiff) { bestDiff = diff; bestAt = i; }
      }
      if (bestAt > 0) {
        const wrapped = [raw.slice(0, bestAt), raw.slice(bestAt + 1)];
        const alt = pickName(wrapped);
        if (alt && alt.hits === 0) { chosen = alt; lines = wrapped; }
      }
    }
    if (!chosen) continue;
    placed.push(chosen.box);
    const anchorX = Math.min(Math.max(chosen.x, c.x - w / 2), c.x + w / 2);
    const anchorZ = Math.min(Math.max(chosen.z, c.z - d / 2), c.z + d / 2);
    const leaderGap = Math.hypot(
      Math.max(c.x - w / 2 - chosen.box.maxX, chosen.box.minX - (c.x + w / 2), 0),
      Math.max(c.z - d / 2 - chosen.box.maxZ, chosen.box.minZ - (c.z + d / 2), 0),
    );
    names.push({
      compId: c.id, text, lines, x: chosen.x, z: chosen.z,
      box: chosen.box, side: chosen.side,
      anchorX, anchorZ, leader: leaderGap > 0.5,
    });
  }

  placePinJobs(jobs.filter((j) => j.priority >= 3));
  placePinJobs(jobs.filter((j) => j.priority < 3));

  // Collision audit over the final placement.
  const detail: string[] = [];
  const all: Array<{ label: string; box: Box; ownId: string }> = [
    ...pinLabels.map((p) => ({ label: `pin ${p.text}`, box: p.box, ownId: p.compId })),
    ...names.map((n) => ({ label: `name ${n.text}`, box: n.box, ownId: n.compId })),
  ];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i]; const b = all[j];
      if (a && b && overlapArea(a.box, b.box) > 0.004) {
        detail.push(`${a.label} × ${b.label}`);
      }
    }
  }
  for (const item of all) {
    for (const { c, box } of partBoxes) {
      if (c.id === item.ownId && !item.label.startsWith("pin ")) continue;
      if (c.type === "breadboard" && item.label.startsWith("pin ")) continue;
      if (overlapArea(item.box, box) > 0.004) {
        detail.push(`${item.label} over ${compLabel(c)}`);
      }
    }
    if (wireHits(item.box) > 0) detail.push(`${item.label} over wire`);
  }
  return {
    pins: pinLabels, names,
    connectedTotal,
    connectedShown: pinLabels.filter((p) => p.connected).length,
    collisions: detail.length,
    collisionDetail: detail.slice(0, 12),
  };
}

/**
 * Rip-up & re-route: greedy sequential routing leaves avoidable
 * crossings because early wires claim the good lanes. Re-route each
 * crossing/stacked wire one at a time against all the others (fixed),
 * with a heavy crossing penalty, keeping only strict improvements in
 * crossings + stacked length that do not dirty the label plan.
 * Deterministic: involvement order, then wire id.
 */
/** Deterministic work budget: at most this many full routeAllWires
 *  passes per settle, so loading/dropping a project can never freeze
 *  the bench for seconds (boss 2026-12-20 night: slow/stuck). The
 *  generator yields between passes so the app can settle async in
 *  idle slices while fast routes are already on screen. */
interface RouteBudget { left: number }
type Settled = { routes: Map<string, RoutedWire>; plan: LabelPlan };

function* ripUpRoutes(
  project: Project,
  start: Map<string, RoutedWire>,
  startPlan: LabelPlan,
  opts: LabelOptions,
  budget: RouteBudget,
): Generator<void, Settled> {
  const nets = wireNetRoots(project);
  const wireScore = (st: WireStats) => st.crossings + st.stacked * 25;
  let cur = new Map(start);
  let curPlan = startPlan;
  let curStats = wireStats(project, cur);
  if (wireScore(curStats) === 0 || project.wires.length < 2) {
    return { routes: cur, plan: curPlan };
  }
  const obstaclesOf = (plan: LabelPlan): LabelObstacle[] => [
    ...plan.pins.map((pp) => ({ box: pp.box, compId: pp.compId, pin: pp.pin, cost: 8 })),
    ...plan.names.map((n) => ({ box: n.box, compId: n.compId, cost: 40 })),
  ];
  for (const crossingCost of [320, 640]) {
    for (let pass = 0; pass < 2; pass++) {
      // Wires involved in a crossing or stacked run, worst first.
      const involvement = new Map<string, number>();
      const list = [...cur.values()];
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i]; const b = list[j];
          if (!a || !b) continue;
          if (nets.get(a.id) && nets.get(a.id) === nets.get(b.id)) continue;
          const bad = wireCrossings(a.points, b.points)
            + stackedLength(a.points, b.points) * 4;
          if (bad > 0) {
            involvement.set(a.id, (involvement.get(a.id) ?? 0) + bad);
            involvement.set(b.id, (involvement.get(b.id) ?? 0) + bad);
          }
        }
      }
      const queue = [...involvement.entries()]
        .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
        .slice(0, 12)
        .map(([id]) => id);
      if (queue.length === 0) return { routes: cur, plan: curPlan };
      let improved = false;
      for (const id of queue) {
        if (!cur.has(id) || budget.left <= 0) continue;
        budget.left -= 1;
        const fixed = new Map(cur);
        fixed.delete(id);
        const rerouted = routeAllWires(project, obstaclesOf(curPlan), 8, {
          fixedRoutes: fixed, crossingCost,
        });
        yield;
        const cand = new Map(cur);
        for (const [k, v] of rerouted) cand.set(k, v);
        const candStats = wireStats(project, cand);
        if (wireScore(candStats) >= wireScore(curStats)) continue;
        const candPlan = planLabels(project, cand, opts);
        // Never trade a clean label plan for fewer crossings; when the
        // plan is already dirty, do not make it dirtier.
        if (candPlan.collisions > curPlan.collisions) continue;
        if (candPlan.connectedShown < candPlan.connectedTotal) continue;
        cur = cand;
        curPlan = candPlan;
        curStats = candStats;
        improved = true;
        if (wireScore(curStats) === 0) return { routes: cur, plan: curPlan };
      }
      if (!improved) break;
    }
    if (wireScore(curStats) === 0) break;
  }
  return { routes: cur, plan: curPlan };
}

/**
 * Full bench geometry: plan labels, route wires around them, re-plan
 * labels around the wires, then route once more around the settled
 * labels. Keeps whichever pass is cleanest overall (label collisions
 * weigh most, then stacked wires, then crossings).
 */
/**
 * Label repair: when a settled plan still has a label over a wire,
 * re-route only the offending wires with every label box as a hard
 * obstacle (names firmest), keeping strict score improvements.
 * This is what lets a near-part name stay put while the wire lanes
 * around it, instead of the label fleeing to the bench edge.
 */
function* repairLabelWires(
  project: Project,
  start: Map<string, RoutedWire>,
  startPlan: LabelPlan,
  opts: LabelOptions,
  budget: RouteBudget,
): Generator<void, Settled> {
  const scoreOf = (plan: LabelPlan, routes: Map<string, RoutedWire>) => {
    const st = wireStats(project, routes);
    return plan.collisions * 250 + st.stacked * 40 + st.crossings * 1.2;
  };
  let cur = new Map(start);
  let curPlan = startPlan;
  let curScore = scoreOf(curPlan, cur);
  for (let round = 0; round < 4 && curPlan.collisions > 0; round++) {
    const boxes = [...curPlan.names.map((n) => n.box), ...curPlan.pins.map((pp) => pp.box)];
    const offenders: string[] = [];
    for (const r of cur.values()) {
      let hit = false;
      for (let i = 0; i + 1 < r.points.length && !hit; i++) {
        const a = r.points[i]; const b = r.points[i + 1];
        if (a && b && boxes.some((box) => segIntersectsBox(a, b, box))) hit = true;
      }
      if (hit) offenders.push(r.id);
    }
    if (offenders.length === 0) break;
    let improved = false;
    // Candidates: all offenders together first (a wire trapped by a
    // neighbour's lane frees when both move), then one at a time.
    // Label-avoidance cost escalates while crossing cost drops, so a
    // reroute may accept extra crossings to clear a label — the score
    // (collision 250 vs crossing 1.2) still arbitrates acceptance.
    const groups: string[][] = [offenders.slice(0, 12),
      ...offenders.slice(0, 4).map((id) => [id])];
    outer: for (const [nameCost, pinCost, crossCost] of
      [[140, 30, 320], [560, 120, 80]] as const) {
      for (const group of groups) {
        if (budget.left <= 0) break outer;
        budget.left -= 1;
        const fixed = new Map(cur);
        for (const id of group) fixed.delete(id);
        const obstacles: LabelObstacle[] = [
          ...curPlan.pins.map((pp) => ({ box: pp.box, compId: pp.compId, pin: pp.pin, cost: pinCost })),
          ...curPlan.names.map((n) => ({ box: n.box, compId: n.compId, cost: nameCost })),
        ];
        const rerouted = routeAllWires(project, obstacles, 30, {
          fixedRoutes: fixed, crossingCost: crossCost,
        });
        yield;
        const cand = new Map(cur);
        for (const [k, v] of rerouted) cand.set(k, v);
        const candPlan = planLabels(project, cand, opts);
        if (candPlan.connectedShown < candPlan.connectedTotal) continue;
        const candScore = scoreOf(candPlan, cand);
        if (candScore < curScore - 1e-9) {
          cur = cand; curPlan = candPlan; curScore = candScore; improved = true;
          if (curPlan.collisions === 0) break outer;
        }
      }
      if (improved) break;
    }
    if (!improved) break;
  }
  return { routes: cur, plan: curPlan };
}

const routeLabelCache = new Map<string, Settled>();

function routeCacheKey(project: Project, opts: LabelOptions): string {
  return project.components
    .map((c) => `${c.id}:${c.type}:${c.x.toFixed(3)}:${c.z.toFixed(3)}:${c.props.rotation ?? 0}:${c.props.label ?? ""}`)
    .join(";") + "#" + project.wires
    .map((w) => `${w.id}:${w.from.comp}.${w.from.pin}>${w.to.comp}.${w.to.pin}:${w.color}`)
    .join(";") + `#${(opts.pxPerUnit ?? 60) >= 95 ? 1 : 0}:${opts.selectedId ?? ""}:${opts.hoverWireId ?? ""}:${opts.pending ? `${opts.pending.comp}.${opts.pending.pin}` : ""}`;
}

function cacheSettled(key: string, result: Settled): Settled {
  if (routeLabelCache.size >= 8) {
    const first = routeLabelCache.keys().next().value;
    if (first !== undefined) routeLabelCache.delete(first);
  }
  routeLabelCache.set(key, result);
  return result;
}

/** Settled geometry if already computed — never triggers routing.
 *  Fit framing uses this (or fast routes) so it can never freeze. */
export function routeAndLabelCached(
  project: Project, opts: LabelOptions = {},
): Settled | null {
  return routeLabelCache.get(routeCacheKey(project, opts)) ?? null;
}

export function routeAndLabel(
  project: Project, opts: LabelOptions = {},
): Settled {
  // Geometry-keyed memo: Fit framing, the bench render and the QA
  // labs all ask for the same settled geometry; routing is the
  // expensive part and is a pure function of this key.
  const cacheKey = routeCacheKey(project, opts);
  const cached = routeLabelCache.get(cacheKey);
  if (cached) return cached;
  const gen = routeAndLabelSteps(project, opts);
  let step = gen.next();
  while (!step.done) step = gen.next();
  return cacheSettled(cacheKey, step.value);
}

/** Async settle for the live bench: fast routes paint first, this
 *  refines in idle slices and swaps in when done. Returns null when
 *  cancelled (new drag/load) — the caller keeps fast routes. */
export async function routeAndLabelAsync(
  project: Project, opts: LabelOptions = {},
  isCancelled: () => boolean = () => false,
): Promise<Settled | null> {
  const cacheKey = routeCacheKey(project, opts);
  const cached = routeLabelCache.get(cacheKey);
  if (cached) return cached;
  const gen = routeAndLabelSteps(project, opts);
  let step = gen.next();
  while (!step.done) {
    if (isCancelled()) return null;
    await new Promise((r) => setTimeout(r, 0));
    if (isCancelled()) return null;
    step = gen.next();
  }
  return cacheSettled(cacheKey, step.value);
}

function* routeAndLabelSteps(
  project: Project, opts: LabelOptions = {},
): Generator<void, Settled> {
  const budget: RouteBudget = { left: 12 };
  const nominal = planLabels(project, new Map(), opts);
  yield;
  let best: { routes: Map<string, RoutedWire>; plan: LabelPlan; score: number } | null = null;
  // Firm label avoidance first (labels never over wires); the gentle
  // candidate only runs when firm did not already settle clean.
  for (const cost of [12, 4]) {
    let plan = nominal;
    for (let pass = 0; pass < 2; pass++) {
      if (budget.left <= 0) break;
      budget.left -= 1;
      const obstacles: LabelObstacle[] = [
        ...plan.pins.map((p) => ({ box: p.box, compId: p.compId, pin: p.pin })),
        ...plan.names.map((n) => ({ box: n.box, compId: n.compId })),
      ];
      const routes = routeAllWires(project, obstacles, cost, { crossingCost: 12 });
      plan = planLabels(project, routes, opts);
      const stats = wireStats(project, routes);
      const score = plan.collisions * 250 + stats.stacked * 40 + stats.crossings * 1.2;
      if (!best || score < best.score) best = { routes, plan, score };
      yield;
    }
    if (best && best.plan.collisions === 0) {
      const st = wireStats(project, best.routes);
      if (st.stacked === 0) break;
    }
  }
  if (!best) return { routes: new Map(), plan: nominal };
  let cur: Settled = { routes: best.routes, plan: best.plan };
  let curScore = best.score;
  for (let round = 0; round < 2; round++) {
    // Reserve passes for rip-up: label repair alone must not starve
    // crossing removal (budget is shared across the whole settle).
    const repairCap = Math.min(4, budget.left);
    const repairBudget: RouteBudget = { left: repairCap };
    const repaired = yield* repairLabelWires(project, cur.routes, cur.plan, opts, repairBudget);
    budget.left -= repairCap - repairBudget.left;
    const st = wireStats(project, repaired.routes);
    if (st.crossings > 0 || st.stacked > 0) {
      const improved = yield* ripUpRoutes(project, repaired.routes, repaired.plan, opts, budget);
      const ist = wireStats(project, improved.routes);
      const iscore = improved.plan.collisions * 250 + ist.stacked * 40 + ist.crossings * 1.2;
      const rscore = repaired.plan.collisions * 250 + st.stacked * 40 + st.crossings * 1.2;
      const pick = iscore <= rscore ? improved : repaired;
      const pickScore = Math.min(iscore, rscore);
      if (pickScore < curScore - 1e-9) { cur = pick; curScore = pickScore; continue; }
      break;
    }
    const rscore = repaired.plan.collisions * 250 + st.stacked * 40 + st.crossings * 1.2;
    if (rscore < curScore - 1e-9) { cur = repaired; curScore = rscore; continue; }
    break;
  }
  return cur;
}
