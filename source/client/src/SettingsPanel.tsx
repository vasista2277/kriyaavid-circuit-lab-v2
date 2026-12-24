// KRIYAAVID Circuit Lab — Settings panel (student + teacher).
// Student Settings: a few plain rows + a small "For teachers" entry
// (a confirm, honestly not a password). Teacher Settings: grouped,
// searchable, instant-apply — no Save button, no placeholder rows:
// every row here changes real behaviour in this build. Toggles always
// show the word On/Off plus an icon, never colour alone. Teacher rows
// are unmounted in student view (this component renders them only
// when teacher mode is on), so nothing teacher-shaped leaks into the
// student DOM. Std 3–12 · Bengaluru, Karnataka, India ·
// kriyaavid@gmail.com · Contact for price. HOLD unpublished preview.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
ALL_PALETTE_GROUPS, COLLECTION_LABELS, FACTORY_SETTINGS, MAX_PROFILES,
loadProfiles, saveProfiles, sanitizeSettings, settingsSummary,
TEXT_SIZES, type ClassProfile, type ClassroomSettings, type CollectionKey, type TextSize,
} from "./classroom";
import { safeGet, safeSet } from "./safeStorage";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[11px] px-4 py-2 text-sm font-bold transition-[background-color,border-color,box-shadow,transform] active:scale-[0.98] disabled:opacity-50";
const btnPrimary = `${btn} bg-[var(--navy)] text-white shadow-[0_6px_16px_rgba(10,28,64,0.22)] hover:bg-[var(--navy2)]`;
const btnSecondary = `${btn} border border-[#cbd5e4] bg-white text-[var(--navy)] shadow-sm hover:border-[var(--navy)] hover:bg-[#f2f5fa]`;
const btnDanger = `${btn} bg-[var(--burgundy)] text-white disabled:opacity-50`;

type Patch = Partial<ClassroomSettings>;

function Row({ label, helper, children }: { label: string; helper: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--border)] py-3 last:border-b-0">
      <div className="min-w-[220px] flex-1">
        <p className="text-[15px] font-bold leading-snug">{label}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-[var(--dim)]">{helper}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on}
      aria-label={`${label}, ${on ? "on" : "off"}`}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-extrabold ${
        on ? "border-black bg-black text-white" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`}
      onClick={() => onChange(!on)}>
      <span aria-hidden="true" className="inline-flex h-6 w-11 items-center rounded-full bg-white/25 px-0.5">
        <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-black transition-transform ${on ? "translate-x-5" : ""}`}>
          {on ? "✓" : "–"}
        </span>
      </span>
      {on ? "✓ On" : "– Off"}
    </button>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          aria-label={`${label}: ${o.label}`}
          className={`inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-sm font-bold ${
            value === o.value
              ? "bg-black text-white"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`}
          onClick={() => onChange(o.value)}>
          {value === o.value ? "✓ " : ""}{o.label}
        </button>
      ))}
    </div>
  );
}

function SelectRow<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <select aria-label={label} value={value}
      className="min-h-11 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
      onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** Arena evidence export v4: runtime-generated BUILD_ID + registry /
 *  forms / catalogue / delta-13 / pins CSVs + prove-everything tables
 *  (318 components/wires/link/run/electrical, OPEN-SUBSET resolution,
 *  migration) + auditable P0. Loaded on demand so student startup
 *  never pays for it. */
function EvidenceExport() {
  const [buildId, setBuildId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    import("./evidence").then((m) => { if (live) setBuildId(m.BUILD_ID); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const run = async (label: string, fn: (m: typeof import("./evidence")) => Promise<string | void> | string | void) => {
    setStatus(`Generating ${label}… (318 projects are built, linked, run and checked — a few seconds)`);
    try {
      const m = await import("./evidence");
      setBuildId(m.BUILD_ID);
      const detail = await fn(m);
      setStatus(detail ?? `${label} downloaded.`);
    } catch {
      setStatus(`${label} could not be generated on this device. Nothing was downloaded.`);
    }
  };
  const btns: Array<[string, (m: typeof import("./evidence")) => Promise<string | void> | string | void]> = [
    ["Evidence bundle (all files, JSON)", async (m) =>
      m.downloadText(`${m.BUILD_ID}-evidence-bundle.json`, await m.evidenceBundleJson(m.istNow()), "application/json")],
    ["Registry 207 CSV", (m) => m.downloadText("02-PARTS-REGISTRY-207.csv", m.registryCsv(), "text/csv")],
    ["Forms 384 CSV", (m) => m.downloadText("03-FORMS-384.csv", m.formsCsv(), "text/csv")],
    ["Delta-13 CSV", (m) => m.downloadText("04-DELTA-13-390-TO-384.csv", m.delta13Csv(), "text/csv")],
    ["Catalogue 318 CSV", (m) => m.downloadText("05-CATALOGUE-318.csv", m.catalogueCsv(), "text/csv")],
    ["Pin-open + subsets CSV", (m) => m.downloadText("08-PIN-OPEN-AND-SUBSETS.csv", m.pinOpenCsv(), "text/csv")],
    ["Project components 318 CSV", (m) => {
      m.downloadText("13-PROJECT-COMPONENTS-318.csv", m.projectComponentsCsv(), "text/csv");
      return `Components: ${m.proofTotals().componentRows} rows across 318 projects`;
    }],
    ["Project wires 318 CSV", (m) => {
      m.downloadText("14-PROJECT-WIRES-318.csv", m.projectWiresCsv(), "text/csv");
      return `Wires: ${m.proofTotals().wireRows} rows, every end LINKED-checked`;
    }],
    ["Project link 318 CSV", (m) => {
      m.downloadText("15-PROJECT-LINK-318.csv", m.projectLinkCsv(), "text/csv");
      return `Link: ${m.proofTotals().linkOk}/318 projects link-ok`;
    }],
    ["Run all 318 + CSV", async (m) => {
      const rows = await m.projectRunRows();
      m.downloadText("16-PROJECT-RUN-318.csv", m.projectRunCsv(rows), "text/csv");
      const pass = rows.filter((r) => r.status === "PASS").length;
      return `Run: ${pass}/318 projects executed twice + Serial captured · rerun ${rows.filter((r) => r.rerunStatus === "MATCH").length}/318 MATCH · random seeded (default seed 1)`;
    }],
    ["Electrical checks 318 CSV", (m) => {
      m.downloadText("17-ELECTRICAL-SUMMARY-318.csv", m.electricalSummaryCsv(), "text/csv");
      m.downloadText("18-ELECTRICAL-DETAIL-318.csv", m.electricalDetailCsv(), "text/csv");
      const c = m.proofTotals().checks;
      return `Electrical: ok ${c.ok} · advice ${c.advice} · warn ${c.warn} · error ${c.error} across 318`;
    }],
    ["OPEN/SUBSET resolution CSV", (m) =>
      m.downloadText("19-OPEN-SUBSET-RESOLUTION.csv", m.openSubsetResolutionCsv(), "text/csv")],
    ["Migration safety CSV", (m) => {
      const rows = m.migrationRowsAuditable();
      m.downloadText("20-MIGRATION-SAFETY.csv", m.migrationCsv(rows), "text/csv");
      return `Migration: ${rows.filter((r) => r.status === "PASS").length}/${rows.length} executed checks pass · rerun ${rows.filter((r) => r.rerun === "MATCH").length}/${rows.length} MATCH`;
    }],
    ["Run P0 fixtures + CSV", async (m) => {
      const rows = await m.runP0Auditable();
      m.downloadText("09-P0-FIXTURES-40.csv", m.p0Csv(rows), "text/csv");
      const s = m.p0Summary(rows);
      const match = rows.filter((r) => r.rerun === "MATCH").length;
      return `P0 fixtures: ${s.pass} pass (${s.auto} auto + ${s.autoLogic} logic) · ${s.fail} fail · rerun ${match}/40 MATCH · ${s.residualDeviceChecks} residual device checks named`;
    }],
  ];
  return (
    <div>
      <p className="text-[13px] font-semibold text-[var(--dim)]" role="status">
        {buildId ? "Evidence files · 207 types · 384 forms · 318 coded projects proved (components/wires/link/run/electrical); 250 no-code proved by QA lab" : "Loading evidence…"}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {btns.map(([label, fn]) => (
          <button key={label} type="button" className={btnSecondary}
            aria-label={`Download ${label}`} onClick={() => void run(label, fn)}>
            {label}
          </button>
        ))}
      </div>
      {status && <p className="mt-2 text-[13px] font-bold text-[var(--navy)]" role="status">{status}</p>}
    </div>
  );
}

interface SettingRow { id: string; search: string; node: ReactNode }
interface Section { title: string; rows: SettingRow[]; danger?: boolean }

export interface TeacherSettingsProps {
  settings: ClassroomSettings;
  /** Apply a patch instantly; returns false when it could not be saved. */
  onChange: (patch: Patch, message: string) => boolean;
  storageNote: string | null;
  savedCount: number;
  canUndoClear: boolean;
  onExitTeacher: () => void;
  onOpenTeacherTools: () => void;
  onExportAllSaved: () => void;
  onClearSaved: () => void;
  onUndoClear: () => void;
  onResetSettings: () => void;
  onResetEverything: () => void;
}

export function TeacherSettings(props: TeacherSettingsProps) {
  const s = props.settings;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<ClassProfile[]>(() => loadProfiles());
  const [profileName, setProfileName] = useState("");
  const [pendingImport, setPendingImport] = useState<ClassroomSettings | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const apply = (patch: Patch, message: string) => {
    const ok = props.onChange(patch, message);
    setStatus(ok ? message : `Couldn't save on this device. ${message} It will reset when this tab closes.`);
  };
  const seg = <T extends string>(label: string, value: T, options: Array<{ value: T; label: string }>,
    make: (v: T) => Patch, message: (v: T) => string) => (
    <Segmented label={label} value={value} options={options}
      onChange={(v) => apply(make(v), message(v))} />
  );
  const tog = (label: string, on: boolean, make: (v: boolean) => Patch, message: (v: boolean) => string) => (
    <Toggle label={label} on={on} onChange={(v) => apply(make(v), message(v))} />
  );

  const visibleCount = Object.values(s.collections).filter(Boolean).length;

  const sections: Section[] = [
    {
      title: "For this class",
      rows: [
        {
          id: "classBand", search: "class std band age year group projects filter",
          node: <Row label="Class for this device"
            helper="Projects opens showing this Std band. Students can still tap another band. On this device.">
            {seg("Class for this device", s.classBand,
              [{ value: "All", label: "All classes" }, { value: "Std 3–5", label: "Std 3–5" },
               { value: "Std 6–8", label: "Std 6–8" }, { value: "Std 9–10", label: "Std 9–10" },
               { value: "Std 11–12", label: "Std 11–12" }],
              (v) => ({ classBand: v }),
              (v) => v === "All" ? "Class set to all classes. Projects will open showing every band."
                : `Class set to ${v}. Projects will open showing ${v}.`)}
          </Row>,
        },
        {
          id: "classLabel", search: "class name label device period room",
          node: <Row label="Class name on this device"
            helper="Only teachers see this, so you can tell shared devices apart. Do not type a student's name. On this device.">
            <input type="text" maxLength={24} value={s.classLabel}
              aria-label="Class name on this device"
              placeholder="e.g. Class 6B — Period 2"
              className="min-h-11 w-52 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
              onChange={(e) => apply({ classLabel: e.target.value }, "Class name updated. Only teachers see it.")} />
          </Row>,
        },
        {
          id: "projectsOpensOn", search: "projects opens start first collection lessons examples",
          node: <Row label="Projects opens on"
            helper="The first collection students see when they tap Projects. Every visible collection stays tappable. On this device.">
            <SelectRow label="Projects opens on" value={s.projectsOpensOn}
              options={(Object.keys(COLLECTION_LABELS) as CollectionKey[])
                .filter((k) => s.collections[k] || k === s.projectsOpensOn)
                .map((k) => ({ value: k, label: COLLECTION_LABELS[k] }))}
              onChange={(v) => apply({ projectsOpensOn: v }, `Projects will open on ${COLLECTION_LABELS[v]}.`)} />
          </Row>,
        },
        {
          id: "mentorMode", search: "mentor mode guided scratch challenge step help",
          node: <Row label="Mentor starts in"
            helper="Every existing project loads with ready code by default in all modes — students build, wire, Run and observe; Mentor never requires coding, and Blocks + Code is editable only if they want, with Restore ready code. Guided is step by step with hints. Scratch is place-and-wire-it-yourself. Challenge is goal only, fewest hints. On this device.">
            {seg("Mentor starts in", s.mentorMode,
              [{ value: "guided", label: "Guided" }, { value: "scratch", label: "Scratch" },
               { value: "challenge", label: "Challenge" }],
              (v) => ({ mentorMode: v }),
              (v) => `Mentor will start in ${v} mode for the next lesson or project.`)}
          </Row>,
        },
        {
          id: "simpleWords", search: "simple words std 3 young reading easy language mentor",
          node: <Row label="Simple words (Std 3 level)"
            helper="Automatic turns simple Mentor words on for Std 3–5 classes. Pin numbers and safety words stay exact. On this device.">
            {seg("Simple words", s.simpleWords,
              [{ value: "auto", label: "Automatic" }, { value: "always", label: "Always on" },
               { value: "never", label: "Always off" }],
              (v) => ({ simpleWords: v }),
              (v) => `Simple words: ${v === "auto" ? "automatic by class" : v === "always" ? "always on" : "always off"}.`)}
          </Row>,
        },
        {
          id: "hints", search: "hints help mentor stuck answer",
          node: <Row label="Mentor hints"
            helper="How many hint levels students can open. “I'm stuck” and Checks always stay. On this device.">
            {seg("Mentor hints", s.hints,
              [{ value: "full", label: "All hints" }, { value: "first", label: "First hint only" },
               { value: "none", label: "No hints" }],
              (v) => ({ hints: v }),
              (v) => v === "full" ? "Students can open all Mentor hints."
                : v === "first" ? "Students can open the first hint only."
                : "Hints are off for students. “I'm stuck” still works.")}
          </Row>,
        },
        {
          id: "solution", search: "solution finished build answer reveal load mentor",
          node: <Row label="“See finished build” in Mentor"
            helper="When students may load the finished build (always marked assisted, always undoable). Teachers can always show it. On this device.">
            {seg("See finished build", s.solution,
              [{ value: "show", label: "Students can" }, { value: "afterHints", label: "After hints" },
               { value: "teacherOnly", label: "Teacher only" }],
              (v) => ({ solution: v }),
              (v) => v === "show" ? "Students can load the finished build from Mentor."
                : v === "afterHints" ? "The finished build appears after students use their hints."
                : "Only teachers can show the finished build.")}
          </Row>,
        },
        {
          id: "prediction", search: "prediction predict question think before building mentor",
          node: <Row label="Prediction before building"
            helper="The “What will happen?” question at the start of Mentor. A prediction is thinking, never marked wrong. On this device.">
            {seg("Prediction before building", s.prediction,
              [{ value: "optional", label: "Optional" }, { value: "required", label: "Required" },
               { value: "off", label: "Off" }],
              (v) => ({ prediction: v }),
              (v) => `Prediction question: ${v}.`)}
          </Row>,
        },
      ],
    },
    {
      title: "Bench and running",
      rows: [
        {
          id: "simSpeed", search: "simulation speed slow fast run time",
          node: <Row label="Simulation speed"
            helper="Starting speed when the lab opens. Students can change it for their session unless settings are locked. On this device.">
            {seg("Simulation speed", String(s.simSpeed),
              [{ value: "0.5", label: "Slow ½×" }, { value: "1", label: "Normal 1×" }, { value: "2", label: "Fast 2×" }],
              (v) => ({ simSpeed: Number(v) }),
              (v) => `Simulation speed set to ${v}×.`)}
          </Row>,
        },
        {
          id: "slowFirstRun", search: "slow first run speed watch",
          node: <Row label="Slow down the first run of each project"
            helper="The first Run after loading a project runs at half speed so students can watch it. Later runs are normal. On this device.">
            {tog("Slow down the first run", s.slowFirstRun,
              (v) => ({ slowFirstRun: v }),
              (v) => v ? "First run of each project will be slow." : "First runs will use the normal speed.")}
          </Row>,
        },
        {
          id: "pinLabels", search: "pin names labels d13 gnd bench wiring",
          node: <Row label="Pin names on the bench"
            helper="Shows each pin's name, like D13 and GND. The part a student taps always shows its pins. On this device.">
            {seg("Pin names on the bench", s.pinLabels,
              [{ value: "always", label: "Always show" }, { value: "selected", label: "Tapped part" },
               { value: "wiring", label: "While wiring" }],
              (v) => ({ pinLabels: v }),
              (v) => `Pin names: ${v === "always" ? "always shown" : v === "selected" ? "shown on the tapped part" : "shown while wiring"}.`)}
          </Row>,
        },
        {
          id: "partLabels", search: "part names labels bench components",
          node: <Row label="Part names on the bench"
            helper="Name labels under placed parts. Palette and inspector names always stay full. On this device.">
            {seg("Part names on the bench", s.partLabels,
              [{ value: "always", label: "Always show" }, { value: "selected", label: "Tapped part" }],
              (v) => ({ partLabels: v }),
              (v) => v === "always" ? "Part names always show on the bench." : "Part names show on the tapped part.")}
          </Row>,
        },
        {
          id: "wireColourNames", search: "wire colour color names red words",
          node: <Row label="Wire colour names"
            helper="The selected wire says its colour in words, not swatch alone. Screen readers always hear it. On this device.">
            {tog("Wire colour names", s.wireColourNames,
              (v) => ({ wireColourNames: v }),
              (v) => v ? "Wire colours are named in words." : "Wire colour words are hidden; the swatch stays.")}
          </Row>,
        },
        {
          id: "autoSeparate", search: "separate tidy overlap arrange load project bench",
          node: <Row label="Separate parts neatly when a project loads"
            helper="Loaded projects spread out so nothing overlaps. A student's own restored bench is never moved. On this device.">
            {tog("Separate parts when a project loads", s.autoSeparate,
              (v) => ({ autoSeparate: v }),
              (v) => v ? "Projects will load with parts separated neatly." : "Projects will load exactly as built, even if parts overlap.")}
          </Row>,
        },
        {
          id: "gridSnap", search: "snap grid align drag neat rows",
          node: <Row label="Snap parts to a grid"
            helper="Parts line up gently when a student finishes dragging. Snapping never causes overlap. On this device.">
            {tog("Snap parts to a grid", s.gridSnap,
              (v) => ({ gridSnap: v }),
              (v) => v ? "Parts will snap to a grid when dropped." : "Parts stay exactly where students drop them.")}
          </Row>,
        },
        {
          id: "benchFit", search: "bench view fit whole circuit zoom load",
          node: <Row label="See the whole circuit when a project loads"
            helper="Frames the whole loaded circuit in the bench. A student's own restored bench keeps its view. On this device.">
            {tog("See the whole circuit on load", s.benchFit,
              (v) => ({ benchFit: v }),
              (v) => v ? "Loaded projects will fit the whole circuit in view." : "Loaded projects keep the current bench view.")}
          </Row>,
        },
        {
          id: "askBeforeEmpty", search: "empty bench clear confirm ask new delete",
          node: <Row label="Ask before emptying the bench"
            helper="Never ask (one tap), always ask, or ask only when the bench has unsaved work. Undo always brings the bench back. On this device.">
            {seg("Ask before emptying the bench", s.askBeforeEmpty,
              [{ value: "never", label: "Never ask" }, { value: "always", label: "Always ask" }, { value: "unsaved", label: "Only if not saved" }],
              (v) => ({ askBeforeEmpty: v }),
              (v) => v === "always" ? "Emptying the bench always asks first." : v === "unsaved" ? "Emptying asks only when work is not saved." : "Emptying is one tap; Undo restores.")}
          </Row>,
        },
      ],
    },
    {
      title: "Help and checking",
      rows: [
        {
          id: "blocksCode", search: "blocks code together sketch editor programming",
          node: <Row label="Code opens as"
            helper="Existing projects load ready code by default; Blocks + Code is visible and editable for students (optional changes, Restore ready code), and own new projects are fully editable. Blocks and code are the same program, synced both ways. This setting only picks what Code opens as first. On this device.">
            {seg("Code opens as", s.blocksCode,
              [{ value: "together", label: "Blocks + Code" }, { value: "blocks", label: "Blocks only" },
               { value: "code", label: "Code only" }],
              (v) => ({ blocksCode: v }),
              (v) => `Code will open as ${v === "together" ? "Blocks + Code together" : v === "blocks" ? "Blocks only" : "Code only"}.`)}
          </Row>,
        },
        {
          id: "codeTextSize", search: "code text size font editor serial bigger",
          node: <Row label="Code and Serial text size"
            helper="Bigger code and message-window text. Sketch, Serial and Checks still scroll on their own. On this device.">
            {seg("Code and Serial text size", s.codeTextSize,
              [{ value: "normal", label: "Normal" }, { value: "large", label: "Large" }, { value: "xl", label: "Extra large" }],
              (v) => ({ codeTextSize: v }),
              (v) => `Code and Serial text: ${v === "xl" ? "extra large" : v}.`)}
          </Row>,
        },
        {
          id: "checksStudent", search: "checks wording plain pin detail fix words",
          node: <Row label="Checks wording for students"
            helper="Plain words, or plain words plus the exact pin name in each fix. The verdict never changes. On this device.">
            {seg("Checks wording for students", s.checksStudent,
              [{ value: "plain", label: "Plain words" }, { value: "pinDetail", label: "Plain + pin names" }],
              (v) => ({ checksStudent: v }),
              (v) => v === "plain" ? "Student Checks use plain words." : "Student Checks add exact pin names.")}
          </Row>,
        },
        {
          id: "teacherDetailedChecks", search: "checks detailed teacher wording raw",
          node: <Row label="Detailed Checks for teachers"
            helper="Teachers see the full technical Checks list. Students always get plain words. Only while teacher mode is on.">
            {tog("Detailed Checks for teachers", s.teacherDetailedChecks,
              (v) => ({ teacherDetailedChecks: v }),
              (v) => v ? "Teachers see detailed Checks." : "Teachers see the same plain Checks as students.")}
          </Row>,
        },
        {
          id: "serialTimestamps", search: "serial timestamps time message window teacher",
          node: <Row label="Serial timestamps for teachers"
            helper="Each new Serial line gets its run time in teacher view. It never makes an old reading look live. Only while teacher mode is on.">
            {tog("Serial timestamps for teachers", s.serialTimestamps,
              (v) => ({ serialTimestamps: v }),
              (v) => v ? "New Serial lines will show run timestamps for teachers." : "Serial timestamps are off.")}
          </Row>,
        },
        {
          id: "serialRaw", search: "serial raw values adc pwm teacher numbers",
          node: <Row label="Raw sensor values for teachers"
            helper="Part sliders also show the raw number (like raw 512 of 1023) in teacher view. Students keep plain labels. Only while teacher mode is on.">
            {tog("Raw sensor values for teachers", s.serialRaw,
              (v) => ({ serialRaw: v }),
              (v) => v ? "Teachers see raw sensor values beside plain labels." : "Raw sensor values are hidden.")}
          </Row>,
        },
        {
          id: "serialExport", search: "serial export download log teacher evidence",
          node: <Row label="Download Serial log for teachers"
            helper="Adds a teacher-only Serial download. The file states STALE or UNKNOWN when readings are not live. Only while teacher mode is on.">
            {tog("Download Serial log for teachers", s.serialExport,
              (v) => ({ serialExport: v }),
              (v) => v ? "Teachers can download the Serial log." : "Serial download is off.")}
          </Row>,
        },
        {
          id: "serialOnRun", search: "serial on run open bench dominant panel",
          node: <Row label="Open Serial when Run is pressed"
            helper="Off (standard): Run never shrinks the bench — Serial opens only when tapped. On: Run opens Serial only if the code actually prints. Either way Mentor and Serial never sit side by side squeezing the bench.">
            {tog("Open Serial when Run is pressed", s.serialOnRun,
              (v) => ({ serialOnRun: v }),
              (v) => v ? "Run will open Serial when the code prints." : "Run keeps the bench big; Serial opens only when tapped.")}
          </Row>,
        },
        {
          id: "presentLock", search: "present lock projector bench big panels collapse",
          node: <Row label="Present-lock (biggest bench)"
            helper="Collapses every panel so the bench takes at least 85% of the screen for presenting. Panels still open one at a time when tapped; nothing auto-expands.">
            {tog("Present-lock (biggest bench)", s.presentLock,
              (v) => ({ presentLock: v }),
              (v) => v ? "Present-lock on — panels collapsed, bench biggest." : "Present-lock off.")}
          </Row>,
        },
        {
          id: "resetLayout", search: "reset layout panels bench dominant default",
          node: <Row label="Reset panel layout"
            helper="Back to the standard layout: bench biggest, parts palette only on wide screens, Mentor and Serial closed until tapped. Applies on next load; your circuits are untouched.">
            <button type="button" className={btnSecondary} aria-label="Reset panel layout to standard"
              onClick={() => {
                try { window.localStorage.removeItem("kriyaavid-layout-v1"); } catch { /* storage blocked */ }
              }}>
              Reset layout
            </button>
          </Row>,
        },
        {
          id: "mentorPanelDesktop", search: "mentor panel open closed big screen desktop rail",
          node: <Row label="Mentor panel on big screens"
            helper="Open beside the bench when the lab loads on a big screen. Phones always load with Mentor closed. On this device.">
            {seg("Mentor panel on big screens", s.mentorPanelDesktop,
              [{ value: "closed", label: "Closed" }, { value: "open", label: "Open beside bench" }],
              (v) => ({ mentorPanelDesktop: v }),
              (v) => v === "open" ? "Mentor will open beside the bench on big screens." : "Mentor stays closed until tapped.")}
          </Row>,
        },
        {
          id: "readAloud", search: "read aloud voice speak mentor steps audio",
          node: <Row label="Read Mentor steps aloud"
            helper="Only when tapped, or read each new step automatically after the student's first tap in Mentor. On this device.">
            {seg("Read Mentor steps aloud", s.readAloud,
              [{ value: "tap", label: "Only when tapped" }, { value: "auto", label: "Each new step" }],
              (v) => ({ readAloud: v }),
              (v) => v === "auto" ? "New Mentor steps will be read aloud." : "Mentor steps read aloud only when tapped.")}
          </Row>,
        },
        {
          id: "readingSpeed", search: "reading speed voice aloud slow fast",
          node: <Row label="Reading speed"
            helper="How fast read-aloud speaks. Same words at every speed. On this device.">
            {seg("Reading speed", s.readingSpeed,
              [{ value: "slow", label: "Slow" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Fast" }],
              (v) => ({ readingSpeed: v }),
              (v) => `Reading speed: ${v}.`)}
          </Row>,
        },
      ],
    },
    {
      title: "Screen and sound",
      rows: [
        {
          id: "sound", search: "sound volume buzzer beep quiet mute audio",
          node: <Row label="Circuit sound"
            helper="Buzzer and beep sound when the lab opens. For a quiet classroom, choose Off. On this device.">
            {seg("Circuit sound", s.sound,
              [{ value: "on", label: "On" }, { value: "quiet", label: "Quiet" }, { value: "off", label: "Off" }],
              (v) => ({ sound: v }),
              (v) => `Circuit sound: ${v}.`)}
          </Row>,
        },
        {
          id: "projector", search: "projector big display class show screen large",
          node: <Row label="Projector mode"
            helper="Big text, big labels and a calm screen for showing the class. Turning it off restores your other choices. On this device.">
            {tog("Projector mode", s.projector,
              (v) => ({ projector: v }),
              (v) => v ? "Projector mode on: big text and labels." : "Projector mode off.")}
          </Row>,
        },
        {
          id: "textSize", search: "text size small smaller bigger letters font reading normal",
          node: <Row label="Text size"
            helper="Make words and buttons smaller or bigger. Normal is in the middle — the usual size; smaller sizes are before it. Students can change this for themselves. On this device.">
            <span className="flex flex-wrap items-center gap-1.5">
              {seg("Text size", s.textSize, TEXT_SIZES,
                (v) => ({ textSize: v }),
                (v) => `Text size: ${TEXT_SIZES.find((t) => t.value === v)?.label ?? v}. Normal is in the middle if you want it back.`)}
              <button type="button" className={btnSecondary} aria-label="Back to Normal size"
                onClick={() => apply({ textSize: "normal" }, "Text size: Normal, the usual size in the middle.")}>
                ↺ Back to Normal size
              </button>
            </span>
          </Row>,
        },
        {
          id: "strongContrast", search: "contrast strong bright classroom projector readable",
          node: <Row label="Strong contrast"
            helper="Darker text and stronger borders for bright classrooms. Brand colours deepen, never black-and-white. On this device.">
            {tog("Strong contrast", s.strongContrast,
              (v) => ({ strongContrast: v }),
              (v) => v ? "Strong contrast on." : "Strong contrast off.")}
          </Row>,
        },
        {
          id: "reduceMotion", search: "reduce movement motion animation calm flashing",
          node: <Row label="Reduce movement"
            helper="Calmer screen: highlights become still outlines and panels stop sliding. Safety banners never animate. On this device.">
            {seg("Reduce movement", s.reduceMotion,
              [{ value: "device", label: "Follow device" }, { value: "always", label: "Always reduce" },
               { value: "full", label: "Full movement" }],
              (v) => ({ reduceMotion: v }),
              (v) => `Movement: ${v === "device" ? "follows this device" : v === "always" ? "always reduced" : "full"}.`)}
          </Row>,
        },
      ],
    },
    {
      title: "Projects and saving",
      rows: [
        {
          id: "collections", search: "collections visible hide lessons classic new more examples pi my projects access",
          node: <Row label="Collections students can see"
            helper="Hidden collections simply are not there for students. Nothing is deleted, and saved work still opens. Keep at least one on. On this device.">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(COLLECTION_LABELS) as CollectionKey[]).map((k) => (
                <button key={k} type="button" role="switch" aria-checked={s.collections[k]}
                  aria-label={`${COLLECTION_LABELS[k]} collection, ${s.collections[k] ? "visible to students" : "hidden from students"}`}
                  className={`inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-sm font-bold ${
                    s.collections[k] ? "bg-black text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}
                  onClick={() => {
                    if (s.collections[k] && visibleCount <= 1) {
                      setStatus("Keep at least one collection for students.");
                      return;
                    }
                    const next = { ...s.collections, [k]: !s.collections[k] };
                    apply({ collections: next },
                      next[k] ? `${COLLECTION_LABELS[k]} is visible to students.`
                        : `${COLLECTION_LABELS[k]} is hidden from students. Nothing was deleted.`);
                  }}>
                  {s.collections[k] ? "✓ " : "– "}{COLLECTION_LABELS[k]}
                </button>
              ))}
            </div>
          </Row>,
        },
        {
          id: "piAccess", search: "raspberry pi access std 9 12 senior python",
          node: <Row label="Raspberry Pi projects"
            helper="Pi projects are Std 9–12. Teacher demo only hides them from every student; open to all removes the band gate. On this device.">
            {seg("Raspberry Pi projects", s.piAccess,
              [{ value: "std912", label: "Std 9–12 only" }, { value: "teacherOnly", label: "Teacher demo only" },
               { value: "all", label: "Open to all" }],
              (v) => ({ piAccess: v }),
              (v) => v === "std912" ? "Raspberry Pi projects stay Std 9–12."
                : v === "teacherOnly" ? "Raspberry Pi projects are teacher demo only."
                : "Raspberry Pi projects are open to all classes.")}
          </Row>,
        },
        {
          id: "paletteScope", search: "palette parts restrict band groups tiles access",
          node: <Row label="Parts palette"
            helper="All parts, only your class band's groups, or groups you pick. Parts already on the bench are never removed. On this device.">
            {seg("Parts palette", s.paletteScope,
              [{ value: "all", label: "All parts" }, { value: "band", label: "My Std band only" },
               { value: "groups", label: "Groups I pick" }],
              (v) => ({ paletteScope: v }),
              (v) => v === "all" ? "Students see all parts in the palette."
                : v === "band" ? "Palette shows your class band's part groups."
                : "Palette shows the groups you pick below.")}
          </Row>,
        },
        ...(s.paletteScope === "groups" ? [{
          id: "paletteGroups", search: "palette groups pick controllers sensors outputs",
          node: <Row label="Palette groups students can add from"
            helper="Controllers and breadboard basics always stay, so lessons can always run. On this device.">
            <div className="flex flex-wrap gap-1.5">
              {ALL_PALETTE_GROUPS.map((g) => {
                const on = s.paletteGroups.includes(g);
                const lockedGroup = g === "Microcontrollers" || g === "Breadboards & Wires";
                return (
                  <button key={g} type="button" role="switch" aria-checked={on}
                    aria-label={`${g} palette group, ${on ? "shown" : "hidden"}${lockedGroup ? ", always shown" : ""}`}
                    className={`inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-sm font-bold ${
                      on ? "bg-black text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}
                    onClick={() => {
                      if (lockedGroup) { setStatus(`${g} always stays, so every lesson can run.`); return; }
                      const next = on ? s.paletteGroups.filter((x) => x !== g) : [...s.paletteGroups, g];
                      apply({ paletteGroups: next }, on ? `${g} hidden from the palette.` : `${g} shown in the palette.`);
                    }}>
                    {on ? "✓ " : "– "}{g}
                  </button>
                );
              })}
            </div>
          </Row>,
        }] : []),
        {
          id: "exportAccess", search: "export download project file students teacher",
          node: <Row label="Download project file"
            helper="Students downloading their own work, or teacher only. Files never contain teacher settings. On this device.">
            {seg("Download project file", s.exportAccess,
              [{ value: "students", label: "Students can" }, { value: "teacherOnly", label: "Teacher only" }],
              (v) => ({ exportAccess: v }),
              (v) => v === "students" ? "Students can download their project file." : "Project download is teacher only.")}
          </Row>,
        },
        {
          id: "importAccess", search: "import bring project file open students teacher",
          node: <Row label="Bring in a project file"
            helper="Imported files are checked first and land stopped, never auto-run. On this device.">
            {seg("Bring in a project file", s.importAccess,
              [{ value: "students", label: "Students can" }, { value: "teacherOnly", label: "Teacher only" }],
              (v) => ({ importAccess: v }),
              (v) => v === "students" ? "Students can bring in a project file." : "Bringing in project files is teacher only.")}
          </Row>,
        },
        {
          id: "lockSettings", search: "lock settings students cannot change class mentor sound speed",
          node: <Row label="Lock these settings for students"
            helper="Students can still use everything — Run, Checks and saving never lock. They just cannot change class, Mentor mode, sound or speed for the next class. On this device.">
            {tog("Lock these settings for students", s.lockSettings,
              (v) => ({ lockSettings: v }),
              (v) => v ? "Settings are locked for students. Run, Checks and saving still work."
                : "Settings are unlocked for students.")}
          </Row>,
        },
        {
          id: "autoExit", search: "auto exit teacher mode idle timeout walk away session",
          node: <Row label="Turn teacher mode off when idle"
            helper="Teacher mode is session-only and off on every fresh load. This also turns it off if you walk away, with a warning first. On this device.">
            {seg("Turn teacher mode off when idle", String(s.autoExitMinutes),
              [{ value: "0", label: "Never" }, { value: "10", label: "After 10 min" }, { value: "30", label: "After 30 min" }],
              (v) => ({ autoExitMinutes: Number(v) }),
              (v) => v === "0" ? "Teacher mode stays on until you exit or reload."
                : `Teacher mode will turn off after ${v} idle minutes, with a warning.`)}
          </Row>,
        },
        {
          id: "profiles", search: "profiles saved setups classes periods swap copy settings",
          node: <Row label="Saved setups for different classes"
            helper={`Save this whole setup and swap between periods on a shared device. Up to ${MAX_PROFILES} setups, on this device only.`}>
            <div className="flex w-full flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                <input type="text" maxLength={40} value={profileName}
                  aria-label="Name for this saved setup"
                  placeholder="e.g. Std 4 — Tuesday"
                  className="min-h-11 w-52 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
                  onChange={(e) => setProfileName(e.target.value)} />
                <button type="button" className={btnSecondary}
                  aria-label="Save this setup"
                  onClick={() => {
                    const name = profileName.trim() || s.classLabel.trim() || `Setup ${profiles.length + 1}`;
                    if (profiles.length >= MAX_PROFILES && !profiles.some((p) => p.name === name)) {
                      setStatus(`You already have ${MAX_PROFILES} saved setups. Delete one first.`);
                      return;
                    }
                    const next = [...profiles.filter((p) => p.name !== name), { name, settings: s }];
                    setProfiles(next);
                    setProfileName("");
                    setStatus(saveProfiles(next)
                      ? `Setup “${name}” saved on this device.`
                      : `Setup “${name}” is ready this session, but this browser is not saving it.`);
                  }}>
                  Save this setup
                </button>
              </div>
              {profiles.map((p) => (
                <div key={p.name} className="flex flex-wrap items-center gap-1.5">
                  <span className="min-w-[160px] flex-1 text-sm font-bold">{p.name}
                    <span className="block text-xs font-semibold text-[var(--dim)]">{settingsSummary(p.settings)}</span>
                  </span>
                  <button type="button" className={btnPrimary} aria-label={`Use setup ${p.name}`}
                    onClick={() => apply({ ...p.settings }, `Setup “${p.name}” is now in use.`)}>
                    Use
                  </button>
                  <button type="button" className={btnSecondary}
                    aria-label={confirm === `profile:${p.name}` ? `Confirm delete setup ${p.name}` : `Delete setup ${p.name}`}
                    onClick={() => {
                      if (confirm !== `profile:${p.name}`) { setConfirm(`profile:${p.name}`); return; }
                      setConfirm(null);
                      const next = profiles.filter((x) => x.name !== p.name);
                      setProfiles(next);
                      saveProfiles(next);
                      setStatus(`Setup “${p.name}” deleted. Current settings did not change.`);
                    }}>
                    {confirm === `profile:${p.name}` ? "Delete?" : "Delete"}
                  </button>
                </div>
              ))}
              {profiles.length === 0 && (
                <p className="text-sm text-[var(--dim)]">No saved setups yet.</p>
              )}
            </div>
          </Row>,
        },
        {
          id: "settingsFile", search: "copy settings another device download load file transfer",
          node: <Row label="Copy settings to another device"
            helper="Download a settings file here, load it on the next device. It carries settings only — it can never turn teacher tools on.">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className={btnSecondary} aria-label="Download settings file"
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ app: "KRIYAAVID Circuit Lab", settings: s }, null, 2)],
                    { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "kriyaavid-classroom-settings.json";
                  a.click();
                  URL.revokeObjectURL(url);
                  setStatus("Settings file downloaded. Load it on the other device from this same row.");
                }}>
                Download settings file
              </button>
              <button type="button" className={btnSecondary} aria-label="Load settings file"
                onClick={() => fileRef.current?.click()}>
                Load settings file
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only"
                aria-label="Choose a settings file to load"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  void f.text().then((text) => {
                    try {
                      const parsed: unknown = JSON.parse(text);
                      const inner = parsed && typeof parsed === "object" && !Array.isArray(parsed)
                        && "settings" in (parsed as Record<string, unknown>)
                        ? (parsed as Record<string, unknown>).settings
                        : parsed;
                      setPendingImport(sanitizeSettings(inner));
                    } catch {
                      setStatus("That file could not be read as a settings file. Nothing changed.");
                    }
                  });
                }} />
            </div>
            {pendingImport && (
              <div role="alertdialog" aria-label="Use these settings from the file?"
                className="mt-2 w-full rounded-xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-2">
                <p className="text-sm font-bold">This file sets: {settingsSummary(pendingImport)}. Use these?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btnPrimary}
                    onClick={() => { apply({ ...pendingImport }, "Settings from the file are now in use. Teacher tools were not turned on by the file."); setPendingImport(null); }}>
                    Use these settings
                  </button>
                  <button type="button" className={btnSecondary} onClick={() => setPendingImport(null)}>
                    Keep my settings
                  </button>
                </div>
              </div>
            )}
          </Row>,
        },
      ],
    },
    {
      title: "Teacher tools",
      rows: [
        {
          id: "teacherTools", search: "teacher tools labs checking counts diagnostics qa",
          node: <Row label="Teacher checking tools"
            helper="Checking labs and counts live here and only here: 207 parts · 568 catalogue items (318 coded + 250 no-code). Students never see them. Only while teacher mode is on.">
            <button type="button" className={btnPrimary} aria-label="Open teacher tools"
              onClick={props.onOpenTeacherTools}>
              Open teacher tools
            </button>
          </Row>,
        },
        {
          id: "evidence", search: "evidence arena build id registry forms catalogue csv delta pins p0 fixtures export",
          node: <Row label="Lab records export (teacher)"
            helper="Download the lab records: parts list, project list, wiring and test results as CSV files. Anything not tested on a real device is marked not-run.">
            <EvidenceExport />
          </Row>,
        },
      ],
    },
    {
      title: "Reset",
      danger: true,
      rows: [
        {
          id: "clearSaved", search: "clear delete saved projects remove work danger",
          node: <Row label="Delete all saved projects on this device"
            helper={`${props.savedCount} saved project${props.savedCount === 1 ? "" : "s"} on this device. Export them first if you need them. You can undo straight after.`}>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className={btnSecondary} aria-label="Export all saved projects first"
                disabled={props.savedCount === 0} onClick={props.onExportAllSaved}>
                Export all first
              </button>
              {confirm !== "clearSaved" ? (
                <button type="button" className={btnDanger} aria-label="Delete all saved projects on this device"
                  disabled={props.savedCount === 0}
                  onClick={() => setConfirm("clearSaved")}>
                  Delete all saved projects
                </button>
              ) : (
                <>
                  <button type="button" className={btnDanger}
                    aria-label={`Confirm delete ${props.savedCount} saved projects`}
                    onClick={() => { setConfirm(null); props.onClearSaved(); setStatus("Saved projects deleted on this device. Undo is below if you need them back."); }}>
                    Delete {props.savedCount} projects
                  </button>
                  <button type="button" className={btnSecondary} onClick={() => setConfirm(null)}>
                    Keep them
                  </button>
                </>
              )}
              {props.canUndoClear && (
                <button type="button" className={btnPrimary} aria-label="Undo delete saved projects"
                  onClick={() => { props.onUndoClear(); setStatus("Saved projects are back."); }}>
                  Undo delete
                </button>
              )}
            </div>
          </Row>,
        },
        {
          id: "resetSettings", search: "reset settings defaults standard start again",
          node: <Row label="Reset settings to defaults"
            helper="Puts every setting above back to how it started. Your bench and saved projects are not touched. On this device.">
            {confirm !== "resetSettings" ? (
              <button type="button" className={btnSecondary} aria-label="Reset settings to defaults"
                onClick={() => setConfirm("resetSettings")}>
                Reset settings
              </button>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className={btnDanger} aria-label="Confirm reset settings to defaults"
                  onClick={() => {
                    setConfirm(null);
                    props.onResetSettings();
                    setStatus("Settings are back to defaults. Bench and saved projects untouched.");
                  }}>
                  Yes, reset settings
                </button>
                <button type="button" className={btnSecondary} onClick={() => setConfirm(null)}>
                  Keep my settings
                </button>
              </div>
            )}
          </Row>,
        },
        {
          id: "resetEverything", search: "reset everything device fresh clear all danger",
          node: <Row label="Reset everything on this device"
            helper="Settings back to defaults, saved projects deleted, bench emptied, teacher mode off — a fresh device for the next class. Export saved projects first if you need them.">
            {confirm !== "resetEverything" ? (
              <button type="button" className={btnDanger} aria-label="Reset everything on this device"
                onClick={() => setConfirm("resetEverything")}>
                Reset everything
              </button>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                <button type="button" className={btnDanger} aria-label="Confirm reset everything on this device"
                  onClick={() => { setConfirm(null); props.onResetEverything(); }}>
                  Yes, reset everything
                </button>
                <button type="button" className={btnSecondary} onClick={() => setConfirm(null)}>
                  Keep everything
                </button>
              </div>
            )}
          </Row>,
        },
      ],
    },
  ];

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => sections
    .map((sec) => ({
      ...sec,
      rows: q ? sec.rows.filter((r) => r.search.includes(q) || sec.title.toLowerCase().includes(q)) : sec.rows,
    }))
    .filter((sec) => sec.rows.length > 0),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [q, s, confirm, profiles, profileName, pendingImport, props.savedCount, props.canUndoClear]);
  const found = shown.reduce((n, sec) => n + sec.rows.length, 0);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-3 border-b-2 border-[var(--gold)] bg-[#fff3d6] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-[200px] flex-1 text-sm font-extrabold text-[#7a5200]">
            Teacher mode is on{s.classLabel ? ` · ${s.classLabel}` : ""}
            <span className="block text-xs font-semibold">Students should not see this screen. Settings apply at once — no Save button.</span>
          </span>
          <button type="button" className={btnPrimary} aria-label="Exit teacher mode"
            onClick={props.onExitTeacher}>
            Exit teacher mode
          </button>
        </div>
        <label className="mt-2 block text-sm font-bold">
          Search settings
          <span className="mt-1 flex gap-1.5">
            <input type="search" value={query} aria-label="Search settings"
              placeholder="Search settings — try “sound” or “hints”"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setQuery(""); } }} />
            {query && (
              <button type="button" className={btnSecondary} aria-label="Clear settings search"
                onClick={() => setQuery("")}>
                Clear search
              </button>
            )}
          </span>
        </label>
        {q && <p role="status" className="mt-1 text-xs font-bold">{found} setting{found === 1 ? "" : "s"} found</p>}
      </div>

      {props.storageNote && (
        <p role="status" className="mt-2 rounded-xl border border-[var(--gold)] bg-[var(--warm)] px-3 py-2 text-sm font-semibold">
          {props.storageNote}
        </p>
      )}
      {status && (
        <p role="status" aria-live="polite" className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-bold text-[var(--navy)]">
          {status}
        </p>
      )}

      {shown.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm font-bold">No setting matches “{query.trim()}”.</p>
          <button type="button" className={`${btnSecondary} mt-2`} onClick={() => setQuery("")}>
            Clear search
          </button>
        </div>
      ) : shown.map((sec, secIdx) => (
        <details key={sec.title} aria-label={sec.title} className="mt-3 rounded-2xl border border-[var(--border)] px-3"
          open={Boolean(q) || secIdx === 0}>
          <summary className={`flex min-h-12 cursor-pointer items-center text-base font-extrabold ${sec.danger ? "text-[var(--burgundy)]" : "text-[var(--navy)]"}`}>
            {sec.danger ? "⚠ " : ""}{sec.title}
            <span className="ml-2 text-xs font-bold text-[var(--dim)]">{sec.rows.length} settings</span>
          </summary>
          <div>{sec.rows.map((r) => <div key={r.id}>{r.node}</div>)}</div>
        </details>
      ))}

      <button type="button" className={`${btnPrimary} mt-5 w-full`} aria-label="Exit teacher mode"
        onClick={props.onExitTeacher}>
        Exit teacher mode
      </button>
      <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
        KRIYAAVID Circuit Lab · Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · Contact for price.
        Safety is never a setting: wiring checks, hard-block and Serial truth stay on in every choice above.
      </p>
    </div>
  );
}

export interface StudentSettingsProps {
  soundOn: boolean;
  soundLocked: boolean;
  onSound: (on: boolean) => void;
  textSize: TextSize;
  onTextSize: (v: TextSize) => void;
  simpleWords: boolean;
  onSimpleWords: (on: boolean) => void;
  teacherConfirm: boolean;
  onTeacherEntry: () => void;
  onTeacherConfirm: () => void;
  onTeacherCancel: () => void;
}

/** Student Settings: at most five plain rows + the teacher entry.
 *  No teacher rows exist here — they are unmounted, not hidden. */
const TEACHER_PIN_KEY = "kriyaavid-teacher-pin-v1";
function pinHash(pin: string): string {
  let h = 5381;
  const salted = `kriyaavid-teacher:${pin}`;
  for (let i = 0; i < salted.length; i++) h = ((h * 33) ^ salted.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

export function StudentSettings(props: StudentSettingsProps) {
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const hasPin = Boolean(safeGet(TEACHER_PIN_KEY));
  const tryTeacher = () => {
    if (!/^\d{4}$/.test(pin)) { setPinError("Enter a 4-digit PIN (numbers only)."); return; }
    const stored = safeGet(TEACHER_PIN_KEY);
    if (!stored) {
      if (!safeSet(TEACHER_PIN_KEY, pinHash(pin))) {
        setPinError("This browser is not saving, so a PIN cannot be set here.");
        return;
      }
      setPin(""); setPinError(null);
      props.onTeacherConfirm();
      return;
    }
    if (pinHash(pin) !== stored) {
      setPin("");
      setPinError("Wrong PIN. Teacher tools stay closed.");
      return;
    }
    setPin(""); setPinError(null);
    props.onTeacherConfirm();
  };
  return (
    <div>
      <Row label="Sound"
        helper={props.soundLocked
          ? "Your teacher set this for the class."
          : "Buzzer and beep sounds while your circuit runs."}>
        <Toggle label="Sound" on={props.soundOn}
          onChange={(v) => { if (!props.soundLocked) props.onSound(v); }} />
      </Row>
      <Row label="Text size"
        helper={props.soundLocked ? "Your teacher set this for the class."
          : "Make words and buttons smaller or bigger. Normal is in the middle — the usual size."}>
        <span className="flex flex-wrap items-center gap-1.5">
          <Segmented label="Text size" value={props.textSize}
            options={TEXT_SIZES}
            onChange={(v) => { if (!props.soundLocked) props.onTextSize(v); }} />
          <button type="button" className={btnSecondary} aria-label="Back to Normal size"
            disabled={props.soundLocked}
            onClick={() => props.onTextSize("normal")}>
            ↺ Back to Normal size
          </button>
        </span>
        <span role="status" className="block w-full text-xs font-semibold text-[var(--dim)]">
          Text size: {TEXT_SIZES.find((t) => t.value === props.textSize)?.label ?? "Normal"}.
          Tap Projects to open a project.
        </span>
      </Row>
      <Row label="Simple words" helper={props.soundLocked ? "Your teacher set this for the class." : "Short, easy Mentor steps."}>
        <Toggle label="Simple words" on={props.simpleWords}
          onChange={(v) => { if (!props.soundLocked) props.onSimpleWords(v); }} />
      </Row>
      <div className="pt-3">
        <button type="button" className="min-h-11 text-sm font-bold text-[var(--navy)] underline"
          aria-label="For teachers — extra checking tools for teachers"
          onClick={props.onTeacherEntry}>
          For teachers
        </button>
        <p className="text-xs font-semibold text-[var(--dim)]">
          Extra checking tools for teachers. Turn this off before handing the device to students.
        </p>
        {props.teacherConfirm && (
          <div role="alertdialog" aria-label="Show teacher checking tools on this device?"
            className="mt-2 rounded-xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-2">
            <p className="text-sm font-bold">{hasPin ? "Enter the teacher PIN" : "Set a teacher PIN"}</p>
            <p className="mt-0.5 text-xs font-semibold text-[var(--dim)]">
              {hasPin
                ? "Teacher tools open only with the 4-digit PIN set on this device. Teacher mode turns off when the lab reloads."
                : "Choose a 4-digit PIN for this device. Students will need it to open teacher tools, so keep it to yourself."}
            </p>
            <label className="mt-2 block text-sm font-bold">
              Teacher PIN
              <input type="password" inputMode="numeric" autoComplete="off" maxLength={4}
                aria-label="Teacher PIN, 4 digits" placeholder="4 digits"
                className="mt-1 block min-h-11 w-40 rounded-full border border-neutral-300 bg-white px-3 text-base tracking-[0.4em] text-black"
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 4)); setPinError(null); }}
                onKeyDown={(e) => { if (e.key === "Enter") tryTeacher(); }} />
            </label>
            {pinError && <p role="alert" className="mt-1 text-sm font-bold text-[var(--burgundy)]">{pinError}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} onClick={tryTeacher}>
                {hasPin ? "Open teacher tools" : "Set PIN and open"}
              </button>
              <button type="button" className={btnSecondary} onClick={props.onTeacherCancel}>
                Not now
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { FACTORY_SETTINGS };
