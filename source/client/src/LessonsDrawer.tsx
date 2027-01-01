// Secondary Lessons drawer: 21 P0 lessons (18 held with blocker, no Run),
// safer panels #44/#48/#63 with fail-safe defaults, validator teaching
// check, attribution. The simulator workbench is the main screen (App.tsx).

import { useEffect, useMemo, useRef, useState } from "react";
import { LESSONS } from "./lessons";
import { LESSONS71, lessonWiringSteps } from "./lessons71";
import type { Project } from "./circuit";
import { searchMatches } from "./searchText";
import { exactPartsList } from "./partCatalog";
import {
LINE_PRESETS,
RUNNABLE,
VALIDATOR_PRESETS,
lineStep,
parkingInitial,
parkingStep,
pumpInitial,
pumpStep,
validatorRun,
type LineOutput,
type ParkingOutput,
type ParkingState,
type PumpOutput,
type PumpOverride,
type PumpState,
} from "./panels";

const btn =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[11px] px-4 py-2 text-sm font-bold transition-[background-color,border-color,box-shadow,transform] active:scale-[0.98]";
const btnPrimary = `${btn} bg-[var(--navy)] text-white shadow-[0_6px_16px_rgba(10,28,64,0.22)] hover:bg-[var(--navy2)]`;
const btnSecondary = `${btn} border border-[#cbd5e4] bg-white text-[var(--navy)] shadow-sm hover:border-[var(--navy)] hover:bg-[#f2f5fa]`;
const readoutCls =
  "mt-3 whitespace-pre-wrap break-words rounded-2xl bg-black px-3 py-2.5 font-mono text-sm leading-relaxed text-[var(--gold-soft)]";

function Sign({ text, tone }: { text: string; tone: "warn" | "ok" | "fault" }) {
  const cls =
    tone === "ok"
      ? "bg-[#eaf6ee] text-[#1e7a46] border-[#1e7a46]"
      : tone === "fault"
        ? "bg-[#fdecec] text-[var(--burgundy)] border-[var(--burgundy)]"
        : "bg-[#fff3d6] text-[#8f6200] border-[var(--gold)]";
  return (
    <div className={`flex min-h-12 items-center justify-center rounded-xl border-2 px-3 py-2 text-center text-lg font-extrabold ${cls}`}>
      {text}
    </div>
  );
}

function Slider({
  id, label, value, display, min, max, onValue,
}: {
  id: string; label: string; value: number; display: string; min: number; max: number;
  onValue: (v: number) => void;
}) {
  return (
    <div className="mt-3">
      <label htmlFor={id} className="flex justify-between gap-2 text-sm font-bold">
        <span>{label}</span>
        <output htmlFor={id} className="font-mono text-[var(--burgundy)]">{display}</output>
      </label>
      <input id={id} type="range" min={min} max={max} step={1} value={value} aria-label={label}
        className="w-full" onChange={(e) => onValue(Number(e.target.value))} />
    </div>
  );
}

function Toggle({
  id, checked, onChange, children,
}: {
  id: string; checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode;
}) {
  return (
    <label htmlFor={id} className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2 text-sm">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

// #63 Smart Parking — defaults UNKNOWN / CLOSED / inhibited / no-echo
function ParkingPanel() {
  const [slotCm, setSlotCm] = useState(180);
  const [gateCm, setGateCm] = useState(20);
  const [noEcho, setNoEcho] = useState(true);
  const [token, setToken] = useState(false);
  const stateRef = useRef<ParkingState>(parkingInitial());
  const tokenSeq = useRef(0);
  const tokenId = useRef<string | null>(null);
  const [out, setOut] = useState<ParkingOutput>(() => {
    const r = parkingStep(stateRef.current, { slotCm: null, gateCm: 20, tokenId: null });
    stateRef.current = r.state;
    return r.out;
  });
  const [readout, setReadout] = useState("Serial (simulated): GATE CLOSED (safe default, UNKNOWN)");

  const run = (n: { slotCm: number; gateCm: number; noEcho: boolean; token: boolean }) => {
    const slot = n.noEcho ? null : n.slotCm;
    const r = parkingStep(stateRef.current, {
      slotCm: slot, gateCm: n.gateCm, tokenId: n.token ? tokenId.current : null,
    });
    stateRef.current = r.state;
    setOut(r.out);
    setReadout(
      `reading #${r.state.readings} slot=${slot === null ? "UNKNOWN (no echo)" : `${slot} cm`} quality=${r.out.quality}\n` +
      `slotState=${r.out.slot} sign=${r.out.sign} gate=${r.out.gateOpen ? "OPEN" : "CLOSED"}${r.out.gateInhibited ? " (inhibited)" : ""} reason=${r.out.gateReason} token=${n.token ? "valid" : "none"} buzzer=${r.out.buzzerOn ? "warning" : "silent"}`,
    );
  };
  const reset = () => {
    stateRef.current = parkingInitial();
    tokenId.current = null;
    setSlotCm(180); setGateCm(20); setNoEcho(true); setToken(false);
    run({ slotCm: 180, gateCm: 20, noEcho: true, token: false });
  };
  return (
    <section aria-labelledby="parking-heading" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 id="parking-heading" className="text-lg font-bold text-[var(--navy)]">#63 Smart Parking — safer panel</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Safe rule: <strong>no echo / invalid = UNKNOWN — never FREE</strong>; gate closed and inhibited.
        Opens only for known-free slot + vehicle waiting + valid single-use token, after 3 held readings.
      </p>
      <div className="mt-3"><Sign text={out.sign} tone={out.sign.startsWith("FREE") ? "ok" : out.sign === "FULL" ? "fault" : "warn"} /></div>
      <p className="mt-2 text-sm font-semibold">Slot: {out.slot} · Gate: {out.gateOpen ? "OPEN" : "CLOSED"}{out.gateInhibited ? " (inhibited)" : ""} · Buzzer: {out.buzzerOn ? "warning" : "silent"}</p>
      <Slider id="slot-distance" label="Slot sensor distance" value={slotCm} display={`${slotCm} cm`} min={5} max={300} onValue={setSlotCm} />
      <Slider id="gate-distance" label="Car at gate distance" value={gateCm} display={`${gateCm} cm`} min={5} max={120} onValue={setGateCm} />
      <Toggle id="no-echo" checked={noEcho} onChange={(v) => { setNoEcho(v); run({ slotCm, gateCm, noEcho: v, token }); }}>
        Simulate <strong>no sensor echo</strong> — UNKNOWN, gate stays closed (starting state).
      </Toggle>
      <Toggle id="token-valid" checked={token} onChange={(v) => {
        setToken(v);
        if (v) { tokenSeq.current += 1; tokenId.current = `sim-token-${tokenSeq.current}`; }
        run({ slotCm, gateCm, noEcho, token: v });
      }}>
        Valid access token presented (single-use).
      </Toggle>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={() => run({ slotCm, gateCm, noEcho, token })}>Take a sensor reading</button>
        <button type="button" className={btnSecondary} onClick={reset}>Reset parking (UNKNOWN, closed)</button>
      </div>
      <p role="status" aria-live="polite" className={readoutCls}>{readout}</p>
    </section>
  );
}

// #44 Line Follower — defaults LINE LOST — STOP, PWM 0/0
function LinePanel() {
  const [left, setLeft] = useState(90);
  const [right, setRight] = useState(90);
  const [fault, setFault] = useState(false);
  const [out, setOut] = useState<LineOutput>(() => lineStep(0.9, 0.9));
  const run = (l: number, r: number, f: boolean) =>
    setOut(f ? lineStep("invalid", r / 100) : lineStep(l / 100, r / 100));
  return (
    <section aria-labelledby="line-heading" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 id="line-heading" className="text-lg font-bold text-[var(--navy)]">#44 Line Follower — safer panel</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Safe rule: <strong>line lost = STOP — both motors 0, fault raised</strong>. Low reflectance = black
        line, high = bright floor; ≤50% counts as on the line. Starts stopped — predict first, then test.
      </p>
      <div className="mt-3"><Sign text={out.sign} tone={out.mode === "tracking" ? "ok" : out.fault ? "fault" : "warn"} /></div>
      <p className="mt-2 text-sm font-semibold">
        Left: {out.leftOnLine ? "on black line" : "bright floor"} · Right: {out.rightOnLine ? "on black line" : "bright floor"} ·
        Motors L={out.leftPwm} R={out.rightPwm} · Steering {out.steering}
      </p>
      <Slider id="left-reflectance" label="Left reflectance" value={left} display={`${left}%`} min={0} max={100}
        onValue={(v) => { setLeft(v); run(v, right, fault); }} />
      <Slider id="right-reflectance" label="Right reflectance" value={right} display={`${right}%`} min={0} max={100}
        onValue={(v) => { setRight(v); run(left, v, fault); }} />
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Line follower presets">
        {LINE_PRESETS.map((p) => (
          <button key={p.key} type="button" className={btnSecondary}
            onClick={() => { setLeft(p.left); setRight(p.right); setFault(false); run(p.left, p.right, false); }}>
            {p.label}
          </button>
        ))}
      </div>
      <Toggle id="line-sensor-fault" checked={fault} onChange={(v) => { setFault(v); run(left, right, v); }}>
        Simulate a <strong>broken sensor reading</strong> — invalid input fails closed: motors 0.
      </Toggle>
      <p role="status" aria-live="polite" className={readoutCls}>
        {`mode=${out.mode} fault=${out.fault} error=${out.error} motors L=${out.leftPwm} R=${out.rightPwm}`}
      </p>
    </section>
  );
}

// #48 Plant Watering — defaults OFF, simulated clock
function PumpPanel() {
  const [moisture, setMoisture] = useState(45);
  const [tank, setTank] = useState(80);
  const [mFault, setMFault] = useState(false);
  const [tUnknown, setTUnknown] = useState(false);
  const [override, setOverride] = useState<PumpOverride>("auto");
  const stateRef = useRef<PumpState>(pumpInitial());
  const simMs = useRef(0);
  const [out, setOut] = useState<PumpOutput>(() => {
    const r = pumpStep(stateRef.current, { moisturePct: 45, tankLevelPct: 80, manualOverride: "auto", nowMs: 0 });
    stateRef.current = r.state;
    return r.out;
  });
  const cur = { moisture, tank, mFault, tUnknown, override };
  const run = (advanceMs: number, n: typeof cur) => {
    simMs.current += advanceMs;
    const r = pumpStep(stateRef.current, {
      moisturePct: n.mFault ? null : n.moisture,
      tankLevelPct: n.tUnknown ? null : n.tank,
      manualOverride: n.override,
      nowMs: simMs.current,
    });
    stateRef.current = r.state;
    setOut(r.out);
  };
  const reset = () => {
    stateRef.current = pumpInitial();
    simMs.current = 0;
    setMoisture(45); setTank(80); setMFault(false); setTUnknown(false); setOverride("auto");
    run(0, { moisture: 45, tank: 80, mFault: false, tUnknown: false, override: "auto" });
  };
  return (
    <section aria-labelledby="pump-heading" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 id="pump-heading" className="text-lg font-bold text-[var(--navy)]">#48 Plant Watering — safer panel</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Safe rules: <strong>pump starts OFF; invalid sensor or unknown tank = OFF + FAULT</strong>; dry
        below 30% starts, wet at 55% stops, max run 10 s, then 60 s cooldown. Tank ≤10% is a fault.
        Separate low-voltage supply for a real pump — never a logic pin, no mains pump.
      </p>
      <div className="mt-3"><Sign text={out.status} tone={out.pumpOn ? "ok" : out.fault ? "fault" : "warn"} /></div>
      <p className="mt-2 text-sm font-semibold">
        Pump: {out.pumpOn ? "ON" : "OFF"} · Reason: {out.reason} · Simulated t = {simMs.current / 1000}s
      </p>
      <Slider id="moisture" label="Soil moisture" value={moisture} display={`${moisture}%`} min={0} max={100}
        onValue={(v) => { setMoisture(v); run(0, { ...cur, moisture: v }); }} />
      <Slider id="tank" label="Tank level" value={tank} display={`${tank}%`} min={0} max={100}
        onValue={(v) => { setTank(v); run(0, { ...cur, tank: v }); }} />
      <Toggle id="moisture-fault" checked={mFault} onChange={(v) => { setMFault(v); run(0, { ...cur, mFault: v }); }}>
        Simulate a <strong>broken moisture sensor</strong> — OFF + FAULT.
      </Toggle>
      <Toggle id="tank-unknown" checked={tUnknown} onChange={(v) => { setTUnknown(v); run(0, { ...cur, tUnknown: v }); }}>
        Simulate <strong>tank level unknown</strong> — never assumed full, OFF + FAULT.
      </Toggle>
      <label className="mt-3 block text-sm font-bold">
        Manual override
        <select aria-label="Manual override" value={override}
          className="mt-1 w-full rounded-lg border-2 border-[var(--border)] bg-[var(--warm)] px-3 text-base"
          onChange={(e) => { const v = e.target.value as PumpOverride; setOverride(v); run(0, { ...cur, override: v }); }}>
          <option value="auto">Auto (sensor decides)</option>
          <option value="on">Manual ON (safety still wins)</option>
          <option value="off">Manual OFF (always wins)</option>
        </select>
      </label>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Simulated time controls">
        <button type="button" className={btnPrimary} onClick={() => run(1000, cur)}>Advance 1s</button>
        <button type="button" className={btnSecondary} onClick={() => run(10000, cur)}>Advance 10s</button>
        <button type="button" className={btnSecondary} onClick={() => run(60000, cur)}>Advance 60s</button>
        <button type="button" className={btnSecondary} onClick={reset}>Reset pump (OFF)</button>
      </div>
      <p role="status" aria-live="polite" className={readoutCls}>
        {`pump=${out.pumpOn ? "ON" : "OFF"} status=${out.status} reason=${out.reason} fault=${out.fault} run=${out.runElapsedMs / 1000}s cooldownLeft=${out.cooldownRemainingMs / 1000}s cycles=${out.cycleCount}`}
      </p>
    </section>
  );
}

function ValidatorPanel() {
  const [sign, setSign] = useState("NOT CHECKED YET");
  const [tone, setTone] = useState<"warn" | "ok" | "fault">("warn");
  const [readout, setReadout] = useState("Pick an example circuit, predict the result, then run the teaching check.");
  return (
    <section aria-labelledby="validator-heading" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 id="validator-heading" className="text-lg font-bold text-[var(--navy)]">Circuit teaching check</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Predict first, then check. This is a <strong>teaching check, never a safety certification</strong> —
        the teacher verifies real wiring before any power is connected.
      </p>
      <div className="mt-3"><Sign text={sign} tone={tone} /></div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Example circuits to check">
        {VALIDATOR_PRESETS.map((p) => (
          <button key={p.key} type="button" className={btnSecondary}
            onClick={() => { const r = validatorRun(p.key); setSign(r.sign); setTone(r.ok ? "ok" : "fault"); setReadout(r.readout); }}>
            {p.label}
          </button>
        ))}
        <button type="button" className={btnSecondary}
          onClick={() => { setSign("NOT CHECKED YET"); setTone("warn"); setReadout("Pick an example circuit, predict the result, then run the teaching check."); }}>
          Reset check
        </button>
      </div>
      <p role="status" aria-live="polite" className={readoutCls}>{readout}</p>
    </section>
  );
}

const BANDS = ["All bands", "3-5", "3-6", "6-7", "6-8", "8-9", "9-10", "10", "11-12"] as const;
/** Overlap match: a Std 9–10 class sees 8–9 and Class 10 lessons. */
const bandOverlap = (lessonBand: string, filter: string) => {
  const r = (x: string) => { const n = x.split("-").map(Number); return [n[0] ?? 0, n[1] ?? n[0] ?? 0] as const; };
  const [a1, a2] = r(lessonBand); const [b1, b2] = r(filter);
  return a1 <= b2 && b1 <= a2;
};
const PRIORITIES = ["All priorities", "P0", "P1", "P2", "P3", "HOLD-redesign"] as const;
// Internal priority code stays in data; the rendered label never shows it.
const priorityLabel = (pr: string) => (pr.startsWith("HOLD") ? "Simulation-only" : pr);
const BAND_LABEL: Record<string, string> = {
  "3-5": "Classes 3–5", "3-6": "Classes 3–6", "6-7": "Classes 6–7", "6-8": "Classes 6–8",
  "8-9": "Classes 8–9", "9-10": "Classes 9–10",
  "10": "Class 10", "11-12": "Classes 11–12",
};

export function LessonsDrawer({
  onClose, onLoadLesson, onMentorLesson, teacherMode = false, embedded = false,
  initialBand = "All bands", bandLocked = false,
}: {
  onClose: () => void;
  onLoadLesson: (project: Project, no: number, autoRun?: boolean) => void;
  onMentorLesson?: (no: number) => void;
  /** Counts/denominators are teacher-only; students see plain words. */
  teacherMode?: boolean;
  /** Inside the one Projects library: no duplicate page header. */
  embedded?: boolean;
  /** Teacher-set class band starting point (student can change it). */
  initialBand?: string;
  bandLocked?: boolean;
}) {
  // Hooks FIRST, unconditionally — never after an early return (that
  // hook-count change is what blanked Lessons on 2026-12-20).
  const [search, setSearch] = useState("");
  const [band, setBand] = useState<string>(initialBand);
  const [priority, setPriority] = useState<string>("All priorities");
  const [selectedNo, setSelectedNo] = useState(1);
  // Catalogue virtualization: one window of lesson cards at a
  // time, grown by sentinel scroll or the Show more button.
  const [lessonsShown, setLessonsShown] = useState(18);
  // Teacher changing the class band while the drawer is mounted
  // must move the filter (lane19 B8) — initialBand is not one-shot.
  const prevInitialBand = useRef(initialBand);
  useEffect(() => {
    if (prevInitialBand.current !== initialBand) {
      prevInitialBand.current = initialBand;
      setBand(initialBand);
      setLessonsShown(18);
    }
  }, [initialBand]);
  const lessonSentinelRef = useRef<IntersectionObserver | null>(null);
  const lessonSentinel = (el: HTMLLIElement | null) => {
    lessonSentinelRef.current?.disconnect();
    lessonSentinelRef.current = null;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setLessonsShown((n) => n + 18);
    }, { rootMargin: "600px" });
    io.observe(el);
    lessonSentinelRef.current = io;
  };
  const shown = useMemo(() => {
    const q = search.trim();
    return LESSONS71.filter((l) =>
      (band === "All bands" || bandOverlap(l.meta.band, band)) &&
      (priority === "All priorities" || l.meta.priority === priority) &&
      // Haystack carries the visible words (band, Simulation-only,
      // goal), not only internal codes (lane19 B9): "simulation
      // only" and "Std 6-7" must find what the card shows.
      searchMatches(`lesson ${l.meta.no} #${l.meta.no} ${l.meta.title} Std ${l.meta.band} ${BAND_LABEL[l.meta.band] ?? ""} ${l.meta.kriyaavidBand} ${l.goal} ${l.meta.parts.join(" ")} ${priorityLabel(l.meta.priority)} ${l.meta.status} ${l.model === "wired" ? "fully wired" : "practice model simulation only"}`, q));
  }, [search, band, priority]);
  // Detail follows the filter (lane19 B9): a selected lesson the
  // search/band excludes never stays loadable below "no match".
  const lesson = shown.find((l) => l.meta.no === selectedNo) ?? shown[0]
    ?? LESSONS71.find((l) => l.meta.no === selectedNo) ?? LESSONS71[0];
  const lessonInFilter = shown.some((l) => l.meta.no === lesson?.meta.no);
  const p0 = lesson ? LESSONS.find((l) => l.no === lesson.meta.no) : undefined;
  const preview = useMemo(() => lesson?.build(), [lesson]);
  // Never-blank guard AFTER hooks: an empty registry is a named error
  // with actions, never a silent empty page.
  if (!lesson || !preview) {
    return (
      <section role="alert" className="mx-auto w-full max-w-xl px-3 py-6">
        <h2 className="text-xl font-extrabold text-[var(--burgundy)]">⚠ Lessons could not load</h2>
        <p className="mt-1 text-sm">The lesson list came back empty (registry 0/71). Your bench is safe.</p>
        <button type="button" className={btnPrimary} onClick={onClose}>← Back to bench</button>
      </section>
    );
  }
  const wiring = lessonWiringSteps(preview);
  // Dropdown counts are overlap ("fits this class"); the header
  // split is exact-band so it sums to 71 (lane19 B8).
  const bandCount = (b: string) => LESSONS71.filter((l) => bandOverlap(l.meta.band, b)).length;
  const exactBandCount = (b: string) => LESSONS71.filter((l) => l.meta.band === b).length;

  return (
    <section aria-labelledby="lessons-heading" className={embedded ? "w-full py-2" : "mx-auto w-full max-w-6xl px-3 py-4 sm:px-4"}>
      {!embedded && (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="lessons-heading" className="text-xl font-extrabold text-[var(--navy)]">
          Lessons Library{teacherMode ? " · 71 lessons" : ""} · Std 3–12
          <span aria-hidden className="mt-1 block h-1 w-16 rounded bg-[var(--gold)]" />
        </h2>
        <button type="button" className={btnSecondary} onClick={onClose}>Back to workbench</button>
      </div>
      )}
      {embedded && <h3 id="lessons-heading" className="sr-only">Lessons · 71 · Std 3–12</h3>}
      <p className="mt-2 text-sm text-[var(--dim)]">
        {teacherMode
          ? <>Every Catalogue71 lesson loads on the bench pre-wired with matching sketch.ino — press Run and it
            works. Exact bands: Classes 3–6 ({exactBandCount("3-6")}) · 6–7 ({exactBandCount("6-7")}) · 8–9 ({exactBandCount("8-9")}) ·
            10 ({exactBandCount("10")}) · 11–12 ({exactBandCount("11-12")}) = 71. The class filter below counts every lesson that fits that class, so its counts overlap. Priorities P0 21 · P1 24 · P2 19 · P3 1 ·
            Simulation-only safe redesigns: 6.</>
          : <>Pick a lesson for your class. Load it ready-made, or build it step by step with the mentor.</>}
        {" "}Lessons marked <strong>practice model</strong> use
        on-screen parts and sliders — no real network, account, drone, laser or fire.
      </p>
      <p role="status" aria-label="Catalogue status counts" className="mt-2 inline-block rounded-full border border-[var(--border)] bg-[var(--surface2)] px-3 py-1 text-sm font-extrabold text-[var(--navy)]">
        Catalogue status: Ready {LESSONS71.filter((l) => l.meta.status === "ready").length}
        {" · "}Sim-only {LESSONS71.filter((l) => l.meta.status === "sim-only").length}
        {" · "}Not-simulator {LESSONS71.filter((l) => l.meta.status === "not-simulator").length}
        {" "}(of {LESSONS71.length} lessons)
        {" · "}Bench proof HOLD 0/568 · device HOLD 0/29
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <label className="block text-sm font-bold">
          Search lessons
          <input type="search" aria-label="Search lessons" placeholder="e.g. parking, sensor, robot" autoComplete="off"
            className="mt-1 w-full rounded-lg border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-base"
            value={search} onChange={(e) => { setSearch(e.target.value); setLessonsShown(18); }} />
        </label>
        <label className="block text-sm font-bold">
          Class band
          <select aria-label="Filter by class band" value={band}
            title={bandLocked ? "Your teacher set this for the class" : undefined}
            onChange={(e) => { if (!bandLocked) { setBand(e.target.value); setLessonsShown(18); } }}
            className="mt-1 w-full rounded-lg border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-base">
            {BANDS.map((b) => (
              <option key={b} value={b}>{b === "All bands" ? (teacherMode ? "All bands (71)" : "All bands") : teacherMode ? `${BAND_LABEL[b]} (${bandCount(b)} fit)` : BAND_LABEL[b]}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-bold">
          Priority
          <select aria-label="Filter by priority" value={priority} onChange={(e) => { setPriority(e.target.value); setLessonsShown(18); }}
            className="mt-1 w-full rounded-lg border-2 border-[var(--border)] bg-[var(--surface)] px-3 text-base">
            {PRIORITIES.map((pr) => (
              <option key={pr} value={pr}>
                {pr === "All priorities" ? (teacherMode ? "All priorities (71)" : "All priorities") : teacherMode ? `${priorityLabel(pr)} (${LESSONS71.filter((l) => l.meta.priority === pr).length})` : priorityLabel(pr)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" aria-live="polite" className="mt-2 text-sm font-semibold text-[var(--navy)]">
        {teacherMode ? `Showing ${shown.length} of 71 lessons` : shown.length === 0 ? "No lessons match. Clear the search to see them all." : "Tap a lesson to open it."}
      </p>
      <ul className="mt-2 grid gap-3 pr-1 sm:grid-cols-2 lg:grid-cols-3" aria-label="Lesson list"
        data-catalogue-window={`${Math.min(lessonsShown, shown.length)}/${shown.length}`}>
        {shown.slice(0, lessonsShown).map((l) => (
          <li key={l.meta.no} className={`lab-project-card lab-lesson-card flex flex-col rounded-2xl border-2 p-3 ${
            l.meta.no === selectedNo ? "border-[var(--burgundy)] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"
          }`}>
            <button type="button" aria-pressed={l.meta.no === selectedNo}
              aria-label={`Lesson ${l.meta.no}: ${l.meta.title}, ${BAND_LABEL[l.meta.band]}, ${priorityLabel(l.meta.priority)}, ${l.model === "simulated" ? "practice model" : "fully wired"}`}
              onClick={() => setSelectedNo(l.meta.no)}
              className="flex min-h-11 w-full flex-wrap items-center gap-x-2 gap-y-1 text-left">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Lesson #{l.meta.no} · {priorityLabel(l.meta.priority)}</span>
              <span className="w-full text-base font-extrabold text-[var(--navy)]">{l.meta.title}</span>
              <span className="text-xs font-semibold text-[var(--dim)]">{BAND_LABEL[l.meta.band]} · {l.meta.kriyaavidBand}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${l.model === "wired" ? "bg-[#eaf6ee] text-[#1e7a46]" : "bg-[#fff3d6] text-[#8f6200]"}`}>
                {l.model === "wired" ? "Fully wired" : "Practice model"}
              </span>
              {RUNNABLE.has(l.meta.no) && (
                <span className="rounded-full bg-black px-2 py-0.5 text-xs font-bold text-white">Safer panel</span>
              )}
            </button>
            {/* Project-style actions on every lesson card, visible
                without hunting below the fold (boss 2026-12-20). */}
            <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2">
              <button type="button"
                className="col-span-2 inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--gold)] px-4 text-base font-extrabold text-[var(--navy2)] shadow"
                aria-label={`Load and run lesson ${l.meta.no} ${l.meta.title}`}
                onClick={() => onLoadLesson(l.build(), l.meta.no, true)}>
                ▶ Load &amp; Run
              </button>
              <button type="button"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-black px-3 text-sm font-extrabold text-white hover:bg-neutral-800"
                aria-label={`Load lesson ${l.meta.no} ${l.meta.title} on bench`}
                onClick={() => onLoadLesson(l.build(), l.meta.no)}>
                Load only
              </button>
              {onMentorLesson && (
                <button type="button"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-[var(--navy)] bg-[var(--surface)] px-3 text-sm font-extrabold text-[var(--navy)]"
                  aria-label={`Build lesson ${l.meta.no} ${l.meta.title} with the mentor, step by step — ready code loaded, you build and wire`}
                  onClick={() => onMentorLesson(l.meta.no)}>
                  Build with Mentor
                </button>
              )}
            </div>
          </li>
        ))}
        {shown.length > lessonsShown && (
          <li ref={lessonSentinel} className="flex flex-wrap items-center gap-2">
            <button type="button" className={btnPrimary}
              aria-label={`Show more lessons, ${shown.length - lessonsShown} remaining`}
              onClick={() => setLessonsShown((n) => n + 18)}>
              Show more lessons ({shown.length - lessonsShown} remaining)
            </button>
            <span role="status" className="text-sm font-semibold text-[var(--dim)]">
              Showing {Math.min(lessonsShown, shown.length)} of {shown.length}
            </span>
          </li>
        )}
        {shown.length === 0 && (
          <li className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm font-semibold">
            No lessons match “{search}” in this band/priority — the other lessons are still here.{" "}
            <button type="button" className="min-h-11 underline"
              aria-label="Clear lesson search and filters, show all lessons"
              onClick={() => { setSearch(""); setLessonsShown(18); if (!bandLocked) setBand("All bands"); setPriority("All priorities"); }}>
              Clear search &amp; filters — show all lessons
            </button>
          </li>
        )}
      </ul>

      {lessonInFilter && (
      <article className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--warm)] p-4" aria-label={`Lesson ${lesson.meta.no} detail`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-[var(--navy)]">#{lesson.meta.no} · {lesson.meta.title}</h3>
            <p className="mt-1 text-sm">
              <strong>{BAND_LABEL[lesson.meta.band]}</strong> · {lesson.meta.kriyaavidBand} · Priority{" "}
              <strong>{priorityLabel(lesson.meta.priority)}</strong> ·{" "}
              {lesson.model === "wired" ? "Fully wired bench circuit" : "Practice model (on-screen parts and sliders)"}
              {lesson.meta.priority.startsWith("HOLD") && " · Simulation only — safe redesign"}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lesson actions">
            <button type="button"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--gold)] px-6 py-2.5 text-base font-extrabold text-[var(--navy2)] shadow sm:flex-none"
              aria-label={`Load and run lesson ${lesson.meta.no} ${lesson.meta.title}`}
              onClick={() => onLoadLesson(lesson.build(), lesson.meta.no, true)}>
              ▶ Load &amp; Run
            </button>
            <button type="button"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-black px-6 py-2.5 text-base font-extrabold text-white hover:bg-neutral-800 sm:flex-none"
              aria-label={`Load lesson ${lesson.meta.no} ${lesson.meta.title} on bench`}
              onClick={() => onLoadLesson(lesson.build(), lesson.meta.no)}>
              Load only
            </button>
            {onMentorLesson && (
              <button type="button"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 border-[var(--navy)] bg-[var(--surface)] px-5 py-2.5 text-base font-extrabold text-[var(--navy)] sm:flex-none"
                aria-label={`Build lesson ${lesson.meta.no} ${lesson.meta.title} with the mentor, step by step — ready code loaded, you build and wire`}
                onClick={() => onMentorLesson(lesson.meta.no)}>
                Build with Mentor
              </button>
            )}
          </div>
        </div>
        <h4 className="mt-4 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Goal</h4>
        <p className="text-sm">{lesson.goal}</p>
        {p0 && (
          <>
            <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Learning objectives (P0 detail)</h4>
            <ul className="list-disc space-y-1 pl-5 text-sm">{p0.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
            <p className="mt-1 text-sm"><strong>Concepts:</strong> {p0.concepts.join(" · ")} · <strong>Duration:</strong> {p0.duration}</p>
          </>
        )}
        <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Parts list</h4>
        <p className="text-sm">Take exactly: {exactPartsList(preview.components).join(", ")} · bench build: {preview.components.length} components, {preview.wires.length} wires</p>
        <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Predict first</h4>
        <p className="text-sm">{lesson.predict}</p>
        <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">How it works on the bench</h4>
        <ul className="list-disc space-y-1 pl-5 text-sm">{preview.explanation.map((line, i) => <li key={i}>{line}</li>)}</ul>
        <details className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">Wiring steps ({wiring.length} wires)</summary>
          <ol className="list-decimal space-y-1 pb-3 pl-5 text-sm">{wiring.map((w, i) => <li key={i}>{w}</li>)}</ol>
        </details>
        <p role="status" className="mt-2 rounded-lg border-2 border-[#1e7a46] bg-[#eaf6ee] px-3 py-2 text-sm font-extrabold text-[#14532d]">
          ✓ Ready code loads by default with this lesson — build, wire, ▶ Run, observe.
          Blocks + Code is visible and editable if you want to change it; Restore ready code
          brings the original back. Mentor never requires coding.
        </p>
        <details className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">Ready code (Blocks + Code after load — editable if you want)</summary>
          <pre className="overflow-x-auto whitespace-pre-wrap [overflow-wrap:break-word] pb-3 font-mono text-xs leading-relaxed">{preview.code}</pre>
        </details>
        <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Reflect</h4>
        <p className="text-sm">{lesson.reflect}</p>
        <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Assessment (3 checks — tap to reveal)</h4>
        {(p0 ? p0.assessment : lesson.assessment).map((q, i) => (
          <details key={i} className="mt-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">{i + 1}. {q.question}</summary>
            <p className="pb-3 text-sm">{q.answer}</p>
          </details>
        ))}
        <h4 className="mt-3 text-sm font-extrabold uppercase tracking-wide text-[var(--burgundy)]">Safety</h4>
        <p className="text-sm">{lesson.meta.safety}. Low-voltage, teacher-supervised; simulated readings are never reported as measured.</p>
        {p0 && <p className="mt-1 text-sm"><strong>Teacher:</strong> {p0.teacher}</p>}
      </article>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ParkingPanel />
        <LinePanel />
        <PumpPanel />
        <ValidatorPanel />
      </div>

      <footer className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4 text-black">
        <h3 className="text-base font-extrabold text-[var(--navy)]">Safety &amp; contact</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
          <li>Low-voltage bench work only, always teacher-supervised. No mains wiring, no soldering, no student battery charging in P0 projects.</li>
          <li>Simulated readings are labelled simulated — never presented as measured results. No real students, schools, results or affiliations shown.</li>
          <li>KRIYAAVID | STEM &amp; Robotics — BUILD THE FUTURE · Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · Contact for price.</li>
        </ul>
      </footer>
    </section>
  );
}
