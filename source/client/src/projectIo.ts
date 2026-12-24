// KRIYAAVID Circuit Lab — project import/save validation and
// simulation-truth signatures. Pure functions (no DOM), shared by the
// workbench UI and the 2000-Bug Lab so save/import/Serial-truth tests
// exercise the exact code the student hits. Original clean-room code.

import {
COMP_META, canonicalPinId, compLabel, displayPinName, pinDefs, uid,
type Comp, type CompType, type Project,
} from "./circuit";

/** Schema-validate untrusted imported JSON; returns a clean Project or null. */
export function validateImported(raw: unknown): Project | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.name !== "string" || typeof p.code !== "string") return null;
  if (!Array.isArray(p.components) || !Array.isArray(p.wires)) return null;
  if (p.components.length > 200 || p.wires.length > 500 || p.code.length > 60000) return null;
  const types = new Set(Object.keys(COMP_META));
  const comps: Comp[] = [];
  const seenIds = new Set<string>();
  for (const c of p.components as Array<Record<string, unknown>>) {
    if (!c || typeof c.id !== "string" || typeof c.type !== "string" || !types.has(c.type)) return null;
    if (typeof c.x !== "number" || typeof c.z !== "number" || !Number.isFinite(c.x) || !Number.isFinite(c.z)) return null;
    const id = c.id.slice(0, 80);
    if (!id || seenIds.has(id)) return null; // duplicate ids corrupt the netlist
    seenIds.add(id);
    // Sanitise props: only known fields, finite numbers, bounded text.
    const rawProps = (c.props && typeof c.props === "object" ? c.props : {}) as Record<string, unknown>;
    const props: Comp["props"] = {};
    for (const key of ["resistance", "value", "distance", "rotation", "angle", "value2", "vmin", "vmax"] as const) {
      const v = rawProps[key];
      if (typeof v === "number" && Number.isFinite(v)) props[key] = Math.max(-100000, Math.min(100000, v));
    }
    for (const key of ["color", "label", "unit", "variant"] as const) {
      const v = rawProps[key];
      if (typeof v === "string") props[key] = v.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 80);
    }
    comps.push({
      id, type: c.type as CompType,
      x: Math.max(-50, Math.min(50, c.x)), z: Math.max(-50, Math.min(50, c.z)), props,
    });
  }
  const ids = new Set(comps.map((c) => c.id));
  const wires: Project["wires"] = [];
  const seenWireIds = new Set<string>();
  for (const w of p.wires as Array<Record<string, unknown>>) {
    const from = w?.from as Record<string, unknown> | undefined;
    const to = w?.to as Record<string, unknown> | undefined;
    if (!from || !to || typeof from.comp !== "string" || typeof from.pin !== "string") return null;
    if (typeof to.comp !== "string" || typeof to.pin !== "string") return null;
    if (!ids.has(from.comp) || !ids.has(to.comp)) return null;
    const fc = comps.find((c) => c.id === from.comp);
    const tc = comps.find((c) => c.id === to.comp);
    if (!fc || !tc) return null;
    // Stable pin identity: known old/alias endpoints migrate to the
    // canonical pin id. A truly unknown endpoint quarantines ONLY
    // that wire (dropped, bench kept) — never the whole project and
    // never a dangling wire the student is blamed for.
    const fromPin = canonicalPinId(fc.type, from.pin);
    const toPin = canonicalPinId(tc.type, to.pin);
    if (!pinDefs(fc.type).includes(fromPin) || !pinDefs(tc.type).includes(toPin)) continue;
    // Wire ids key rendering and delete-by-id: a duplicated id in an
    // imported file must be regenerated, never kept (deleting one
    // wire would delete its namesake too).
    let wireId = typeof w.id === "string" && w.id ? w.id.slice(0, 80) : uid("wire");
    if (seenWireIds.has(wireId)) wireId = uid("wire");
    seenWireIds.add(wireId);
    wires.push({
      id: wireId,
      from: { comp: from.comp, pin: fromPin },
      to: { comp: to.comp, pin: toPin },
      color: typeof w.color === "string" && /^#[0-9a-fA-F]{6}$/.test(w.color) ? w.color : "#e63946",
    });
  }
  const explanation = Array.isArray(p.explanation)
    ? (p.explanation as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 20)
    : [];
  return { name: p.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 120) || "Imported circuit", components: comps, wires, code: p.code, explanation };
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

