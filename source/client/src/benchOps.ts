// KRIYAAVID Circuit Lab — bench operations shared by the UI and the
// Device Check harness (Device-29 lanes A/B). Pure functions over the
// real Project model: wire-endpoint re-drag as ONE undo transaction,
// code↔wire pin mismatch warnings naming both pins, breadboard group
// drag (seated parts move rigidly), tap≠drag threshold, inspector
// wrap/search, and 3D endpoint projection maths. The harness tests
// these exact functions — never a shadow copy.
// Original clean-room code. Std 3–12 · Bengaluru, Karnataka, India ·
// kriyaavid@gmail.com · contact for price. HOLD unpublished.

import {
BOARD_TYPES,
COMP_META,
PI_TYPES,
compLabel,
firmwarePins,
logicalBoardPin,
piGpioPins,
pinDefs,
pinLocalRotated,
type Comp,
type CompType,
type Project,
type WireEnd,
} from "./circuit";

/** Screen-px distance a press must travel before it counts as a drag.
 *  Below this it is a tap/select only and creates no undo step. */
export const DRAG_THRESHOLD_PX = 8;
export function isDragDistance(dxPx: number, dyPx: number): boolean {
  return Math.hypot(dxPx, dyPx) > DRAG_THRESHOLD_PX;
}

/** Move one end of an existing wire to a new pin. Same wire id, same
 *  wire count — a move, never delete+create — so one Undo restores the
 *  original pin exactly. Returns null when the move is a no-op or
 *  would duplicate an existing wire. */
export function moveWireEndpoint(
  project: Project,
  wireId: string,
  end: "from" | "to",
  target: WireEnd,
): Project | null {
  const wire = project.wires.find((w) => w.id === wireId);
  if (!wire) return null;
  const current = wire[end];
  if (current.comp === target.comp && current.pin === target.pin) return null;
  const other = end === "from" ? wire.to : wire.from;
  if (other.comp === target.comp && other.pin === target.pin) return null;
  const dup = project.wires.some((w) => {
    if (w.id === wireId) return false;
    const a = end === "from" ? target : w.from;
    const b = end === "to" ? target : w.to;
    void a;
    void b;
    return (
      (w.from.comp === (end === "from" ? target.comp : wire.from.comp) &&
        w.from.pin === (end === "from" ? target.pin : wire.from.pin) &&
        w.to.comp === (end === "to" ? target.comp : wire.to.comp) &&
        w.to.pin === (end === "to" ? target.pin : wire.to.pin)) ||
      (w.to.comp === (end === "from" ? target.comp : wire.from.comp) &&
        w.to.pin === (end === "from" ? target.pin : wire.from.pin) &&
        w.from.comp === (end === "to" ? target.comp : wire.to.comp) &&
        w.from.pin === (end === "to" ? target.pin : wire.to.pin))
    );
  });
  if (dup) return null;
  return {
    ...project,
    wires: project.wires.map((w) =>
      w.id === wireId ? { ...w, [end]: { comp: target.comp, pin: target.pin } } : w,
    ),
  };
}

/** Code↔wire pin mismatch: the sketch drives/reads a pin with no wire,
 *  while a neighbouring board signal pin is wired but unused by code.
 *  Names BOTH pins (e.g. "sketch uses D9, wire is on D10") so an
 *  endpoint re-drag can never silently run the wrong pin. */
export function codeMismatchWarnings(project: Project): string[] {
  const board = project.components.find((c) => BOARD_TYPES.has(c.type));
  if (!board) return [];
  // Pi Python reports native GPIO pins (I2C = GPIO2/GPIO3); wires
  // on a Pi board are native too. Arduino keeps logical D/A pins.
  const isPi = PI_TYPES.has(board.type);
  const codePins = isPi ? piGpioPins(project.code) : firmwarePins(project.code);
  if (codePins.size === 0) return [];
  const wired = new Map<string, string>(); // logical/native pin -> other part label
  for (const w of project.wires) {
    for (const [mine, theirs] of [
      [w.from, w.to],
      [w.to, w.from],
    ] as const) {
      if (mine.comp !== board.id) continue;
      const logical = isPi ? mine.pin : logicalBoardPin(board.type, mine.pin);
      if (isPi ? !/^GPIO\d+$/.test(logical) : !/^(D\d+|A\d)$/.test(logical)) continue;
      const other = project.components.find((c) => c.id === theirs.comp);
      wired.set(logical, other ? `${compLabel(other)} ${theirs.pin}` : theirs.pin);
    }
  }
  const out: string[] = [];
  const unwiredCode = [...codePins].filter(
    (p) => !wired.has(p) && !(p === "D13" && /\bLED_BUILTIN\b/.test(project.code)),
  );
  const unusedWired = [...wired.keys()].filter((p) => !codePins.has(p));
  for (const cp of unwiredCode) {
    const near = unusedWired[0];
    out.push(
      near
        ? `Code/wire pin mismatch: sketch uses ${cp} but no wire is on ${cp}; the wire is on ${near} (${wired.get(near)}), which the sketch never drives. Move the wire end to ${cp} or change the sketch pin to ${near.replace(/^(?:D|GPIO)/, "")}.`
        : `Code/wire pin mismatch: sketch uses ${cp} but no wire connects ${cp} — that part will not respond.`,
    );
  }
  return out;
}

/** Parts seated on a breadboard: centre inside the board's footprint.
 *  Dragging the breadboard moves the whole rigid group by one delta;
 *  the netlist is untouched by a pure move. */
export function seatedOnBreadboard(project: Project, bb: Comp): Comp[] {
  const m = COMP_META.breadboard;
  return project.components.filter(
    (c) =>
      c.id !== bb.id &&
      !BOARD_TYPES.has(c.type) &&
      Math.abs(c.x - bb.x) <= m.w / 2 &&
      Math.abs(c.z - bb.z) <= m.d / 2,
  );
}

export function moveGroup(
  project: Project,
  ids: ReadonlySet<string>,
  dx: number,
  dz: number,
): Project {
  return {
    ...project,
    components: project.components.map((c) =>
      ids.has(c.id)
        ? {
            ...c,
            x: Math.max(-11, Math.min(11, c.x + dx)),
            z: Math.max(-8, Math.min(8, c.z + dz)),
          }
        : c,
    ),
  };
}

/** Inspector index arithmetic: wraps 206↔1 in both directions. */
export function wrapIndex(index: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return (((index + delta) % total) + total) % total;
}

/** Inspector jump search by name or type id, case/space-insensitive.
 *  Returns matching types in catalogue order; jump is by identity. */
export function searchParts(
  order: CompType[],
  query: string,
  aliases?: Partial<Record<CompType, string>>,
): CompType[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const squash = (v: string) => v.replace(/[^a-z0-9]/g, "");
  const sq = squash(q);
  return order.filter((t) => {
    const hay = `${COMP_META[t].name} ${t.replace(/_/g, " ")} ${aliases?.[t] ?? ""}`.toLowerCase();
    return hay.includes(q) || (sq.length > 1 && squash(hay).includes(sq));
  });
}

/** 3D pin anchor in bench space — the single source both the 3D wire
 *  tube and the 3D pin post derive from (y = pin tip height). */
export const PIN_TIP_Y = 0.62;
export function pinAnchor3D(
  project: Project,
  end: WireEnd,
): [number, number, number] | null {
  const comp = project.components.find((c) => c.id === end.comp);
  if (!comp) return null;
  const [lx, lz] = pinLocalRotated(comp, end.pin);
  return [comp.x + lx, PIN_TIP_Y, comp.z + lz];
}

/** Every wire endpoint must land on its named pin: identity + anchor
 *  agreement between the 2D netlist and the 3D anchors. */
export function endpointIdentityErrors(project: Project): string[] {
  const errs: string[] = [];
  for (const w of project.wires) {
    for (const end of [w.from, w.to]) {
      const comp = project.components.find((c) => c.id === end.comp);
      if (!comp) {
        errs.push(`wire ${w.id} end ${end.pin} points at a missing part`);
        continue;
      }
      if (!pinDefs(comp.type).includes(end.pin)) {
        errs.push(`wire ${w.id} end ${compLabel(comp)} ${end.pin} is not a real pin`);
      }
      const anchor = pinAnchor3D(project, end);
      const [lx, lz] = pinLocalRotated(comp, end.pin);
      if (
        !anchor ||
        Math.abs(anchor[0] - (comp.x + lx)) > 1e-9 ||
        Math.abs(anchor[2] - (comp.z + lz)) > 1e-9
      ) {
        errs.push(`wire ${w.id} 3D endpoint floats off ${compLabel(comp)} ${end.pin}`);
      }
    }
  }
  return errs;
}

/** Deterministic bench hash — the Device Check sandbox proof that a
 *  sweep never mutated the student's bench. */
export function benchHash(project: Project): string {
  const s = JSON.stringify([
    project.components.map((c) => [c.id, c.type, c.x, c.z, c.props]),
    project.wires.map((w) => [w.id, w.from, w.to, w.color]),
    project.code,
  ]);
  let h = 7;
  for (let i = 0; i < s.length; i++) h = ((h * 31 + s.charCodeAt(i)) >>> 0);
  return h.toString(16);
}

/** Pinch zoom scale: clamped 0.25–2.5 (same bounds as Zoom buttons), centred on the pinch midpoint.
 *  Shared by the bench handler and the Device Check sandbox probe —
 *  the probe must never dispatch gestures on the student's live bench. */
export function pinchScale(startK: number, startDist: number, dist: number): number {
  if (!Number.isFinite(startK) || startDist <= 0) return 1;
  return Math.max(0.25, Math.min(2.5, startK * (dist / startDist)));
}
