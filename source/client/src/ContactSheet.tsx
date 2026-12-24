// Hidden dev contact sheet (#/dev/contact-sheet, unlinked from student
// navigation, noindex). Renders every part in the live registry with its
// label OUTSIDE the tile, group/archetype filters, and labels / text-off /
// silhouette / greyscale / true-scale / 32px toggles. Same-silhouette
// groups are generated from the archetype + signature registry (never
// hand-typed) and listed honestly, ignoring printed text.

import { useEffect, useMemo, useState } from "react";
import { COMP_META, type CompType } from "./circuit";
import { GROUP_OF, PART_GROUPS, SHAPE_OF, UNSHAPED } from "./partCatalog";
import { PartArt } from "./PartArt";
import { signatureOf, silhouetteKey } from "./sensorSignature";

export function contactSheetRequested(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hash === "#/dev/contact-sheet";
}

const ALL_TYPES = Object.keys(COMP_META) as CompType[];

export function silhouetteGroups(): { key: string; types: CompType[] }[] {
  const byKey = new Map<string, CompType[]>();
  for (const t of ALL_TYPES) {
    const key = silhouetteKey(t, SHAPE_OF[t]);
    const list = byKey.get(key) ?? [];
    list.push(t);
    byKey.set(key, list);
  }
  return [...byKey.entries()]
    .filter(([, types]) => types.length > 1)
    .map(([key, types]) => ({ key, types }))
    .sort((a, b) => b.types.length - a.types.length || a.key.localeCompare(b.key));
}

/** Near-duplicates: same archetype shape and near-identical aspect,
 *  ignoring printed text and signature variant. */
export function nearDuplicateGroups(): { key: string; types: CompType[] }[] {
  const byKey = new Map<string, CompType[]>();
  for (const t of ALL_TYPES) {
    if (signatureOf(t)) continue; // signature organ separates these
    const m = COMP_META[t];
    const aspect = Math.round((m.w / m.d) * 4) / 4;
    const key = `${SHAPE_OF[t]}@${aspect}`;
    const list = byKey.get(key) ?? [];
    list.push(t);
    byKey.set(key, list);
  }
  return [...byKey.entries()]
    .filter(([, types]) => types.length > 1)
    .map(([key, types]) => ({ key, types }))
    .sort((a, b) => b.types.length - a.types.length || a.key.localeCompare(b.key));
}

function download(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function ContactSheet() {
  const [group, setGroup] = useState("All groups");
  const [shape, setShape] = useState("All archetypes");
  const [query, setQuery] = useState("");
  const [labels, setLabels] = useState(true);
  const [textOff, setTextOff] = useState(false);
  const [silhouette, setSilhouette] = useState(false);
  const [greyscale, setGreyscale] = useState(false);
  const [trueScale, setTrueScale] = useState(false);
  const [tiny, setTiny] = useState(false);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex,nofollow";
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, []);

  const shapes = useMemo(
    () => [...new Set(ALL_TYPES.map((t) => SHAPE_OF[t]))].sort(),
    [],
  );
  const sameSilhouette = useMemo(silhouetteGroups, []);
  const nearDupes = useMemo(nearDuplicateGroups, []);
  const signatureCount = ALL_TYPES.filter((t) => signatureOf(t)).length;
  const maxW = Math.max(...ALL_TYPES.map((t) => COMP_META[t].w));

  const visible = ALL_TYPES.filter((t) => {
    if (group !== "All groups" && GROUP_OF[t] !== group) return false;
    if (shape !== "All archetypes" && SHAPE_OF[t] !== shape) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${COMP_META[t].name} ${t} ${GROUP_OF[t]} ${SHAPE_OF[t]}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const summary = () => ({
    total: ALL_TYPES.length,
    groups: PART_GROUPS.map((g) => ({ group: g, count: ALL_TYPES.filter((t) => GROUP_OF[t] === g).length })),
    signatureParts: signatureCount,
    unshaped: UNSHAPED,
    sameSilhouetteGroups: sameSilhouette,
    nearDuplicateGroups: nearDupes,
    parts: ALL_TYPES.map((t) => ({
      type: t, name: COMP_META[t].name, group: GROUP_OF[t],
      shape: SHAPE_OF[t], silhouette: silhouetteKey(t, SHAPE_OF[t]),
      signature: signatureOf(t)
        ? `${signatureOf(t)?.family}/${signatureOf(t)?.variant} — ${signatureOf(t)?.organ}`
        : null,
      w: COMP_META[t].w, d: COMP_META[t].d,
    })),
  });

  const btn = "inline-flex min-h-11 items-center rounded-full border-2 border-[var(--navy)] bg-[var(--surface)] px-4 py-2 text-sm font-extrabold text-[var(--navy)]";
  const toggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <button type="button" aria-pressed={value} aria-label={`Toggle ${label}`}
      className={`${btn} ${value ? "bg-[var(--navy)] text-white" : ""}`}
      onClick={() => set(!value)}>
      {label}: {value ? "on" : "off"}
    </button>
  );

  return (
    <div className="lab-page-scroll bg-[var(--bg)] text-[var(--text)]">
      <div role="alert" className="border-b-4 border-[var(--gold)] bg-[var(--burgundy)] px-3 py-1 pt-safe text-center text-[10px] font-bold leading-tight text-[var(--warm)] sm:py-1.5 sm:text-sm">
        Dev contact sheet · Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · Contact for price
      </div>
      <main className="mx-auto max-w-[1600px] px-3 py-3 pb-safe sm:px-4">
        <h1 className="text-xl font-extrabold text-[var(--navy)]">
          Contact sheet — all {ALL_TYPES.length} parts
        </h1>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {PART_GROUPS.map((g) => `${g} ${ALL_TYPES.filter((t) => GROUP_OF[t] === g).length}`).join(" · ")} = {ALL_TYPES.length}.
          {" "}{signatureCount} parts carry a signature organ silhouette; {UNSHAPED.length} unshaped.
          Labels sit outside tiles; text-off / silhouette / greyscale / 32px prove shape-only identity.
          Shaded-original procedural art, not photoreal.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-sm font-bold">
            Group{" "}
            <select aria-label="Filter by group" value={group} onChange={(e) => setGroup(e.target.value)}
              className="min-h-11 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-base">
              <option>All groups</option>
              {PART_GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label className="text-sm font-bold">
            Archetype{" "}
            <select aria-label="Filter by archetype" value={shape} onChange={(e) => setShape(e.target.value)}
              className="min-h-11 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-base">
              <option>All archetypes</option>
              {shapes.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="text-sm font-bold">
            Search{" "}
            <input type="search" aria-label="Search parts" value={query}
              onChange={(e) => setQuery(e.target.value)} placeholder="name, type, group…"
              className="min-h-11 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-base" />
          </label>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {toggle("Labels", labels, setLabels)}
          {toggle("Text-off", textOff, setTextOff)}
          {toggle("Silhouette", silhouette, setSilhouette)}
          {toggle("Greyscale", greyscale, setGreyscale)}
          {toggle("True-scale", trueScale, setTrueScale)}
          {toggle("32px tiles", tiny, setTiny)}
          <button type="button" className={btn} aria-label="Export contact sheet JSON"
            onClick={() => download("kriyaavid-contact-sheet.json", JSON.stringify(summary(), null, 2), "application/json")}>
            Export JSON
          </button>
          <button type="button" className={btn} aria-label="Export contact sheet Markdown"
            onClick={() => {
              const s = summary();
              const md = [
                `# KRIYAAVID Circuit Lab — contact sheet (${s.total} parts)`,
                "",
                `Groups: ${s.groups.map((g) => `${g.group} ${g.count}`).join(" · ")}`,
                `Signature-organ parts: ${s.signatureParts} · Unshaped: ${s.unshaped.length}`,
                "",
                "## Same-silhouette groups (generated, ignoring printed text)",
                ...s.sameSilhouetteGroups.map((g) => `- ${g.key}: ${g.types.join(", ")}`),
                "",
                "## Near-duplicate archetype+aspect groups",
                ...s.nearDuplicateGroups.map((g) => `- ${g.key}: ${g.types.join(", ")}`),
                "",
                "Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · Contact for price",
              ].join("\n");
              download("kriyaavid-contact-sheet.md", md, "text/markdown");
            }}>
            Export MD
          </button>
        </div>

        <section aria-label="Same-silhouette groups" className="mt-4 rounded-2xl border-2 border-[var(--gold)] bg-[var(--surface)] p-3">
          <h2 className="text-base font-extrabold text-[var(--navy)]">
            Same-silhouette groups remaining: {sameSilhouette.length}
            {" "}({sameSilhouette.reduce((n, g) => n + g.types.length, 0)} parts)
          </h2>
          {sameSilhouette.length === 0
            ? <p className="mt-1 text-sm">None — every part has a distinct silhouette key.</p>
            : (
              <ul className="mt-1 space-y-1 text-sm">
                {sameSilhouette.map((g) => (
                  <li key={g.key}><strong>{g.key}</strong> ×{g.types.length}: {g.types.join(", ")}</li>
                ))}
              </ul>
            )}
          <h3 className="mt-3 text-sm font-extrabold text-[var(--navy)]">
            Near-duplicate archetype+aspect groups (non-signature): {nearDupes.length}
          </h3>
          <ul className="mt-1 space-y-1 text-sm">
            {nearDupes.map((g) => (
              <li key={g.key}><strong>{g.key}</strong> ×{g.types.length}: {g.types.join(", ")}</li>
            ))}
          </ul>
        </section>

        <p className="mt-3 text-sm font-semibold" role="status">
          Showing {visible.length} of {ALL_TYPES.length} parts
        </p>
        <div className={`mt-2 grid gap-3 ${tiny ? "grid-cols-4 sm:grid-cols-8 lg:grid-cols-12" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"}`}>
          {visible.map((t) => {
            const m = COMP_META[t];
            const sig = signatureOf(t);
            return (
              <figure key={t} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2">
                <div className="flex items-center justify-center overflow-hidden rounded-xl bg-[#fffff0]"
                  style={{ height: tiny ? 40 : 110 }}>
                  <div style={trueScale
                    ? { width: `${Math.max(14, (m.w / maxW) * 100)}%` }
                    : { width: tiny ? 32 : "100%" }}>
                    <PartArt type={t} hideText={textOff} silhouette={silhouette} greyscale={greyscale}
                      className="block h-auto w-full" />
                  </div>
                </div>
                {labels && (
                  <figcaption className="mt-1.5 text-xs leading-snug">
                    <strong className="block text-[13px] text-[var(--navy)]">{m.name}</strong>
                    <span className="block font-mono">{t}</span>
                    <span className="block text-[var(--dim)]">
                      {GROUP_OF[t]} · {SHAPE_OF[t]} · {m.w}×{m.d}
                    </span>
                    <span className="block text-[var(--dim)]">
                      silhouette: {silhouetteKey(t, SHAPE_OF[t])}
                    </span>
                    {sig && <span className="block">{sig.organ}</span>}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
        {visible.length === 0 && <p className="mt-3 text-sm font-semibold">No parts match that filter.</p>}
      </main>
    </div>
  );
}
