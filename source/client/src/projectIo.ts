// KRIYAAVID Circuit Lab — project import/save validation and
// simulation-truth signatures. Pure functions (no DOM), shared by the
// workbench UI and the 2000-Bug Lab so save/import/Serial-truth tests
// exercise the exact code the student hits. Original clean-room code.

import {
COMP_META, canonicalPinId, compLabel, displayPinName, pinDefs, uid,
type Comp, type CompType, type Project,
} from "./circuit";
import { variantOf } from "./partCatalog";

export interface ImportReport {
  project: Project | null;
  /** Named reason when project is null (which field failed). */
  error: string | null;
  /** Wires dropped, each named — never silently (lane18 B5). */
  droppedWires: string[];
  /** Props/positions corrected to a safe range, each named. */
  fixed: string[];
}

/** Schema-validate untrusted imported JSON with a full report:
 *  dropped wires and corrected props are named, never silent, so a
 *  shared file never loads as a different circuit unannounced. */
export function validateImportedWithReport(raw: unknown): ImportReport {
  const fail = (error: string): ImportReport =>
    ({ project: null, error, droppedWires: [], fixed: [] });
  const droppedWires: string[] = [];
  const fixed: string[] = [];
  if (!raw || typeof raw !== "object") return fail("the file is not a project object");
  const p = raw as Record<string, unknown>;
  if (typeof p.name !== "string") return fail("the project name is missing");
  if (typeof p.code !== "string") return fail("the sketch code is missing");
  if (!Array.isArray(p.components)) return fail("the components list is missing");
  if (!Array.isArray(p.wires)) return fail("the wires list is missing");
  if (p.components.length > 200) return fail(`too many parts (${p.components.length}, limit 200)`);
  if (p.wires.length > 500) return fail(`too many wires (${p.wires.length}, limit 500)`);
  if (p.code.length > 60000) return fail("the sketch code is too long (limit 60000 characters)");
  const types = new Set(Object.keys(COMP_META));
  const comps: Comp[] = [];
  const seenIds = new Set<string>();
  for (const c of p.components as Array<Record<string, unknown>>) {
    if (!c || typeof c.id !== "string" || typeof c.type !== "string") return fail("a part is missing its id or type");
    if (!types.has(c.type)) return fail(`unknown part type "${c.type.slice(0, 40)}"`);
    if (typeof c.x !== "number" || typeof c.z !== "number" || !Number.isFinite(c.x) || !Number.isFinite(c.z)) {
      return fail(`part "${c.id.slice(0, 40)}" has no valid bench position`);
    }
    const id = c.id.slice(0, 80);
    if (!id || seenIds.has(id)) return fail(`duplicate part id "${id}"`); // duplicate ids corrupt the netlist
    seenIds.add(id);
    const type = c.type as CompType;
    const partName = COMP_META[type].name;
    // Sanitise props per field with real ranges (lane18 B5): an
    // absurd value is corrected and named, never kept verbatim.
    const rawProps = (c.props && typeof c.props === "object" ? c.props : {}) as Record<string, unknown>;
    const props: Comp["props"] = {};
    const num = (key: string): number | null => {
      const v = rawProps[key];
      return typeof v === "number" && Number.isFinite(v) ? v : null;
    };
    const clampProp = (key: "value" | "value2" | "distance" | "angle", lo: number, hi: number) => {
      const v = num(key);
      if (v === null) return;
      const clamped = Math.max(lo, Math.min(hi, v));
      if (clamped !== v) fixed.push(`${partName} ${key} ${v} → ${clamped}`);
      props[key] = clamped;
    };
    clampProp("value", 0, 1023);
    clampProp("value2", 0, 1023);
    clampProp("distance", 0, 400);
    clampProp("angle", 0, 180);
    const resistance = num("resistance");
    if (resistance !== null) {
      if (resistance > 0 && resistance <= 10_000_000) props.resistance = resistance;
      else fixed.push(`${partName} resistance ${resistance}Ω removed (must be above 0)`);
    }
    const rotation = num("rotation");
    if (rotation !== null) {
      const snapped = ((Math.round(rotation / 90) * 90) % 360 + 360) % 360;
      if (snapped !== rotation) fixed.push(`${partName} rotation ${rotation}° → ${snapped}°`);
      props.rotation = snapped;
    }
    const vmin = num("vmin");
    const vmax = num("vmax");
    if (vmin !== null && vmax !== null) {
      const lo = Math.max(-100000, Math.min(100000, Math.min(vmin, vmax)));
      const hi = Math.max(-100000, Math.min(100000, Math.max(vmin, vmax)));
      if (lo !== vmin || hi !== vmax) fixed.push(`${partName} range ${vmin}–${vmax} → ${lo}–${hi}`);
      props.vmin = lo; props.vmax = hi;
    } else {
      if (vmin !== null) props.vmin = Math.max(-100000, Math.min(100000, vmin));
      if (vmax !== null) props.vmax = Math.max(-100000, Math.min(100000, vmax));
    }
    for (const key of ["color", "label", "unit", "variant"] as const) {
      const v = rawProps[key];
      if (typeof v !== "string") continue;
      const clean = v.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 80);
      if (key === "color" && !(/^[a-z][a-z ]{0,19}$/i.test(clean) || /^#[0-9a-fA-F]{6}$/.test(clean))) {
        fixed.push(`${partName} colour "${clean.slice(0, 24)}" removed (not a real colour)`);
        continue;
      }
      if (key === "variant") {
        const volts = /(\d+(?:\.\d+)?)\s*V\b/.exec(clean);
        if (/mains/i.test(clean) || (volts && Number(volts[1]) > 24)) {
          fixed.push(`${partName} variant "${clean}" removed (unsafe voltage — low-voltage bench only)`);
          continue;
        }
        const options = variantOf(type)?.options;
        if (options && !options.includes(clean)) {
          fixed.push(`${partName} variant "${clean}" is not a known option — Mentor will ask for the exact one`);
        }
      }
      props[key] = clean;
    }
    const x = Math.max(-11, Math.min(11, c.x));
    const z = Math.max(-8, Math.min(8, c.z));
    if (x !== c.x || z !== c.z) fixed.push(`${partName} was off the bench (${c.x}, ${c.z}) → moved to (${x}, ${z})`);
    comps.push({ id, type, x, z, props });
  }
  const ids = new Set(comps.map((c) => c.id));
  const wires: Project["wires"] = [];
  const seenWireIds = new Set<string>();
  const seenEndpoints = new Set<string>();
  for (const w of p.wires as Array<Record<string, unknown>>) {
    const from = w?.from as Record<string, unknown> | undefined;
    const to = w?.to as Record<string, unknown> | undefined;
    if (!from || !to || typeof from.comp !== "string" || typeof from.pin !== "string"
      || typeof to.comp !== "string" || typeof to.pin !== "string") {
      droppedWires.push("a wire with a missing end");
      continue;
    }
    // Wire refs use the same 80-char id truncation as parts, so a
    // long id still matches its part instead of failing the file.
    const fromComp = from.comp.slice(0, 80);
    const toComp = to.comp.slice(0, 80);
    if (!ids.has(fromComp) || !ids.has(toComp)) {
      droppedWires.push(`wire ${fromComp}:${from.pin} → ${toComp}:${to.pin} (part not in the file)`);
      continue;
    }
    const fc = comps.find((c) => c.id === fromComp);
    const tc = comps.find((c) => c.id === toComp);
    if (!fc || !tc) continue;
    // Stable pin identity: known old/alias endpoints migrate to the
    // canonical pin id. A truly unknown endpoint quarantines ONLY
    // that wire (dropped and named in the report, bench kept) —
    // never the whole project and never silently.
    const fromPin = canonicalPinId(fc.type, from.pin);
    const toPin = canonicalPinId(tc.type, to.pin);
    if (!pinDefs(fc.type).includes(fromPin) || !pinDefs(tc.type).includes(toPin)) {
      droppedWires.push(
        `${COMP_META[fc.type].name} pin ${from.pin} → ${COMP_META[tc.type].name} pin ${to.pin} (pin does not exist)`);
      continue;
    }
    if (fromComp === toComp && fromPin === toPin) {
      droppedWires.push(`${COMP_META[fc.type].name} pin ${fromPin} wired to itself`);
      continue;
    }
    const endpointKey = [`${fromComp}:${fromPin}`, `${toComp}:${toPin}`].sort().join("|");
    if (seenEndpoints.has(endpointKey)) {
      droppedWires.push(
        `duplicate wire ${COMP_META[fc.type].name} ${fromPin} → ${COMP_META[tc.type].name} ${toPin}`);
      continue;
    }
    seenEndpoints.add(endpointKey);
    // Wire ids key rendering and delete-by-id: a duplicated id in an
    // imported file must be regenerated, never kept (deleting one
    // wire would delete its namesake too).
    let wireId = typeof w.id === "string" && w.id ? w.id.slice(0, 80) : uid("wire");
    if (seenWireIds.has(wireId)) wireId = uid("wire");
    seenWireIds.add(wireId);
    wires.push({
      id: wireId,
      from: { comp: fromComp, pin: fromPin },
      to: { comp: toComp, pin: toPin },
      color: typeof w.color === "string" && /^#[0-9a-fA-F]{6}$/.test(w.color) ? w.color : "#e63946",
    });
  }
  const explanation = Array.isArray(p.explanation)
    ? (p.explanation as unknown[])
      .filter((x): x is string => typeof x === "string")
      .slice(0, 20)
      .map((x) => x.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 500))
    : [];
  return {
    project: {
      name: p.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 120) || "Imported circuit",
      components: comps, wires, code: p.code, explanation,
    },
    error: null, droppedWires, fixed,
  };
}

/** Schema-validate untrusted imported JSON; returns a clean Project or null. */
export function validateImported(raw: unknown): Project | null {
  return validateImportedWithReport(raw).project;
}

/** Two-tab saved-projects merge (lane18 B6): union of both maps so
 *  a stale tab's whole-map write can never erase the other tab's
 *  save. Incoming wins per name (it is the newer write), except a
 *  tombstoned name stays deleted. Pure — fault-lab tested. */
export function mergeSavedMaps<T extends Record<string, Project>>(
  current: T, incoming: T, tombstones: string[],
): T {
  const tomb = new Set(tombstones);
  const out: Record<string, Project> = Object.create(null) as Record<string, Project>;
  for (const [name, proj] of Object.entries(current)) {
    if (!tomb.has(name)) out[name] = proj;
  }
  for (const [name, proj] of Object.entries(incoming)) {
    if (!tomb.has(name)) out[name] = proj;
  }
  return out as T;
}

/** Structural signature of everything that changes simulation truth:
 *  code, wires, component set/types and electrical props. Slider values,
 *  distance, position, rotation, colour and label are live inputs /
 *  cosmetics and deliberately excluded — moving a slider recomputes
 *  live, but rewiring or editing code while running must invalidate
 *  stale Serial readings immediately. */
export function simSignature(proj: Project): string {
  return JSON.stringify({
    code: proj.code,
    comps: proj.components.map((c) => [c.id, c.type, c.props.resistance ?? null, c.props.variant ?? null]),
    wires: proj.wires.map((w) => [w.from.comp, w.from.pin, w.to.comp, w.to.pin]).sort(),
  });
}

/** Human-readable diff between the running snapshot and the new project. */
export function describeChange(before: Project, after: Project): string[] {
  const msgs: string[] = [];
  const labelOf = (proj: Project, id: string) => {
    const c = proj.components.find((x) => x.id === id);
    return c ? compLabel(c) : id;
  };
  const key = (w: Project["wires"][number]) => `${w.from.comp}:${w.from.pin}|${w.to.comp}:${w.to.pin}`;
  const afterKeys = new Set(after.wires.map(key));
  const beforeKeys = new Set(before.wires.map(key));
  for (const w of before.wires) {
    if (!afterKeys.has(key(w))) {
      msgs.push(`⚠ DISCONNECTED: ${labelOf(before, w.from.comp)} pin ${displayPinName(w.from.pin)} — wire to ${labelOf(before, w.to.comp)} pin ${displayPinName(w.to.pin)} was removed. Reading is now UNKNOWN — check wiring, reconnect, then press ▶ Run.`);
    }
  }
  for (const w of after.wires) {
    if (!beforeKeys.has(key(w))) {
      msgs.push(`⚠ WIRING CHANGED: ${labelOf(after, w.from.comp)} pin ${displayPinName(w.from.pin)} → ${labelOf(after, w.to.comp)} pin ${displayPinName(w.to.pin)} was connected while running.`);
    }
  }
  const afterIds = new Set(after.components.map((c) => c.id));
  const beforeIds = new Set(before.components.map((c) => c.id));
  for (const c of before.components) {
    if (!afterIds.has(c.id)) msgs.push(`⚠ DISCONNECTED: ${compLabel(c)} was removed from the bench. Its readings are UNKNOWN.`);
  }
  for (const c of after.components) {
    if (!beforeIds.has(c.id)) msgs.push(`⚠ CIRCUIT CHANGED: ${compLabel(c)} was added while running.`);
  }
  if (before.code !== after.code) {
    msgs.push("⚠ CODE CHANGED while running — old Serial output no longer matches your sketch.");
  }
  if (msgs.length === 0) msgs.push("⚠ CIRCUIT CHANGED while running.");
  return msgs;
}

