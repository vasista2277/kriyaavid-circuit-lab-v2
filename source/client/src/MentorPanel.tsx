// KRIYAAVID Circuit Lab — powerful side Mentor panel.
// Desktop: right rail (~360px, resizable 320–440, collapsible).
// Phone: in-flow panel BELOW the bench (peek / half / full heights
// push the page, never overlay) — bench toolbar and parts are never
// covered at 390px; it opens only on an explicit Mentor tap.
// Steps are derived for all 318 catalogue items from real parts/wiring
// (mentor.ts) — READY-CODE LAW (boss 2026-12-21): every existing
// project loads with ready code by default in every mode (Scratch =
// place+wire yourself, Guided = board+breadboard placed, Challenge =
// goal+checks), Mentor has NO coding/typing steps and no Code phase,
// but Blocks + Code stays VISIBLE in Mentor and EDITABLE for
// students: changing the present ready code is optional, never
// required, and Restore ready code brings the original back. Own
// new projects are likewise fully editable. The panel reads the
// live bench on every change and
// only says "done" when the bench proves it. PERMISSION LAW (boss
// 2026-12-21: "in mentor dont give permission until user finishes the
// step"): Next, phase chips and the step list never move a student
// past an unfinished step, in every mode (Scratch included) — the
// only bypass is the labelled teacher-only Teacher demo. Goal =
// prediction picked, Observe = answered + fresh Run of a working
// build, Try = real change made + run, Troubleshoot = explicit
// read-ack; tapping Next itself finishes nothing. No auto-solve by default:
// 3-level hints, explicit Load-solution with snapshot + Undo + assisted
// marking. Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Project } from "./circuit";
import {
MENTOR_ITEMS, PHASE_LABEL, ageBandFor, bandText, buildMentorPlan,
coachCheck, coachCodeError, coachStale, diffBench, loadProgress,
mentorItemById, saveProgress, simpleStepText, stepVerdict,
type MentorItem, type MentorStep,
} from "./mentor";
import { MACRO_PHASES, macroPhaseOf, understandCard } from "./understand";
import { safeGet, safeRemove, safeSet } from "./safeStorage";
import { searchMatches, searchRank } from "./searchText";

export type MentorMode = "scratch" | "guided" | "challenge";

export interface MentorPanelProps {
  itemId: string;
  /** Mode this session was explicitly started in (Lessons/Projects/picker). */
  initialMode?: MentorMode;
  /** True only for an explicit Restart/pick: start at step 1, ignore saved progress. */
  freshStart?: boolean;
  live: Project;
  running: boolean;
  ranFresh: boolean;
  serialStale: boolean;
  assistedSnapshot: boolean;
  /** Counts/denominators are teacher-only; students see plain words. */
  teacherMode?: boolean;
  /** Classroom defaults (teacher settings). All optional; absent =
   *  the behaviour students already had. Safety/Checks never change. */
  hintCap?: 3 | 1 | 0;
  solutionVisibility?: "show" | "afterHints" | "teacherOnly";
  predictionPolicy?: "optional" | "required" | "off";
  simpleWords?: boolean;
  onSimpleWords?: (on: boolean) => void;
  readAloudAuto?: boolean;
  soundOn?: boolean;
  readingSpeed?: "slow" | "normal" | "fast";
  /** Collection kinds students may pick from; null/undefined = all. */
  allowedKinds?: ReadonlySet<string> | null;
  /** Teacher locked Mentor mode for students (Checks/Run never lock). */
  modeLocked?: boolean;
  /** True while Sketch/Serial/Checks opens upon Mentor: the panel
   *  keeps its exact scroll place for when it comes back. */
  panelHidden?: boolean;
  onPickItem: (item: MentorItem, mode: MentorMode) => void;
  onStartMode: (item: MentorItem, mode: MentorMode) => void;
  onLoadSolution: (item: MentorItem) => void;
  onUndoSolution: () => void;
  onHighlight: (step: MentorStep, plan: ReturnType<typeof buildMentorPlan>) => void;
  onRun: () => void;
  /** Open Blocks + Code together, editable for everyone:
   *  existing projects keep ready code by default with optional
   *  changes + Restore; own new projects are fully editable. */
  onOpenCode: () => void;
  /** Restore the catalogue project's ready code after an edit. */
  onRestoreReadyCode?: () => void;
  /** Truth about the live bench vs this Mentor item: ready code is
   *  only claimed loaded when the bench really is this project
   *  with its ready code. An empty own bench is "not-started". */
  readyCodeState?: "loaded" | "changed" | "not-started";
  canRestoreReadyCode?: boolean;
  /** Latched/pressed input ids, so a button press counts as the
   *  Try-a-change experiment (an optional code edit counts too). */
  inputSignature?: string;
  onOpenChecks: () => void;
  onClose: () => void;
}

const btn =
  "inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[11px] px-4 py-2 text-sm font-bold transition-[background-color,border-color,box-shadow,transform] active:scale-[0.98] disabled:opacity-50";
const btnPrimary = `${btn} bg-[var(--navy)] text-white shadow-[0_6px_16px_rgba(11,30,66,0.28)] hover:bg-[#0b1e42]`;
const btnSecondary = `${btn} border border-[#d9b45c] bg-[#fffdf6] text-[var(--navy)] shadow-sm hover:border-[var(--navy)] hover:bg-[#fff3d6]`;
const btnSmall =
  "inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-bold text-[var(--navy)] disabled:opacity-50";

/** Learner heading mirrors the model: ONE Build phase with
 *  per-part place/wire sub-steps (never separate Place/Wire phases). */
function stepPhaseLabel(step: MentorStep, totalParts: number): string {
  if (step.phase === "place" || step.phase === "wire")
    return `Build · part ${step.componentIndex ?? "?"} of ${totalParts} — ${PHASE_LABEL[step.phase]}`;
  return PHASE_LABEL[step.phase];
}

// Mentor scroll places, kept per lesson/project across Sketch
// opening upon the panel and across Projects trips (boss scroll law).
const mentorScrollByItem = new Map<string, number>();

/** Try-a-change proof hash: part types/props + wire endpoints +
 *  pressed inputs + code. Bench position (x/z) is excluded —
 *  dragging a part is not an experiment; changing a slider/
 *  button/switch/sensor/part setting is, and an OPTIONAL
 *  Blocks + Code edit counts too (Mentor never requires it). */
function benchTryHash(live: Project, inputSignature = ""): string {
  return "v4:" + JSON.stringify({
    code: live.code,
    pressed: inputSignature,
    parts: live.components.map((c) => [
      c.type,
      Object.entries(c.props).sort(([a], [b]) => a.localeCompare(b)),
    ]),
    wires: live.wires.map((w) => [w.from.comp, w.from.pin, w.to.comp, w.to.pin, w.color]),
  });
}

export function MentorPanel(props: MentorPanelProps) {
  const item = mentorItemById(props.itemId) ?? MENTOR_ITEMS[0] as MentorItem;
  const plan = useMemo(() => buildMentorPlan(item), [item]);
  const age = ageBandFor(item.band);

  const [mode, setMode] = useState<MentorMode>(props.initialMode ?? "guided");
  const [pendingMode, setPendingMode] = useState<MentorMode | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [acked, setAcked] = useState<ReadonlySet<string>>(new Set());
  const [assisted, setAssisted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [showCheck, setShowCheck] = useState(false);
  // All-steps list open state lives in React (boss 2026-12-21:
  // "All steps are not shown correctly"). It was a <details> with a
  // controlled `open={sheet === "full"}` prop: tapping the summary
  // opened it in the DOM, then the very next re-render (any bench
  // change, verdict tick, step change) snapped it shut again, so
  // the list looked broken/half-shown. A real toggle state stays
  // open until the student closes it.
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerQ, setPickerQ] = useState("");
  const [pickerShown, setPickerShown] = useState(40);
  const [teacherDemo, setTeacherDemo] = useState(false);
  const [simpleLocal, setSimpleLocal] = useState(age === "3-5");
  const [speaking, setSpeaking] = useState(false);
  const [readNote, setReadNote] = useState<string | null>(null);
  // Read-aloud note auto-clears so it never permanently shrinks
  // the Mentor scroll area.
  useEffect(() => {
    if (!readNote) return;
    const t = window.setTimeout(() => setReadNote(null), 8000);
    return () => window.clearTimeout(t);
  }, [readNote]);
  const simpleMode = props.simpleWords ?? simpleLocal;
  const setSimpleMode = (updater: boolean | ((v: boolean) => boolean)) => {
    const next = typeof updater === "function" ? updater(simpleMode) : updater;
    setSimpleLocal(next);
    props.onSimpleWords?.(next);
  };
  const [showBlocks, setShowBlocks] = useState(true);
  // Phone: Mentor mounts only after an explicit Mentor tap (closed
  // on load, in-flow below the bench), so land expanded at half
  // height — one tap, step visible, bench toolbar never covered.
  // Tapping the header cycles half → full → peek.
  const [sheet, setSheet] = useState<"peek" | "half" | "full">("half");
  const [width, setWidth] = useState(332);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [observeChoice, setObserveChoice] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<string | null>(() => safeGet(`mentor-predict:${props.itemId}`));
  // Permission law: why Next / a jump is locked, shown above the
  // pinned footer so the reason is always visible, never silent.
  const [lockedMsg, setLockedMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!lockedMsg) return;
    const t = window.setTimeout(() => setLockedMsg(null), 8000);
    return () => window.clearTimeout(t);
  }, [lockedMsg]);
  // Try step baseline: bench hash when the student reached Try.
  // Persisted per item so closing/reopening Mentor mid-Try does
  // not erase a change already made; cleared on every fresh start.
  const [tryBase, setTryBase] = useState<string | null>(() => {
    const saved = safeGet(`mentor-try-base:${props.itemId}`);
    // Older baselines used a different hash; ignore them so a
    // restored session re-baselines instead of auto-passing Try.
    return saved?.startsWith("v4:") ? saved : null;
  });
  const card = useMemo(() => understandCard(item, plan.solution), [item, plan]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mentorScrollRef = useRef<HTMLDivElement>(null);
  const allStepsRef = useRef<HTMLElement>(null);
  // Scroll-jump law (boss 2026-12-21): tapping Next / a phase /
  // prediction / observe choice must never jump the Mentor scroll
  // up. Step content height changes on select, which clamped
  // scrollTop and moved the tapped button away from the finger.
  // Capture the tapped button's viewport Y on pointerdown; after
  // the re-render, shift scroll by exactly its movement so the
  // button stays under the finger. A min-height floor keeps the
  // scroll range when the new step is shorter than the old.
  const mentorAnchorRef = useRef<{ label: string; top: number; scrollTop: number; at: number } | null>(null);
  const [mentorMinH, setMentorMinH] = useState(0);
  useLayoutEffect(() => {
    const a = mentorAnchorRef.current;
    if (!a || Date.now() - a.at > 1200) return;
    mentorAnchorRef.current = null;
    const el = mentorScrollRef.current;
    if (!el) return;
    const btn = Array.from(el.querySelectorAll("button")).find((b) =>
      (b.getAttribute("aria-label") ?? b.textContent ?? "") === a.label);
    const target = btn
      ? el.scrollTop + (btn.getBoundingClientRect().top - a.top)
      : a.scrollTop;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (target > maxScroll) {
      setMentorMinH(el.scrollHeight + (target - maxScroll));
      requestAnimationFrame(() => { el.scrollTop = target; });
    } else if (Math.abs(target - el.scrollTop) > 1) {
      el.scrollTop = target;
    }
    mentorScrollByItem.set(props.itemId, el.scrollTop);
  });
  useEffect(() => {
    if (props.panelHidden) return;
    const raf = requestAnimationFrame(() => {
      const el = mentorScrollRef.current;
      const saved = mentorScrollByItem.get(props.itemId);
      if (el && saved !== undefined && Math.abs(el.scrollTop - saved) > 2) {
        el.scrollTop = saved;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [props.panelHidden, props.itemId]);
  const loadedForRef = useRef<string>("");
  const diff = useMemo(() => diffBench(plan, props.live), [plan, props.live]);
  const runState = { running: props.running, ranFresh: props.ranFresh, serialStale: props.serialStale };

  // Restore per-item progress when the item changes.
  useEffect(() => {
    if (loadedForRef.current === item.id) return;
    loadedForRef.current = item.id;
    if (props.freshStart) {
      // Explicit Restart / pick / mode start: step 1, nothing acked,
      // mode exactly as chosen — never yesterday's saved position.
      setMode(props.initialMode ?? "guided");
      setStepIdx(0); setAcked(new Set()); setAssisted(false); setCompleted(false);
      setHintLevel(0); setShowCheck(false); setObserveChoice(null);
      setLockedMsg(null);
      // Prediction leak fix: a fresh start never inherits the last
      // project's (or last attempt's) prediction.
      setPrediction(null); safeRemove(`mentor-predict:${item.id}`);
      safeRemove(`mentor-try-base:${item.id}`); setTryBase(null);
      // First view must show the top (INPUT/BRAIN/OUTPUT cards were
      // clipped by a restored mid-panel scroll place, retest
      // 2026-12-21): a fresh start always lands at the top.
      mentorScrollByItem.delete(item.id);
      requestAnimationFrame(() => {
        if (mentorScrollRef.current) mentorScrollRef.current.scrollTop = 0;
      });
      return;
    }
    const p = loadProgress(item.id);
    setMode(p?.mode ?? props.initialMode ?? "guided");
    const restoredAcked = new Set(p?.acked ?? []);
    // Permission law on restore too: saved progress from before the
    // lock (or a bench edited since) can sit past an unfinished
    // step — land on the first unfinished step, never beyond it.
    const restoredVerdicts = plan.steps.map((s) =>
      stepVerdict(plan, s, props.live, diff, runState, restoredAcked));
    const firstOpen = restoredVerdicts.findIndex((v) => v.status !== "done");
    const savedStep = Math.min(p?.step ?? 0, plan.steps.length - 1);
    setStepIdx(firstOpen >= 0 && savedStep > firstOpen ? firstOpen : savedStep);
    setAcked(restoredAcked);
    setAssisted(p?.assisted ?? false);
    setCompleted(p?.completed ?? false);
    setHintLevel(0);
    setShowCheck(false);
    setObserveChoice(null);
    // Prediction is per item: reload this item's own, never carry
    // the previous project's prediction across (leak fault).
    setPrediction(safeGet(`mentor-predict:${item.id}`));
    setTryBase(safeGet(`mentor-try-base:${item.id}`)?.startsWith("v4:")
      ? safeGet(`mentor-try-base:${item.id}`) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const verdicts = useMemo(
    () => plan.steps.map((s) => stepVerdict(plan, s, props.live, diff, runState, acked)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan, props.live, diff, props.running, props.ranFresh, props.serialStale, acked],
  );
  const step = plan.steps[Math.min(stepIdx, plan.steps.length - 1)] as MentorStep;
  const verdict = verdicts[Math.min(stepIdx, plan.steps.length - 1)] as { status: string; message: string };
  // Done = steps actually completed in order (live-tab error
  // 2026-12-24: Step 1 already said "2 done" from pre-placed
  // board+breadboard place steps). Future steps whose bench state
  // happens to tick never inflate the count.
  const firstNotDone = verdicts.findIndex((v) => v.status !== "done");
  const doneCount = firstNotDone === -1 ? verdicts.length : firstNotDone;

  const trulyComplete =
    diff.checksClean && !diff.codeError && diff.wiresCorrect === diff.wiresTotal &&
    diff.extraWires.length === 0 &&
    diff.missingParts.length === 0 && (props.ranFresh || props.running) &&
    acked.has(plan.steps.find((s) => s.phase === "observe")?.id ?? "");

  useEffect(() => {
    if (trulyComplete && !completed) setCompleted(true);
    if (!trulyComplete && completed && (diff.wiresCorrect < diff.wiresTotal || diff.extraWires.length > 0 || !diff.checksClean || diff.codeError)) {
      setCompleted(false); // edit-after-complete re-verifies, never fake
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trulyComplete, diff.wiresCorrect, diff.extraWires.length, diff.checksClean]);

  useEffect(() => {
    // Progress leak fix: never write the previous item's step/acked
    // into this item before its own progress has been restored.
    if (loadedForRef.current !== item.id) return;
    saveProgress(item.id, {
      step: stepIdx, mode, acked: [...acked], assisted, completed,
      updatedAt: Date.now(),
    });
  }, [item.id, stepIdx, mode, acked, assisted, completed]);

  const goto = (i: number) => {
    setStepIdx(Math.max(0, Math.min(i, plan.steps.length - 1)));
    setHintLevel(0);
    setConfirmSolution(false);
    setLockedMsg(null);
    // Step jump lands at the TOP of the new step (boss 2026-12-21):
    // Next/Back/phase/All-steps must not leave the student mid-card
    // or at the All-steps list. Cancel the button-anchor restore,
    // drop the min-height floor, scroll to step top after render.
    mentorAnchorRef.current = null;
    setMentorMinH(0);
    mentorScrollByItem.set(props.itemId, 0);
    requestAnimationFrame(() => {
      if (mentorScrollRef.current) mentorScrollRef.current.scrollTop = 0;
    });
  };
  const ackStep = (id: string) =>
    setAcked((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));

  // ---- Permission law (boss 2026-12-21) ----
  // No permission to move on until the step is finished: Next
  // needs EVERY step up to here done (an earlier step broken by
  // an edit re-locks Next), and forward jumps (phase chips, step
  // list, wire links) may land at most on the first unfinished
  // step. Going Back is always allowed. Every mode, Scratch
  // included. Only the labelled teacher-only Teacher demo bypasses.
  const firstUnfinishedIdx = verdicts.findIndex((v) => v.status !== "done");
  const furthestIdx = firstUnfinishedIdx === -1 ? plan.steps.length - 1 : firstUnfinishedIdx;
  const prefixDone = verdicts.slice(0, stepIdx + 1).every((v) => v.status === "done");
  const canNext = teacherDemo || prefixDone;
  const gotoGuarded = (i: number) => {
    if (i < 0) return;
    if (teacherDemo || i <= furthestIdx || i < stepIdx) { goto(i); return; }
    const gate = plan.steps[furthestIdx];
    setLockedMsg(
      `🔒 Locked — finish step ${furthestIdx + 1}${gate ? ` (${gate.title})` : ""} first. ` +
      "Mentor gives permission only after each step is finished.");
  };
  useEffect(() => {
    if (canNext && lockedMsg) setLockedMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canNext]);

  // Try step proof: baseline hash on arrival; a real change
  // (code/wire/value, not bench position) + fresh Run of a
  // working build acks the step and unlocks Next by itself.
  const tryChanged = Boolean(tryBase && benchTryHash(props.live, props.inputSignature) !== tryBase);
  // A change like swapping LED colour makes the exact-variant
  // checklist report that part "missing" — that must not lock Try
  // forever (10-lane register). The build already proved itself at
  // Observe/Test; Try needs a real change + fresh Run + no Checks
  // problems (shorts/wrong pins still block).
  const tryProven = step.phase === "try" && tryChanged
    && (props.ranFresh || props.running)
    && diff.checksClean && !diff.codeError;
  useEffect(() => {
    if (step.phase === "try" && !acked.has(step.id) && !tryBase) {
      const h = benchTryHash(props.live, props.inputSignature);
      setTryBase(h);
      safeSet(`mentor-try-base:${item.id}`, h);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.phase, step.id, acked, tryBase, item.id]);
  useEffect(() => {
    if (tryProven && !acked.has(step.id)) ackStep(step.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tryProven, step.id, acked]);

  const hintCap = props.hintCap ?? 3;
  // Escape hatch stays quiet for small children: the finished build
  // appears only for teachers, older students, or after all hints.
  const solutionVisible = props.teacherMode
    || (!simpleMode && (props.solutionVisibility ?? "show") === "show")
    || hintLevel >= Math.max(1, hintCap);
  // Goal finish = prediction picked (any policy except a teacher's
  // explicit "off", which swaps in a read-ack button). The old
  // optional/required split no longer lets anyone skip the step.
  // Auto read-aloud: only after the student's first tap in Mentor
  // (browser speech needs a user gesture), stops on close/step change.
  const mentorTappedRef = useRef(false);
  // Read-aloud that actually starts (retest fix 2026-12-21: "could
  // not start / no audio"): Chrome silently drops an utterance
  // spoken in the same tick as cancel(), and a paused engine never
  // speaks. Cancel, wait a beat, resume(), pick a real voice when
  // the list has loaded, then speak. A "canceled/interrupted"
  // error is our own cancel, never shown as a failure.
  const speakStep = (onFail?: () => void) => {
    if (props.soundOn === false) { onFail?.(); return; }
    try {
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        onFail?.(); return;
      }
      const synth = window.speechSynthesis;
      const text = simpleStepText(step).lines.join(". ");
      // Nicer voice (boss 2026-12-21): friendly young-adult,
      // clear English. Score every voice the device offers —
      // natural/neural young female en voices first (Neerja,
      // Aria, Jenny, Samantha, Veena, Karen…), en-IN preferred
      // for our students, then en-GB/en-US; deep/robotic male
      // defaults last. Slower clear rate + gentle pitch lift.
      const pickVoice = (): SpeechSynthesisVoice | undefined => {
        const youngClear = /neerja|aria|jenny|samantha|veena|karen|tessa|fiona|zira|google uk english female|natural|neural|female/i;
        const deepMale = /david|daniel|george|rishi|male|fred|albert/i;
        return synth.getVoices()
          .filter((v) => /^en/i.test(v.lang))
          .map((v) => ({
            v,
            score: (/^en[-_]IN/i.test(v.lang) ? 30 : /^en[-_](GB|US)/i.test(v.lang) ? 20 : 10)
              + (youngClear.test(v.name) ? 40 : 0)
              + (v.localService ? 5 : 0)
              - (deepMale.test(v.name) && !youngClear.test(v.name) ? 25 : 0),
          }))
          .sort((a, b) => b.score - a.score)[0]?.v;
      };
      const speak = (retry: boolean) => {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = props.readingSpeed === "slow" ? 0.68 : props.readingSpeed === "fast" ? 1.08 : 0.86;
        u.pitch = 1.08;
        u.volume = 1;
        const voice = pickVoice();
        u.lang = voice?.lang ?? "en-IN";
        if (voice) u.voice = voice;
        u.onend = () => setSpeaking(false);
        u.onerror = (e) => {
          const err = (e as SpeechSynthesisErrorEvent).error;
          if (err === "canceled" || err === "interrupted") return;
          if (retry) { window.setTimeout(() => speak(false), 120); return; }
          setSpeaking(false); onFail?.();
        };
        synth.resume();
        synth.speak(u);
        setSpeaking(true);
      };
      synth.cancel();
      if (synth.getVoices().length === 0) {
        // Voice list loads async on first use: wait for it once
        // (max ~600ms) so the nice voice is picked, not default.
        let waited = 0;
        const waitVoices = () => {
          waited += 60;
          if (synth.getVoices().length > 0 || waited >= 600) speak(true);
          else window.setTimeout(waitVoices, 60);
        };
        window.setTimeout(waitVoices, 80);
      } else {
        window.setTimeout(() => speak(true), 80);
      }
    } catch { onFail?.(); }
  };
  useEffect(() => {
    if (!props.readAloudAuto || !mentorTappedRef.current) return;
    speakStep();
    return () => { try { window.speechSynthesis?.cancel(); } catch { /* noop */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, item.id, props.readAloudAuto]);
  const firstProblemIdx = verdicts.findIndex((v) => v.status === "fix");
  const firstTodoIdx = verdicts.findIndex((v, i) => v.status !== "done" && plan.steps[i]?.phase !== "troubleshoot");

  const pickerAll = useMemo(() => {
    const q = pickerQ.trim().toLowerCase();
    return MENTOR_ITEMS.filter((i) =>
      (!props.allowedKinds || props.allowedKinds.has(i.kind))
      && searchMatches(`${i.kind} ${i.title} ${i.band} ${i.goal} ${(i.parts ?? []).join(" ")} ${i.challenge ?? ""} ${i.expected ?? ""}${i.kind === "nocode" ? " non-microcontroller no microcontroller without microcontroller nocode no-code battery solar" : " microcontroller coded"}`, q))
      // Ranked (lane19 B10): exact title first, not collection order.
      .sort((a, b) => searchRank(a.title, q) - searchRank(b.title, q));
  }, [pickerQ, props.allowedKinds]);
  const pickerItems = pickerAll.slice(0, pickerShown);

  const startResize = (e: React.PointerEvent) => {
    const startX = e.clientX, startW = width;
    const move = (ev: PointerEvent) =>
      setWidth(Math.max(300, Math.min(380, startW + (startX - ev.clientX))));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const sheetCls =
    sheet === "peek" ? "max-lg:h-auto" : sheet === "half" ? "max-lg:h-[48dvh]" : "max-lg:h-[86dvh]";

  return (
    <aside
      data-testid="mentor-panel"
      aria-label={`Mentor for ${item.title}`}
      className={`lab-mentor-panel relative flex min-h-0 w-full flex-col overflow-hidden rounded-2xl border-2 border-[var(--gold)] bg-[#fffaf0] shadow-xl lg:sticky lg:top-14 lg:h-[calc(100dvh-64px)] ${sheetCls}`}
      style={{ maxWidth: "100%", "--mentor-w": `${width}px` } as React.CSSProperties}
      onPointerDownCapture={() => { mentorTappedRef.current = true; }}
    >
      <div
        role="separator" aria-label="Resize mentor panel" aria-orientation="vertical"
        className="absolute left-0 top-0 z-10 hidden h-full w-2 cursor-ew-resize lg:block"
        onPointerDown={startResize}
      />
      {/* Header + controls live OUTSIDE the scroll region (boss
          Lesson-2 screenshot 2026-12-21: All/✕ cut at the panel top
          and Expected clipped by the footer). The header can never
          scroll away or slide under the toolbar/teacher banner;
          only the step content below scrolls, with bottom padding
          so the last card clears the pinned Back/Next footer. */}
        <div className="lab-mentor-head flex-none border-b-2 border-[var(--gold)] bg-[var(--navy)] px-3 py-2 text-white">
          <div className="flex items-center gap-2">
            <button type="button" className="min-h-11 min-w-0 flex-1 text-left lg:pointer-events-none"
              aria-label={sheet === "peek" ? "Expand mentor" : "Mentor panel"}
              onClick={() => setSheet(sheet === "peek" ? "half" : sheet === "half" ? "full" : "peek")}>
              <span className="block break-words text-base font-extrabold">{item.title} <span className="whitespace-nowrap text-xs font-bold text-[var(--gold-soft)]">{item.band}{assisted ? " · with help" : ""}{teacherDemo ? " · TEACHER DEMO" : ""}</span></span>
              {sheet === "peek" && (
                <span className="block text-xs font-bold text-[var(--gold-soft)] lg:hidden">
                  Step {stepIdx + 1} of {plan.steps.length} — tap to open mentor ▲
                </span>
              )}
            </button>
            <button type="button" aria-label="Choose another lesson or project for the mentor"
              className="min-h-11 flex-none whitespace-nowrap rounded-full border border-white/35 bg-white/15 px-3 text-sm font-bold text-white"
              onClick={() => { if (!showPicker) { setPickerQ(""); setPickerShown(40); } setShowPicker((v) => !v); setSheet("full"); requestAnimationFrame(() => { if (mentorScrollRef.current) mentorScrollRef.current.scrollTop = 0; }); }}>
              {props.teacherMode ? "All 568" : "All"}
            </button>
            <button type="button" aria-label="Collapse mentor panel"
              className="min-h-11 min-w-11 flex-none rounded-full border border-white/35 bg-white/15 px-2 text-base font-bold text-white"
              onClick={props.onClose}>
              ✕
            </button>
          </div>
        </div>
      <div className="lab-mentor-scrollwrap relative flex min-h-0 flex-1 flex-col">
      <div ref={mentorScrollRef} data-mentor-scroll="true" tabIndex={0}
        aria-label="Mentor steps. Scroll down for more steps and All steps."
        onPointerDownCapture={(e) => {
          const btn = (e.target as Element).closest("button");
          const el = mentorScrollRef.current;
          if (btn && el) {
            mentorAnchorRef.current = {
              label: btn.getAttribute("aria-label") ?? btn.textContent ?? "",
              top: btn.getBoundingClientRect().top,
              scrollTop: el.scrollTop,
              at: Date.now(),
            };
          }
        }}
        onScroll={(e) => { mentorScrollByItem.set(props.itemId, e.currentTarget.scrollTop); }}
        className="panel-scroll lab-mentor-scroll min-h-0 min-w-0 w-full flex-1 overflow-y-auto"
        style={{ maxWidth: "100%" }}>
        <div className={sheet === "peek" ? "max-lg:hidden" : ""}
          style={mentorMinH ? { minHeight: mentorMinH } : undefined}>
          <p role="status" aria-label="Your next step" className="lab-mentor-next mx-3 mt-2">
            <span aria-hidden="true">👉 Next:</span>{" "}
            {simpleStepText(step).lines.slice(0, 2).join(" ")}
          </p>
        {/* Boss 2026-12-21: Scratch/Guided/Challenge, phases,
            Std 3 simple, Blocks + Code and Read aloud stay
            VISIBLE inside this Mentor scroll (they scroll away
            with the step), never collapsed behind More and never
            pinned in the fixed header. Ready-code law (final):
            no Code phase and Mentor never requires coding, but
            Blocks + Code is visible and editable — ready code
            loads by default, changes are optional, Restore
            ready code brings the original back. Goal/prediction
            is right below in the same scroll. */}
        <div className="lab-mentor-controls mx-3 mt-2 rounded-2xl border-2 border-[var(--gold)] bg-[var(--navy)] px-3 pb-2.5 pt-1 text-white shadow-sm">
          <div className={`mt-1 flex items-center gap-2 text-xs font-bold ${sheet === "peek" ? "max-lg:hidden" : ""}`}>
            <span>Step {stepIdx + 1} of {plan.steps.length}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/25" aria-hidden="true">
              <span className="block h-full bg-[var(--gold)] transition-all"
                style={{ width: `${(doneCount / plan.steps.length) * 100}%` }} />
            </span>
            <span>{doneCount} done</span>
          </div>
          <div className={`mt-1.5 flex gap-1 ${sheet === "peek" ? "max-lg:hidden" : ""}`} role="group" aria-label="Mentor mode">
            {(["scratch", "guided", "challenge"] as MentorMode[]).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m}
                aria-label={item.kind === "nocode"
                ? `${m} mode — no microcontroller, no code, battery circuit you build and wire`
                : `${m} mode${m === "scratch" ? " — you place and wire everything yourself, ready code loaded" : m === "guided" ? " — board, breadboard and ready code loaded, you place and wire" : " — goal and checks only, hints on request, ready code loaded"}`}
                className={`min-h-11 flex-1 rounded-full px-2 text-[13px] font-extrabold capitalize ${mode === m ? "border border-[#a8841c] bg-[var(--gold)] text-[#0b1e42]" : "border border-white/20 bg-[#334a73] text-white"}`}
                aria-disabled={props.modeLocked && m !== mode ? true : undefined}
                title={props.modeLocked && m !== mode ? "Your teacher set this for the class" : undefined}
                onClick={() => { if (!props.modeLocked && m !== mode) setPendingMode(m); }}>
                {m}
              </button>
            ))}
          </div>
          <div className={`mt-1.5 flex flex-wrap gap-1 ${sheet === "peek" ? "max-lg:hidden" : ""}`} role="group" aria-label="Understand-first phases">
            {MACRO_PHASES.map((mp) => {
              const now = macroPhaseOf(step.phase) === mp.id;
              const phaseSteps = plan.steps.map((x, i) => ({ x, i })).filter(({ x }) => macroPhaseOf(x.phase) === mp.id);
              const phaseDone = phaseSteps.length > 0 && phaseSteps.every(({ i }) => verdicts[i]?.status === "done");
              const skipped = mp.id === "understand" && !prediction && macroPhaseOf(step.phase) !== "understand";
              const understood = mp.id === "understand" && Boolean(prediction);
              const idx = plan.steps.findIndex((x) => macroPhaseOf(x.phase) === mp.id);
              const locked = !teacherDemo && idx > furthestIdx;
              return (
                <button key={mp.id} type="button" aria-current={now ? "step" : undefined}
                  data-phase-locked={locked || undefined}
                  aria-label={`Phase ${mp.label}${now ? ", now" : ""}${phaseDone ? ", done" : ""}${locked ? `, locked — finish step ${furthestIdx + 1} first` : ""}${skipped ? ", skipped — no credit yet, tap to come back" : ""}${understood ? ", prediction recorded" : ""}`}
                  className={`min-h-11 rounded-full px-2 text-[12px] font-extrabold ${now ? "border border-[#a8841c] bg-[var(--gold)] text-[#0b1e42]" : "border border-white/20 bg-[#334a73] text-white"} ${locked ? "opacity-75" : ""}`}
                  onClick={() => gotoGuarded(idx)}>
                  {mp.label}{phaseDone || understood ? " ✓" : skipped ? " ⤼ Skipped" : now ? " ●" : locked ? " 🔒" : ""}
                </button>
              );
            })}
          </div>
          {pendingMode && (
            <div role="alert" className={`mt-1.5 rounded-xl border border-[#d9b45c] bg-[#fffdf6] px-3 py-2 text-[13px] font-bold text-[#0b1e42] ${sheet === "peek" ? "max-lg:hidden" : ""}`}>
              Start “{item.title}” again in {pendingMode} mode? The bench resets to
              {item.kind === "nocode"
                ? "breadboard + battery (no microcontroller, no code in any mode),"
                : "board + breadboard with the ready code loaded (coding optional in every mode, never required),"}
              steps go back to 1. Your current wiring is cleared (Undo can bring it back).
              <span className="mt-1.5 flex gap-1.5">
                <button type="button" className="min-h-11 flex-1 rounded-full border border-[#a8841c] bg-[var(--gold)] px-3 font-extrabold text-[#0b1e42]"
                  aria-label={`Confirm start in ${pendingMode} mode`}
                  onClick={() => { const m = pendingMode; setPendingMode(null); props.onStartMode(item, m); }}>
                  Yes, start {pendingMode}
                </button>
                <button type="button" className="min-h-11 flex-1 rounded-full border border-[#d9b45c] bg-white px-3 font-extrabold text-[var(--navy)]"
                  aria-label="Cancel mode change, keep my build"
                  onClick={() => setPendingMode(null)}>
                  Keep my build
                </button>
              </span>
            </div>
          )}
          <div className={`mt-1.5 flex flex-wrap gap-1 ${sheet === "peek" ? "max-lg:hidden" : ""}`} role="group" aria-label="Mentor simple and blocks controls">
            <button type="button" aria-pressed={simpleMode}
              aria-label="Std 3 simple mode, one action per step, short sentences"
              className={`min-h-11 flex-1 rounded-full px-2 text-[13px] font-extrabold ${simpleMode ? "border border-[#a8841c] bg-[var(--gold)] text-[#0b1e42]" : "border border-white/20 bg-[#334a73] text-white"}`}
              onClick={() => setSimpleMode((v) => !v)}>
              Std 3 simple {simpleMode ? "ON" : "OFF"}
            </button>
            <button type="button" aria-pressed={showBlocks}
              data-mentor-blocks-code="true"
              aria-label={props.readyCodeState === "loaded"
                ? "Show Blocks + Code — ready code loaded, editable if you want, Restore ready code anytime"
                : props.readyCodeState === "changed"
                  ? "Show Blocks + Code — you changed the ready code, editable, Restore ready code anytime"
                  : "Show Blocks + Code for the bench — editable. This Mentor project's ready code loads when you Start it"}
              className={`min-h-11 flex-1 rounded-full px-2 text-[13px] font-extrabold ${showBlocks ? "border border-[#a8841c] bg-[var(--gold)] text-[#0b1e42]" : "border border-white/20 bg-[#334a73] text-white"}`}
              onClick={() => { setShowBlocks((v) => !v); props.onOpenCode(); }}>
              {item.kind === "nocode" ? "Wiring notes" : "Blocks + Code"}
            </button>
            <button type="button" aria-pressed={speaking}
              aria-label={speaking ? "Stop reading aloud" : "Read this mentor step aloud"}
              className={`min-h-11 flex-1 rounded-full px-2 text-[13px] font-extrabold ${speaking ? "border border-[#a8841c] bg-[var(--gold)] text-[#0b1e42]" : "border border-white/20 bg-[#334a73] text-white"}`}
              onClick={() => {
                if (speaking) {
                  try { window.speechSynthesis?.cancel(); } catch { /* already stopped */ }
                  setSpeaking(false);
                  return;
                }
                if (props.soundOn === false) {
                  setReadNote("Sound is off. Tap Sound in the top bar to hear Read aloud.");
                  return;
                }
                setReadNote(null);
                speakStep(() => setReadNote(
                  "Read aloud is not on this device. Read the big words above, one line at a time."));
              }}>
              {speaking ? "⏹ Stop" : "🔊 Read aloud"}
            </button>
          </div>
          <p role="status" className={`mt-1.5 text-center text-[12px] font-bold leading-snug text-[var(--gold-soft)] ${sheet === "peek" ? "max-lg:hidden" : ""}`}>
            {item.kind === "nocode"
              ? "✓ No microcontroller · no computer · no code — battery + wires"
              : props.readyCodeState === "loaded"
                ? "✓ Ready code loaded · coding optional, never required"
                : props.readyCodeState === "changed"
                  ? "✎ Ready code changed by you · Restore anytime"
                  : "Ready code loads on Start · coding optional, never required"}
          </p>
          {item.kind !== "nocode" && props.readyCodeState === "changed" && props.onRestoreReadyCode && (
            <button type="button"
              aria-label="Restore the ready code for this project"
              className={`mt-1.5 min-h-11 w-full rounded-full bg-[var(--gold)] px-3 text-[13px] font-extrabold text-[#0b1e42] ${sheet === "peek" ? "max-lg:hidden" : ""}`}
              onClick={props.onRestoreReadyCode}>
              ↩ Restore ready code
            </button>
          )}
        </div>
        {readNote && (
          <p role="status" className="mx-3 mt-2 rounded-xl bg-[var(--navy)] px-3 py-2 text-center text-[13px] font-bold text-white">{readNote}</p>
        )}
        <div className="flex gap-1.5 px-3 pt-2">
          <button type="button" aria-expanded={showAllSteps} data-mentor-all-steps-toggle="true"
            aria-label={showAllSteps ? "Hide all steps" : `Show all ${plan.steps.length} steps in order`}
            className="min-h-11 flex-1 rounded-full border-2 border-[var(--navy)] bg-[var(--gold-soft)] px-3 text-sm font-extrabold text-[var(--navy)]"
            onClick={() => {
              const opening = !showAllSteps;
              setShowAllSteps(opening);
              if (opening) {
                mentorAnchorRef.current = null;
                requestAnimationFrame(() => {
                  const el = mentorScrollRef.current;
                  const sec = allStepsRef.current;
                  if (el && sec) el.scrollTop += sec.getBoundingClientRect().top - el.getBoundingClientRect().top - 8;
                });
              }
            }}>
            All steps {showAllSteps ? "▲" : "▼"}
          </button>
        </div>
          {/* All steps — every plan step, in order, one row each.
              Row = number pill + title on its own full-width line +
              small phase/status line under it. The old row put the
              long phase label ("Build · part 3 of 8 — Place") in an
              unbreakable flex-none span beside the title, squeezing
              the title into a narrow column of broken words and
              pushing rows out of shape at Mentor width. Nothing in
              a row is flex-none except the number pill, so titles
              wrap cleanly at desktop, laptop and phone widths —
              no truncation, clipping or overlap. The list scrolls
              inside the Mentor panel (it is part of the panel's
              own scroll area, Back/Next stay pinned below). */}
          <section ref={allStepsRef} aria-label="All mentor steps" className="mx-3 mt-2 scroll-mt-2 rounded-2xl border border-[var(--border)] px-2 pb-2">
            {showAllSteps && (
              <>
                <p role="status" className="px-1 pb-1.5 text-[13px] font-bold text-[var(--dim)]">
                  👉 You are here: step {stepIdx + 1} — {step.title}.
                  {" "}✓ done · 🔒 locked (finish the earlier step first).
                </p>
                <ol className="space-y-1" aria-label={`All ${plan.steps.length} steps in order`}>
                  {plan.steps.map((s, i) => {
                    const v = verdicts[i] as { status: string };
                    const locked = !teacherDemo && i > furthestIdx && i !== stepIdx;
                    const here = i === stepIdx;
                    const statusWord = here
                      ? "👉 You are here"
                      : locked
                        ? `🔒 Locked — finish step ${furthestIdx + 1} first`
                        : v.status === "done"
                          ? "✓ Done"
                          : v.status === "fix"
                            ? "⚠ Fix this first"
                            : "To do";
                    return (
                      <li key={s.id}>
                        <button type="button"
                          aria-current={here ? "step" : undefined}
                          data-mentor-step-row={i + 1}
                          data-step-status={locked ? "locked" : here ? "current" : v.status}
                          data-step-locked={locked || undefined}
                          aria-label={`Step ${i + 1}, ${stepPhaseLabel(s, plan.solution.components.length)}: ${s.title} — ${statusWord}`}
                          className={`flex min-h-12 w-full items-start gap-2 rounded-xl border px-2 py-2 text-left ${
                            here
                              ? "border-2 border-[var(--navy)] bg-[var(--gold-soft)]"
                              : "border-[var(--border)] bg-[var(--surface)]"
                          }`}
                          onClick={() => gotoGuarded(i)}>
                          <span aria-hidden="true"
                            className={`mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-extrabold ${
                              here
                                ? "bg-[var(--navy)] text-white"
                                : v.status === "done" && !locked
                                  ? "bg-[#1e7a46] text-white"
                                  : locked
                                    ? "bg-[var(--surface2)] text-[var(--dim)]"
                                    : "bg-[var(--surface2)] text-[var(--navy)]"
                            }`}>
                            {v.status === "done" && !here && !locked ? "✓" : i + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block break-words text-[14px] leading-snug [overflow-wrap:anywhere] ${here ? "font-extrabold text-[var(--navy)]" : locked ? "font-semibold text-[var(--dim)]" : "font-bold"}`}>
                              {s.title}
                            </span>
                            <span className={`mt-0.5 block break-words text-[12px] font-bold leading-snug ${
                              here ? "text-[var(--navy)]"
                              : locked ? "text-[var(--dim)]"
                              : v.status === "done" ? "text-[#14532d]"
                              : v.status === "fix" ? "text-[var(--navy)]"
                              : "text-[var(--dim)]"}`}>
                              {stepPhaseLabel(s, plan.solution.components.length)} · {statusWord}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </section>
        {showPicker && (
          <div className="border-b border-[var(--border)] bg-[var(--surface2)] p-3">
            <label className="block text-sm font-bold">
              {props.teacherMode ? "Mentor for any of the 568 — search lessons & projects" : "Mentor — search lessons & projects"}
              <input type="search" aria-label="Search mentor lessons and projects"
                placeholder="e.g. parking, servo, lesson 44, pi"
                className="mt-1 w-full rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
                value={pickerQ} onChange={(e) => { setPickerQ(e.target.value); setPickerShown(40); }} />
            </label>
            <p role="status" className="mt-1 text-xs font-bold text-[var(--dim)]">
              {props.teacherMode
                ? `Showing ${pickerItems.length} of ${pickerAll.length} — search “lesson 41” or tap Show more.`
                : `Showing ${pickerItems.length} of ${pickerAll.length} — search or tap Show more.`}
            </p>
            <ul className="mt-2 space-y-1" aria-label="Mentor item list">
              {pickerItems.map((i) => (
                <li key={i.id}>
                  <button type="button"
                    aria-label={`Build ${i.kindLabel}: ${i.title} with mentor in ${mode} mode`}
                    className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-left text-sm"
                    onClick={() => { setShowPicker(false); props.onPickItem(i, mode); }}>
                    <span className="flex-none text-xs font-extrabold text-[var(--navy)]">{i.kindLabel}</span>
                    <span className="min-w-0 flex-1 break-words font-bold">{i.title}</span>
                    <span className="flex-none text-xs font-semibold text-[var(--dim)]">{i.band}</span>
                  </button>
                </li>
              ))}
              {pickerAll.length > pickerItems.length && (
                <li>
                  <button type="button" className="min-h-11 w-full rounded-xl border-2 border-[var(--navy)] bg-[var(--surface)] px-3 text-sm font-extrabold text-[var(--navy)]"
                    aria-label={`Show more mentor lessons and projects, ${pickerAll.length - pickerItems.length} remaining`}
                    onClick={() => setPickerShown((n) => n + 40)}>
                    Show more ({pickerAll.length - pickerItems.length} more)
                  </button>
                </li>
              )}
              {pickerItems.length === 0 && (
                <li className="text-sm font-semibold">
                  No match for “{pickerQ}”.{" "}
                  <button type="button" className="underline" onClick={() => setPickerQ("")}>
                    {props.teacherMode ? "Clear search — show all 568" : "Clear search"}
                  </button>
                </li>
              )}
            </ul>
          </div>
        )}

        {completed && trulyComplete && (
          <div role="status" className="border-b-2 border-[#1e7a46] bg-[#eaf6ee] px-3 py-2 text-sm font-bold text-[#14532d]">
            🏆 Fully working — Checks clean, all {diff.wiresTotal} wires correct, no extra wires, fresh Run observed.
            {assisted ? " (Completed with Load-solution help — try Scratch mode next for full marks.)" : " Built by you, step by step."}
          </div>
        )}
        {props.serialStale && (
          <div role="status" className="border-b border-[var(--gold)] bg-[#fff3d6] px-3 py-2 text-sm font-semibold text-[#0b1e42]">
            ⚠ {coachStale().title}: {coachStale().fix}
          </div>
        )}

        {/* Step card */}
        <div className="p-3">
          {step.phase === "goal" && (
            <section aria-label="Understand the project first" className="mb-3 rounded-2xl border-2 border-[var(--navy)] bg-[var(--surface2)] p-3">
              <h3 className="text-base font-extrabold text-[var(--navy)]">{simpleMode || age === "3-5" ? "🧠 First, understand" : "🧠 Understand first — before building"}</h3>
              <p className="mt-1 text-[15px] leading-relaxed">{card.story}</p>
              {item.kind === "nocode" ? (
              <p role="status" className="mt-2 rounded-xl bg-[#eaf6ee] px-3 py-2 text-sm font-extrabold text-[#14532d]">
                ✓ No microcontroller, no computer, no code. Your job: build, wire, ▶ Run to power it, then use the switch, button or slider.
              </p>
              ) : props.readyCodeState === "loaded" ? (
              <p role="status" className="mt-2 rounded-xl bg-[#eaf6ee] px-3 py-2 text-sm font-extrabold text-[#14532d]">
                ✓ Ready code is loaded by default. Your job: build, wire, ▶ Run, observe. Blocks + Code above is editable only if you want — Mentor never requires coding.
              </p>
              ) : props.readyCodeState === "changed" ? (
              <p role="status" className="mt-2 rounded-xl bg-[#fff3d6] px-3 py-2 text-sm font-extrabold text-[#0b1e42]">
                ✎ You changed the ready code — allowed. Keep it, or restore the original:
                <button type="button" className={`${btnPrimary} ml-2`}
                  aria-label="Restore the ready code for this project"
                  onClick={props.onRestoreReadyCode}>
                  ↩ Restore ready code
                </button>
              </p>
              ) : (
              <div className="mt-2 rounded-xl bg-[#eaf6ee] px-3 py-2 text-sm font-extrabold text-[#14532d]">
                <p role="status">Ready code loads by default when you start this project. Your job: build, wire, ▶ Run, observe. Blocks + Code will be editable if you want — coding is never required.</p>
                <button type="button" className={`${btnPrimary} mt-2 w-full`}
                  aria-label={`Start ${item.title} with ready code loaded by default, coding optional`}
                  onClick={() => {
                    setPendingMode(mode);
                    mentorScrollRef.current?.scrollTo({ top: 0 });
                  }}>
                  ▶ Start {item.title} — ready code loads
                </button>
              </div>
              )}
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-1 text-center" role="img" aria-label={card.ioText}>
                <span className="lab-io-box min-w-0 break-words rounded-xl bg-white px-1.5 py-2 text-[12px] font-extrabold">{simpleMode || age === "3-5" ? "1 · IT FEELS" : "INPUT"}<br />{card.input}</span>
                <span className="self-center font-extrabold" aria-hidden="true">→</span>
                <span className="lab-io-box min-w-0 break-words rounded-xl bg-[var(--navy)] px-1.5 py-2 text-[12px] font-extrabold text-white">{simpleMode || age === "3-5" ? "2 · BRAIN THINKS" : "BRAIN"}<br />{card.brain}</span>
                <span className="self-center font-extrabold" aria-hidden="true">→</span>
                <span className="lab-io-box min-w-0 break-words rounded-xl bg-[var(--gold-soft)] px-1.5 py-2 text-[12px] font-extrabold">{simpleMode || age === "3-5" ? "3 · IT DOES" : "OUTPUT"}<br />{card.output}</span>
              </div>
              {props.predictionPolicy !== "off" && (<>
              <p className="mt-2 break-words text-sm font-bold">
                {simpleMode || age === "3-5"
                  ? "First guess: press Run. What will happen?"
                  : card.predictQuestion}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Your prediction">
                {(simpleMode || age === "3-5"
                  ? ["It will work", "Something else", "Not sure yet"]
                  : card.predictChoices).map((c) => (
                  <button key={c} type="button" aria-pressed={prediction === c}
                    className={`${prediction === c ? btnPrimary : btnSecondary} min-w-0 flex-1 whitespace-normal text-center leading-snug`}
                    onClick={() => {
                      setPrediction(c);
                      safeSet(`mentor-predict:${item.id}`, c);
                      ackStep(step.id); // Goal finished — Next unlocks
                    }}>
                    {c}
                  </button>
                ))}
              </div>
              {prediction && acked.has(step.id)
                ? <p role="status" className="mt-1.5 text-sm font-semibold">Prediction saved: “{prediction}” ✓ Step finished — Next is unlocked. We will compare it with the real output after Run. Wrong guesses are welcome — they teach the most.</p>
                : <p className="mt-1.5 text-sm font-semibold">
                    🔒 Pick any prediction to finish this step and unlock Next — wrong guesses are welcome, they teach the most.
                  </p>}
              </>)}
              {/* Prediction gate: the expected answer is never shown
                  before the student guesses (answer leak fault). */}
              {(prediction || acked.has(step.id) || props.predictionPolicy === "off") ? (
              <p className="mt-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold">
                <strong>{simpleMode || age === "3-5" ? "What will happen:" : "Expected final output:"}</strong> {card.expectedBeforeRun}
              </p>
              ) : (
              <p className="mt-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold">
                Pick your prediction above first — then Mentor shows the expected output to compare.
              </p>
              )}
              {props.predictionPolicy === "off" && !acked.has(step.id) && (
                <button type="button" className={`${btnPrimary} mt-2 w-full`}
                  aria-label="I read the goal — finish this step and unlock Next"
                  onClick={() => ackStep(step.id)}>
                  ✓ I read the goal
                </button>
              )}
            </section>
          )}
          {step.phase === "parts" && (
            <section aria-label="Meet the parts" className="mb-3 rounded-2xl border-2 border-[var(--gold)] bg-[#fff8e7] p-3">
              <h3 className="text-base font-extrabold text-[var(--navy)]">{simpleMode || age === "3-5" ? "🧩 Get these parts" : "🧩 Meet the parts — each part's job"}</h3>
              <ul className="mt-1.5 space-y-2">
                {card.parts.map((part) => (
                  <li key={part.name} className="rounded-xl bg-white px-3 py-2 text-sm">
                    <strong>{part.name}{part.count > 1 ? ` × ${part.count}` : ""}</strong>
                    <span className="block font-extrabold text-[var(--navy)]">Take exactly: {part.exact}</span>
                    <span className="block">{part.job}</span>
                    {!(simpleMode || age === "3-5") && (
                      <span className="block font-semibold text-[var(--navy)]">{part.ifMissing}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(step.phase === "run" || step.phase === "observe") && (
            <section aria-label="Expected output and prediction revisit" className="mb-3 rounded-2xl border-2 border-[var(--navy)] bg-[var(--surface2)] p-3 text-sm">
              <p><strong>Expected before Run:</strong> {card.expectedBeforeRun}</p>
              <p className="mt-1"><strong>Your prediction:</strong> {prediction ?? "none recorded — Understand was skipped, tap phase 1 to add one."}</p>
              {step.phase === "observe" && <p className="mt-1 font-semibold">Compare: did the bench and Serial match the expected output? What changed in your thinking?</p>}
              {props.serialStale && <p className="mt-1 font-bold text-[var(--navy)]">Serial is STALE right now — old numbers, not live. Press Run for fresh output.</p>}
            </section>
          )}
          {simpleMode && (
            <div className="mb-2 rounded-2xl border-2 border-[var(--gold)] bg-[#fff8e7] p-3" aria-label="Std 3 simple step">
              <p className="text-4xl" aria-hidden="true">{simpleStepText(step).icon}</p>
              {simpleStepText(step).lines.map((line, i) => (
                <p key={i} className="mt-1 text-lg font-extrabold leading-snug text-[var(--navy)]">{line}</p>
              ))}
              <p className="mt-1 text-sm font-bold text-[var(--dim)]">One thing only. Then check. You can do it. 💪</p>
            </div>
          )}
          <h3 ref={headingRef} tabIndex={-1}
            className="text-lg font-extrabold leading-snug text-[var(--navy)]">
            {simpleMode && step.phase === "parts"
              ? `${plan.solution.components.length} parts in all`
              : bandText(step.title, age)}
          </h3>
          <div aria-live="polite"
            className={`mt-2 min-h-12 rounded-xl border-2 px-3 py-2 text-sm font-bold ${
              verdict.status === "done" ? "border-[#1e7a46] bg-[#eaf6ee] text-[#14532d]"
              : verdict.status === "fix" ? "border-[var(--navy)] bg-[#e8eef8] text-[var(--navy)]"
              : "border-[var(--gold)] bg-[#fff8e7] text-[#0b1e42]"}`}>
            {verdict.status === "done" ? "✓ " : verdict.status === "fix" ? "⚠ Fix: " : "● Do this: "}
            {verdict.message}
          </div>

          {mode === "challenge" && step.phase !== "goal" && hintLevel === 0 ? (
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">
              Challenge mode: {stepPhaseLabel(step, plan.solution.components.length)} step — try it yourself first.
              The live verdict above tells you if the bench agrees. Tap Hint when you want a nudge.
            </p>
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">
              {simpleMode && (step.phase === "goal" || step.phase === "parts")
                ? (step.phase === "goal"
                    ? "Read the goal. Make your guess. Then tap Next."
                    : "Find each part above. Tap ＋ Parts. Tap the part to put it on the bench.")
                : bandText(step.body, age)}
            </p>
          )}
          {step.why && (
            <details className="mt-2 rounded-xl bg-[var(--surface2)] px-3">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold text-[var(--navy)]">
                Why?
              </summary>
              <p className="pb-3 text-sm">{step.why}</p>
            </details>
          )}
          {step.phase === "observe" && (
            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="What did you observe">
              {["Matches my prediction", "Different", "Nothing happened"].map((c) => (
                <button key={c} type="button" aria-pressed={observeChoice === c}
                  className={observeChoice === c ? btnPrimary : btnSecondary}
                  onClick={() => {
                    setObserveChoice(c);
                    // Any honest answer counts as observing; the
                    // verdict still keeps Next locked until a fresh
                    // Run of a really-working build proves it.
                    ackStep(step.id);
                    if (c !== "Matches my prediction") setShowCheck(true);
                  }}>
                  {c}
                </button>
              ))}
              {observeChoice && observeChoice !== "Matches my prediction" && (
                <p className="w-full text-sm font-semibold">
                  Good observing — that mismatch is a clue. Check-my-build below names the
                  first real problem; fix one thing, Run again, compare again.
                  🔒 Next unlocks only when the build really works on a fresh Run.
                </p>
              )}
            </div>
          )}

          {step.phase === "try" && !acked.has(step.id) && (
            <p role="status" className="mt-2 rounded-xl border-2 border-[var(--gold)] bg-[#fff8e7] px-3 py-2 text-sm font-bold text-[#0b1e42]">
              🔒 Next unlocks after both: 1) make one small change{" "}
              {tryChanged ? "✓ done" : "(slider, button, switch, sensor, part setting, or one wire's colour — no code)"}{" "}
              2) press ▶ Run and watch what changes
              {tryChanged && !props.ranFresh && !props.running ? " — change made ✓, Run now" : ""}.
            </p>
          )}
          {step.phase === "safety" && !acked.has(step.id) && (
            <button type="button" className={`${btnPrimary} mt-2 w-full`}
              aria-label="I read the safety rules — finish this step"
              onClick={() => ackStep(step.id)}>
              ✓ I read the safety rules — finish
            </button>
          )}
          {step.phase === "test" && !acked.has(step.id) && (
            <button type="button" className={`${btnPrimary} mt-2 w-full`}
              aria-label="I tested both states, rest and triggered — finish this step"
              onClick={() => ackStep(step.id)}>
              ✓ I tested both states — finish
            </button>
          )}
          {step.phase === "troubleshoot" && !acked.has(step.id) && (
            <button type="button" className={`${btnPrimary} mt-2 w-full`}
              aria-label="I read the fix order — finish this step"
              onClick={() => ackStep(step.id)}>
              ✓ I read the fix order — finish
            </button>
          )}

          {hintLevel > 0 && (
            <div aria-live="polite" className="mt-2 space-y-1">
              {step.hints.slice(0, hintLevel).map((h, i) => (
                <p key={i} className="rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm">
                  <strong>Hint {i + 1}:</strong> {h}
                </p>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <button type="button" className={btnSmall}
              aria-label="Show me where this step happens on the bench"
              onClick={() => props.onHighlight(step, plan)}>
              📍 Show me where
            </button>
            {hintCap > 0 && (
            <button type="button" className={btnSmall}
              aria-label={hintLevel >= hintCap ? `All ${hintCap} hint${hintCap === 1 ? "" : "s"} shown` : `Show hint ${hintLevel + 1} of ${hintCap}`}
              disabled={hintLevel >= hintCap}
              onClick={() => setHintLevel((h) => Math.min(hintCap, h + 1))}>
              💡 Hint {Math.min(hintLevel + 1, hintCap)}/{hintCap}
            </button>
            )}
            <button type="button" className={btnSmall} aria-expanded={showCheck}
              aria-label="Check my build against the goal circuit"
              onClick={() => setShowCheck((v) => !v)}>
              🔍 Check my build
            </button>
            <button type="button" className={btnSmall}
              aria-label="I'm stuck — jump to the first real problem"
              onClick={() => {
                setShowCheck(true);
                // Help jumps to the first unfinished/problem step —
                // never past it (permission law).
                const target = firstProblemIdx >= 0 ? firstProblemIdx : firstTodoIdx;
                if (target >= 0) gotoGuarded(target);
              }}>
              🆘 I'm stuck
            </button>
            {(step.phase === "run" || step.phase === "try") && !props.running && (
              <button type="button" className={`${btnPrimary} col-span-2`}
                aria-label="Run simulation now" onClick={props.onRun}>
                ▶ Run now
              </button>
            )}
            {step.phase === "check" && (
              <button type="button" className={`${btnSecondary} col-span-2`}
                aria-label="Open the Checks panel" onClick={props.onOpenChecks}>
                ✓ Open Checks panel
              </button>
            )}
          </div>

          {showCheck && (
            <section aria-label="Check my build report" className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
              <h4 className="text-sm font-extrabold text-[var(--navy)]">
                Build report — parts {diff.placed.reduce((a, p) => a + Math.min(p.have, p.need), 0)}/
                {plan.solution.components.length} · wires {diff.wiresCorrect}/{diff.wiresTotal} ·
                Checks {diff.checksClean ? "clean ✓" : `${diff.problems.length} problem(s)`} ·
                <>ready code {diff.codeMatches ? "loaded ✓" : diff.codeError ? "changed, has a problem — fix it or restore below" : "changed by you — restore below if you want"}</>
              </h4>
              {diff.missingParts.length > 0 && (
                <p className="mt-1 text-sm"><strong>Missing parts:</strong> {diff.missingParts.join(", ")}</p>
              )}
              {diff.swappedParts.length > 0 && (
                <p className="mt-1 text-sm font-bold text-[var(--burgundy)]">{diff.swappedParts.join(" ")}</p>
              )}
              {diff.extraWires.length > 0 && (
                <p className="mt-1 text-sm font-bold text-[var(--burgundy)]"><strong>Extra wires to remove:</strong> {diff.extraWires.join("; ")}</p>
              )}
              {diff.extraParts.length > 0 && (
                <p className="mt-1 text-sm"><strong>Extra parts</strong> (fine unless Checks objects): {diff.extraParts.join(", ")}</p>
              )}
              <ul className="mt-1 space-y-1 text-sm">
                {diff.wires.filter((w) => w.status !== "correct").slice(0, 8).map((w) => {
                  const idx = plan.steps.findIndex((s) => s.id === w.stepId);
                  return (
                    <li key={w.stepId}>
                      <button type="button" className="min-h-11 text-left font-semibold underline"
                        aria-label={`Go to wire step: ${w.detail}`}
                        onClick={() => gotoGuarded(idx)}>
                        {w.status === "wrong-pin" ? "⚠ " : "● "}{w.detail}
                      </button>
                    </li>
                  );
                })}
                {diff.wiresCorrect === diff.wiresTotal && diff.extraWires.length === 0 && (
                  <li className="font-bold text-[#14532d]">✓ Every wire is connected to the right pins, and there are no extra wires.</li>
                )}
              </ul>
              {diff.problems.slice(0, 5).map((c, i) => {
                const coached = coachCheck(c);
                return (
                  <div key={i} className="mt-2 rounded-xl border border-[var(--navy)] bg-white p-2 text-sm">
                    <p className="font-extrabold text-[var(--navy)]">⚠ {coached.title}</p>
                    <p>{coached.cause}</p>
                    <p><strong>Fix:</strong> {coached.fix}</p>
                    <p className="mt-1 rounded-lg bg-[var(--surface)] p-1.5 text-xs"><strong>Exact Checks words:</strong> {coached.raw}</p>
                  </div>
                );
              })}
              {diff.problems.length > 5 && (
                <p className="mt-2 text-sm font-bold">+ {diff.problems.length - 5} more problem(s) in Checks — fix these first, then look again.</p>
              )}
              {!diff.codeMatches && props.canRestoreReadyCode && props.onRestoreReadyCode && (
                <button type="button" className={`${btnPrimary} mt-2 w-full`}
                  aria-label="Restore the ready code for this project"
                  onClick={props.onRestoreReadyCode}>
                  ↩ Restore ready code
                </button>
              )}
              {diff.codeError && !diff.codeMatches && (() => {
                const coached = coachCodeError(diff.codeError, item.isPi);
                return (
                  <div className="mt-2 rounded-xl border border-[var(--navy)] bg-white p-2 text-sm">
                    <p className="font-extrabold text-[var(--navy)]">⚠ {coached.title}</p>
                    <p>{coached.cause}</p>
                    <p><strong>Fix:</strong> {coached.fix}</p>
                    <p className="mt-1 rounded-lg bg-[var(--surface)] p-1.5 text-xs"><strong>Exact code-check words:</strong> {coached.raw}</p>
                  </div>
                );
              })()}
            </section>
          )}

          {/* Start / solution / reset */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" className={btnSmall}
              aria-label={`Restart ${item.title} in ${mode} mode from step 1`}
              onClick={() => {
                goto(0); setAcked(new Set()); setCompleted(false);
                safeRemove(`mentor-try-base:${item.id}`); setTryBase(null);
                props.onStartMode(item, mode);
              }}>
              ↺ Restart ({mode})
            </button>
            {!solutionVisible ? null : !confirmSolution ? (
              <button type="button" className={btnSmall}
                aria-label={props.teacherMode ? "Teacher: load the finished solution (marks this attempt assisted)" : "Load the finished solution (marks this attempt assisted)"}
                onClick={() => setConfirmSolution(true)}>
                👀 Stuck? See finished build
              </button>
            ) : (
              <>
                <button type="button" className={btnSmall}
                  aria-label="Confirm load solution — your current build is saved for Undo"
                  onClick={() => {
                    setConfirmSolution(false);
                    setAssisted(true);
                    props.onLoadSolution(item);
                  }}>
                  Yes, show finished build
                </button>
                <button type="button" className={btnSmall}
                  aria-label="Cancel load solution"
                  onClick={() => setConfirmSolution(false)}>
                  Keep building myself
                </button>
              </>
            )}
            {props.assistedSnapshot && (
              <button type="button" className={btnSmall}
                aria-label="Undo load solution — restore my own build"
                onClick={props.onUndoSolution}>
                ↩ Undo solution (my build back)
              </button>
            )}
            {props.teacherMode && (
            <label className="flex min-h-11 items-center gap-2 text-[13px] font-bold">
              <input type="checkbox" checked={teacherDemo}
                aria-label="Teacher demo mode — advance freely, labelled demo"
                onChange={(e) => setTeacherDemo(e.target.checked)} />
              Teacher demo
            </label>
            )}
          </div>
          {teacherDemo && (
            <p className="mt-1 text-xs font-semibold text-[var(--dim)]">
              Demo mode: steps advance freely for classroom projection — this is a demo,
              not a student completion. Reveal finished = Load solution; Restart = back to scratch in one tap.
            </p>
          )}

          <p className="mt-2 pb-2 text-xs text-[var(--dim)]">
            Progress saves on this device per lesson/project. KRIYAAVID Circuit Lab ·
            Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · Contact for price.
          </p>
        </div>
        </div>
      </div>
      </div>
      {lockedMsg && (
        <p role="status" data-mentor-locked-msg="true"
          className="flex-none border-t-2 border-[var(--gold)] bg-[#fff3d6] px-3 py-2 text-sm font-bold text-[#0b1e42]">
          {lockedMsg}
        </p>
      )}
      {/* Back / Next pinned below the scroll (boss 2026-12-21:
          "Mentor Next covered small viewport") — always visible and
          tappable above the phone game bar, however long the step
          content is; the button never moves under the finger.
          PERMISSION LAW: Next is a visible lock until every step up
          to here is finished; tapping the lock explains why and
          offers a hint, it never advances. */}
      <div className="lab-mentor-footer" data-mentor-footer="true">
        <button type="button" className={btnSecondary} disabled={stepIdx === 0}
          aria-label="Previous mentor step" onClick={() => goto(stepIdx - 1)}>
          ← Back
        </button>
        <button type="button" data-mentor-next="true"
          data-mentor-locked={!canNext || undefined}
          className={canNext ? btnPrimary
            : `${btn} border-2 border-[var(--gold)] bg-[#fff3d6] text-[#0b1e42]`}
          disabled={stepIdx >= plan.steps.length - 1 && canNext}
          aria-label={!canNext
            ? `Next step locked — finish this step first: ${verdict.message}`
            : stepIdx >= plan.steps.length - 1
              ? "All mentor steps finished"
              : "Next mentor step"}
          onClick={() => {
            if (!canNext) {
              if (firstUnfinishedIdx >= 0 && firstUnfinishedIdx < stepIdx) {
                const gate = plan.steps[firstUnfinishedIdx];
                goto(firstUnfinishedIdx);
                setLockedMsg(
                  `🔒 Step ${firstUnfinishedIdx + 1}${gate ? ` (${gate.title})` : ""} is not finished yet — finish it first. Mentor brought you back here.`);
                return;
              }
              setLockedMsg(`🔒 Finish this step first — ${verdict.message}`);
              if (hintCap > 0) setHintLevel((h) => Math.min(hintCap, h + 1));
              return;
            }
            goto(stepIdx + 1);
          }}>
          {!canNext ? "🔒 Finish first"
            : stepIdx >= plan.steps.length - 1 ? "Finished ✓" : "Next →"}
        </button>
      </div>
    </aside>
  );
}
