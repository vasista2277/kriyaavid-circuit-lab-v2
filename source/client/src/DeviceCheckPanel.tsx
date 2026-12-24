// KRIYAAVID Circuit Lab — Device Check (29) panel + continuous
// runner (Device-29 lane E). Auto sweep on open, debounced
// resize/orientation, visibility-return, online/offline, periodic
// lightweight 60s + full 5min while visible, manual Run now, visible
// Cancel → CANCELLED-PARTIAL n/29, single-flight + generation token,
// sandbox probes (bench hash never changes), low-battery pause.
// Honest ledger sums to 29 or HOLD; guided/hybrid never pass from
// code alone. Original clean-room code. Std 3–12 · Bengaluru,
// Karnataka, India · kriyaavid@gmail.com · contact for price. HOLD.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CompType, Project } from "./circuit";
import { benchHash } from "./benchOps";
import { Modal } from "./Modal";
import {
BOSS_CHECKLIST,
BUILD_STAMP,
DEVICE_REGISTRY,
KNOWN_LIMIT,
SCREENSHOT_LIST,
conditionsKey,
countLedger,
deviceSummary,
expireStale,
exportLedger,
registryError,
runProbe,
type LedgerCounts,
type RowResult,
} from "./deviceCheck";
import {
istNowLabel,
probeStorage,
safeGet,
safeSet,
storageStatus,
} from "./safeStorage";

const LS_KEY = "kriyaavid.devicecheck.v1";
const LIGHT_IDS = ["B2K-1269", "B2K-1634", "B2K-1787", "B2K-1957", "B2K-1439"];
const LAYOUT_IDS = [
  "B2K-0077", "B2K-0078", "B2K-1269", "B2K-1270", "B2K-1301",
  "B2K-1302", "B2K-1303", "B2K-1705", "B2K-1958",
];

interface SweepState {
  trigger: string;
  done: number;
  total: number;
  running: boolean;
  cancelled: boolean;
  note: string;
}
interface HistoryEntry {
  trigger: string;
  at: string;
  build: string;
  done: number;
  total: number;
  cancelled: boolean;
  emuPass: number;
  failIds: string[];
}

export interface DeviceCheckPanelProps {
  project: Project;
  running: boolean;
  serialStale: boolean;
  order: CompType[];
  aliases: Partial<Record<CompType, string>>;
  onStatus(msg: string): void;
  onSummary?(counts: LedgerCounts): void;
}

function loadLedger(): { results: Record<string, RowResult>; history: HistoryEntry[] } {
  try {
    const raw = safeGet(LS_KEY);
    if (!raw) return { results: {}, history: [] };
    const parsed = JSON.parse(raw) as {
      results?: Record<string, RowResult>;
      history?: HistoryEntry[];
    };
    const ids = new Set(DEVICE_REGISTRY.map((d) => d.id));
    const results: Record<string, RowResult> = {};
    for (const [id, r] of Object.entries(parsed.results ?? {})) {
      if (ids.has(id) && r && typeof r.state === "string") results[id] = r;
    }
    return {
      results,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
    };
  } catch {
    return { results: {}, history: [] };
  }
}

const btn =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition-colors disabled:opacity-40";
const btnPrimary = `${btn} bg-[var(--navy)] text-white shadow-sm hover:bg-[var(--navy2)]`;
const btnSecondary = `${btn} border border-neutral-300 bg-white text-black hover:bg-[#f2f5fa]`;

const STATE_ICON: Record<string, string> = {
  "PASS-AUTO": "✓ PASS-AUTO",
  "PASS-BOSS": "✓ PASS-BOSS",
  FAIL: "✗ FAIL",
  "DEVICE-OWED": "◐ DEVICE-OWED",
  STALE: "◑ STALE",
  BLOCKED: "⛔ BLOCKED",
};

export function DeviceCheckPanel(props: DeviceCheckPanelProps) {
  const [initial] = useState(loadLedger);
  const [results, setResults] = useState<Record<string, RowResult>>(() =>
    expireStale(initial.results, conditionsKey()),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(initial.history);
  const [historyDropped, setHistoryDropped] = useState(0);
  const [sweep, setSweep] = useState<SweepState>({
    trigger: "not run yet", done: 0, total: 29, running: false,
    cancelled: false, note: "",
  });
  const [lastFullRun, setLastFullRun] = useState("");
  const [batteryNote, setBatteryNote] = useState("");
  const [persisted, setPersisted] = useState(true);
  const [guidedId, setGuidedId] = useState<string | null>(null);
  const [attested, setAttested] = useState(false);
  const [bossNote, setBossNote] = useState("");
  const [phoneModel, setPhoneModel] = useState(
    () => safeGet("kriyaavid.devicecheck.phone") ?? "",
  );
  const [showChecklist, setShowChecklist] = useState(false);
  const [failBanner, setFailBanner] = useState("");
  const resultsRef = useRef(results);
  resultsRef.current = results;
  const propsRef = useRef(props);
  propsRef.current = props;
  const flightRef = useRef<{ gen: number; abort: AbortController } | null>(null);
  const genRef = useRef(0);
  const queuedRef = useRef<string | null>(null);
  const regError = registryError();
  const counts = useMemo(() => countLedger(results), [results]);
  const sumOk =
    counts.auto + counts.boss + counts.owed + counts.stale +
      counts.blocked + counts.fail ===
    29;
  const p0Bad = DEVICE_REGISTRY.some(
    (d) =>
      d.severity === "P0" &&
      (results[d.id]?.state === "FAIL" || results[d.id]?.state === "BLOCKED"),
  );
  const failingIds = DEVICE_REGISTRY.filter(
    (d) => results[d.id]?.state === "FAIL",
  ).map((d) => d.id);

  useEffect(() => {
    props.onSummary?.(counts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counts.auto, counts.boss, counts.owed, counts.fail]);

  const persist = useCallback(
    (nextResults: Record<string, RowResult>, nextHistory: HistoryEntry[]) => {
      const okPersist = safeSet(
        LS_KEY,
        JSON.stringify({ results: nextResults, history: nextHistory }),
      );
      setPersisted(okPersist);
    },
    [],
  );

  const runSweep = useCallback(
    async (trigger: string, onlyIds?: string[]) => {
      if (regError) return;
      if (flightRef.current) {
        queuedRef.current = trigger;
        return;
      }
      const gen = ++genRef.current;
      const abort = new AbortController();
      flightRef.current = { gen, abort };
      const defs = onlyIds
        ? DEVICE_REGISTRY.filter((d) => onlyIds.includes(d.id))
        : DEVICE_REGISTRY;
      const hashBefore = benchHash(propsRef.current.project);
      setSweep({
        trigger, done: 0, total: defs.length, running: true,
        cancelled: false, note: "",
      });
      let done = 0;
      let cancelled = false;
      const next: Record<string, RowResult> = {
        ...expireStale(resultsRef.current, conditionsKey()),
      };
      const conditions = conditionsKey();
      for (const def of defs) {
        if (abort.signal.aborted || gen !== genRef.current) {
          cancelled = true;
          break;
        }
        let out: { ok: boolean; detail: string; blocked?: boolean };
        try {
          out = await Promise.race([
            runProbe(def, {
              project: propsRef.current.project,
              running: propsRef.current.running,
              serialStale: propsRef.current.serialStale,
              order: propsRef.current.order,
              aliases: propsRef.current.aliases,
              signal: abort.signal,
            }),
            new Promise<never>((_, reject) =>
              setTimeout(
                () => reject(new Error(`timed out after ${def.timeoutMs}ms`)),
                def.timeoutMs,
              ),
            ),
          ]);
        } catch (e) {
          out = {
            ok: false,
            detail: e instanceof Error ? e.message : String(e),
          };
        }
        if (gen !== genRef.current) {
          cancelled = true;
          break; // late result from a superseded sweep: discard
        }
        done += 1;
        const prev = next[def.id];
        const emu = out.blocked ? "blocked" : out.ok ? "pass" : "fail";
        let state: RowResult["state"];
        if (!out.ok && !out.blocked) state = "FAIL";
        else if (out.blocked) state = prev?.state === "PASS-BOSS" ? "PASS-BOSS" : "BLOCKED";
        else if (def.kind === "auto")
          state = prev?.state === "PASS-BOSS" ? "PASS-BOSS" : "PASS-AUTO";
        else if (prev?.state === "PASS-BOSS") state = "PASS-BOSS";
        else if (prev?.state === "FAIL" && prev.note) state = "FAIL";
        else state = "DEVICE-OWED";
        next[def.id] = {
          state,
          emu,
          detail: out.detail,
          at: istNowLabel(),
          build: BUILD_STAMP,
          conditions,
          note: prev?.note,
        };
        setResults({ ...next });
        setSweep((s) => ({ ...s, done }));
        // Chunked: yield to the main thread between checks.
        await new Promise<void>((r) => {
          const ric = (window as unknown as {
            requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void;
          }).requestIdleCallback;
          if (ric) ric(() => r(), { timeout: 120 });
          else setTimeout(r, 0);
        });
      }
      const hashAfter = benchHash(propsRef.current.project);
      const hashNote =
        hashAfter === hashBefore
          ? "bench hash unchanged (sandbox probes)"
          : "⚠ P0: bench hash changed during sweep — runner bug, stop";
      const c = countLedger(next);
      const entry: HistoryEntry = {
        trigger,
        at: istNowLabel(),
        build: BUILD_STAMP,
        done,
        total: defs.length,
        cancelled,
        emuPass: c.emuPass,
        failIds: DEVICE_REGISTRY.filter((d) => next[d.id]?.state === "FAIL").map(
          (d) => d.id,
        ),
      };
      setHistory((prev) => {
        const merged = [entry, ...prev];
        if (merged.length > 20) setHistoryDropped((n) => n + merged.length - 20);
        const capped = merged.slice(0, 20);
        persist(next, capped);
        return capped;
      });
      setResults(next);
      if (!onlyIds && !cancelled) setLastFullRun(istNowLabel());
      setSweep({
        trigger,
        done,
        total: defs.length,
        running: false,
        cancelled,
        note: cancelled
          ? `CANCELLED-PARTIAL ${done}/${defs.length} — partial is never a pass. ${hashNote}`
          : `${hashNote} · emulated ${c.emuPass}/29 · boss-device ${c.boss}/29`,
      });
      if (entry.failIds.length) {
        setFailBanner(
          `Device Check FAIL: ${entry.failIds.join(", ")} — fix, then re-run the whole lane.`,
        );
      }
      flightRef.current = null;
      const queued = queuedRef.current;
      queuedRef.current = null;
      if (queued && queued !== trigger) void runSweep(queued);
    },
    [persist, regError],
  );
  const runSweepRef = useRef(runSweep);
  runSweepRef.current = runSweep;

  const cancelSweep = useCallback(() => {
    flightRef.current?.abort.abort();
  }, []);

  // Continuous triggers.
  useEffect(() => {
    probeStorage();
    const idle = setTimeout(() => void runSweepRef.current("open"), 600);
    let resizeT: ReturnType<typeof setTimeout> | undefined;
    let orientT: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => {
        setResults((r) => expireStale(r, conditionsKey()));
        void runSweepRef.current("resize", LAYOUT_IDS);
      }, 500);
    };
    const onOrient = () => {
      clearTimeout(orientT);
      orientT = setTimeout(() => {
        setResults((r) => expireStale(r, conditionsKey()));
        void runSweepRef.current("orientation", LAYOUT_IDS);
      }, 800);
    };
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else {
        const away = Date.now() - hiddenAt;
        void runSweepRef.current(
          "visibility-return",
          away > 5 * 60_000 ? undefined : LIGHT_IDS,
        );
      }
    };
    const onOnline = () => void runSweepRef.current("online", LIGHT_IDS);
    const onOffline = () => void runSweepRef.current("offline", LIGHT_IDS);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onOrient);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const batteryPause = async (): Promise<boolean> => {
      try {
        const nav = navigator as unknown as {
          getBattery?: () => Promise<{ level: number; charging: boolean }>;
        };
        if (!nav.getBattery) return false;
        const b = await nav.getBattery();
        const low = b.level < 0.2 && !b.charging;
        setBatteryNote(
          low
            ? `Periodic checks paused — battery ${Math.round(b.level * 100)}% and not charging. Manual Run now still works.`
            : "",
        );
        return low;
      } catch {
        return false;
      }
    };
    const lightTimer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (propsRef.current.running) {
        setSweep((s) => ({ ...s, note: "Periodic skipped — simulation running (bench busy)." }));
        return;
      }
      void batteryPause().then((low) => {
        if (!low) void runSweepRef.current("periodic-60s", LIGHT_IDS);
      });
    }, 60_000);
    const fullTimer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (propsRef.current.running) return;
      void batteryPause().then((low) => {
        if (!low) void runSweepRef.current("periodic-5min");
      });
    }, 5 * 60_000);
    return () => {
      clearTimeout(idle);
      clearTimeout(resizeT);
      clearTimeout(orientT);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrient);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(lightTimer);
      clearInterval(fullTimer);
    };
  }, []);

  useEffect(() => {
    if (!sweep.running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelSweep();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sweep.running, cancelSweep]);

  const markBoss = (id: string, verdict: "worked" | "failed" | "blocked") => {
    const prev = resultsRef.current[id];
    const next: Record<string, RowResult> = {
      ...resultsRef.current,
      [id]: {
        state:
          verdict === "worked"
            ? "PASS-BOSS"
            : verdict === "failed"
              ? "FAIL"
              : "BLOCKED",
        emu: prev?.emu ?? "not-run",
        detail:
          verdict === "worked"
            ? `Boss attested on this phone: ${prev?.detail ?? "guided steps done"}`
            : verdict === "failed"
              ? `Boss marked failed: ${bossNote || "see note"}`
              : `Boss blocked here: ${bossNote || "cannot do this here"}`,
        at: istNowLabel(),
        build: BUILD_STAMP,
        conditions: conditionsKey(),
        note: bossNote || undefined,
      },
    };
    setResults(next);
    persist(next, history);
    setGuidedId(null);
    setAttested(false);
    setBossNote("");
    props.onStatus(
      `${id} marked ${verdict === "worked" ? "PASS-BOSS" : verdict.toUpperCase()} — ledger updated, counts still sum to 29.`,
    );
  };

  const download = (kind: "md" | "json") => {
    const exp = exportLedger(
      results,
      `History: last ${history.length} sweeps kept${historyDropped ? ` (${historyDropped} older dropped)` : ""}. Last full run: ${lastFullRun || "not yet"}.`,
    );
    const blob = new Blob([kind === "md" ? exp.md : exp.json], {
      type: kind === "md" ? "text/markdown" : "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exp.filename}.${kind}`;
    a.click();
    URL.revokeObjectURL(url);
    props.onStatus(`Device Check ledger exported (${kind.toUpperCase()}) with build stamp + IST + viewport.`);
  };

  const guided = DEVICE_REGISTRY.find((d) => d.id === guidedId) ?? null;
  const storageWarn = !persisted || storageStatus() !== "ok";

  return (
    <div className="mt-5 border-t-2 border-[var(--gold)] pt-4" aria-label="Device Check 29 panel">
      <h3 className="text-base font-extrabold text-[var(--navy)]">
        📱 Device Check (29) — continuous, honest ledger
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        The 29 DEVICE-OWED rows from the 2000-Bug Lab (headless 1971/1971,
        always reported separately — never merged). Emulation runs against
        the real app code on this device; guided/hybrid rows pass only when
        you do them on your phone and attest. Emulation pass ≠ device pass.
      </p>
      <p className="mt-1 text-sm font-semibold">
        Build {BUILD_STAMP} · {deviceSummary()}
        {phoneModel ? ` · phone: ${phoneModel}` : ""}
        {lastFullRun ? ` · last full run ${lastFullRun}` : ""}
      </p>
      <p className="text-xs text-[var(--dim)]">
        207 parts · 318 catalogue (71 lessons + 30 classic + 100 new + 100 more + 7
        examples + 10 Pi pack separate) · Std 3–12 · Bengaluru, Karnataka,
        India · kriyaavid@gmail.com · contact for price
      </p>

      {regError && (
        <p role="alert" className="mt-2 rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2 text-sm font-extrabold text-[#c62828]">
          ⛔ {regError}
        </p>
      )}
      {!sumOk && (
        <p role="alert" className="mt-2 rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2 text-sm font-extrabold text-[#c62828]">
          ⛔ COUNTING ERROR — ledger does not sum to 29.
        </p>
      )}
      {(p0Bad || failingIds.length > 0) && (
        <p role="alert" className="mt-2 rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2 text-sm font-extrabold text-[#c62828]">
          ⛔ FAIL {failingIds.join(", ") || "P0 blocked"}. Fix, re-run the
          whole affected lane, re-attest on the new build.
        </p>
      )}
      {failBanner && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--gold)] bg-[#fff3d6] px-3 py-2 text-sm font-semibold">
          <span className="min-w-0 flex-1">{failBanner}</span>
          <button type="button" className={btnSecondary} aria-label="Dismiss device check failure banner"
            onClick={() => setFailBanner("")}>Dismiss</button>
        </div>
      )}
      {storageWarn && (
        <p role="alert" className="mt-2 rounded-xl border-2 border-[var(--gold)] bg-[#fff3d6] px-3 py-2 text-sm font-bold">
          ⚠ Results won&apos;t persist on this device (storage {storageStatus()}) —
          the panel works this session; export the ledger to keep evidence.
        </p>
      )}
      {batteryNote && <p className="mt-1 text-sm font-semibold">{batteryNote}</p>}

      <p role="status" aria-label="Device Check counts" className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-extrabold text-[var(--navy)]">
        Accounted {counts.total}/29 · Auto-pass {counts.auto} · Boss-pass{" "}
        {counts.boss} · Owed {counts.owed} · Stale {counts.stale} · Blocked{" "}
        {counts.blocked} · Fail {counts.fail}
        {failingIds.length ? ` (${failingIds.join(", ")})` : ""} · emulated{" "}
        {counts.emuPass}/29 · boss-device {counts.boss}/29
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={btnPrimary}
          aria-label="Run Device Check now, all 29"
          disabled={sweep.running || !!regError}
          onClick={() => void runSweep("manual")}>
          {sweep.running
            ? `Running ${sweep.trigger}… ${sweep.done}/${sweep.total}`
            : "📱 Run now (29)"}
        </button>
        {sweep.running && (
          <button type="button" className={btnSecondary}
            aria-label="Cancel Device Check sweep"
            onClick={cancelSweep}>
            Cancel sweep
          </button>
        )}
        <button type="button" className={btnSecondary}
          aria-label="Export Device Check ledger as Markdown"
          onClick={() => download("md")}>Export ledger MD</button>
        <button type="button" className={btnSecondary}
          aria-label="Export Device Check ledger as JSON"
          onClick={() => download("json")}>Export JSON</button>
        <button type="button" className={btnSecondary} aria-expanded={showChecklist}
          aria-label="Show boss 5 minute physical checklist and screenshot list"
          onClick={() => setShowChecklist((v) => !v)}>
          {showChecklist ? "Hide" : "Boss 5-min checklist"}
        </button>
      </div>
      {(sweep.running || sweep.note) && (
        <div className="mt-2">
          <div className="h-3 overflow-hidden rounded-full bg-neutral-200" role="progressbar"
            aria-label="Device Check sweep progress"
            aria-valuemin={0} aria-valuemax={sweep.total} aria-valuenow={sweep.done}>
            <div className="h-full bg-[var(--burgundy)] transition-all"
              style={{ width: `${Math.round((sweep.done / Math.max(1, sweep.total)) * 100)}%` }} />
          </div>
          <p role="status" className="mt-1 text-sm font-semibold">
            {sweep.cancelled ? "⚠ " : ""}Sweep {sweep.trigger}: {sweep.done}/{sweep.total}
            {sweep.note ? ` — ${sweep.note}` : ""}
          </p>
        </div>
      )}

      <label className="mt-2 block text-sm font-bold">
        Your phone model (typed by you, stored only here)
        <input type="text" value={phoneModel} maxLength={60}
          aria-label="Phone model for device evidence"
          placeholder="e.g. NARZO 70x 5G"
          className="mt-1 w-full rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
          onChange={(e) => {
            setPhoneModel(e.target.value);
            safeSet("kriyaavid.devicecheck.phone", e.target.value);
          }} />
      </label>

      {/* Colour-vision specimen: status must read without colour. */}
      <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--warm)] p-3">
        <p className="text-sm font-extrabold text-[var(--navy)]">
          Colour-vision specimen — read it without naming any colour
        </p>
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <defs>
            <filter id="dc-deuter">
              <feColorMatrix type="matrix" values="0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0" />
            </filter>
            <filter id="dc-protan">
              <feColorMatrix type="matrix" values="0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0" />
            </filter>
          </defs>
        </svg>
        {(["none", "deuter", "protan", "grey"] as const).map((mode) => (
          <div key={mode} className="mt-2 flex flex-wrap items-center gap-1.5"
            style={{
              filter:
                mode === "deuter" ? "url(#dc-deuter)"
                : mode === "protan" ? "url(#dc-protan)"
                : mode === "grey" ? "grayscale(1)"
                : undefined,
            }}>
            <span className="w-24 flex-none text-xs font-extrabold">
              {mode === "none" ? "Normal" : mode === "deuter" ? "Deuteranopia" : mode === "protan" ? "Protanopia" : "Greyscale"}
            </span>
            <span className="rounded-full border-2 border-solid border-[#1e7a46] bg-[#eaf7ee] px-2 py-1 text-xs font-extrabold">✓ PASS</span>
            <span className="rounded-full border-2 border-dashed border-[#c62828] bg-[#fdf0f0] px-2 py-1 text-xs font-extrabold">✗ FAIL</span>
            <span className="rounded-full border-2 border-dotted border-neutral-600 bg-neutral-100 px-2 py-1 text-xs font-extrabold">⛔ BLOCKED</span>
            <span className="rounded-full border border-neutral-400 px-2 py-1 text-xs font-extrabold">● LED ON</span>
            <span className="rounded-full border border-neutral-400 px-2 py-1 text-xs font-extrabold">○ LED OFF</span>
            <span className="rounded-full border border-neutral-400 px-2 py-1 text-xs font-extrabold">+ + power</span>
            <span className="rounded-full border border-neutral-400 px-2 py-1 text-xs font-extrabold">− − ground</span>
          </div>
        ))}
        <p className="mt-1 text-xs text-[var(--dim)]">
          Legend: ＋ double-stripe = power, − hatched = ground. Icon + word +
          border style carry every status — colour never works alone.
        </p>
      </div>

      <ol className="mt-3 space-y-2" aria-label="Device Check 29 rows">
        {DEVICE_REGISTRY.map((def) => {
          const r = results[def.id];
          const state = r?.state ?? "DEVICE-OWED";
          return (
            <li key={def.id}
              className={`rounded-2xl border-2 px-3 py-2 text-sm ${
                state === "FAIL" ? "border-[#c62828] bg-[#fdf0f0]"
                : state.startsWith("PASS") ? "border-[#1e7a46] bg-[#eaf7ee]"
                : "border-[var(--border)] bg-[var(--warm)]"
              }`}>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="min-w-0 flex-1">
                  {def.id} · {def.title}
                </strong>
                <span className="flex-none rounded-full border border-current px-2 py-0.5 text-xs font-extrabold">
                  {STATE_ICON[state]}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[var(--dim)]">
                Lane {def.lane} · {def.kind} · {def.severity} · emulation:{" "}
                {r?.emu ?? "not-run"} · evidence {def.evidence}
                {r?.at ? ` · ${r.at}` : ""}
              </p>
              <p className="mt-0.5">{r?.detail ?? "Not run yet on this device — Run now."}</p>
              {r?.note && <p className="mt-0.5 font-semibold">Boss note: {r.note}</p>}
              {def.kind !== "auto" && (
                <button type="button" className={`${btnSecondary} mt-1`}
                  aria-label={`Do ${def.id} on this phone, guided steps`}
                  onClick={() => {
                    setGuidedId(def.id);
                    setAttested(false);
                    setBossNote("");
                  }}>
                  Do it on this phone
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-3 rounded-xl border border-dashed border-[var(--gold)] bg-[var(--surface2)] px-3 py-2 text-sm font-semibold">
        {KNOWN_LIMIT} (Non-counted known limit — no PASS state, cannot be
        attested away.)
      </p>

      {history.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-extrabold text-[var(--navy)]">
            Sweep history (last {history.length} of 20 kept
            {historyDropped ? `, ${historyDropped} older dropped` : ""})
          </summary>
          <ul className="space-y-1 pb-2">
            {history.map((h, i) => (
              <li key={`${h.at}-${i}`}>
                {h.at} · {h.trigger} · {h.done}/{h.total}
                {h.cancelled ? " CANCELLED-PARTIAL" : ""} · emulated {h.emuPass}/29
                {h.failIds.length ? ` · FAIL ${h.failIds.join(", ")}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}

      {showChecklist && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--warm)] p-3">
          <h4 className="text-sm font-extrabold text-[var(--navy)]">
            Boss 5-minute physical checklist — portrait, sound ON
          </h4>
          <ol className="mt-2 space-y-2 text-sm">
            {BOSS_CHECKLIST.map((s) => (
              <li key={s.title}>
                <strong>{s.time} {s.title} [{s.shot}]</strong>
                <span className="block">Tap: {s.taps}</span>
                <span className="block text-[var(--dim)]">Expect: {s.expect}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm">
            Finish: mark every row ✓/✗/BLOCKED above, Export ledger, send the
            export + screenshots. Projector with none available = BLOCKED,
            never a guessed pass.
          </p>
          <h4 className="mt-3 text-sm font-extrabold text-[var(--navy)]">
            Screenshot evidence S-01…S-15 (build stamp + IST + viewport in filename)
          </h4>
          <ul className="mt-1 space-y-0.5 text-sm">
            {SCREENSHOT_LIST.map(([id, what]) => (
              <li key={id}><strong>{id}</strong> — {what}</li>
            ))}
          </ul>
          <p className="mt-1 break-words text-xs text-[var(--dim)]">
            Filename: KRIYAAVID_ai-circuit-simulator_{BUILD_STAMP}_
            {"<YYYYMMDD-HHmmIST>_<390xH>"}_S-nn_slug.png — use the real stamp
            and viewport shown above.
          </p>
        </div>
      )}

      {guided && (
        <Modal
          label={`Do ${guided.id} on this phone`}
          initialFocus="[data-attest]"
          onClose={() => setGuidedId(null)}
        >
          <h4 className="text-base font-extrabold text-[var(--navy)]">
            {guided.id} — {guided.title}
          </h4>
          <p className="mt-1 text-sm font-semibold">
            Emulation: {results[guided.id]?.emu ?? "not-run"}
            {results[guided.id]?.detail ? ` — ${results[guided.id]?.detail}` : ""}
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            {guided.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mt-2 text-sm">
            <strong>Expect:</strong> {guided.expected}
          </p>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Screenshot {guided.evidence} with build {BUILD_STAMP} + IST +
            viewport in the filename.
          </p>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
            <input type="checkbox" data-attest checked={attested}
              aria-label="I did this on this phone, just now"
              onChange={(e) => setAttested(e.target.checked)} />
            I did this on this phone, just now
          </label>
          <label className="mt-2 block text-sm font-bold">
            What happened? (note / screenshot filename)
            <input type="text" value={bossNote} maxLength={240}
              aria-label="Boss note for this device check"
              className="mt-1 w-full rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
              onChange={(e) => setBossNote(e.target.value)} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} disabled={!attested}
              aria-label={`Mark ${guided.id} worked on this phone`}
              onClick={() => markBoss(guided.id, "worked")}>
              ✓ I did this — it worked
            </button>
            <button type="button" className={btnSecondary}
              aria-label={`Mark ${guided.id} failed on this phone`}
              onClick={() => markBoss(guided.id, "failed")}>
              ✗ It failed
            </button>
            <button type="button" className={btnSecondary}
              aria-label={`Mark ${guided.id} blocked here`}
              onClick={() => markBoss(guided.id, "blocked")}>
              ⛔ Can&apos;t do this here (blocked)
            </button>
            <button type="button" className={btnSecondary}
              aria-label="Close guided device step"
              onClick={() => setGuidedId(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
