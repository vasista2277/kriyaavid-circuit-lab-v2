// KRIYAAVID Circuit Lab — circuit simulator workbench (main screen).
// Original clean-room code: component palette, SVG bench with component
// drag, drag-pin-to-pin wiring (tap-tap fallback), pan/pinch-zoom,
// Arduino-style sketch editor, safe interpreter run against the real
// netlist, Serial Monitor auto-open on Run, WebAudio buzzer/speaker sound,
// examples, local projects. Lessons are a
// secondary drawer (LessonsDrawer.tsx). Std 3–12 · Bengaluru, Karnataka,
// India · kriyaavid@gmail.com · Contact for price. HOLD unpublished preview.

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
AB_SWITCH_TYPES,
BOARD_TYPES,
COMP_DEFAULTS,
COMP_META,
EXAMPLES,
LED_COLORS,
WIRE_COLORS,
analogReadValue,
boardLayout,
migrateProjectPins,
componentPower, displaySignalWired,
compLabel,
dhtReading, mcpChannelRaw, piClimateReading, i2cSensorReading, uartLinkReading, keypadKeyReading,
digitalReadValue,
displayPinName,
mistakeCatalogue,
pinDefs,
quickConnectNote,
quickConnectSuggestions,
pinLocal,
pinLocalRotated,
servosOnPin,
solveActuators,
solveBuzzers,
solveLeds,
solveRgb,
ULTRASONIC_TYPES,
uid,
ultrasonicPulseUs, pulseInValue,
validateProject,
PI_TYPES,
isNoCodeProject,
noCodeStateLine,
type Check,
type Comp,
type CompType,
type Project,
type WireEnd
} from "./circuit";
import { PIN_MODE, checkSketch, runSketch, type SimHooks } from "./simulator";
import type { MentorMode } from "./MentorPanel";
import { ErrorBoundary } from "./ErrorBoundary";
import {
buildMentorPlan, diffBench, mentorIdForProject30, mentorItemById, mentorItemIdForProjectName, verifyMentor318,
type MentorItem, type MentorStep, type MentorVerifyReport,
} from "./mentor";
import { BoardFace, ModuleFace, PartArt } from "./PartArt";
import { bodyColor, shortCode } from "./partVisuals";
import {
COMMON_PART_PRESETS, GROUP_MEMBERS, GROUP_OF, PART_GROUPS, VARIANT_EXPANDED_TOTAL,
applyVariantProps, canonicalTileName, defaultVariantOf, ledCountBadge,
exactPaletteVariant, exactPartName, exactPartSpec, exactPartsList,
numericVariantHelp, parseCustomVariant, partMatchesExact, partMatchesSearch, tileDisplayName, variantOf,
type CommonPartPreset,
} from "./partCatalog";
import { signatureOf } from "./sensorSignature";
import { searchMatches, searchRank } from "./searchText";
import { circuitBBox, clampViewToBBox, fitView, framedInside, panToFrame } from "./fitFraming";
import {
autoTidyOnLoad, freeSpotForNewPart, nearestFreeSpot, overlapPairs,
partDims, planLabels, resolveDrop, routeAllWiresFast, routeAndLabelAsync,
translateLabelPlan,
type LabelPlan,
spreadProject, tidyProject,
} from "./layoutEngine";
import { runSeparateLab, type SeparateReport } from "./separateLab";
import {
buildUnwiredProject, buildWiredProject, selfTestRequested,
type SelfTestReport, type SelfTestStatus,
} from "./selfTest";
import { PROJECTS30, type Project30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PROJECTS_MORE100 } from "./projectsMore100";
import { NOCODE250 } from "./nocode250";
import { CHROME_BUTTONS, runButtonSweep, type ButtonSweepReport } from "./buttonSweep";
import { runAllTypesLab, type AllTypesReport } from "./allTypesLab";
import { codeToBlocks, editBlockNumber, deleteBlockLine, moveBlockLine } from "./blocksSync";
import { PI_PROJECTS } from "./piProjects";
import { checkPiPython, runPiPython, type PiHooks } from "./piPython";
import { runMistakeLab, type MistakeLabReport } from "./mistakeLab";
import { runRecheck318, type RecheckReport } from "./recheckLab";
import { runNewBugHunt, type NewBugReport } from "./newBugHunt";
import { BUG2000_HUNT_LEDGER, runBugLab2000, type Bug2000CancelToken, type Bug2000Report } from "./bugLab2000";
import { describeChange, mergeSavedMaps, simSignature, validateImported, validateImportedWithReport } from "./projectIo";
import { codeLineForSerial, explainLine, translateError } from "./codeExplain";
import { runScrollTruth240, type ScrollTruthReport } from "./scrollTruthLab";
import { runLayoutLab1000, type LayoutLabReport } from "./layoutLab";
import {
defaultLayout, layoutOnHardBlock, layoutOnLoad, layoutOnRun,
layoutTransition, revalidateLayout, runBenchDominantLab,
type BdReport, type LayoutAction, type LayoutState,
} from "./benchDominant";
import { runSliderSwitchLab, type SliderLabResult } from "./sliderLab";
import { Modal } from "./Modal";
import { BoardLabels, benchMeetFit, labelDragTransform } from "./BoardLabels";
import { runDragZoom25, type DragZoomReport } from "./dragZoomLab";
import { runDeep318, type DeepReport } from "./deepLab";
import { runLessonsQa, type QaReport } from "./lessonsQa";
import { runFaultLab, type FaultLabReport } from "./faultLab";
import {
codeMismatchWarnings, isDragDistance, moveGroup, pinchScale,
moveWireEndpoint, seatedOnBreadboard,
} from "./benchOps";
import {
nextSeq, nowMs, probeStorage, safeGet, safeRemove, safeSet, savedAtLabel,
storageStatus,
} from "./safeStorage";
import type { LedgerCounts } from "./deviceCheck";
import { crestUrl } from "./crestInline";
import {
BAND_PALETTE_GROUPS, FACTORY_SETTINGS, fallbackCollection, loadSettings, sanitizeSettings,
saveSettings, type ClassroomSettings, type CollectionKey,
} from "./classroom";
import { api } from "./api";

/** Fast first load (boss 2026-12-20 "cant load" / slow): heavy surfaces
 *  load only when tapped — 3D bench + 360 inspector pull in three.js,
 *  Lessons/Mentor/Settings/Device-check/Contact-sheet are panels the
 *  bench does not need to paint. The bench itself paints first. */
const Bench3D = lazy(() => import("./Bench3D").then((m) => ({ default: m.Bench3D })));
const Part360 = lazy(() => import("./Part360").then((m) => ({ default: m.Part360 })));
const LessonsDrawer = lazy(() => import("./LessonsDrawer").then((m) => ({ default: m.LessonsDrawer })));
const MentorPanel = lazy(() => import("./MentorPanel").then((m) => ({ default: m.MentorPanel })));
const DeviceCheckPanel = lazy(() => import("./DeviceCheckPanel").then((m) => ({ default: m.DeviceCheckPanel })));
const StudentSettings = lazy(() => import("./SettingsPanel").then((m) => ({ default: m.StudentSettings })));
const TeacherSettings = lazy(() => import("./SettingsPanel").then((m) => ({ default: m.TeacherSettings })));
const ContactSheet = lazy(() => import("./ContactSheet"));
const contactSheetRequested = (): boolean =>
  typeof window !== "undefined" && window.location.hash === "#/dev/contact-sheet";
const panelLoading = (
  <p role="status" className="px-3 py-4 text-sm font-bold text-[var(--navy)]">Loading… one moment.</p>
);

/** Project Library counts, always labelled separately: 71 lessons +
 *  250 no-code (no microcontroller/computer) + 30 classic + 100 new +
 *  100 more + 7 examples + 10 Raspberry Pi = 568 catalogue items. */
type ProjectView = "mine" | "lessons" | "nocode" | "classic" | "new" | "more" | "examples" | "pi";
const EXAMPLE_CARDS: Project30[] = EXAMPLES.map((ex) => ({
  title: ex.name,
  band: "Std 3–12",
  goal: ex.build().explanation[0] ?? "Ready example circuit.",
  // Parts list from the real bench build (browser-318: Blink card
  // claimed only Controller+Breadboard, hiding LED + resistor).
  parts: exactPartsList(ex.build().components),
  wiring: ex.build().explanation,
  challenge: "Change one input (slider, button or switch) and Run again.",
  expected: "Run → the example circuit works on the bench and Serial shows live values.",
  build: ex.build,
}));
/** Catalogue virtualization (boss 2026-12-21): render one window
 *  of cards at a time (each card builds an SVG thumbnail), grow
 *  the window as the sentinel scrolls into view or on the Show
 *  more button. Opening a 100-project collection no longer builds
 *  100 thumbnails / 100 cards in one frame. */
export const CATALOGUE_PAGE = 36;

/** Wired-bench thumbnail: mini SVG from the project's real part/wire layout. */
const thumbCache = new Map<string, Project>();
/** Exact-variant parts list per catalogue card, derived from the real
 *  build (resistor ohm, battery volts, LED colour, coil volts…) and
 *  cached by title like the thumbnail. Stored pr.parts carries the
 *  same exact names for search/parity; the card adds counts. */
const exactPartsCache = new Map<string, string[]>();
function exactPartsFor(pr: Project30): string[] {
  let hit = exactPartsCache.get(pr.title);
  if (!hit) {
    hit = exactPartsList(pr.build().components);
    exactPartsCache.set(pr.title, hit);
  }
  return hit;
}
function ProjectThumb({ pr }: { pr: Project30 }) {
  let proj = thumbCache.get(pr.title);
  if (!proj) { proj = autoTidyOnLoad(pr.build()); thumbCache.set(pr.title, proj); }
  const byId = new Map(proj.components.map((c) => [c.id, c]));
  const xs = proj.components.map((c) => c.x);
  const zs = proj.components.map((c) => c.z);
  const minX = Math.min(...xs, -4) - 1.6, maxX = Math.max(...xs, 4) + 1.6;
  const minZ = Math.min(...zs, -2) - 1.2, maxZ = Math.max(...zs, 2) + 1.2;
  return (
    <svg viewBox={`${minX} ${minZ} ${maxX - minX} ${maxZ - minZ}`} className="lab-project-thumb h-28 w-full rounded-xl bg-[#fffdf0]" role="img" aria-label={`Wired bench preview for ${pr.title}`}>
      {proj.wires.map((w) => {
        const a = byId.get(w.from.comp); const b = byId.get(w.to.comp);
        if (!a || !b) return null;
        return <line key={w.id} x1={a.x} y1={a.z} x2={b.x} y2={b.z} stroke={w.color} strokeWidth={0.09} strokeLinecap="round" opacity={0.85} />;
      })}
      {proj.components.map((c) => {
        const meta = COMP_META[c.type];
        const w = Math.max(meta.w, 0.55), d = Math.max(meta.d, 0.45);
        const isBoard = BOARD_TYPES.has(c.type);
        return (
          <g key={c.id}>
            <rect x={c.x - w / 2} y={c.z - d / 2} width={w} height={d} rx={0.12}
              fill={c.type === "breadboard" ? "#e8dcc0" : bodyColor(c.type, c.props.variant)}
              stroke={c.type === "breadboard" ? "#b8a678" : "rgba(20,30,60,.55)"} strokeWidth={0.05} opacity={0.96} />
            {c.type === "breadboard" && (<>
              <line x1={c.x - w / 2 + 0.15} y1={c.z - d / 2 + 0.22} x2={c.x + w / 2 - 0.15} y2={c.z - d / 2 + 0.22} stroke="#c0392b" strokeWidth={0.07} />
              <line x1={c.x - w / 2 + 0.15} y1={c.z + d / 2 - 0.22} x2={c.x + w / 2 - 0.15} y2={c.z + d / 2 - 0.22} stroke="#2d7bff" strokeWidth={0.07} />
            </>)}
            <rect x={c.x - w / 2} y={c.z - d / 2} width={w} height={d * 0.32} rx={0.12} fill="#ffffff" opacity={0.22} />
            {isBoard && (
              <text x={c.x} y={c.z + 0.16} textAnchor="middle" fontSize={0.52} fontWeight={850} fill="#ffffff">
                {({ arduino_uno: "UNO R3", arduino_mega: "MEGA 2560", arduino_nano: "NANO", arduino_micro: "MICRO", esp32: "ESP32", esp32_s3_board: "ESP32-S3", esp8266_wifi: "ESP8266", raspberry_pi_pico: "PICO", raspberry_pi_4: "PI 4", raspberry_pi_5: "PI 5", stm32_bluepill: "STM32", teensy_board: "TEENSY", attiny85_board: "ATtiny85" } as Record<string, string>)[c.type] ?? "BOARD"}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
const PROJECT_BANDS = ["All", "Std 3–5", "Std 6–8", "Std 9–10", "Std 11–12"] as const;
/** Band filter by range overlap, so "Std 8–9" matches both neighbours
 *  and the mixed "Std 6–12" projects appear for every class in range.
 *  The "Std 6–12" chip itself is exact-match only: it names that
 *  20-project mixed collection, and overlap would show 80 of 100. */
function bandMatches(band: string, filter: string): boolean {
  if (filter === "All") return true;
  if (filter === "Std 6–12") return band === filter;
  const nums = (x: string) => (x.match(/\d+/g) ?? []).map(Number);
  const [a1, a2] = nums(band);
  const [b1, b2] = nums(filter);
  if (a1 === undefined || b1 === undefined) return band === filter;
  return a1 <= (b2 ?? b1) && b1 <= (a2 ?? a1);
}

const btn =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors disabled:opacity-40";
const btnPrimary = `${btn} bg-black text-white shadow-sm hover:bg-neutral-800`;
const FOOTER_INFO: Record<string, string> = {
  "Proposal & Compliance": "Schools can request a proposal for a composite skill lab, STEM toolkits, curriculum and trained teachers for Std 3–12. Write to kriyaavid@gmail.com and tell us your school, board (CBSE, ICSE or State Board), classes and city — we reply with next steps. Contact for price.",
  "Teacher Training": "KRIYAAVID trains teachers to run hands-on robotics, AI, IoT and cybersecurity lessons for Std 3–12, with curriculum and classroom support. Write to kriyaavid@gmail.com to plan training for your school. Contact for price.",
  "About KRIYAAVID": "KRIYAAVID is an integrated STEM and emerging-technology education brand from Bengaluru, Karnataka, India. We build composite skill labs, STEM toolkits, curriculum and trained-teacher support for CBSE, ICSE and State Board schools, Std 3–12. BUILD THE FUTURE.",
  "FAQ": "Which classes? Std 3–12. Which boards? CBSE, ICSE and State Board. Where? Bengaluru, Karnataka, India, serving schools in India. Price? Contact for price at kriyaavid@gmail.com. What do you offer? Composite skill labs, STEM toolkits, curriculum and trained teachers.",
  "Contact": "Email kriyaavid@gmail.com. Office: Bengaluru, Karnataka, India. Social: Instagram @kriyaavid, Facebook @kriyaavid, YouTube @KRIYAAVID, Threads @kriyaavid, X @kriyaavid, Pinterest @kriyaavid, Medium @kriyaavid, Quora @Kriyavid, Reddit u/kriyaavid.",
  "Privacy & Terms": "This lab runs in your browser: projects you save stay in your own browser on this device — this public lab has no accounts and sends nothing to a server, and simulated readings are labelled simulated — never presented as measured results. No real students, schools, results or affiliations are shown. For questions, write to kriyaavid@gmail.com.",
  "Composite Skill Lab": "A composite skill lab brings robotics, AI, IoT, electronics and cybersecurity into one school lab for Std 3–12, with toolkits, curriculum and trained teachers so the lab actually runs every week. Contact kriyaavid@gmail.com for a proposal. Contact for price.",
  "CBSE Lab Requirements": "CBSE schools planning skill labs should plan space, power, storage, safety, timetable slots and a trained teacher for Std 3–12 hands-on work. KRIYAAVID helps schools plan composite skill labs, toolkits and curriculum. This is general guidance, not an affiliation claim. Write to kriyaavid@gmail.com.",
  "Composite Lab in Karnataka": "Schools in Karnataka, including Bengaluru, can set up a composite skill lab for Std 3–12 with robotics, AI, IoT and cybersecurity toolkits, curriculum and trained teachers. Office: Bengaluru, Karnataka, India. Contact kriyaavid@gmail.com. Contact for price.",
  "Bengaluru Schools": "Bengaluru schools (CBSE, ICSE and State Board) can bring KRIYAAVID composite skill labs, STEM toolkits, curriculum and trained teachers to Std 3–12 classrooms. Write to kriyaavid@gmail.com with your school and classes. Contact for price.",
  "All guides": "Guides: Composite Skill Lab, CBSE Lab Requirements, Composite Lab in Karnataka and Bengaluru Schools. Tap any guide in the footer to read it, or write to kriyaavid@gmail.com for help choosing.",
};
const FOOTER_SOCIALS: Array<[string, string]> = [
  ["Instagram @kriyaavid", "https://www.instagram.com/kriyaavid/"],
  ["Facebook @kriyaavid", "https://facebook.com/kriyaavid"],
  ["YouTube @KRIYAAVID", "https://www.youtube.com/@KRIYAAVID"],
  ["Threads @kriyaavid", "https://www.threads.net/@kriyaavid"],
  ["X @kriyaavid", "https://x.com/kriyaavid"],
  ["Pinterest @kriyaavid", "https://www.pinterest.com/kriyaavid/"],
  ["Medium @kriyaavid", "https://medium.com/@kriyaavid"],
  ["Quora @Kriyavid", "https://quora.com/profile/Kriyavid"],
  ["Reddit u/kriyaavid", "https://reddit.com/user/kriyaavid"],
];
/**
 * Slim footer bar (2026-12-20 proportion fix): the bench is the main
 * usage area, so the footer is ONE slim bar (<=48px desktop, <=44px
 * phone) inside the 100dvh shell — nothing renders below the shell.
 * The full KRIYAAVID ecosystem content lives only in a closed-by-default
 * drawer that overlays above the bar (max-height min(320px,45dvh),
 * internal scroll, Esc / outside-tap close) and never resizes the bench.
 */
function LabFooter({ onProjects }: { onProjects: () => void }) {
  // Ecosystem links are ALWAYS visible by default (boss 2026-12-21:
  // "ecosystem links are missing" — they were hidden in a closed
  // drawer at the very bottom). The toggle can still collapse them.
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("kriyaavid-open-ecosystem", show);
    return () => window.removeEventListener("kriyaavid-open-ecosystem", show);
  }, []);
  const [info, setInfo] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open ]);
  const explore = ["Proposal & Compliance", "Teacher Training", "About KRIYAAVID", "FAQ", "Contact", "Privacy & Terms"];
  const guides = ["Composite Skill Lab", "CBSE Lab Requirements", "Composite Lab in Karnataka", "Bengaluru Schools", "All guides"];
  const linkCls = "flex min-h-11 items-center py-0.5 text-left text-sm font-semibold text-[#fffff0] underline-offset-2 hover:underline";
  const pick = (title: string) => { setOpen(false); setInfo(title); };
  return (
    <footer id="kriyaavid-ecosystem" data-lab-footer="true" className={`lab-footer pb-safe${open ? " lab-footer-open" : ""}`}>
      {open && (
          <div id="kriyaavid-ecosystem-drawer" data-ecosystem-drawer="true" role="region"
            aria-label="KRIYAAVID ecosystem — Explore, Guides and Contact"
            className="lab-footer-drawer lab-ecosystem-section bg-[var(--navy2)] text-left text-[#fffff0]">
            <div className="mx-auto grid max-w-[1500px] gap-x-6 gap-y-4 px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <img src={crestUrl} width={72} height={72} alt="KRIYAAVID original circular crest" className="mb-2 rounded-full bg-white" />
                <p className="text-xl font-extrabold tracking-wide">KRIYAAVID</p>
                <p className="mt-2 text-sm leading-relaxed">
                  The Complete School Innovation Ecosystem for Std 3–12. Composite skill labs, STEM toolkits,
                  curriculum and trained teachers — robotics, AI, IoT and cybersecurity for CBSE, ICSE and
                  State Board schools in India.
                </p>
                <p className="mt-3 text-sm font-extrabold tracking-[0.18em] text-[var(--gold)]">BUILD THE FUTURE</p>
                <a className={linkCls} href="https://vasista2277.github.io/kriyaavid-seo-site/" target="_blank" rel="noreferrer">KRIYAAVID website</a>
              </div>
              <nav aria-label="Explore">
                <h2 className="text-base font-extrabold text-[var(--gold)]">Explore</h2>
                <button type="button" className={linkCls} aria-label="Open Project Catalog"
                  onClick={() => { setOpen(false); onProjects(); }}>Project Catalog</button>
                {explore.map((t) => (
                  <button key={t} type="button" className={linkCls} aria-label={`Open ${t}`} onClick={() => pick(t)}>{t}</button>
                ))}
              </nav>
              <nav aria-label="Guides">
                <h2 className="text-base font-extrabold text-[var(--gold)]">Guides</h2>
                {guides.map((t) => (
                  <button key={t} type="button" className={linkCls} aria-label={`Open guide ${t}`} onClick={() => pick(t)}>{t}</button>
                ))}
              </nav>
              <div>
                <h2 className="text-base font-extrabold text-[var(--gold)]">Contact</h2>
                <a className={linkCls} href="mailto:kriyaavid@gmail.com">kriyaavid@gmail.com</a>
                {FOOTER_SOCIALS.map(([label, href]) => (
                  <a key={label} className={linkCls} href={href} target="_blank" rel="noreferrer">{label}</a>
                ))}
                <p className="mt-2 text-sm font-semibold">Office: Bengaluru, Karnataka, India</p>
              </div>
            </div>
          </div>
      )}
      <div className="lab-footer-bar">
        <span className="lab-footer-line" title="AI / Robotics composite labs · Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com · Contact for price">
          <span className="lab-footer-extra">AI / Robotics composite labs · </span>Std 3–12 · <span className="lab-footer-place">Bengaluru, Karnataka, India · </span>
          <a href="mailto:kriyaavid@gmail.com">kriyaavid@gmail.com</a> · Contact for price
        </span>
        <button type="button" className="lab-footer-toggle" aria-expanded={open}
          aria-controls="kriyaavid-ecosystem-drawer"
          aria-label={open ? "Close KRIYAAVID ecosystem links" : "Open KRIYAAVID ecosystem links — Explore, Guides, Contact"}
          onClick={() => setOpen((v) => !v)}>
          {open ? "Close ecosystem ▾" : "▲ Ecosystem links"}
        </button>
      </div>
      {info && (
        <Modal label={info} onClose={() => setInfo(null)}>
          <h2 className="text-lg font-extrabold text-[var(--navy)]">{info}</h2>
          <p className="mt-2 text-sm leading-relaxed">{FOOTER_INFO[info] ?? ""}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className={btnPrimary} href="mailto:kriyaavid@gmail.com">Email kriyaavid@gmail.com</a>
            <button type="button" className={btnSecondary} aria-label="Close footer information" onClick={() => setInfo(null)}>Close</button>
          </div>
        </Modal>
      )}
    </footer>
  );
}
const btnSecondary = `${btn} border border-[#d8cfb8] bg-white text-[#26221a] hover:border-[var(--gold)] hover:bg-[#fff8e7] hover:text-[var(--navy)]`;
const PALETTE = Object.keys(COMP_META) as CompType[];
const PALETTE_LABEL = Object.fromEntries(
  PALETTE.map((t) => [t, COMP_META[t].name]),
) as Record<CompType, string>;
const PALETTE_GROUPS = PART_GROUPS;
const PALETTE_ORDER: CompType[] = PART_GROUPS.flatMap((g) => PALETTE.filter((t) => GROUP_OF[t] === g));
const LS_KEY = "kriyaavid-circuit-projects-v1";
/** The student's own bench, autosaved on this device so a returning
 *  student finds their work exactly where they left it. */
const BENCH_KEY = "kriyaavid-circuit-bench-v1";
/** Snapshot of the bench taken before opening any catalogue/saved
 *  project, so opening something never destroys the student's work. */
const SNAPSHOT_KEY = "kriyaavid-circuit-snapshot-v1";
/** Corrupt-but-present storage is quarantined before any overwrite
 *  (lane18 B6): opening the app must never destroy a recoverable
 *  save. One copy per key, refreshed only when the blob changes. */
function quarantineCorrupt(key: string, raw: string): void {
  try {
    const qKey = `${key}-corrupt-backup`;
    if (safeGet(qKey) !== raw) safeSet(qKey, raw);
  } catch { /* quarantine is best-effort, never a boot blocker */ }
}

/** Search aliases so common names find the right part (LCD1602, SG90…). */
const PART_ALIASES: Partial<Record<CompType, string>> = {
  lcd: "lcd1602 lcd 16x2 display screen",
  lcd_20x4: "lcd2004 lcd 20x4 display",
  servo: "sg90 servo motor horn",
  servo_mg996r: "mg996r servo metal gear",
  ultrasonic_hcsr04: "ultrasonic hc-sr04 hcsr04 distance sonar",
  ultrasonic_us100: "ultrasonic us-100 distance",
  ultrasonic_jsnsr04t: "ultrasonic waterproof distance",
  dht11: "dht22 am2302 temperature humidity",
  neopixel_strip: "ws2812 neopixel rgb strip addressable",
  led_ring_12: "ws2812 neopixel ring",
  led_ring_16: "ws2812 neopixel ring 24 16 pixels",
  oled_ssd1306: "oled ssd1306 display screen i2c",
  oled_sh1106: "oled sh1106 display",
  pir_sensor: "pir motion hc-sr501",
  ldr: "ldr light photoresistor",
  mq2_gas: "mq2 mq-2 gas smoke",
  mq135_air: "mq135 mq-135 air quality",
  tcrt5000_line: "tcrt5000 line follower ir",
  pulse_sensor: "heart pulse bpm",
  shift_register_74hc595: "74hc595 shift register",
  timer_ne555: "555 ne555 timer ic",
  rfid_rc522: "rfid rc522 card reader spi",
  bluetooth_module: "bluetooth hc05 hc-05 wireless virtual",
  hc05_bluetooth: "bluetooth hc05 hc-05",
  esp8266_wifi: "esp8266 wifi esp-01 nodemcu virtual",
  gps_module: "gps neo6m location virtual",
  lora_module: "lora radio virtual",
  dfplayer_mini_mp3: "dfplayer mp3 player audio",
  laser_module_ky008: "ky-008 laser dot",
  seven_segment: "7 segment seven segment digit display",
  potentiometer: "pot potentiometer knob variable resistor",
  pushbutton: "button push button momentary",
  bmp280: "bmp280 pressure barometric i2c",
  bme280_env: "bme280 weather pressure humidity",
  mlx90614_ir_thermometer: "mlx90614 ir thermometer contactless",
  pca9685_servo_driver: "pca9685 servo driver pwm i2c 0x40 16 channel",
  stepper_motor: "28byj-48 stepper blue pink yellow orange uln2003",
  stepper_nema17: "nema17 stepper black green red blue coils a4988",
  keypad_4x4: "keypad 4x4 matrix",
  rotary_encoder: "encoder ky-040 knob rotary",
  soil_moisture: "soil moisture plant watering",
  capacitive_soil_v2: "soil moisture capacitive plant",
  water_level: "water level tank",
  rain_sensor: "rain raindrop weather",
  temp_humidity: "temperature humidity weather dht",
  lm35: "lm35 temperature analog",
  traffic_light_module: "traffic light signal red amber green",
  rgb_led: "rgb led colour color",
  arduino_uno: "arduino uno board controller",
  esp32: "esp32 board wifi controller virtual devkit",
  breadboard: "breadboard prototyping board full half mini perfboard perf board 5x7",
  buzzer: "piezo buzzer beeper tone",
  resistor: "resistor ohms resistance",
  led: "led light diode red amber yellow green blue cyan purple pink white orange",
};
function paletteMatches(type: CompType, query: string, group: string): boolean {
  return partMatchesSearch(type, query, group, PART_ALIASES[type] ?? "");
}
function wireMatchesSearch(query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const words = ["wire", "jumper", "colour", "color", "cable", "lead", "connection"];
  return tokens.every((token) => words.some((word) => word.includes(token)));
}
function commonPresetLabel(preset: CommonPartPreset, variant?: string): string {
  if (!preset.type) return preset.label;
  const v = variant ?? preset.variant;
  switch (preset.id) {
    case "full-breadboard":
      return v?.includes("perfboard") ? "Perfboard 5×7cm"
        : v?.startsWith("full") ? "Full breadboard"
        : v?.startsWith("half") ? "Half breadboard" : "Mini breadboard";
    case "resistor-220": return `Resistor ${v ?? "220Ω"}`;
    case "led-red": return `LED ${v ? v.charAt(0).toUpperCase() + v.slice(1) : "Red"}`;
    case "pot-10k": return `Pot ${v ?? "10kΩ"}`;
    case "dht22": return v?.includes("DHT22") ? "DHT22" : "DHT11";
    case "piezo": return "Piezo Buzzer";
    default: return preset.label;
  }
}

function pinWorld(project: Project, end: WireEnd): [number, number] | null {
  const c = project.components.find((x) => x.id === end.comp);
  if (!c) return null;
  const [lx, lz] = pinLocalRotated(c, end.pin);
  return [c.x + lx, c.z + lz];
}

/** Arduino syntax highlighting for the sketch editor overlay. */
function highlightCode(code: string): React.ReactNode[] {
  const KEYWORDS = new Set([
    "void", "int", "long", "float", "double", "bool", "boolean", "byte",
    "char", "String", "const", "static", "unsigned", "if", "else", "for",
    "while", "do", "switch", "case", "default", "break", "continue",
    "return", "struct", "enum", "true", "false", "HIGH", "LOW", "INPUT",
    "OUTPUT", "INPUT_PULLUP", "LED_BUILTIN",
  ]);
  const BUILTINS = new Set([
    "setup", "loop", "pinMode", "digitalWrite", "digitalRead",
    "analogWrite", "analogRead", "delay", "delayMicroseconds", "millis",
    "micros", "map", "constrain", "min", "max", "abs", "random",
    "randomSeed", "pulseIn", "tone", "noTone", "Serial", "display",
    "print", "println", "begin", "available", "read", "attach", "write",
  ]);
  const out: React.ReactNode[] = [];
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(#[a-z]+[^\n]*)|\b(\d+(?:\.\d+)?)\b|([A-Za-z_]\w*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(code)) !== null) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [tok, comment, str, preproc, numTok, word] = m;
    const color = comment ? "#78716c" : str ? "#b45309" : preproc ? "#7a1e2b"
      : numTok ? "#14632f" : word && KEYWORDS.has(word) ? "#102a5c"
      : word && BUILTINS.has(word) ? "#0e7490" : "#26221a";
    out.push(<span key={k++} style={{ color }}>{tok}</span>);
    last = m.index + tok.length;
  }
  if (last < code.length) out.push(code.slice(last));
  out.push("\n");
  return out;
}

/** Wrap display text to the physical screen width so OLED/LCD/TFT
 *  lines never overflow or garble: word-wrap, hard-break long words,
 *  keep the last lines (the live value is always visible). */
function displayScreenLines(lines: string[], maxChars: number, maxLines: number, fromStart = false): string[] {
  const out: string[] = [];
  for (const raw of lines) {
    const words = raw.split(/\s+/).filter(Boolean);
    if (words.length === 0) { out.push(""); continue; }
    let cur = "";
    for (const word of words) {
      let w = word;
      while (w.length > maxChars) {
        if (cur) { out.push(cur); cur = ""; }
        out.push(w.slice(0, maxChars));
        w = w.slice(maxChars);
      }
      if (!cur) cur = w;
      else if (cur.length + 1 + w.length <= maxChars) cur = `${cur} ${w}`;
      else { out.push(cur); cur = w; }
    }
    if (cur) out.push(cur);
  }
  // Faces read from the first line (browser-318: "hrottle: 41%" —
  // slicing from the end dropped the first wrapped line). Strips
  // keep the latest lines.
  return fromStart ? out.slice(0, maxLines) : out.slice(-maxLines);
}

/** Display-face font that always fits the screen width: long lines
 *  shrink the ink instead of overflowing/garbling off the glass.
 *  The LIVE callout + tap-to-enlarge carry the big readable text. */
function fitDisplayFont(lines: string[], screenW: number, maxFont: number): number {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return Math.max(0.11, Math.min(maxFont, (screenW - 0.16) / (longest * 0.62)));
}

/** Invisible pin tap target radius (bench units). Dense board/breadboard
 *  pins stay smaller and rely on nearest-pin snapping; standalone pins get
 *  a thumb-sized target. Pushbutton pins stay clear of the hold target. */
const pinHitRadiusCache = new Map<CompType, number>();
/** Hit radius from the part's real pin spacing: half the nearest
 *  neighbour distance, so hit circles never overlap and hover/tap
 *  always names the exact dot under the pointer (was a fixed 0.3 on
 *  boards whose pins sit 0.25 apart — hover named the wrong pin). */
function pinHitRadius(type: CompType): number {
  const cached = pinHitRadiusCache.get(type);
  if (cached !== undefined) return cached;
  const pins = pinDefs(type);
  let min = Infinity;
  for (let i = 0; i < pins.length; i++) {
    const a = pinLocal(type, pins[i] ?? "");
    for (let j = i + 1; j < pins.length; j++) {
      const b = pinLocal(type, pins[j] ?? "");
      min = Math.min(min, Math.hypot(a[0] - b[0], a[1] - b[1]));
    }
  }
  // Cap 0.2 (was 0.3): on small parts (resistor/LED/button) two
  // 0.3-radius pin circles covered most of the face, so grabbing
  // the part to drag it started wiring instead — the part felt
  // stuck (Lessons 57/60/63). Nearest-pin snap (0.55) still makes
  // wiring taps land.
  const cap = type === "breadboard" ? 0.065 : BOARD_TYPES.has(type) ? 0.16 : 0.2;
  const r = Number.isFinite(min) ? Math.max(0.045, Math.min(cap, min / 2)) : cap;
  pinHitRadiusCache.set(type, r);
  return r;
}

function wirePath(a: [number, number], b: [number, number]): string {
  const dx = Math.max(0.7, Math.abs(b[0] - a[0]) * 0.42);
  const dir = b[0] >= a[0] ? 1 : -1;
  return `M ${a[0]} ${a[1]} C ${a[0] + dir * dx} ${a[1]}, ${b[0] - dir * dx} ${b[1]}, ${b[0]} ${b[1]}`;
}

const LESSON_BAND_FOR_CLASS: Record<string, string> = {
  All: "All bands", "Std 3–5": "3-5", "Std 6–8": "6-8",
  "Std 9–10": "9-10", "Std 11–12": "11-12",
};
const WIRE_COLOUR_NAMES: Record<string, string> = {
  "#e63946": "Red", "#f4a261": "Orange", "#ffd60a": "Yellow", "#2ec46b": "Green",
  "#2d7bff": "Blue", "#9b5de5": "Purple", "#111111": "Black", "#f1fa8c": "Pale yellow",
};
const DIGIT_COLORS = ["#111111", "#7a4a21", "#d32f2f", "#ef7d1a", "#f5c518", "#2e9e4f", "#2456c8", "#7b3fa0", "#8a8d91", "#f5f5f5"];
function resistorBands(ohms: number): string[] {
  if (ohms >= 1000) {
    const v = Math.round(ohms / 100);
    return [DIGIT_COLORS[Math.floor(v / 10)] ?? "#111", DIGIT_COLORS[v % 10] ?? "#111", "#d32f2f", "#c9a227"];
  }
  const v = Math.round(ohms / 10);
  return [DIGIT_COLORS[Math.floor(v / 10)] ?? "#111", DIGIT_COLORS[v % 10] ?? "#111", "#7a4a21", "#c9a227"];
}

interface SavedMap { [name: string]: Project }
function loadSaved(): SavedMap {
  const raw = safeGet(LS_KEY);
  try {
    probeStorage();
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      quarantineCorrupt(LS_KEY, raw);
      return {};
    }
    // Validate every saved entry like an import: a corrupt-but-valid
    // JSON save must never crash the bench on load.
    // Null-prototype map + reserved-key skip: a saved/imported
    // project named "__proto__" can never pollute prototypes.
    const out: SavedMap = Object.create(null) as SavedMap;
    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (name === "__proto__" || name === "constructor" || name === "prototype") continue;
      const clean = validateImported(value);
      if (clean) out[name.slice(0, 120)] = clean;
    }
    return out;
  } catch {
    // Corrupted local save: quarantine the raw blob, start empty.
    if (raw) quarantineCorrupt(LS_KEY, raw);
  }
  return {};
}

/** Parse a saved-projects blob from another tab, same validation
 *  as loadSaved. Returns null when the blob is not a saved map. */
function parseSavedRaw(raw: string | null): SavedMap | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const out: SavedMap = Object.create(null) as SavedMap;
    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (name === "__proto__" || name === "constructor" || name === "prototype") continue;
      const clean = validateImported(value);
      if (clean) out[name.slice(0, 120)] = clean;
    }
    return out;
  } catch { return null; }
}
function tombstoneNames(): string[] {
  try {
    const tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as unknown;
    return Array.isArray(tomb) ? tomb.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}

/** Clean empty bench a new student starts from — build your own. */
function emptyBenchProject(): Project {
  return {
    name: "My Circuit",
    components: [],
    wires: [],
    code: `// My Circuit — KRIYAAVID Circuit Lab
void setup() {
  Serial.begin(9600);
  Serial.println("Hello from my circuit");
}

void loop() {
  delay(500);
}
`,
    explanation: ["Empty bench: add a Controller Board and components from the palette, wire pin to pin, write your sketch, press Run."],
  };
}

/** Front page state: restore the student's own autosaved bench when
 *  one exists (never silently wipe it); otherwise a clean empty
 *  bench ready to build — never a preloaded lesson. */
function loadInitialBench(): { project: Project; restored: boolean } {
  const raw = safeGet(BENCH_KEY);
  try {
    if (raw) {
      const clean = validateImported(JSON.parse(raw) as unknown);
      if (clean) {
        const fresh = emptyBenchProject();
        const meaningful = clean.components.length > 0
          || clean.name !== fresh.name || clean.code !== fresh.code;
        if (meaningful) return { project: clean, restored: true };
        return { project: clean, restored: false };
      }
      quarantineCorrupt(BENCH_KEY, raw);
    }
  } catch {
    // Corrupted autosave: quarantine, start empty, saves untouched.
    if (raw) quarantineCorrupt(BENCH_KEY, raw);
  }
  return { project: emptyBenchProject(), restored: false };
}

const VIEW_KEY = "kriyaavid-circuit-view-v1";
function loadInitialView(): { x: number; y: number; k: number } | null {
  try {
    const raw = safeGet(VIEW_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { x?: unknown; y?: unknown; k?: unknown };
    if (typeof v.x === "number" && typeof v.y === "number" && typeof v.k === "number"
      && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.k)) {
      return { x: Math.max(-8, Math.min(8, v.x)), y: Math.max(-8, Math.min(8, v.y)),
        k: Math.max(0.25, Math.min(2.5, v.k)) };
    }
  } catch { /* corrupted view — fit instead */ }
  return null;
}

/** Student Checks plain-words mapping: every technical result
 *  becomes What is wrong / How to fix it, or a safe generic card.
 *  Raw lab/technical strings never reach the student view. */
function studentCard(
  c: { text: string; pin?: string; severity?: string },
  partName: string,
  isReadyCodeProject = false,
): { what: string; how: string; tip: boolean } {
  const t = c.text.toLowerCase();
  const group = /^(\d+) parts: /.exec(c.text);
  const count = group ? `${group[1]}× ` : "";
  if (c.severity === "advice")
    return { what: "A real board needs one fix here.", how: "Ask your teacher, or tap Show me.", tip: true };
  if (c.severity === "todo")
    return {
      what: `${partName} is still to connect — that is normal while you build.`,
      how: c.pin ? `Mentor will name this wire: connect the ${displayPinName(c.pin)} pin when you reach it. Tap Show me to find it.` : "Mentor will name this wire when you reach it. Tap Show me to find the part.",
      tip: true,
    };
  if (t.includes("does not exist"))
    return {
      what: "One wire points at a pin that is not real.",
      how: c.text.replace(/^A wire points at a pin that does not exist: /, ""),
      tip: false,
    };
  if (t.includes("short circuit"))
    return {
      what: "Two wires are touching that must not touch.",
      how: `${c.text.replace(/^SHORT CIRCUIT: /, "")}`,
      tip: false,
    };
  // Unwired first: an unwired resistor/LED is "not connected yet",
  // never a safety claim about itself (boss 18:42 IST false card:
  // "220Ω Resistor needs a resistor").
  if (t.includes("not wired") || t.includes("not connected") || t.includes("not fully wired") || t.includes("floating"))
    return {
      what: `${count}${partName} is not connected yet.`,
      how: c.pin ? `Connect the ${displayPinName(c.pin)} pin. Tap Show me to find it.` : "Connect the missing wire. Tap Show me.",
      tip: false,
    };
  if (t.includes("led") && t.includes("without a resistor"))
    return { what: `${count}LED needs a resistor to stay safe.`, how: "Add a 220Ω resistor in series with the LED anode (+).", tip: false };
  if (t.includes("reverse") || t.includes("polarity") || t.includes("backwards"))
    return { what: `${count}${partName} is facing the wrong way.`, how: "Turn it around. Long leg goes to plus.", tip: false };
  if (t.includes("5v") || t.includes("voltage") || t.includes("overvoltage"))
    return { what: `${count}${partName} is getting the wrong power.`, how: "Check its power wire. Tap Show me.", tip: false };
  if (t.includes("no firmware") || t.includes("setup()"))
    return isReadyCodeProject
      ? { what: "The ready code needs restoring.", how: "Tap ✓ Ready code, then ↩ Restore ready code — or fix the code in Blocks + Code if you want.", tip: false }
      : { what: "The board has no code to run yet.", how: "Open the sketch and add code, or load an example.", tip: false };
  return { what: `${count}Something is not connected right.`, how: c.text, tip: false };
}

export function App() {
  const [initialBench] = useState(loadInitialBench);
  // Classroom defaults: per-device, separate from teacher mode
  // (session-only, below) and from project JSON/exports.
  const [loadedSettings] = useState(loadSettings);
  const [settings, setSettings] = useState<ClassroomSettings>(loadedSettings.settings);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [settingsNote, setSettingsNote] = useState<string | null>(loadedSettings.note);
  const [textOverride, setTextOverride] = useState<ClassroomSettings["textSize"] | null>(null);
  const [simpleOverride, setSimpleOverride] = useState<boolean | null>(null);
  const [autoExitWarn, setAutoExitWarn] = useState(false);
  const teacherActivityRef = useRef(0);
  const pendingFirstRunRef = useRef(false);
  const slowFirstActiveRef = useRef(false);
  const clearedSavedRef = useRef<Record<string, Project> | null>(null);
  const [canUndoClear, setCanUndoClear] = useState(false);
  const [project, setProject] = useState<Project>(initialBench.project);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [hoverWireId, setHoverWireId] = useState<string | null>(null);
  const [hoverCompId, setHoverCompId] = useState<string | null>(null);
  const [draggingComp, setDraggingComp] = useState(false);
  const [separateReport, setSeparateReport] = useState<SeparateReport | null>(null);
  const [separateBusy, setSeparateBusy] = useState(false);
  const [pendingPin, setPendingPin] = useState<WireEnd | null>(null);
  const [wireHover, setWireHover] = useState<WireEnd | null>(null);
  const [hoverPin, setHoverPin] = useState<WireEnd | null>(null);
  const [soundOn, setSoundOn] = useState(() => loadedSettings.settings.sound !== "off");
  // True when the browser kept the AudioContext suspended/interrupted
  // after a Run/button tap — the buzzer strip then says so honestly
  // instead of claiming a beep nobody can hear.
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [pointer, setPointer] = useState<[number, number] | null>(null);
  const [initialView] = useState(loadInitialView);
  const restoredViewRef = useRef(initialView !== null && initialBench.restored);
  const [view, setView] = useState(() => {
    if (initialView && initialBench.restored) return initialView;
    // Fit before first paint (no cropped flash): estimate the bench box
    // from the window, frame the Blink circuit's full bbox inside it.
    // The ResizeObserver then corrects to the measured box, still before
    // the user can pan (camera starts clean, not dirty).
    if (typeof window === "undefined") return { x: 0, y: 0, k: 1 };
    const iw = window.innerWidth;
    const ih = window.innerHeight;
    // Opening (boss 2026-12-21 latest): Components + Mentor are
    // OPEN by default after the 5s screen — frame the restored
    // circuit for the bench box between those two columns.
    const sideCols = iw >= 1440 ? 308 + 372 : iw >= 1280 ? 236 + 372 : iw >= 1024 ? 192 + 344 : 24;
    const benchW = Math.max(300, Math.min(1920, iw) - sideCols);
    const benchH = iw >= 1024 ? Math.max(420, ih - 175) : Math.max(420, ih * 0.66);
    const vbH0 = Math.max(4.8, Math.min(15, 10.8 / (benchW / benchH)));
    return fitView(initialBench.project, 10.8, vbH0, benchW <= 480 ? 0.03 : 0.04);
  });
  const [benchPx, setBenchPx] = useState({ w: 1024, h: 640 });
  const viewRef = useRef(view);
  viewRef.current = view;
  // BENCH-DOMINANT + OLD-STYLE DOCK (boss 2026-12-20 10:38 IST):
  // Components left, bench centre, Mentor right (right slot is
  // Mentor XOR 360 Inspector), and Sketch · Serial · Checks is one
  // tabbed dock BELOW the bench — independent of Mentor, so opening
  // Serial/Checks never hides Mentor or shrinks the bench.
  // Defaults: Components + Mentor open, dock bar visible closed.
  const [viewportW, setViewportW] = useState<number>(() =>
    typeof window === "undefined" ? 1440 : window.innerWidth);
  const viewportWRef = useRef(viewportW);
  viewportWRef.current = viewportW;
  const [layout, setLayout] = useState<LayoutState>(() => {
    // Boss order 2026-12-21 latest: Components + Mentor OPEN by
    // default in the beginning (revealed after the 5s opening
    // screen), phone and desktop, first visit and returning
    // alike; dock closed. Any older saved layout is ignored so
    // the opening really shows both panels.
    const w = typeof window === "undefined" ? 1440 : window.innerWidth;
    return defaultLayout(w);
  });
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const applyLayout = useCallback((action: LayoutAction) => {
    setLayout((s) => layoutTransition(s, action, viewportWRef.current));
  }, []);
  // Derived panel booleans (render can never show an illegal combo,
  // even for one frame during a resize).
  const showPalette = layout.palette;
  const showMentor = layout.slot === "mentor";
  // Sketch · Serial · Checks over the Mentor panel (right side):
  // Mentor stays mounted underneath, Close restores it exactly.
  const showCode = layout.tabs;
  const setShowPalette = useCallback((v: boolean | ((p: boolean) => boolean)) => {
    const cur = layoutRef.current.palette;
    const next = typeof v === "function" ? v(cur) : v;
    applyLayout(next ? "openPalette" : "closePalette");
  }, [applyLayout]);
  const setShowCode = useCallback((v: boolean | ((p: boolean) => boolean)) => {
    const cur = layoutRef.current.tabs;
    const next = typeof v === "function" ? v(cur) : v;
    if (next) applyLayout("openTabs");
    else if (cur) applyLayout("closeTabs");
  }, [applyLayout]);
  const setShowMentor = useCallback((v: boolean | ((p: boolean) => boolean)) => {
    const cur = layoutRef.current.slot === "mentor";
    const next = typeof v === "function" ? v(cur) : v;
    if (next) applyLayout("openMentor");
    else if (cur) applyLayout("closeSlot");
  }, [applyLayout]);
  // Resize/rotate: re-validate against the new viewport (collapse
  // slot-first, never auto-expand) + persist the legal layout.
  useEffect(() => {
    const onResize = () => {
      setViewportW(window.innerWidth);
      setLayout((s) => revalidateLayout(s, window.innerWidth, window.innerHeight));
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);
  // Wheel law: scrolling inside a panel (Mentor, Components,
  // Sketch/Serial/Checks, Settings, Projects, part card) scrolls
  // that panel only — at its end the page behind must not jump.
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const t = e.target as Element | null;
      const panel = t?.closest?.(
        ".lab-mentor-panel,.lab-palette,.lab-dock,.lab-settings-scroll,.lab-projects-page,.lab-part-card,.lab-lessons");
      if (!panel) return;
      let el: Element | null = t;
      let scroller: HTMLElement | null = null;
      while (el && el !== panel.parentElement) {
        const h = el as HTMLElement;
        if (h.scrollHeight > h.clientHeight + 2
          && /(auto|scroll)/.test(getComputedStyle(h).overflowY)) { scroller = h; break; }
        if (el === panel) break;
        el = el.parentElement;
      }
      if (!scroller) { e.preventDefault(); return; }
      const atTop = scroller.scrollTop <= 0;
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
      if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) e.preventDefault();
    };
    document.addEventListener("wheel", onWheel, { passive: false });
    return () => document.removeEventListener("wheel", onWheel);
  }, []);
  useEffect(() => {
    if (settings.presentLock) applyLayout("closeAll");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.presentLock]);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(() => loadedSettings.settings.simSpeed);
  const [serial, setSerial] = useState<string[]>(["Serial Monitor ready. Press ▶ Run."]);
  const [serialPartial, setSerialPartial] = useState("");
  const [oledLines, setOledLines] = useState<string[]>([]);
  const [pinValues, setPinValues] = useState<Record<string, number>>({});
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set());
  const [tonePins, setTonePins] = useState<ReadonlyMap<number, number>>(new Map());
  const [servoAngles, setServoAngles] = useState<Record<string, number>>({});
  const [status, setStatusRaw] = useState(initialBench.restored
    ? "Welcome back — your bench is restored exactly as you left it. Press ▶ Run, or keep building."
    : "Your bench is empty and ready. Add parts, wire them pin to pin, write code, then press ▶ Run.");
  const [statusAt, setStatusAt] = useState(() => Date.now());
  const setStatus = useCallback((msg: string) => {
    setStatusRaw(msg);
    setStatusAt(Date.now());
  }, []);
  useEffect(() => {
    if (!statusAt) return;
    const t = setTimeout(() => setStatusAt(0), 9000);
    return () => clearTimeout(t);
  }, [statusAt]);
  const [tab, setTabState] = useState<"code" | "blocks" | "serial" | "wiring" | "projects" | "checks">("code");
  const [showSettings, setShowSettings] = useState(false);
  // Student mode is ALWAYS the default. Teacher tools are a
  // deliberate per-device opt-in (Settings → For teachers +
  // confirm); labs are UNMOUNTED in student mode, never CSS-hidden,
  // and never auto-open on reload (tap Teacher tools).
  // Session-only: OFF on every load, so a shared school device never
  // greets the next student with QA labs.
  const [teacherMode, setTeacherModeState] = useState<boolean>(false);
  const teacherModeRef = useRef(false);
  teacherModeRef.current = teacherMode;
  // READY-CODE LAW (boss 2026-12-21, final form): a bench whose
  // name is one of the 318 catalogue projects loads its ready
  // code by default and Mentor never requires coding steps — but
  // Blocks + Code is VISIBLE and EDITABLE for students too, so
  // changing the present code is always optional, never a task,
  // and Restore ready code brings the original back in one tap.
  // A student's own new project (＋ New / custom name) is likewise
  // fully editable. Name matching is the Mentor sync law.
  const catalogueItemId = mentorItemIdForProjectName(project.name);
  const isNoCodeBench = isNoCodeProject(project);
  const isReadyCodeProject = catalogueItemId !== null && !isNoCodeBench
    && mentorItemById(catalogueItemId)?.kind !== "nocode";
  // Explicit Blocks + Code tap (Mentor) shows both together even
  // when the teacher "Code opens as" setting is Code only.
  const [blocksTogether, setBlocksTogether] = useState(false);
  const readySolutionCode = useMemo(() => {
    if (!catalogueItemId) return null;
    const item = mentorItemById(catalogueItemId);
    return item ? buildMentorPlan(item).solution.code : null;
  }, [catalogueItemId]);
  const readyCodeChanged = isReadyCodeProject && readySolutionCode !== null
    && project.code !== readySolutionCode;
  const [teacherToolsOpen, setTeacherToolsOpen] = useState(false);
  const [showAppSettings, setShowAppSettings] = useState(false);
  const settingsScrollYRef = useRef<number | null>(null);
  useEffect(() => {
    if (showAppSettings) {
      if (settingsScrollYRef.current === null) settingsScrollYRef.current = window.scrollY;
    } else if (settingsScrollYRef.current !== null) {
      const y = settingsScrollYRef.current;
      settingsScrollYRef.current = null;
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior }));
    }
  }, [showAppSettings]);
  const [teacherConfirm, setTeacherConfirm] = useState(false);
  // Student bench snapshot: entering teacher mode must never cost
  // the student their circuit (Arena: teacher exit overwrote bench).
  const studentBenchRef = useRef<Project | null>(null);
  const setTeacherMode = useCallback((on: boolean) => {
    if (on && !teacherModeRef.current) studentBenchRef.current = project;
    setTeacherModeState(on);
    if (!on) setTeacherToolsOpen(false);
  }, [project]);
  // A link can never enable teacher mode: strip lab/mode params,
  // land on the student view, no lab flash.
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      let dirty = false;
      for (const k of ["lab", "mode", "panel", "teacher"]) {
        if (url.searchParams.has(k)) { url.searchParams.delete(k); dirty = true; }
      }
      if (/lab|teacher|bug|mistake/i.test(url.hash)) { url.hash = ""; dirty = true; }
      if (dirty) window.history.replaceState(null, "", url.toString());
    } catch { /* non-browser */ }
  }, []);
  /** Instant-apply classroom settings: state + per-device store +
   *  the live control each setting drives. Returns whether it really
   *  persisted — never a fake "Saved". */
  const applySettings = useCallback((patch: Partial<ClassroomSettings>): boolean => {
    const next = sanitizeSettings({ ...settingsRef.current, ...patch });
    settingsRef.current = next;
    setSettings(next);
    const ok = saveSettings(next);
    if (!ok) {
      setSettingsNote("Settings will reset when this tab closes — this browser is not saving them.");
    }
    if (patch.classBand !== undefined) { setProjectBand(next.classBand); setSimpleOverride(null); }
    if (patch.projectsOpensOn !== undefined && next.collections[next.projectsOpensOn]) {
      setProjectView(next.projectsOpensOn);
    }
    if (patch.collections !== undefined && !next.collections[projectViewRef.current]) {
      const first = (Object.keys(next.collections) as CollectionKey[]).find((k) => next.collections[k]);
      if (first) setProjectView(first);
    }
    if (patch.mentorMode !== undefined) {
      setMentorSession((ms) => ({ ...ms, mode: next.mentorMode }));
    }
    if (patch.sound !== undefined) setSoundOn(next.sound !== "off");
    if (patch.simSpeed !== undefined) setSpeed(next.simSpeed);
    if (patch.textSize !== undefined) setTextOverride(null);
    if (patch.simpleWords !== undefined) setSimpleOverride(null);
    return ok;
  }, []);
  const projectViewRef = useRef<ProjectView>("lessons");
  const exitTeacherMode = useCallback(() => {
    setTeacherMode(false);
    setAutoExitWarn(false);
    const bench = studentBenchRef.current;
    studentBenchRef.current = null;
    if (bench) {
      setProject(bench);
      // Persist the restored bench now: the autosave effect skips its
      // first student-mode pass after teacher exit (guard against
      // teacher leftovers), so an edit made just before entering
      // teacher mode would otherwise never reach the device store.
      safeSet(BENCH_KEY, JSON.stringify(bench));
      setStatus("Teacher mode off — the student's bench is restored exactly as they left it. Classroom settings stay as set on this device.");
    } else {
      setStatus("Teacher mode off — student view restored. Classroom settings stay as set on this device.");
    }
  }, [setTeacherMode]);
  // Idle auto-exit (teacher preference; session itself never persists).
  useEffect(() => {
    if (!teacherMode || settings.autoExitMinutes <= 0) return;
    teacherActivityRef.current = Date.now();
    const bump = () => { teacherActivityRef.current = Date.now(); setAutoExitWarn(false); };
    window.addEventListener("pointerdown", bump);
    window.addEventListener("keydown", bump);
    const limitMs = settings.autoExitMinutes * 60_000;
    const timer = window.setInterval(() => {
      const idle = Date.now() - teacherActivityRef.current;
      if (idle >= limitMs) exitTeacherMode();
      else if (idle >= limitMs - 60_000) setAutoExitWarn(true);
    }, 5000);
    return () => {
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
      window.clearInterval(timer);
    };
  }, [teacherMode, settings.autoExitMinutes, exitTeacherMode]);
  // Text size + contrast + reduce-motion: real, immediate, reversible.
  const effTextSize = settings.projector ? "xl" : (textOverride ?? settings.textSize);
  useEffect(() => {
    const px = effTextSize === "xl" ? "20px" : effTextSize === "large" ? "18px"
      : effTextSize === "small" ? "15px" : effTextSize === "xs" ? "14px" : "16px";
    document.documentElement.style.fontSize = px;
    document.documentElement.dataset.uiSize = effTextSize;
    return () => {
      document.documentElement.style.fontSize = "16px";
      delete document.documentElement.dataset.uiSize;
    };
  }, [effTextSize]);
  useEffect(() => {
    document.body.classList.toggle("strong-contrast", settings.strongContrast || settings.projector);
    document.body.classList.toggle("reduce-motion", settings.projector || settings.reduceMotion === "always");
    return () => {
      document.body.classList.remove("strong-contrast");
      document.body.classList.remove("reduce-motion");
    };
  }, [settings.strongContrast, settings.projector, settings.reduceMotion]);
  // Sticky side panels must clear the REAL header height (toolbar +
  // teacher banner when teacher mode is on), never a guessed offset:
  // the guessed 112px slid the Mentor header (All/✕) under the
  // teacher banner in the boss Lesson-2 screenshot. The settings
  // panel is excluded — it scrolls inside itself (see theme.css).
  useEffect(() => {
    const measure = () => {
      const bar = document.querySelector<HTMLElement>(".lab-bar");
      const banner = document.querySelector<HTMLElement>(".lab-teacher-banner");
      const h = (bar?.offsetHeight ?? 56) + (banner?.offsetHeight ?? 0);
      document.documentElement.style.setProperty("--lab-top-h", `${h}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [teacherMode, showAppSettings]);
  const lockedForStudent = settings.lockSettings && !teacherMode;
  const effSimpleWords = simpleOverride ?? (
    settings.simpleWords === "always"
    || (settings.simpleWords === "auto" && settings.classBand === "Std 3–5"));
  const effPinLabels = settings.projector ? "always" : settings.pinLabels;
  const effPartLabels = settings.projector ? "always" : settings.partLabels;
  const effCodePx = settings.projector && settings.codeTextSize === "normal"
    ? 15 : settings.codeTextSize === "xl" ? 17 : settings.codeTextSize === "large" ? 15 : 13;
  const detailedChecks = teacherMode && settings.teacherDetailedChecks;
  const collectionVisible = (k: CollectionKey): boolean => {
    if (teacherMode) return true;
    if (!settings.collections[k]) return false;
    if (k === "pi") {
      if (settings.piAccess === "teacherOnly") return false;
      if (settings.piAccess === "std912"
        && (settings.classBand === "Std 3–5" || settings.classBand === "Std 6–8")) return false;
    }
    return true;
  };
  const [checksRunAt, setChecksRunAt] = useState<string>("");
  const [noCodeOffer, setNoCodeOffer] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [catalogueShown, setCatalogueShown] = useState(CATALOGUE_PAGE);
  const catalogueSentinelRef = useRef<IntersectionObserver | null>(null);
  // Stable ref: focus the variant-picker close button once on
  // mount, without scrolling (inline ref would refocus every render
  // and steal focus from variant options / custom entry).
  const variantCloseRef = useCallback((el: HTMLButtonElement | null) => {
    el?.focus({ preventScroll: true });
  }, []);
  const catalogueSentinel = useCallback((el: HTMLDivElement | null) => {
    catalogueSentinelRef.current?.disconnect();
    catalogueSentinelRef.current = null;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setCatalogueShown((n) => n + CATALOGUE_PAGE);
      }
    }, { rootMargin: "600px" });
    io.observe(el);
    catalogueSentinelRef.current = io;
  }, []);
  const [projectBand, setProjectBand] = useState<string>(() => loadedSettings.settings.classBand);
  const [projectView, setProjectView] = useState<ProjectView>(() => {
    const st = loadedSettings.settings;
    if (st.collections[st.projectsOpensOn]) return st.projectsOpensOn;
    const first = (Object.keys(st.collections) as CollectionKey[]).find((k) => st.collections[k]);
    return first ?? "lessons";
  });
  // --- Projects library navigation: ONE door, idempotent open ---
  // Bug 2026-12-20 "open projects and lesson, click projects, not
  // opening": stale search carried across tabs, class-band filter
  // emptying a tab (e.g. Std 3-5 band on the Pi tab), a remembered
  // tab hidden by teacher collections, and chips scrolling away in
  // the long Lessons list all made a working tap look dead. Fix:
  // every open/tab-switch validates the tab, clears search, and
  // falls back to "All" band when the class band would empty it.
  const tabListFor = (tab: ProjectView): Project30[] =>
    tab === "nocode" ? NOCODE250
    : tab === "more" ? PROJECTS_MORE100 : tab === "new" ? PROJECTS100
    : tab === "classic" ? PROJECTS30 : tab === "pi" ? PI_PROJECTS
    : tab === "examples" ? EXAMPLE_CARDS : [];
  const bandForTab = (tab: ProjectView): string => {
    const band = settingsRef.current.classBand;
    if (band === "All" || tab === "mine" || tab === "lessons") return band;
    const list = tabListFor(tab);
    const n = list.filter((pr) => bandMatches(pr.band, band)).length;
    return n > 0 ? band : "All";
  };
  const selectProjectTab = (tab: ProjectView) => {
    const valid = collectionVisible(tab)
      ? tab
      : fallbackCollection(collectionVisible, settingsRef.current.projectsOpensOn);
    setProjectView(valid);
    projectViewRef.current = valid;
    lastProjectViewRef.current = valid;
    setProjectSearch("");
    setCatalogueShown(CATALOGUE_PAGE);
    setProjectBand(bandForTab(valid));
  };
  /** Projects click = OPEN, never toggle. Always lands on a valid,
   *  non-empty (or designed-empty) collection. */
  const lastProjectViewRef = useRef<ProjectView | null>(null);
  const openProjects = (tab?: ProjectView) => {
    // Browser-318: reopening Projects after loading from Classic/New/
    // More/Pi dumped the student back on Lessons. Return to the last
    // collection used; the teacher opening setting only wins first time.
    const wanted = tab ?? lastProjectViewRef.current ?? settingsRef.current.projectsOpensOn;
    selectProjectTab(wanted);
    setShowProjects(true);
  };
  const closeProjects = () => {
    setShowProjects(false);
    requestAnimationFrame(() =>
      document.getElementById("projects-button")?.focus({ preventScroll: true }));
  };
  // Tab-validity invariant: mode/band/teacher-hide changes can never
  // strand the library on a hidden tab.
  useEffect(() => {
    if (!collectionVisible(projectView)) {
      selectProjectTab(settings.projectsOpensOn);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherMode, settings.collections, settings.piAccess, settings.classBand, projectView]);
  useEffect(() => { projectViewRef.current = projectView; }, [projectView]);
  // Esc closes the library (focus returns to the Projects button).
  useEffect(() => {
    if (!showProjects) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeProjects(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showProjects]);
  const [tileVariants, setTileVariants] = useState<Record<string, string>>({});
  const [variantPicker, setVariantPicker] = useState<{
    tileKey: string;
    type: CompType | null;
    label: string;
    variant?: string;
    custom: string;
    error: string;
  } | null>(null);
  // Double-tap-to-place (live-tab error 2026-12-24): first tap opens
  // the variant picker whose backdrop covers the tile, so the second
  // tap used to hit the backdrop and just close. Remember the tile
  // rect + exact variant; a backdrop tap inside that rect within
  // 700ms is the second tap and places exactly one part.
  const lastTileClickRef = useRef<{
    tileKey: string; at: number;
    rect?: { left: number; top: number; right: number; bottom: number };
    type?: CompType; variant?: string;
  } | null>(null);
  const [dragGhost, setDragGhost] = useState<{ type: CompType; x: number; y: number } | null>(null);
  const [serialStale, setSerialStale] = useState(false);
  // Serial generation bound to the netlist+code hash of its run: any edit
  // marks it STALE (history only); reconnecting alone never resumes it.
  const [serialGen, setSerialGen] = useState<{ run: number; sig: string } | null>(null);
  const serialRunCountRef = useRef(0);
  const [bench3d, setBench3d] = useState(false);
  const layoutBefore3dRef = useRef<LayoutState | null>(null);
  const [inspectType, setInspectTypeState] = useState<CompType | null>(null);
  const [inspectVariant, setInspectVariant] = useState<string | undefined>(undefined);
  const [readPinsId, setReadPinsId] = useState<string | null>(null);
  const [displayViewId, setDisplayViewId] = useState<string | null>(null);
  const [readPinsQuery, setReadPinsQuery] = useState("");
  const inspectTypeRef = useRef<CompType | null>(null);
  inspectTypeRef.current = inspectType;
  // 360 Inspector occupies the ONE right slot: opening it collapses
  // Mentor/tabs (state preserved), closing returns to the closed slot.
  const slotBeforeInspectorRef = useRef<"mentor" | "closed">("closed");
  const setInspectType = useCallback((t: CompType | null, variant?: string) => {
    setInspectTypeState(t);
    setInspectVariant(t ? variant : undefined);
    if (t) {
      if (layoutRef.current.slot !== "inspector")
        slotBeforeInspectorRef.current = layoutRef.current.slot === "mentor" ? "mentor" : "closed";
      applyLayout("openInspector");
    } else if (layoutRef.current.slot === "inspector") {
      // Closing 360 returns exactly what was there — Mentor included.
      if (slotBeforeInspectorRef.current === "mentor") applyLayout("openMentor");
      else applyLayout("closeSlot");
    }
  }, [applyLayout]);
  const [mistakeSearch, setMistakeSearch] = useState("");
  const [mistakeLabReport, setMistakeLabReport] = useState<MistakeLabReport | null>(null);
  const [mistakeLabProgress, setMistakeLabProgress] = useState<{ done: number; total: number } | null>(null);
  const [recheckReport, setRecheckReport] = useState<RecheckReport | null>(null);
  const [recheckProgress, setRecheckProgress] = useState<{ done: number; total: number } | null>(null);
  const [newBugReport, setNewBugReport] = useState<NewBugReport | null>(null);
  const [newBugProgress, setNewBugProgress] = useState<{ done: number; total: number } | null>(null);
  const [bug2000Report, setBug2000Report] = useState<Bug2000Report | null>(null);
  const [faultReport, setFaultReport] = useState<FaultLabReport | null>(null);
  const [bug2000Progress, setBug2000Progress] = useState<{ pass: "A" | "B"; done: number; total: number } | null>(null);
  const bug2000TokenRef = useRef<Bug2000CancelToken | null>(null);
  const recheckTokenRef = useRef<{ cancelled: boolean } | null>(null);
  const [deviceCounts, setDeviceCounts] = useState<LedgerCounts | null>(null);
  const [layoutLabReport, setLayoutLabReport] = useState<LayoutLabReport | null>(null);
  const [bdReport, setBdReport] = useState<BdReport | null>(null);
  const [sliderReport, setSliderReport] = useState<SliderLabResult | null>(null);
  const [benchMore, setBenchMore] = useState(false);
  const [headerMore, setHeaderMore] = useState(false);
  const [layoutLabProgress, setLayoutLabProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragZoomReport, setDragZoomReport] = useState<DragZoomReport | null>(null);
  const [dragZoomProgress, setDragZoomProgress] = useState<{ done: number; total: number } | null>(null);
  const [deepReport, setDeepReport] = useState<DeepReport | null>(null);
  const [qaReport, setQaReport] = useState<QaReport | null>(null);
  const [qaProgress, setQaProgress] = useState<{ done: number; total: number } | null>(null);
  const [deepProgress, setDeepProgress] = useState<{ done: number; total: number } | null>(null);
  // Opening screen (boss 2026-12-21): crest + KRIYAAVID Circuit Lab
  // + BUILD THE FUTURE, clean, visible for 5 seconds on EVERY open
  // (first visit and returning alike), then the bench with Components + Mentor open.
  // The bench builds behind it, so at 5s it is ready — never stuck
  // loading. No skip tap: boss said keep 5 seconds.
  const [showOpening, setShowOpening] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShowOpening(false), 5000);
    return () => clearTimeout(t);
  }, []);
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [storageBlocked, setStorageBlocked] = useState(
    () => probeStorage() !== "ok",
  );
  const [exportOpen, setExportOpen] = useState(false);
  const [exportName, setExportName] = useState("");
  const [hardBlock, setHardBlock] = useState<string[] | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const saveBusyRef = useRef(false);
  const [loadArm, setLoadArm] = useState<string | null>(null);
  const lastSavedSigRef = useRef<string>("");
  const [savedMeta, setSavedMeta] = useState<Record<string, { seq: number; savedAt: number }>>({});
  const [paletteSearch, setPaletteSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<string>>(
    // Fast load: Common parts open, category groups collapsed until
    // tapped (search opens matches automatically). Rendering all 207
    // tiles at startup made phones crawl.
    () => new Set<string>(PART_GROUPS),
  );
  const [showLessons, setShowLessons] = useState(false);
  // Mentor: closed on load at every width (front page = the student's
  // own bench). It opens only on an explicit Mentor tap — side rail
  // on desktop, in-flow below the bench on phone, never overlaying
  // the bench toolbar or parts (separation finding 2026-12-20).
  // Loading a lesson/project auto-opens it on desktop only.
  // showMentor/showCode/showPalette are derived from the one-slot layout above.
  const mentorWrapRef = useRef<HTMLDivElement | null>(null);
  const mentorReturnScrollRef = useRef<number | null>(null);
  // Mentor follows the loaded bench from the first frame: a restored
  // Crane bench opens the Crane mentor, never the Blink default.
  const [mentorItemId, setMentorItemId] = useState(() => {
    // Persisted itemId wins over name matching (renamed benches and
    // duplicate-ish titles can never sync the wrong mentor).
    const stored = safeGet("mentor-item-id");
    if (stored && mentorItemById(stored)) return stored;
    return mentorItemIdForProjectName(initialBench.project.name) ?? "example-blink";
  });
  useEffect(() => { safeSet("mentor-item-id", mentorItemId); }, [mentorItemId]);
  const simpleItemRef = useRef(mentorItemId);
  useEffect(() => {
    // Std 3 simple chosen for one project must not persist onto a
    // senior project (and vice versa): each item starts from its
    // own band default unless the teacher set always/never.
    if (simpleItemRef.current !== mentorItemId) {
      simpleItemRef.current = mentorItemId;
      setSimpleOverride(null);
    }
  }, [mentorItemId]);
  const [mentorSnapshot, setMentorSnapshot] = useState<Project | null>(null);
  const [mentorGhost, setMentorGhost] = useState<{
    from: WireEnd; to: WireEnd; label: string;
  } | null>(null);
  const [mentorVerify, setMentorVerify] = useState<MentorVerifyReport | null>(null);
  const [buttonSweep, setButtonSweep] = useState<ButtonSweepReport | null>(null);
  const [allTypes, setAllTypes] = useState<AllTypesReport | null>(null);
  const [allTypesBusy, setAllTypesBusy] = useState(false);
  const [mentorVerifyBusy, setMentorVerifyBusy] = useState(false);
  // Mentor session: every explicit start (pick/restart/mode) bumps n so
  // the panel remounts at step 1 in the chosen mode, even for the same
  // item. fresh is cleared on close/load so reopening restores progress.
  const [mentorSession, setMentorSession] = useState<{ n: number; mode: MentorMode; fresh: boolean }>(
    { n: 0, mode: loadedSettings.settings.mentorMode, fresh: false });
  // Mentor sync law: whenever the bench becomes a catalogue project
  // (saved load, import, undo/redo, snapshot restore — paths that do
  // not call a catalogue loader), the mentor item follows its name.
  // A student's own renamed bench matches nothing and changes nothing.
  useEffect(() => {
    const id = mentorItemIdForProjectName(project.name);
    if (id && id !== mentorItemId) {
      setMentorItemId(id);
      setMentorSnapshot(null);
      setMentorGhost(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.name]);
  // Contact-sheet hooks MUST stay unconditional and above every early
  // return below. They previously sat after `if (showLessons) return`,
  // so opening Lessons changed the hook count, React threw
  // "Rendered fewer hooks than expected", and the whole page went
  // blank (user report 2026-12-20: "lessons are not working i am
  // getting it blank"). Root cause fixed here; ErrorBoundary below
  // guarantees no surface can silently blank again.
  const [showContactSheet, setShowContactSheet] = useState(contactSheetRequested);
  useEffect(() => {
    const onHash = () => setShowContactSheet(contactSheetRequested());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const on = () => { setOnline(true); setOfflineDismissed(false); };
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  // Offline notice is a slim overlay (zero bench-height cost) and
  // auto-dismisses so it never blocks the bench; Serial UNKNOWN /
  // STALE and the status pill keep the truth visible afterwards.
  useEffect(() => {
    // The 8s clock starts after the opening screen, so the slim
    // offline notice is actually readable once the bench shows.
    if (online || offlineDismissed || showOpening) return;
    const t = setTimeout(() => setOfflineDismissed(true), 8000);
    return () => clearTimeout(t);
  }, [online, offlineDismissed, showOpening]);
  const [wireColor, setWireColor] = useState(WIRE_COLORS[0] ?? "#e63946");
  const [, setExampleName] = useState("Blink");
  const [saveName, setSaveName] = useState("");
  const [saved, setSaved] = useState<SavedMap>(() => loadSaved());
  const [savedIds, setSavedIds] = useState<Record<string, number>>({});
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const [compileMsg, setCompileMsg] = useState("");
  const [serialInput, setSerialInput] = useState("");
  const serialQueueRef = useRef<number[]>([]);
  const runSnapshotRef = useRef<{ sig: string; project: Project } | null>(null);
  const displayWarnedRef = useRef(false);
  const benchSectionRef = useRef<HTMLElement>(null);
  const tileDragRef = useRef<{ type: CompType; variant?: string; sx: number; sy: number; dragging: boolean } | null>(null);
  const lastTileAddRef = useRef<{ type: CompType; at: number } | null>(null);

  const pastRef = useRef<Project[]>([]);
  const futureRef = useRef<Project[]>([]);
  const [, setHistTick] = useState(0);
  const projectRef = useRef(project);
  projectRef.current = project;
  projectViewRef.current = projectView;
  const pressedRef = useRef(pressed);
  pressedRef.current = pressed;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const runTokenRef = useRef(0);
  const pinModesRef = useRef<Map<number, number>>(new Map());
  const simStartRef = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  // Callback ref + element state: panel toggles (Mentor/palette/code)
  // can remount or resize the bench SVG. The ResizeObserver below keys
  // off the actual element, so benchPx/vbH can never go stale and leave
  // the letters behind when the bench box changes size.
  const [svgEl, setSvgEl] = useState<SVGSVGElement | null>(null);
  const svgCallbackRef = useCallback((el: SVGSVGElement | null) => {
    svgRef.current = el;
    setSvgEl(el);
  }, []);
  const lastCompDragMovedAtRef = useRef(0);
  const dragRef = useRef<
    | { kind: "comp"; id: string; dx: number; dz: number; start: Project; moved: boolean; sx: number; sy: number; groupIds: string[]; startX: number; startZ: number; curDx?: number; curDz?: number; pressId?: string; tapPin?: WireEnd }
    | { kind: "pan"; sx: number; sy: number; vx: number; vy: number }
    | { kind: "wire"; from: WireEnd; sx: number; sy: number; moved: boolean; wasPending: boolean }
    | { kind: "endpoint"; wireId: string; end: "from" | "to"; other: WireEnd; sx: number; sy: number; moved: boolean }
    | null
  >(null);
  // Pointermove coalescing: at most one bench move per animation
  // frame, latest coordinates win (boss: drag stuck/jittery).
  // Drag-frame DOM node cache: querySelectorAll over the whole
  // bench every pointermove made dense lessons (57/60/63) drag
  // sticky on phones. Nodes are collected once per drag.
  const dragDomCacheRef = useRef<{
    start: Project;
    comps: Array<{ el: SVGGElement; x: number; z: number }>;
    pins: SVGCircleElement[];
    labels: HTMLElement[];
    ticks: SVGGElement[];
    wires: SVGPathElement[];
  } | null>(null);
  const movePendingRef = useRef<{ x: number; y: number; type: string } | null>(null);
  const moveRafRef = useRef(0);
  const benchMoveFlushRef = useRef<(() => void) | null>(null);
  const clearDragTransformsRef = useRef<(() => void) | null>(null);
  const serialRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  // Sketch · Serial · Checks scroll memory: hidden (display:none) panels
  // lose native scrollTop, so every region's position is saved on scroll
  // and restored on tab switch / panel reopen. Serial follows the latest
  // line only while the reader is already at the bottom (or on Run) —
  // never yanks someone reading older output back down.
  const panelRef = useRef<HTMLDivElement>(null);
  const paletteScrollRef = useRef<HTMLDivElement>(null);
  // Scroll law: every column keeps its place. Positions survive
  // opening Projects/Lessons and coming back, hiding/showing a
  // panel, and switching Project collections.
  const paletteScrollTopRef = useRef(0);
  const benchPageScrollRef = useRef(0);
  const projectsScrollRef = useRef<HTMLDivElement>(null);
  const projectsScrollByViewRef = useRef<Record<string, number>>({});
  const panelScrollRef = useRef<Record<string, number>>({});
  const editorScrollRef = useRef({ top: 0, left: 0 });
  const serialScrollRef = useRef(0);
  const serialFollowRef = useRef(true);
  const [serialAtBottom, setSerialAtBottom] = useState(true);
  const [scrollCheckLines, setScrollCheckLines] = useState<string[]>([]);
  const [caretLine, setCaretLine] = useState(1);
  const [predictNext, setPredictNext] = useState(false);
  const [scrollTruth, setScrollTruth] = useState<ScrollTruthReport | null>(null);
  const [scrollTruthProgress, setScrollTruthProgress] = useState<string>("");
  const [whatIfBackup, setWhatIfBackup] = useState<string | null>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const syncEditorLayers = useCallback((el: HTMLTextAreaElement) => {
    // One downward flow (boss scroll law): the editor is full height
    // inside the Sketch panel, so vertical scrolling is the panel's
    // own single scroll; only long lines scroll sideways in the
    // editor, and the highlight layer follows that sideways move.
    editorScrollRef.current = { top: 0, left: el.scrollLeft };
    if (highlightRef.current) {
      // Transform, not scrollLeft: the highlight layer is
      // overflow-hidden, so scrollLeft silently clipped long
      // lines instead of following the textarea sideways.
      highlightRef.current.style.transform = `translateX(${-el.scrollLeft}px)`;
    }
  }, []);
  const restorePanelScroll = useCallback((next: typeof tab) => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (panel) panel.scrollTop = panelScrollRef.current[next] ?? 0;
      const ed = editorRef.current;
      if (ed && next === "code") {
        ed.scrollLeft = editorScrollRef.current.left;
        syncEditorLayers(ed);
      }
      if (panel && next === "serial" && serialFollowRef.current) {
        panel.scrollTop = panel.scrollHeight;
      }
    }));
  }, [syncEditorLayers]);
  const setTab = useCallback((next: typeof tab) => {
    const panel = panelRef.current;
    if (panel && panel.clientHeight > 0) {
      panelScrollRef.current[tabRef.current] = panel.scrollTop;
    }
    setTabState(next);
    restorePanelScroll(next);
  }, [restorePanelScroll]);
  // Blocks + Code is visible and editable for every project —
  // existing catalogue projects (ready code by default, optional
  // changes, Restore ready code) and own new projects alike.
  // Closing/reopening the whole panel keeps the same scroll positions.
  useEffect(() => {
    if (showCode) restorePanelScroll(tabRef.current);
  }, [showCode, restorePanelScroll]);
  useEffect(() => {
    const onScroll = () => {
      if (!showProjects && !showLessons) benchPageScrollRef.current = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [showProjects, showLessons]);
  useEffect(() => {
    if (showProjects || showLessons) return;
    const raf = requestAnimationFrame(() => {
      if (paletteScrollRef.current && paletteScrollTopRef.current > 0) {
        paletteScrollRef.current.scrollTop = paletteScrollTopRef.current;
      }
      if (benchPageScrollRef.current > 0) {
        window.scrollTo(0, benchPageScrollRef.current);
      }
      if (showCode) restorePanelScroll(tabRef.current);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showProjects, showLessons]);
  // Projects: each collection keeps its own scroll place; switching
  // tabs never jumps the reader to a random spot.
  useEffect(() => {
    if (!showProjects) return;
    const raf = requestAnimationFrame(() => {
      const el = projectsScrollRef.current;
      if (el) el.scrollTop = projectsScrollByViewRef.current[projectView] ?? 0;
    });
    return () => cancelAnimationFrame(raf);
  }, [showProjects, projectView]);
  // Sketch·Serial·Checks opens upon the Mentor panel (right side /
  // phone sheet): opening it never scrolls the page or moves the
  // bench, so the running project stays exactly where it was.
  const viewDirtyRef = useRef(restoredViewRef.current);
  const [benchAspect, setBenchAspect] = useState(10.8 / 6.6);
  const vbH = Math.max(4.8, Math.min(15, 10.8 / benchAspect));
  const vbHRef = useRef(vbH);
  vbHRef.current = vbH;
  const pendingRef = useRef<WireEnd | null>(null);
  pendingRef.current = pendingPin;
  /** Active bench pointers (for pinch zoom) + pinch gesture baseline. */
  const pointersRef = useRef(new Map<number, [number, number]>());
  const pinchRef = useRef<{
    dist: number;
    benchMid: [number, number];
    k: number;
  } | null>(null);
  /** WebAudio buzzer/speaker voices, created on the Run tap (user gesture). */
  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    voices: Map<string, { osc: OscillatorNode; gain: GainNode }>;
  } | null>(null);

  const commit = useCallback((next: Project) => {
    pastRef.current = [...pastRef.current.slice(-99), projectRef.current];
    futureRef.current = [];
    setProject(next);
    setHistTick((n) => n + 1);
  }, []);

  /** Fit framing: union bbox of parts + wires + breadboard + labels,
   *  fully inside the unobscured bench viewport, ~4% margin desktop /
   *  3% at phone width, largest fitting scale, centred. Fit always wins
   *  over label size — nothing is ever cropped to keep labels big.
   *  Camera-dirty rule: first pan/wheel/pinch/zoom marks the camera
   *  dirty; after that only explicit Fit / F key / example-load (this
   *  function) reframes. Add/drag/delete/simulate/selection never call
   *  this. Resize/orientation/panel-toggle refit only when not dirty. */
  const benchPxRef = useRef(benchPx);
  benchPxRef.current = benchPx;
  const fitTokenRef = useRef(0);
  /** Whole-circuit fit is law (2026-12-20 Lesson #5 screenshot: fit
   *  claimed "whole circuit framed" at 110% with the board, top pins,
   *  breadboard and Indicator LED all cropped). Root causes fixed:
   *  (1) fit used the STALE pre-layout aspect — Bigger bench / panel
   *  toggles / fullscreen resize the bench AFTER the fit ran, so the
   *  fitted view no longer matched the box; (2) a manual zoom after
   *  fitting left the old "framed" status standing. Now fit measures
   *  the live SVG box, then re-measures after paint and again after
   *  layout/fullscreen settles (cancelled instantly if the student
   *  pans/zooms meanwhile), and the bench toolbar carries a live
   *  framed/zoomed indicator measured from the actual view. */
  const fitTo = useCallback((proj: Project, overview = false) => {
    viewDirtyRef.current = false;
    const token = ++fitTokenRef.current;
    const applyMeasured = () => {
      if (fitTokenRef.current !== token || viewDirtyRef.current) return;
      const rect = svgRef.current?.getBoundingClientRect();
      let vbHNow = vbHRef.current;
      let margin = benchPxRef.current.w <= 480 ? 0.03 : 0.04;
      if (rect && rect.width > 40 && rect.height > 40) {
        vbHNow = Math.max(4.8, Math.min(15, 10.8 / (rect.width / rect.height)));
        margin = rect.width <= 480 ? 0.03 : 0.04;
        setBenchAspect(rect.width / rect.height);
        setBenchPx({ w: rect.width, h: rect.height });
      }
      setView(fitView(proj, 10.8, vbHNow, margin, overview ? { floorK: 0, ceilK: 1 } : {}));
    };
    applyMeasured();
    requestAnimationFrame(applyMeasured);
    window.setTimeout(applyMeasured, 320);
  }, []);

  const undo = useCallback(() => {
    const prev = pastRef.current[pastRef.current.length - 1];
    if (!prev) return;
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current, projectRef.current];
    setProject(prev);
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setHistTick((n) => n + 1);
    setStatus("Undone.");
  }, []);
  const redo = useCallback(() => {
    const next = futureRef.current[futureRef.current.length - 1];
    if (!next) return;
    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current, projectRef.current];
    setProject(next);
    setHistTick((n) => n + 1);
    setStatus("Redone.");
  }, []);

  const checksCacheRef = useRef<Check[] | null>(null);
  const checks = useMemo(() => {
    // Drag frames never re-validate (boss: moving anything stuck):
    // Checks refresh on drop, when the circuit is final again.
    if (draggingComp && checksCacheRef.current) return checksCacheRef.current;
    const list = validateProject(project);
    const hasBoard = project.components.some((c) => BOARD_TYPES.has(c.type));
    const isPi = project.components.some((c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
    const codeReady = isPi
      ? /gpiozero|RPi\.GPIO|while\s+True|print\s*\(/.test(project.code)
      : /void\s+setup\s*\(/.test(project.code) && /void\s+loop\s*\(/.test(project.code);
    if (hasBoard && !codeReady) {
      const catalogue = mentorItemIdForProjectName(project.name) !== null;
      list.push({ ok: false, severity: "warn",
        text: catalogue
          ? "Ready code needs restoring — tap ✓ Ready code, then ↩ Restore ready code (or fix it in Blocks + Code), then press Run"
          : isPi ? "No Python program yet — open Sketch and write your program, then press Run"
                   : "No sketch yet — open Sketch and write setup() and loop(), then press Run" });
    }
    // Calm guided-build guidance (live-tab error 2026-12-24): a
    // freshly loaded Guided project showed red Checks errors for
    // unwired firmware pins at Step 1. While a catalogue Mentor
    // build is still incomplete, not-yet-wired warnings read as
    // calm "still to connect" guidance — real faults (shorts,
    // wrong pins, reversed parts, overvoltage) stay red errors.
    // Display only: Run pre-flight re-validates and still blocks.
    const mentorId = mentorItemIdForProjectName(project.name);
    const mentorItem = mentorId ? mentorItemById(mentorId) : undefined;
    if (mentorItem) {
      const sol = buildMentorPlan(mentorItem).solution;
      const incomplete = project.components.length < sol.components.length
        || project.wires.length < sol.wires.length;
      if (incomplete) {
        const NOT_YET = /not wired|not fully wired|no wire connects|nothing is wired|floating input|rail is floating|is not connected|not connected yet/i;
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (c && !c.ok && c.severity === "warn" && NOT_YET.test(c.text)) {
            list[i] = { ...c, severity: "todo", text: `Still to connect: ${c.text}` };
          }
        }
      }
    }
    checksCacheRef.current = list;
    return list;
  }, [project, draggingComp]);
  // Advice = real-life safety notes; they never block Simulate.
  // Todo = calm still-to-connect guidance during a guided build.
  const problems = checks.filter((c) => !c.ok && c.severity !== "advice" && c.severity !== "todo");
  const guidance = checks.filter((c) => !c.ok && c.severity === "todo");
  // Never show the empty-bench starter line once parts are placed.
  const visibleExplanation = project.components.length === 0
    ? project.explanation
    : project.explanation.filter((l) => !l.startsWith("Empty bench:"));
  const advice = checks.filter((c) => !c.ok && c.severity === "advice");
  // One count everywhere: an empty bench has nothing to fix yet, so
  // header, dock tab, editor line and summary all agree on 0.
  const shownProblems = project.components.length ? problems : [];
  const shownAdvice = project.components.length ? advice : [];
  const shownGuidance = project.components.length ? guidance : [];

  // SERIAL TRUTH: any wiring/code/component change while running stops
  // the simulation immediately and marks Serial stale with named
  // DISCONNECTED warnings — it never keeps printing last-good values.
  // (Slider/button/distance inputs are excluded from the signature and
  // recompute live through projectRef, which is truthful.)
  useEffect(() => {
    if (!running || !runSnapshotRef.current) return;
    if (simSignature(project) === runSnapshotRef.current.sig) return;
    const before = runSnapshotRef.current.project;
    runSnapshotRef.current = null;
    const msgs = describeChange(before, project);
    const nowProblems = validateProject(project).filter((c) => !c.ok && c.severity !== "advice");
    stop("⚠ Circuit/code changed while running — simulation stopped so Serial cannot show stale/fake readings. Fix wiring, then press ▶ Run.");
    setSerialStale(true);
    // Preset the tab so opening the bar lands on the STALE log, but
    // never shrink the bench by auto-opening a panel.
    if (!layoutRef.current.tabs) setTab("serial");
    setSerial((prev) => [
      ...prev.slice(-60),
      ...msgs,
      ...nowProblems.slice(0, 6).map((c) => `⚠ WARNING: ${c.text}`),
      "■ Simulation STOPPED. Previous readings above are STALE — do not trust them. Sensor values are UNKNOWN until correctly reconnected and re-run (▶ Run).",
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, running]);
  // Solver states freeze during a part drag (positions do not change
  // electrical truth) and refresh on drop — drag frames stay cheap.
  const solverCacheRef = useRef<{
    led: ReturnType<typeof solveLeds>; buzz: ReturnType<typeof solveBuzzers>;
    act: ReturnType<typeof solveActuators>; rgb: ReturnType<typeof solveRgb>;
  } | null>(null);
  // NE555 blink phase: while running with a 555 on the bench, tick
  // the solvers so OUT loads visibly flash at the slider frequency
  // (capped by the 120ms tick — above ~4Hz it reads as steady glow,
  // which is what a real fast blink looks like too).
  const has555 = project.components.some((c) => c.type === "timer_ne555");
  const [phaseTick, setPhaseTick] = useState(0);
  useEffect(() => {
    if (!running || !has555) return;
    const id = window.setInterval(() => setPhaseTick((v) => v + 1), 120);
    return () => window.clearInterval(id);
  }, [running, has555]);
  const solverStates = useMemo(() => {
    if (draggingComp && solverCacheRef.current) return solverCacheRef.current;
    const nowMs = running && has555 ? Date.now() : 0;
    const next = {
      led: solveLeds(project, pinValues, pressed, nowMs),
      buzz: solveBuzzers(project, pinValues, pressed, tonePins, nowMs),
      act: solveActuators(project, pinValues, pressed, nowMs),
      rgb: solveRgb(project, pinValues, pressed, nowMs),
    };
    solverCacheRef.current = next;
    return next;
    // phaseTick re-solves for the 555 blink phase while running.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, pinValues, pressed, tonePins, draggingComp, phaseTick, running, has555]);
  const ledStates = solverStates.led;
  const buzzerStates = solverStates.buzz;
  // Buzzer pill latch (L32 retest: pill said "silent" while the
  // siren beeped): tone() alternates with brief gaps between
  // notes; the pill holds BEEP for 700ms after the last sounded
  // note so it never flickers silent mid-siren.
  const buzzerLatchRef = useRef(new Map<string, { freq: number; at: number }>());
  useEffect(() => {
    for (const [id, st] of buzzerStates) {
      if (st.on) buzzerLatchRef.current.set(id, { freq: st.freq, at: Date.now() });
    }
  }, [buzzerStates]);
  // Pill expiry tick: the 700ms BEEP latch must visibly expire even
  // when nothing else re-renders (stale-pill audit).
  const [, setPillTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setPillTick((v) => v + 1), 300);
    return () => window.clearInterval(id);
  }, []);
  const actuatorStates = solverStates.act;
  const rgbStates = solverStates.rgb;
  const selected = project.components.find((c) => c.id === selectedId) ?? null;
  const selectedWire = project.wires.find((w) => w.id === selectedWireId) ?? null;

  // Bench geometry: fast lanes paint immediately on load/drop/drag;
  // the full lane router settles async in idle slices and swaps in
  // when ready (boss 2026-12-20 night: loading/drag stuck seconds).
  // A new geometry cancels the stale settle — bench never freezes.
  const geomKey = project.components
    .map((c) => `${c.id}:${c.type}:${c.x.toFixed(3)}:${c.z.toFixed(3)}:${c.props.rotation ?? 0}:${c.props.label ?? ""}`)
    .join(";") + "#" + project.wires
    .map((w) => `${w.id}:${w.from.comp}.${w.from.pin}>${w.to.comp}.${w.to.pin}`)
    .join(";");
  const [settledGeom, setSettledGeom] = useState<{
    key: string; routes: ReturnType<typeof routeAllWiresFast>; plan: LabelPlan;
  } | null>(null);
  useEffect(() => {
    if (draggingComp || project.components.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void routeAndLabelAsync(projectRef.current, {
        pxPerUnit: Math.max(34, Math.min(80, benchPx.w / 14)),
      }, () => cancelled).then((res) => {
        if (!cancelled && res) {
          setSettledGeom({ key: geomKey, routes: res.routes, plan: res.plan });
        }
      });
    }, 60);
    return () => { cancelled = true; window.clearTimeout(timer); };
    // geomKey is the geometry identity; benchPx only buckets label LOD.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geomKey, draggingComp]);
  const wireRoutes = useMemo(() => {
    if (!draggingComp && settledGeom?.key === geomKey) return settledGeom.routes;
    return routeAllWiresFast(project);
  }, [project, draggingComp, settledGeom, geomKey]);
  // Pin-name law (boss 18:12 IST): calm overview names only wired +
  // power pins; the tapped or hovered part reveals every pin name,
  // outside its body beside the exact pin. Zooming in reveals all.
  const focusedBoardId = selectedId ?? hoverCompId;
  const dragLabelRef = useRef<{ plan: LabelPlan; groupIds: Set<string> } | null>(null);
  const labelPlan = useMemo((): LabelPlan => {
    if (draggingComp && dragLabelRef.current) {
      // Drag frames translate the frozen plan with the dragged group
      // instead of replanning every label (the old per-frame cost).
      const drag = dragRef.current;
      const { plan, groupIds } = dragLabelRef.current;
      if (drag?.kind === "comp") {
        const anchor = project.components.find((c) => c.id === drag.id);
        const dx = anchor ? anchor.x - drag.startX : 0;
        const dz = anchor ? anchor.z - drag.startZ : 0;
        // Letters move together: exact translation, shared with the
        // Drag-Zoom-25 lab (2D drag frames move the DOM pills by the
        // same delta; project itself commits once on drop).
        return translateLabelPlan(plan, groupIds, dx, dz);
      }
      return plan;
    }
    if (!draggingComp && settledGeom?.key === geomKey && view.k < 0.9
      && !selectedId && !hoverWireId && !pendingPin && !focusedBoardId) {
      return settledGeom.plan;
    }
    return planLabels(project, wireRoutes, {
      selectedId, hoverWireId, pending: pendingPin,
      pxPerUnit: benchMeetFit(benchPx, vbH).scale * view.k,
      focusedId: focusedBoardId, zoomK: view.k,
    });
  }, [project, wireRoutes, selectedId, hoverWireId, pendingPin, benchPx.w, benchPx.h, vbH, view.k, focusedBoardId, draggingComp, settledGeom, geomKey]);
  const labelPlanRef = useRef(labelPlan);
  if (!draggingComp) labelPlanRef.current = labelPlan;
  /** Measured whole-circuit truth for the bench toolbar indicator:
   *  the full bbox (bodies + wires + labels + badges) inside the
   *  current view, or not. Never a stale claim. Frozen mid-drag. */
  const circuitBoxCacheRef = useRef<{ key: string; box: ReturnType<typeof circuitBBox> } | null>(null);
  const circuitBox = useMemo(() => {
    if (draggingComp && circuitBoxCacheRef.current) return circuitBoxCacheRef.current.box;
    const box = circuitBBox(projectRef.current);
    circuitBoxCacheRef.current = { key: geomKey, box };
    return box;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geomKey, draggingComp, settledGeom]);
  const circuitBoxRef = useRef(circuitBox);
  circuitBoxRef.current = circuitBox;
  const clampView = useCallback(
    (v: { x: number; y: number; k: number }) =>
      clampViewToBBox(v, circuitBoxRef.current, 10.8, vbHRef.current),
    [],
  );

  /** Create/resume the AudioContext. Must be called from a user gesture
   *  (Run tap / sound toggle) or the browser keeps it suspended. */
  const ensureAudio = useCallback((force = false) => {
    if (!soundOn && !force) return null;
    try {
      if (!audioRef.current) {
        const AC = window.AudioContext
          ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        const ctx = new AC();
        const master = ctx.createGain();
        master.gain.value = settingsRef.current.sound === "quiet" ? 0.4 : 0.9;
        // Gentle low-pass takes the harsh edge off the square wave.
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 3600;
        master.connect(filter);
        filter.connect(ctx.destination);
        audioRef.current = { ctx, master, voices: new Map() };
      }
      // Truthful strip: until the context is actually running the
      // buzzer is BLOCKED, never "BEEP ● LIVE" in silence.
      setAudioBlocked(audioRef.current.ctx.state !== "running");
      void audioRef.current.ctx.resume().then(() => {
        const blocked = !!audioRef.current && audioRef.current.ctx.state !== "running";
        setAudioBlocked(blocked);
        if (blocked) {
          setStatus("Sound blocked — tap Run or the doorbell button again to enable the beep.");
        }
      }).catch(() => {
        setAudioBlocked(true);
        setStatus("Sound blocked — tap Run or the doorbell button again to enable the beep.");
      });
      return audioRef.current;
    } catch {
      return null; // no audio available — simulation still runs silently
    }
  }, [soundOn]);

  // Buzzer/speaker sound follows the solved netlist state: tone() frequency
  // when given (sounded 100–8000 Hz; the strip below the bench names any
  // cap), otherwise a piezo-style 2000 Hz beep for a driven buzzer.
  // Only while running, so loading a lesson never beeps unexpectedly.
  useEffect(() => {
    let audio = audioRef.current;
    if (!audio && soundOn && running && [...buzzerStates.values()].some((st) => st.on)) {
      audio = ensureAudio();
    }
    if (!audio) return;
    const { ctx, master, voices } = audio;
    const active = new Map<string, number>();
    if (soundOn && running) {
      for (const [id, st] of buzzerStates) {
        if (st.on) active.set(id, Math.max(100, Math.min(8000, st.freq > 0 ? st.freq : 2000)));
      }
    }
    for (const [id, voice] of [...voices]) {
      if (!active.has(id)) {
        voices.delete(id);
        try {
          voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
          voice.osc.stop(ctx.currentTime + 0.06);
        } catch { /* already stopped */ }
      }
    }
    // Voice gain 0.15 for one buzzer (audible on phone speakers; was
    // 0.035 near-silent), shared down by sqrt(count) so several buzzers
    // together never clip through the 0.9 master (quiet: 0.4).
    const voiceGain = 0.15 / Math.sqrt(Math.max(1, active.size));
    for (const [id, freq] of active) {
      const existing = voices.get(id);
      if (existing) {
        existing.osc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.01);
        existing.gain.gain.setTargetAtTime(voiceGain, ctx.currentTime, 0.012);
      } else {
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(voiceGain, ctx.currentTime, 0.012);
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        voices.set(id, { osc, gain });
      }
    }
    // Probe-verifiable audio truth (not rendered): one shared engine.
    (window as unknown as { __labAudio?: unknown }).__labAudio = {
      ctxState: ctx.state,
      masterGain: master.gain.value,
      voices: [...voices.entries()].map(([id, v]) => ({
        id, freq: v.osc.frequency.value, gain: v.gain.gain.value, type: v.osc.type,
      })),
      soundOn, running,
    };
  }, [buzzerStates, running, soundOn, ensureAudio]);

  // Quiet classroom: live gain follows the teacher sound setting.
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.master.gain.value = settings.sound === "quiet" ? 0.4 : 0.9;
    }
  }, [settings.sound]);
  // Safari pinch gestures over the bench never zoom (boss rule).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const stopGesture = (e: Event) => e.preventDefault();
    el.addEventListener("gesturestart", stopGesture);
    el.addEventListener("gesturechange", stopGesture);
    el.addEventListener("gestureend", stopGesture);
    return () => {
      el.removeEventListener("gesturestart", stopGesture);
      el.removeEventListener("gesturechange", stopGesture);
      el.removeEventListener("gestureend", stopGesture);
    };
  }, [bench3d]);
  // Silence + release audio when the lab unmounts.
  useEffect(() => () => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) void audio.ctx.close().catch(() => undefined);
  }, []);

  const stop = useCallback((msg?: string, serialNote = false) => {
    if (slowFirstActiveRef.current) {
      slowFirstActiveRef.current = false;
      setSpeed(settingsRef.current.simSpeed);
    }
    runTokenRef.current += 1;
    setRunning(false);
    setSerialPartial((partial) => {
      if (partial) setSerial((prev) => [...prev.slice(-199), partial]);
      return "";
    });
    setPinValues({});
    setTonePins(new Map());
    setPressed(new Set());
    setServoAngles({}); // horns return to their initial angle
    if (serialNote) {
      setSerialStale(true);
      setSerial((prev) => [...prev.slice(-199),
        "■ Stopped — outputs OFF, servo angles reset. Readings above are old now; press ▶ Run for fresh readings."]);
    }
    if (msg) setStatus(msg);
  }, []);

  const appendSerial = useCallback((line: string) => {
    const stamped = settingsRef.current.serialTimestamps && teacherModeRef.current
      ? `+${Math.max(0, (performance.now() - simStartRef.current) / 1000).toFixed(3)}s ${line}`
      : line;
    setSerial((prev) => {
      // Collapse consecutive identical lines with a repeat count so
      // Serial stays readable even if a sketch prints every loop.
      const last = prev[prev.length - 1];
      if (last !== undefined && !settingsRef.current.serialTimestamps) {
        const m = /^(.*) \(×(\d+)\)$/.exec(last);
        const base = m ? m[1] : last;
        if (base === stamped) {
          const count = m ? Number(m[2]) + 1 : 2;
          return [...prev.slice(0, -1), `${stamped} (×${count})`];
        }
      }
      return [...prev.slice(-199), stamped];
    });
  }, []);

  // No-code live Serial: while a battery/solar circuit is powered,
  // every switch/button/slider change appends the exact output
  // state line (same solvers that light the bench). Wiring edits
  // stop the run via the stale-signature law above.
  const noCodeLineRef = useRef("");
  useEffect(() => {
    if (!running || !isNoCodeProject(project)) { noCodeLineRef.current = ""; return; }
    const line = noCodeStateLine(project, pressed);
    if (line !== noCodeLineRef.current) {
      if (noCodeLineRef.current) appendSerial(line);
      noCodeLineRef.current = line;
    }
  }, [running, project, pressed, appendSerial]);

  useEffect(() => { if (!restoredViewRef.current) fitTo(projectRef.current); }, [fitTo]);
  // Components defaults (boss 11:47 IST): fresh load always starts at
  // the top — Microcontrollers first, search empty — never mid-list
  // at STM32/Teensy where a student thinks those are the first boards.
  useEffect(() => {
    if (paletteScrollRef.current) paletteScrollRef.current.scrollTop = 0;
  }, []);
  // Autosave the student's own bench on this device (debounced), so
  // returning restores their work. Teacher mode never writes it —
  // lab fixtures must not become a student's restored bench.
  const teacherBenchRef = useRef(false);
  useEffect(() => {
    if (teacherMode) { teacherBenchRef.current = true; return; }
    // First student-mode pass after teacher exit must not overwrite the
    // student's restored bench with whatever the teacher left on screen.
    if (teacherBenchRef.current) { teacherBenchRef.current = false; return; }
    const t = setTimeout(() => {
      const ok = safeSet(BENCH_KEY, JSON.stringify(project));
      if (!ok && project.components.length > 0) setStorageBlocked(true);
    }, 700);
    return () => clearTimeout(t);
  }, [project, teacherMode]);
  useEffect(() => {
    const flush = () => {
      if (!teacherMode) safeSet(BENCH_KEY, JSON.stringify(projectRef.current));
    };
    const onVis = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [teacherMode]);
  // Two tabs (lane18 B6): merge saved projects from the other tab
  // instead of last-writer-erases; a bench changed in another tab
  // is announced, never silently swapped under this student.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_KEY) {
        const incoming = parseSavedRaw(e.newValue);
        if (!incoming) return;
        const merged = mergeSavedMaps(savedRef.current, incoming, tombstoneNames());
        setSaved(merged);
        // Heal storage if the other tab's stale write dropped a
        // project this tab still has (write back only on change,
        // so the two tabs converge instead of ping-ponging).
        if (JSON.stringify(merged) !== JSON.stringify(incoming)) {
          safeSet(LS_KEY, JSON.stringify(merged));
        }
        setStatus("Saved projects updated from another tab — nothing was lost.");
      } else if (e.key === BENCH_KEY && e.newValue
        && e.newValue !== JSON.stringify(projectRef.current)) {
        setStatus("Another tab changed the autosaved bench. Your bench here is untouched — reload this tab to see theirs, or keep building here.");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    if (teacherMode) return;
    const t = setTimeout(() => safeSet(VIEW_KEY, JSON.stringify(view)), 500);
    return () => clearTimeout(t);
  }, [view, teacherMode]);
  // Track bench aspect so the SVG viewBox matches the box (no letterbox
  // blank bands on tall phone benches); refit when it changes.
  useEffect(() => {
    const el = svgEl;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      // Content box (border excluded): the label overlay is inset by
      // the 1px border, so benchPx must be the viewBox's true pixel
      // size or every letter drifts 1–2px from its part (offset law).
      const w = el.clientWidth; const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setBenchAspect(w / h);
        setBenchPx({ w, h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [svgEl]);
  useEffect(() => {
    const proj = projectRef.current;
    const box = circuitBBox(proj);
    const cropped = proj.components.length > 0
      && !framedInside(box, viewRef.current, 10.8, vbH, 0);
    if (!viewDirtyRef.current) fitTo(proj);
    else if (cropped) {
      // Panel/aspect change never steals the student's zoom:
      // pan only if the circuit fits at this zoom, else fit.
      const panned = panToFrame(viewRef.current, box, 10.8, vbH);
      if (panned) setView(panned); else fitTo(proj);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vbH]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => { if (!viewDirtyRef.current) fitTo(projectRef.current); }, 180);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    const onFullscreen = () => {
      if (!viewDirtyRef.current) fitTo(projectRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      document.removeEventListener("fullscreenchange", onFullscreen);
      clearTimeout(t);
    };
  }, [fitTo]);
  // Panel open/close, Bigger bench and text-size changes resize the
  // bench: refit the whole circuit into the NEW box (measured after
  // paint by fitTo) unless the student has taken the camera over.
  const layoutFitFirstRef = useRef(true);
  useEffect(() => {
    // First pass = mount: fit once against the MEASURED bench box
    // (the pre-paint estimate can still be off when panels settle).
    if (layoutFitFirstRef.current) {
      layoutFitFirstRef.current = false;
      if (!restoredViewRef.current) fitTo(projectRef.current);
      return;
    }
    // Whole-fit law: a panel/layout change must never leave the
    // circuit cut (board left edge, cathode pill — boss screenshot).
    // Refit when the camera is clean, and also when the new box
    // crops the circuit even if the student had zoomed: "See whole"
    // is the resting state after a layout change, zoom is theirs to
    // re-apply. A zoom that still frames everything is untouched.
    const proj = projectRef.current;
    const box = circuitBBox(proj);
    const cropped = proj.components.length > 0
      && !framedInside(box, viewRef.current, 10.8, vbH, 0);
    if (!viewDirtyRef.current) fitTo(proj);
    else if (cropped) {
      const panned = panToFrame(viewRef.current, box, 10.8, vbH);
      if (panned) setView(panned); else fitTo(proj);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, settings.textSize, settings.projector]);

  useEffect(() => {
    // Follow-latest only when already at the bottom (or just pressed Run):
    // a student scrolled up reading older lines is never yanked back.
    const el = panelRef.current;
    if (el && tabRef.current === "serial" && el.clientHeight > 0 && serialFollowRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [serial]);

  // Live-tab error 2026-12-24: opening Checks scrolled the page and
  // replaced the Mentor view; closing needed Home to get back.
  // Remember the exact page scroll on open, restore it on close —
  // Mentor step and bench position come back exactly.
  const checksReturnScrollRef = useRef<number | null>(null);
  const openChecks = useCallback(() => {
    if (checksReturnScrollRef.current === null && typeof window !== "undefined")
      checksReturnScrollRef.current = window.scrollY;
    setTab("checks");
    // Hard-block / Checks opens over the Mentor panel; Mentor
    // stays mounted underneath, Components stay left.
    setLayout((s) => layoutOnHardBlock(s, viewportWRef.current));
  }, []);
  const closeDock = useCallback(() => {
    setShowCode(false);
    const y = checksReturnScrollRef.current;
    checksReturnScrollRef.current = null;
    if (y !== null && typeof window !== "undefined") {
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "auto" }));
    }
  }, []);

  const run = useCallback(async () => {
    ensureAudio(); // unlock WebAudio inside the Run tap gesture itself
    const proj = projectRef.current;
    setNoCodeOffer(false);
    // PRE-FLIGHT (hard block): unwired/miswired/error parts, shorts and
    // missing firmware NEVER simulate. Serial logs the start attempt and
    // the blocked reason; Checks auto-opens; no fake readings, no
    // partial animation (outputs forced OFF first).
    // NO-CODE RUN (2026-12-23): battery/solar circuit with no board
    // and no sketch — Run simply powers it. Wiring pre-flight still
    // applies; switches/buttons/sliders then drive outputs live and
    // Serial names every output state (effect below).
    if (isNoCodeProject(proj)) {
      const problems = validateProject(proj).filter((c) => !c.ok && c.severity !== "advice");
      if (problems.length > 0) {
        stop();
        setSerialStale(true);
        setSerial((prev) => [...prev.slice(-60), "▶ Powering no-code circuit…",
          `⛔ Pre-flight blocked: ${problems.length} wiring problem${problems.length > 1 ? "s" : ""} — circuit not powered, outputs OFF.`,
          ...problems.slice(0, 10).map((c) => `${c.severity === "error" ? "⛔" : "⚠"} ${c.text}`)]);
        setStatus(`⛔ No-code circuit blocked: ${problems.length} wiring problem${problems.length > 1 ? "s" : ""}. Checks opened — fix wiring, then Run.`);
        setHardBlock(problems.slice(0, 10).map((c) => c.text));
        openChecks();
        return;
      }
      stop();
      runTokenRef.current += 1;
      runSnapshotRef.current = { sig: simSignature(proj), project: proj };
      serialRunCountRef.current += 1;
      setSerialGen({ run: serialRunCountRef.current, sig: simSignature(proj) });
      setSerialStale(false);
      setOledLines([]);
      setCompileMsg("No code — nothing to compile.");
      setSerial([
        "▶ Powering no-code circuit — pre-flight checks passed (0 problems).",
        `▶ Running "${proj.name}" — no microcontroller, no computer, no sketch. Battery/solar + wires do the work.`,
        ...(proj.explanation?.[0] ? [`▶ ${proj.explanation[0]}`] : []),
        noCodeStateLine(proj, pressedRef.current),
      ]);
      setRunning(true);
      setStatus("Running — flip the switch, hold the button, or move the slider under the bench. Serial names every output.");
      return;
    }
    if (proj.components.length === 0 || !proj.components.some((c) => BOARD_TYPES.has(c.type))) {
      stop();
      setSerialStale(true);
      const msg = proj.components.length === 0
        ? "Bench is empty — add a board and parts first, or tap Projects and pick a lesson."
        : "No controller board on the bench — add Arduino Uno R3 (or another board) so the sketch has somewhere to run.";
      setSerial((prev) => [...prev.slice(-60), "▶ Starting simulation…", `⛔ Pre-flight blocked: ${msg} No readings were produced.`]);
      setStatus(`⛔ ${msg}`);
      setHardBlock([msg]);
      openChecks();
      return;
    }
    const piBoard = proj.components.find((c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
    const catalogue = mentorItemIdForProjectName(proj.name) !== null;
    const compileBoard = proj.components.find((c) => BOARD_TYPES.has(c.type));
    const compileErr = piBoard ? checkPiPython(proj.code)
      : checkSketch(proj.code, compileBoard ? boardLayout(compileBoard.type)?.pwm : undefined);
    const noFirmware = !piBoard && compileErr !== null && compileErr.includes("needs both setup()");
    if (noFirmware) {
      stop();
      setSerialStale(true);
      setNoCodeOffer(true);
      setSerial((prev) => [
        ...prev.slice(-60),
        "▶ Starting simulation…",
        "⛔ Pre-flight blocked: no firmware — the sketch has no setup() + loop() yet, so the board has nothing to run. No readings were produced.",
        catalogue
          ? "Tap ↩ Restore ready code in Checks — the ready code loads back — or fix it in Blocks + Code, then press ▶ Run."
          : "Load the Blink example or open the editor and write setup() and loop(), then press ▶ Run.",
      ]);
      setStatus(catalogue
        ? "⛔ Simulate blocked: ready code needs restoring — tap ↩ Restore ready code in Checks, or fix it in Blocks + Code, then Run."
        : "⛔ Simulate blocked: no firmware (no setup()/loop()). Load Blink or open the editor — see Checks.");
      setHardBlock([catalogue
        ? "Ready code needs restoring — tap ↩ Restore ready code, or fix it in Blocks + Code, then press ▶ Run. No readings were produced."
        : "No firmware — the sketch has no setup() + loop() yet, so the board has nothing to run. No readings were produced."]);
      openChecks();
      return;
    }
    const err = compileErr;
    if (err) {
      stop();
      setCompileMsg(`Compile error: ${err}`);
      setSerialStale(true);
      setSerial((prev) => [
        ...prev.slice(-60),
        "▶ Starting simulation…",
        `⛔ Pre-flight blocked: compile error — ${err}. No readings were produced.`,
      ]);
      setStatus(catalogue
        ? `⛔ Simulate blocked — compile error: ${err}. Fix it in Blocks + Code, or tap ↩ Restore ready code, then Run.`
        : `⛔ Simulate blocked — compile error: ${err}`);
      setTab("code");
      setShowCode(true);
      return;
    }
    const projChecks = validateProject(proj);
    const runProblems = projChecks.filter((c) => !c.ok && c.severity !== "advice");
    if (runProblems.length > 0) {
      stop();
      setSerialStale(true);
      setSerial((prev) => [
        ...prev.slice(-60),
        "▶ Starting simulation…",
        `⛔ Pre-flight blocked: ${runProblems.length} wiring problem${runProblems.length > 1 ? "s" : ""} — simulation did not start, no fake readings, outputs OFF.`,
        ...runProblems.slice(0, 10).map((c) => `${c.severity === "error" ? "⛔" : "⚠"} ${c.text}`),
        ...(runProblems.length > 10 ? [`…and ${runProblems.length - 10} more in the Checks panel.`] : []),
        "Fix the wiring in Checks (click an issue to locate the part, or select the part and use ⚡ Quick connect), then press ▶ Run again. Disconnected sensors read UNKNOWN/0 until reconnected and re-run.",
      ]);
      setStatus(`⛔ Simulate blocked: ${runProblems.length} wiring problem${runProblems.length > 1 ? "s" : ""}. Checks opened — fix wiring, then Run.`);
      setHardBlock(runProblems.slice(0, 10).map((c) => c.text));
      openChecks();
      return;
    }
    stop();
    const token = runTokenRef.current + 1;
    runTokenRef.current = token;
    pinModesRef.current = new Map();
    simStartRef.current = performance.now();
    serialQueueRef.current = [];
    displayWarnedRef.current = false;
    runSnapshotRef.current = { sig: simSignature(proj), project: proj };
    serialRunCountRef.current += 1;
    setSerialGen({ run: serialRunCountRef.current, sig: simSignature(proj) });
    setSerialStale(false);
    setSerial([
      "▶ Starting simulation… pre-flight checks passed (0 problems).",
      `▶ Running "${proj.name}" — Serial shows only values computed from your current code + wiring.`,
    ]);
    setOledLines([]);
    setCompileMsg(piBoard ? "Python OK — simulated Linux boot next." : "Compiled OK — no errors.");
    // BENCH-DOMINANT: Run never shrinks the bench and never auto-opens
    // Serial — unless Serial is already open, or the teacher
    // Serial-on-Run setting is ON (default OFF) and the code prints.
    // (The 2026-12-20 screenshot: Run had opened Serial beside Mentor
    // beside the palette and the circuit became a miniature.)
    serialFollowRef.current = true;
    setSerialAtBottom(true);
    const serialAlreadyOpen = layoutRef.current.tabs && tabRef.current === "serial";
    const nextLayout = layoutOnRun(layoutRef.current, viewportWRef.current, {
      serialAlreadyOpen,
      teacherSerialOnRun: settingsRef.current.serialOnRun,
      codePrints: /Serial\.(print|println|write)|print\s*\(/.test(proj.code),
    });
    if (nextLayout !== layoutRef.current) {
      setTab("serial");
      setLayout(nextLayout);
    }
    // Buzzer sound: create/resume audio inside this Run tap gesture.
    ensureAudio();
    setRunning(true);
    const slowFirst = settingsRef.current.slowFirstRun && pendingFirstRunRef.current;
    if (slowFirst) {
      pendingFirstRunRef.current = false;
      slowFirstActiveRef.current = true;
      setSpeed(0.5);
      speedRef.current = 0.5;
    }
    const hasButton = proj.components.some((c) => c.type === "pushbutton");
    setStatus((slowFirst ? "Slow first run — tap Speed for normal. " : "") + (hasButton
      ? `Running — tap the 🔘 button under the bench.`
      : `Running — Serial ● LIVE beside the bench.`));
    const alive = () => runTokenRef.current === token;
    let serialBuf = "";
    let oledBuf = "";
    const oledCommitted: string[] = [];
    const hooks: SimHooks = {
      pinMode: (pin, mode) => { pinModesRef.current.set(pin, mode); },
      digitalWrite: (pin, value) =>
        setPinValues((prev) => ({ ...prev, [`D${pin}`]: value ? 255 : 0 })),
      analogWrite: (pin, value) =>
        setPinValues((prev) => ({ ...prev, [`D${pin}`]: value })),
      shiftOut: (dataPin, byte) =>
        setPinValues((prev) => ({ ...prev, [`SHIFT${dataPin}`]: byte })),
      digitalRead: (pin) => {
        const pullup = pinModesRef.current.get(pin) === PIN_MODE.INPUT_PULLUP;
        const name = pin >= 14 && pin <= 21 ? `A${pin - 14}` : `D${pin}`;
        return digitalReadValue(projectRef.current, name, pressedRef.current, pullup);
      },
      analogRead: (pin) => {
        const name = pin >= 14 ? `A${pin - 14}` : `A${pin}`;
        const raw = analogReadValue(projectRef.current, name, pressedRef.current);
        // True ADC resolution: 12-bit boards report 0–4095, 10-bit 0–1023.
        const board = projectRef.current.components.find((c) => BOARD_TYPES.has(c.type));
        const bits = board ? boardLayout(board.type)?.adcBits ?? 10 : 10;
        return bits === 12 ? Math.round((raw / 1023) * 4095) : raw;
      },
      adcBits: () => {
        const board = projectRef.current.components.find((c) => BOARD_TYPES.has(c.type));
        return board ? boardLayout(board.type)?.adcBits ?? 10 : 10;
      },
      // Wiring-aware: unwired/miswired HC-SR04 returns 0 = UNKNOWN.
      pulseIn: (pin) => pulseInValue(projectRef.current, pin),
      // Wiring-aware DHT: exact DATA pin + power, else NaN/UNKNOWN.
      dhtReading: (pin, kind) => dhtReading(projectRef.current, pin, kind),
      i2cSensor: (libType) => i2cSensorReading(projectRef.current, libType),
      uartLinkRaw: (rxPin, txPin) => uartLinkReading(projectRef.current, rxPin, txPin),
      serial: (text, newline) => {
        serialBuf += text;
        if (newline) { appendSerial(serialBuf); serialBuf = ""; setSerialPartial(""); }
        else setSerialPartial(serialBuf); // print() without newline shows live
      },
      serialAvailable: () => serialQueueRef.current.length,
      serialRead: () => serialQueueRef.current.shift() ?? -1,
      serialPeek: () => serialQueueRef.current[0] ?? -1,
      keypadKey: () => keypadKeyReading(projectRef.current),
      oled: (text, newline) => {
        // Display truth: text only appears if a display is present,
        // powered and wired. Otherwise warn once in Serial.
        const displays = projectRef.current.components.filter(
          (c) => COMP_META[c.type].kind === "display",
        );
        const liveDisplay = displays.some((d) => displaySignalWired(projectRef.current, d));
        if (!liveDisplay) {
          if (!displayWarnedRef.current) {
            displayWarnedRef.current = true;
            const boardType = projectRef.current.components.find((c) => COMP_META[c.type].kind === "board")?.type;
            const i2cPins = boardType === "esp32" || boardType === "esp32_s3_board" ? "SDA→GPIO21, SCL→GPIO22"
              : boardType?.startsWith("raspberry_pi") ? "SDA→GPIO2, SCL→GPIO3"
              : "SDA→A4, SCL→A5";
            appendSerial(`⚠ WARNING: code writes to a display, but no powered, wired display is on the bench — nothing is shown. Wire VCC→5V, GND→GND, ${i2cPins}.`);
          }
          return;
        }
        oledBuf += text;
        if (newline) {
          const line = oledBuf;
          oledBuf = "";
          oledCommitted.push(line);
          setOledLines(oledCommitted.slice(-6));
        } else {
          // print() without println still shows, as the live last line.
          setOledLines([...oledCommitted.slice(-5), oledBuf]);
        }
      },
      oledClear: () => { oledBuf = ""; oledCommitted.length = 0; setOledLines([]); },
      tone: (pin, freq, durationMs) => {
        setTonePins((prev) => new Map(prev).set(pin, freq));
        if (durationMs && durationMs > 0) {
          // tone(pin, freq, duration) stops itself after the duration
          // (scaled by simulation speed), unless a newer tone replaced it.
          window.setTimeout(() => {
            setTonePins((prev) => {
              if (prev.get(pin) !== freq) return prev;
              const m = new Map(prev);
              m.delete(pin);
              return m;
            });
          }, durationMs / Math.max(0.1, speedRef.current));
        }
      },
      noTone: (pin) =>
        setTonePins((prev) => { const m = new Map(prev); m.delete(pin); return m; }),
      servoWrite: (pin, angle) => {
        const ids = servosOnPin(projectRef.current, pin);
        if (ids.length) {
          setServoAngles((prev) => {
            const next = { ...prev };
            for (const id of ids) next[id] = angle;
            return next;
          });
        }
      },
      delay: async (ms) => {
        // Cooperative virtual delay: Stop lands within ~25 ms even in delay(10000).
        const target = ms / Math.max(0.1, speedRef.current);
        const start = performance.now();
        while (performance.now() - start < target) {
          if (!alive()) return;
          await new Promise((r) => setTimeout(r, Math.min(25, target)));
        }
      },
      isRunning: alive,
      nowMs: () => (performance.now() - simStartRef.current) * speedRef.current,
    };
    try {
      if (piBoard) {
        const piHooks: PiHooks = {
          serial: (line) => appendSerial(line),
          delay: hooks.delay,
          isRunning: alive,
          setPin: (gpio, duty) => {
            setPinValues((prev) => ({ ...prev, [`D${gpio - 2}`]: Math.round(duty * 255) }));
            // Pi AngularServo: angle arrives as duty 0..1 on its GPIO.
            // The bench horn reads servoAngles, which only the Arduino
            // servoWrite hook set — Pi servos never moved visually
            // while Serial claimed angles (deep-318 sweep).
            const ids = servosOnPin(projectRef.current, gpio - 2);
            if (ids.length) {
              setServoAngles((prev) => {
                const next = { ...prev };
                for (const id of ids) next[id] = Math.round(duty * 180);
                return next;
              });
            }
          },
          readPin: (gpio) => {
            // gpiozero Button(pull_up=True): pressed pulls GPIO to GND.
            const wire = projectRef.current.wires.find((w) =>
              (w.from.comp === piBoard.id && w.from.pin === `GPIO${gpio}`) ||
              (w.to.comp === piBoard.id && w.to.pin === `GPIO${gpio}`));
            const otherId = wire ? (wire.from.comp === piBoard.id ? wire.to.comp : wire.from.comp) : null;
            const other = projectRef.current.components.find((c) => c.id === otherId);
            if (other?.type === "pushbutton") return pressedRef.current.has(other.id) ? 1 : 0;
            return digitalReadValue(projectRef.current, `D${gpio - 2}`, pressedRef.current, true);
          },
          distanceCm: (echo) => {
            const us = ultrasonicPulseUs(projectRef.current, echo - 2);
            return us > 0 ? us / 58 : null;
          },
          simSlider: (types) => {
            const comp = projectRef.current.components.find((c) => types.includes(c.type));
            if (!comp || !componentPower(projectRef.current, comp).ok) return null;
            return comp.props.value ?? 512;
          },
          wiredGpio: (gpio) => projectRef.current.wires.some((w) =>
            (w.from.comp === piBoard.id && w.from.pin === `GPIO${gpio}`) ||
            (w.to.comp === piBoard.id && w.to.pin === `GPIO${gpio}`)),
          oled: (lines) => setOledLines(lines.slice(-6)),
          simAdc: (channel) => mcpChannelRaw(projectRef.current, channel),
          simClimate: (kind) => piClimateReading(projectRef.current, kind),
        };
        await runPiPython(proj.code, piBoard.type as "raspberry_pi_4" | "raspberry_pi_5", piBoard.props.variant, piHooks);
      } else {
        await runSketch(proj.code, hooks);
      }
    } catch (e) {
      if (alive()) {
        const msg = e instanceof Error ? e.message : String(e);
        appendSerial(`⚠ Runtime error: ${msg}`);
        setStatus(`Sketch stopped: ${msg}`);
      }
    } finally {
      if (alive()) {
        setRunning(false);
        setPinValues({});
        setTonePins(new Map());
        setStatus("Simulation stopped. Outputs are OFF (safe reset state).");
      }
    }
  }, [appendSerial, stop, ensureAudio, openChecks]);


  // ---- hidden part self-test (?selftest=206, unlinked) ----
  // Drives the public bench store only (setProject / run / stop — the same
  // actions the buttons use). The harness never prints Serial itself;
  // every Serial line it asserts on came from a sketch running on the
  // real netlist. Results: panel below + window.__KRIYAAVID_SELFTEST__.
  const selfTestMode = selfTestRequested();
  const [selfTestReport, setSelfTestReport] = useState<SelfTestReport | null>(null);
  const selfTestRunningRef = useRef(false);
  const serialLinesRef = useRef(serial);
  serialLinesRef.current = serial;
  const runningStateRef = useRef(running);
  runningStateRef.current = running;
  const serialStaleRef = useRef(serialStale);
  serialStaleRef.current = serialStale;

  const runSelfTest = useCallback(async () => {
    if (selfTestRunningRef.current) return;
    selfTestRunningRef.current = true;
    const types = [...PALETTE];
    const report: SelfTestReport = {
      total: types.length, pass: 0, fail: 0, blocked: 0, skipped: 0,
      running: true, startedAt: new Date().toISOString(), finishedAt: null,
      consoleErrors: 0, results: [],
    };
    const publish = () => {
      window.__KRIYAAVID_SELFTEST__ = { ...report, results: [...report.results] };
      setSelfTestReport({ ...report, results: [...report.results] });
    };
    publish();
    const snapshot = projectRef.current;
    const snapshotView = viewRef.current;
    const snapshotSerial = serialLinesRef.current;
    const snapshotPressed = pressedRef.current;
    const wasSound = soundOn;
    setSoundOn(false);
    let consoleErrors = 0;
    const origConsoleError = console.error;
    console.error = (...args: unknown[]) => { consoleErrors += 1; origConsoleError(...args); };
    const onWindowError = () => { consoleErrors += 1; };
    window.addEventListener("error", onWindowError);
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const waitFor = async (fn: () => boolean, timeout = 2500): Promise<boolean> => {
      const start = performance.now();
      while (performance.now() - start < timeout) {
        if (fn()) return true;
        await sleep(15);
      }
      return fn();
    };
    const place = (proj: Project) => {
      projectRef.current = proj;
      setProject(proj);
      setSelectedId(null);
      setSelectedWireId(null);
      setPendingPin(null);
    };
    const serialText = () => serialLinesRef.current.join("\n");
    try {
      for (const type of types) {
        const name = COMP_META[type].name;
        const steps: string[] = [];
        const errorsBefore = consoleErrors;
        let status: SelfTestStatus = "pass";
        let reason = "unwired block, wired live run, disconnect STALE, edit STALE, reconnect no-resume, re-run fresh";
        const fail = (why: string) => { if (status === "pass") { status = "fail"; reason = why; } };
        try {
          stop();
          // 1) Place unwired -> Run must hard-block (boards/breadboard
          //    truthfully run alone: a board with firmware is a circuit).
          const unwired = buildUnwiredProject(type);
          place(unwired.project);
          await sleep(30);
          void run();
          const boardLike = BOARD_TYPES.has(type) || type === "breadboard";
          if (boardLike) {
            const okRun = await waitFor(() => runningStateRef.current && serialText().includes("SELFTEST READY"));
            steps.push(okRun ? "unwired: board/breadboard runs truthfully alone" : "unwired: board did not run");
            if (!okRun) fail("board/breadboard alone did not run its sketch");
            stop();
          } else {
            const blocked = await waitFor(() =>
              !runningStateRef.current && serialText().includes("Pre-flight blocked"));
            const named = serialText().includes(name) || validateProject(unwired.project)
              .some((c) => !c.ok && c.severity !== "advice" && c.compId === unwired.dutId);
            steps.push(blocked ? "unwired Run hard-blocked, outputs OFF, no fake readings" : "unwired Run NOT blocked");
            if (!blocked) fail("unwired part simulated instead of hard-blocking");
            if (!named) fail("unwired block did not name the part/pin");
          }
          // 2) Wire generically by pin roles -> live Run safe-default.
          const wired = buildWiredProject(type);
          if (wired.blockedReason) {
            status = "blocked";
            reason = wired.blockedReason;
            steps.push(`blocked: ${wired.blockedReason}`);
          } else {
            place(wired.project);
            await sleep(30);
            void run();
            const live = await waitFor(() =>
              runningStateRef.current && serialText().includes("SELFTEST READY"));
            steps.push(live ? "wired live Run, Serial from real netlist" : "wired Run did not go live");
            if (!live) {
              fail(serialText().includes("Pre-flight blocked")
                ? `wired circuit blocked: ${serialText().split("\n").filter((l) => l.includes("⚠") || l.includes("⛔")).slice(0, 2).join(" ")}`
                : "wired Run never printed SELFTEST READY");
            } else if (wired.disconnectWireId) {
              // 3) Disconnect mid-run -> stop + STALE + named warning.
              const cut: Project = {
                ...wired.project,
                wires: wired.project.wires.filter((w) => w.id !== wired.disconnectWireId),
              };
              place(cut);
              const stale = await waitFor(() =>
                !runningStateRef.current && serialStaleRef.current &&
                /STALE|WARNING|DISCONNECTED/.test(serialText()));
              steps.push(stale ? "disconnect mid-run: stopped, STALE, UNKNOWN" : "disconnect did not stop/STALE");
              if (!stale) fail("disconnect mid-run did not stop + mark Serial STALE");
              // 4) Edit after run -> still STALE, never resumes.
              place({ ...cut, code: `${cut.code}// edited after run\n` });
              await sleep(90);
              const editStale = !runningStateRef.current && serialStaleRef.current;
              steps.push(editStale ? "edit-after-run stays STALE" : "edit-after-run resumed");
              if (!editStale) fail("code edit after run did not stay STALE/stopped");
              // 5) Reconnect alone -> still stopped + STALE.
              place(wired.project);
              await sleep(90);
              const noResume = !runningStateRef.current && serialStaleRef.current;
              steps.push(noResume ? "reconnect alone never resumes" : "reconnect auto-resumed");
              if (!noResume) fail("reconnecting the wire resumed simulation without Run");
              // 6) Explicit re-Run -> fresh generation, live again.
              void run();
              const fresh = await waitFor(() =>
                runningStateRef.current && !serialStaleRef.current &&
                serialText().includes("SELFTEST READY"));
              steps.push(fresh ? "re-Run fresh generation live" : "re-Run did not go live");
              if (!fresh) fail("explicit re-Run after reconnect did not go live fresh");
              stop();
            }
          }
        } catch (e) {
          status = "fail";
          reason = e instanceof Error ? e.message : String(e);
        }
        if (consoleErrors > errorsBefore && status === "pass") {
          status = "fail";
          reason = `console error during test (${consoleErrors - errorsBefore})`;
        }
        report[status] += 1;
        report.consoleErrors = consoleErrors;
        report.results.push({ type, name, status, reason, steps });
        publish();
        await sleep(5);
      }
    } finally {
      console.error = origConsoleError;
      window.removeEventListener("error", onWindowError);
      stop();
      place(snapshot);
      setView(snapshotView);
      setSerial(snapshotSerial);
      setPressed(snapshotPressed);
      setSoundOn(wasSound);
      report.running = false;
      report.finishedAt = new Date().toISOString();
      report.consoleErrors = consoleErrors;
      publish();
      selfTestRunningRef.current = false;
      setStatus(`Self-test done: ${report.pass} pass, ${report.fail} fail, ${report.blocked} blocked of ${report.total} (0 skipped).`);
    }
  }, [run, stop, soundOn]);

  useEffect(() => {
    // Security (boss 2026-12-21): a URL parameter alone never runs
    // a lab or touches the bench — self-test needs teacher mode,
    // entered through the deliberate Settings gate.
    if (selfTestMode && teacherMode) {
      const t = setTimeout(() => { void runSelfTest(); }, 600);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selfTestMode, teacherMode]);

  const resetSim = useCallback(() => {
    serialQueueRef.current = [];
    stop("Reset: simulation stopped, outputs OFF, servo angles reset, Serial cleared. Code and wiring kept.");
    setSerialStale(false);
    setCompileMsg("");
    setNoCodeOffer(false);
    setSerial(["Serial Monitor ready. Press ▶ Run."]);
    setOledLines([]);
    setServoAngles({});
    setPressed(new Set());
  }, [stop]);

  // ---- bench coordinate helpers ----
  /** Client px -> SVG viewBox coords (exact under any aspect ratio). */
  const clientToSvg = useCallback((clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const ctm = svg.getScreenCTM();
    if (!ctm) return [0, 0];
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [p.x, p.y];
  }, []);

  const toBench = useCallback((clientX: number, clientY: number): [number, number] => {
    const [sx, sy] = clientToSvg(clientX, clientY);
    return [(sx - view.x) / view.k, (sy - view.y) / view.k];
  }, [clientToSvg, view]);

  const lastAddRef = useRef<{ type: string; at: number }>({ type: "", at: 0 });
  const addComponent = useCallback((type: CompType, at?: [number, number], variant?: string) => {
    const nowAdd = Date.now();
    if (!at && lastAddRef.current.type === type && nowAdd - lastAddRef.current.at < 500) return;
    lastAddRef.current = { type, at: nowAdd };
    const proj = projectRef.current;
    // Separate freely: a tapped tile spawns in its zone's free space;
    // a dropped tile slides to the nearest free space. It never lands
    // on top of another part.
    let spot: [number, number] = at ?? freeSpotForNewPart(proj, type);
    if (at) {
      const dm = COMP_META[type];
      const visL = (-5.4 - viewRef.current.x) / viewRef.current.k + dm.w / 2;
      const visR = (5.4 - viewRef.current.x) / viewRef.current.k - dm.w / 2;
      const visT = (-vbHRef.current / 2 - viewRef.current.y) / viewRef.current.k + dm.d / 2;
      const visB = (vbHRef.current / 2 - viewRef.current.y) / viewRef.current.k - dm.d / 2;
      spot = [Math.max(visL, Math.min(visR, spot[0])), Math.max(visT, Math.min(visB, spot[1]))];
    }
    // Breadboard seating: a part dropped on the breadboard snaps onto
    // its hole grid (columns every 0.364, pin rows) like a real
    // through-hole/DIP part pushed into the board. Overlap is allowed.
    let seated = false;
    if (at && type !== "breadboard" && !BOARD_TYPES.has(type)) {
      const bb = proj.components.find((c) => c.type === "breadboard");
      if (bb) {
        const m = COMP_META.breadboard;
        if (Math.abs(spot[0] - bb.x) <= m.w / 2 && Math.abs(spot[1] - bb.z) <= m.d / 2) {
          const col = Math.round((spot[0] - bb.x + 2.55) / (5.1 / 14));
          const rows = [-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6, 0.75];
          const rowZ = rows.reduce((best, r) => (Math.abs(r - (spot[1] - bb.z)) < Math.abs(best - (spot[1] - bb.z)) ? r : best), rows[0] ?? 0);
          spot = [bb.x - 2.55 + Math.max(0, Math.min(14, col)) * (5.1 / 14), bb.z + rowZ];
          seated = true;
        }
      }
    }
    const kind = COMP_META[type].kind;
    const props: Comp["props"] =
      COMP_DEFAULTS[type] ? { ...COMP_DEFAULTS[type] }
      : type === "led" ? { color: "red" }
      : type === "resistor" ? { resistance: 220 }
      : type === "potentiometer" ? { value: 512 }
      : ULTRASONIC_TYPES.has(type) ? { distance: 100 }
      : type === "servo" || type === "servo_mg996r" || type === "servo_fs90r" ? { angle: 90 }
      : type === "joystick" ? { value: 512, value2: 512, unit: "%", vmin: 0, vmax: 100 }
      : type === "keypad" ? { value: 565, unit: "key", vmin: 0, vmax: 9 }
      : type === "solar_panel" ? { value: 750, unit: "% sun", vmin: 0, vmax: 100 }
      : kind === "sensor" || kind === "module"
        ? { value: 512, unit: "%", vmin: 0, vmax: 100 }
        : {};
    if (variant) Object.assign(props, applyVariantProps(type, variant));
    // Mentor placement seeds the solution's own settings (10-lane
    // register): a sensor placed with generic 512/%/0-100 instead of
    // its lesson label/unit/range/value broke rest-state truth and
    // thresholds. Copy non-identity props from the first unmatched
    // exact-variant solution part; identity (colour/ohms/volts/
    // variant) is never copied, so wrong-variant teaching stands.
    {
      const mentorId = mentorItemIdForProjectName(proj.name);
      const mentorItem = mentorId ? mentorItemById(mentorId) : undefined;
      if (mentorItem) {
        const sol = buildMentorPlan(mentorItem).solution;
        const probeComp: Comp = { id: "__seed__", type, x: 0, z: 0, props };
        const usedSol = new Set<string>();
        for (const live of proj.components) {
          const match = sol.components.find((sc) => !usedSol.has(sc.id) && partMatchesExact(live, sc));
          if (match) usedSol.add(match.id);
        }
        const seed = sol.components.find((sc) => !usedSol.has(sc.id) && partMatchesExact(probeComp, sc));
        if (seed) {
          for (const key of ["label", "unit", "vmin", "vmax", "value", "value2", "distance", "angle"] as const) {
            const v = seed.props[key];
            if (v !== undefined) (props as Record<string, unknown>)[key] = v;
          }
        }
      }
    }
    if (!seated) {
      const probe: Comp = { id: "__new__", type, x: spot[0], z: spot[1], props };
      spot = nearestFreeSpot(proj, probe, spot, new Set());
    }
    const comp: Comp = { id: uid(type), type, x: spot[0], z: spot[1], props };
    const nextProj = { ...proj, components: [...proj.components, comp] };
    commit(nextProj);
    // If the free spot grew the bench beyond the frame, reframe so the
    // new part is findable; otherwise the student's framing is theirs.
    const onPhone = typeof window !== "undefined" && window.innerWidth < 1024;
    // Own-circuit fit law: a new part never lands cut at the edge
    // (ESP32-S3 left / TTP223 top, boss 11:47). If it falls outside
    // the current frame — or the camera is still on auto-fit — frame
    // the whole circuit again (auto ≤100%).
    const mNew = COMP_META[type];
    const sx = viewRef.current.x + viewRef.current.k * spot[0];
    const sy = viewRef.current.y + viewRef.current.k * spot[1];
    const halfW = (mNew.w / 2 + 0.45) * viewRef.current.k;
    const halfH = (mNew.d / 2 + 0.55) * viewRef.current.k;
    const outside = sx - halfW < -5.4 || sx + halfW > 5.4
      || sy - halfH < -vbHRef.current / 2 || sy + halfH > vbHRef.current / 2;
    if (outside || !viewDirtyRef.current) fitTo(nextProj);
    // Phone: don't pop the part card over the bench on add — the
    // student sees the part land; tapping it opens the card.
    setSelectedId(onPhone ? null : comp.id);
    setSelectedWireId(null);
    setShowSettings(false);
    // Phone: close the Parts sheet so the student SEEs the part land
    // on the bench (no hunting behind a panel).
    if (typeof window !== "undefined" && window.innerWidth < 1024) setShowPalette(false);
    setStatus(`${canonicalTileName(type, variant)} added${seated ? " and seated on the breadboard grid" : ""}. Use ⚡ Quick connect in its card, or drag pin to pin to wire.`);
  }, [commit, fitTo, setShowPalette]);

  /** Nearest pin to a bench point within snap range — dense board/breadboard
   *  pins overlap on touch screens, so geometry decides, not paint order. */
  const nearestPin = useCallback((bx: number, bz: number, exclude?: WireEnd): WireEnd | null => {
    let best: WireEnd | null = null;
    let bestDist = 0.55;
    for (const c of projectRef.current.components) {
      for (const pin of pinDefs(c.type)) {
        if (exclude && exclude.comp === c.id && exclude.pin === pin) continue;
        const [lx, lz] = pinLocalRotated(c, pin);
        const d = Math.hypot(c.x + lx - bx, c.z + lz - bz);
        if (d < bestDist) {
          bestDist = d;
          best = { comp: c.id, pin };
        }
      }
    }
    return best;
  }, []);

  const logicalWireColour = (pins: string[]): string => {
    if (pins.some((pin) => /^(GND|GND2|-\d+|cathode)$/i.test(pin))) return "#111111";
    if (pins.some((pin) => /^(5V|VCC|VDD|VS|\+\d+|anode)$/i.test(pin))) return "#e63946";
    if (pins.some((pin) => /^(3V3|3\.3V)$/i.test(pin))) return "#f4a261";
    return wireColor;
  };
  const completeWire = useCallback((from: WireEnd, to: WireEnd) => {
    const proj = projectRef.current;
    const exists = proj.wires.some(
      (w) =>
        (w.from.comp === from.comp && w.from.pin === from.pin && w.to.comp === to.comp && w.to.pin === to.pin) ||
        (w.to.comp === from.comp && w.to.pin === from.pin && w.from.comp === to.comp && w.from.pin === to.pin),
    );
    if (exists) { setStatus("Those pins are already wired together."); return; }
    const wire = { id: uid("wire"), from, to, color: logicalWireColour([from.pin, to.pin]) };
    commit({ ...proj, wires: [...proj.wires, wire] });
    setSelectedWireId(wire.id);
    setSelectedId(null);
    setWireColor(WIRE_COLORS[(WIRE_COLORS.indexOf(wireColor) + 1) % WIRE_COLORS.length] ?? "#e63946");
    const fc = proj.components.find((x) => x.id === from.comp);
    const tc = proj.components.find((x) => x.id === to.comp);
    const nextColour = WIRE_COLORS[(WIRE_COLORS.indexOf(wireColor) + 1) % WIRE_COLORS.length] ?? "#e63946";
    setStatus(`Wire connected: ${fc ? compLabel(fc) : ""} ${displayPinName(from.pin)} → ${tc ? compLabel(tc) : ""} ${displayPinName(to.pin)}. Next wire colour: ${WIRE_COLOUR_NAMES[nextColour] ?? nextColour}.`);
  }, [commit, wireColor]);

  /** One-click quick-connect: creates the REAL netlist wire, keeps the
   *  part selected so the next suggestion can be clicked straight away,
   *  and is undoable like every other edit. */
  const quickConnect = useCallback((compId: string, fromPin: string, toComp: string, toPin: string, viaResistor = false) => {
    const proj = projectRef.current;
    const exists = proj.wires.some((w) =>
      (w.from.comp === compId && w.from.pin === fromPin && w.to.comp === toComp && w.to.pin === toPin) ||
      (w.to.comp === compId && w.to.pin === fromPin && w.from.comp === toComp && w.from.pin === toPin));
    if (exists) { setStatus("Those pins are already wired together."); return; }
    const fc0 = proj.components.find((x) => x.id === compId);
    // LED/optocoupler anode: insert a real 220Ω resistor in series in
    // the same undo step — never a direct pin-to-anode wire.
    const resistorSpot = fc0
      ? nearestFreeSpot(proj,
          { id: "__res__", type: "resistor", x: fc0.x - 1.6, z: fc0.z, props: {} },
          [fc0.x - 1.6, fc0.z], new Set())
      : [0, 0] as [number, number];
    const resistor: Comp | null = viaResistor && fc0
      ? { id: uid("resistor"), type: "resistor",
          x: resistorSpot[0], z: resistorSpot[1],
          props: { resistance: 220, variant: "220Ω" } }
      : null;
    const newWires = resistor
      ? [
          { id: uid("wire"), from: { comp: toComp, pin: toPin }, to: { comp: resistor.id, pin: "A" }, color: logicalWireColour([toPin]) },
          { id: uid("wire"), from: { comp: resistor.id, pin: "B" }, to: { comp: compId, pin: fromPin }, color: logicalWireColour([fromPin]) },
        ]
      : [{ id: uid("wire"), from: { comp: compId, pin: fromPin }, to: { comp: toComp, pin: toPin }, color: logicalWireColour([fromPin, toPin]) }];
    const next = {
      ...proj,
      components: resistor ? [...proj.components, resistor] : proj.components,
      wires: [...proj.wires, ...newWires],
    };
    commit(next);
    setSelectedId(compId);
    setSelectedWireId(null);
    setWireColor(WIRE_COLORS[(WIRE_COLORS.indexOf(wireColor) + 1) % WIRE_COLORS.length] ?? "#e63946");
    const fc = proj.components.find((x) => x.id === compId);
    const tc = proj.components.find((x) => x.id === toComp);
    const nextChecks = validateProject(next);
    const remaining = nextChecks.filter((c) => !c.ok && c.severity !== "advice").length;
    const notes = nextChecks.filter((c) => !c.ok && c.severity === "advice").length;
    setStatus(`⚡ Quick-connected: ${fc ? compLabel(fc) : ""} ${displayPinName(fromPin)} → ${resistor ? "220Ω resistor → " : ""}${tc ? compLabel(tc) : ""} ${displayPinName(toPin)}. ${remaining === 0 ? (notes ? `Can run — ${notes} real-life note${notes > 1 ? "s" : ""} in Checks. Press ▶ Run!` : "Checks clean — press ▶ Run!") : `${remaining} wiring problem${remaining > 1 ? "s" : ""} left.`}`);
  }, [commit, wireColor]);

  /** Click a Checks issue: select + centre the part on the bench. */
  const locateCheck = useCallback((check: Check) => {
    const proj = projectRef.current;
    const c = check.compId ? proj.components.find((x) => x.id === check.compId) : undefined;
    if (!c) { setStatus(check.text); return; }
    setSelectedId(c.id);
    setSelectedWireId(null);
    setShowSettings(false);
    viewDirtyRef.current = true;
    setView((v) => {
      const k = Math.max(v.k, 1.05);
      return { k, x: -k * c.x, y: -k * c.z };
    });
    benchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setStatus(`Located ${compLabel(c)}${check.pin ? ` pin ${check.pin}` : ""}: ${check.text}`);
  }, []);

  /** Scroll check: really scrolls Sketch, Serial and Checks on this
   *  device and measures scrollTop/scrollLeft reaching each end, then
   *  restores the student's tab and positions. Honest INFO when a
   *  surface's content fits without scrolling. */
  const runScrollCheck = useCallback(async () => {
    const frame = () => new Promise<void>((r) =>
      requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const startTab = tabRef.current;
    const startShowCode = layoutRef.current.tabs;
    // Snapshot every saved position first: the check's own scrolling
    // fires the scroll handlers, which would otherwise overwrite the
    // student's places with the check's end positions.
    const savedPanel = { ...panelScrollRef.current };
    const savedEditor = { ...editorScrollRef.current };
    const savedSerialTop = serialScrollRef.current;
    const savedSerialFollow = serialFollowRef.current;
    const lines: string[] = [];
    let pass = 0;
    let total = 0;
    const verdict = (ok: boolean, label: string) => {
      total += 1;
      if (ok) pass += 1;
      lines.push(`${ok ? "✓" : "✗"} ${label}`);
    };
    setStatus("🖱 Scroll check running — Sketch, Serial, Checks…");
    // Sketch: bottom (last line) + right (long lines).
    setShowCode(true);
    setTab("code");
    await frame();
    const ed = editorRef.current;
    const sketchPanel = panelRef.current;
    if (ed && sketchPanel) {
      // One downward flow (boss scroll law): the editor is full
      // height in the panel; scrolling down the panel passes every
      // code line and continues to the buttons below — no inner
      // vertical trap. Only long lines scroll sideways.
      verdict(ed.scrollHeight <= ed.clientHeight + 4,
        "Sketch: editor has no inner vertical scroll trap (panel scrolls down through the code)");
      const maxTop = sketchPanel.scrollHeight - sketchPanel.clientHeight;
      sketchPanel.scrollTop = sketchPanel.scrollHeight;
      await frame();
      if (maxTop > 4) verdict(sketchPanel.scrollTop >= maxTop - 2,
        `Sketch vertical: panel scrollTop ${Math.round(sketchPanel.scrollTop)}/${Math.round(maxTop)} — last line and buttons below reachable by scrolling down`);
      else lines.push("ℹ Sketch vertical: whole sketch fits in the panel (add lines to test scrolling)");
      const maxLeft = ed.scrollWidth - ed.clientWidth;
      ed.scrollLeft = ed.scrollWidth;
      await frame();
      if (maxLeft > 4) verdict(ed.scrollLeft >= maxLeft - 2,
        `Sketch horizontal: editor scrollLeft ${Math.round(ed.scrollLeft)}/${Math.round(maxLeft)} — long lines reachable`);
      else lines.push("ℹ Sketch horizontal: no long lines to scroll sideways");
      sketchPanel.scrollTop = 0; ed.scrollLeft = 0;
      await frame();
      verdict(sketchPanel.scrollTop <= 2, "Sketch: back to first line at the panel top");
    } else lines.push("✗ Sketch editor not found");
    // Serial: oldest (top) then newest (bottom).
    setTab("serial");
    await frame();
    const log = serialRef.current;
    const serialPanel = panelRef.current;
    if (log && serialPanel) {
      const maxTop = serialPanel.scrollHeight - serialPanel.clientHeight;
      serialPanel.scrollTop = 0;
      await frame();
      const atTop = serialPanel.scrollTop <= 2;
      serialPanel.scrollTop = serialPanel.scrollHeight;
      await frame();
      if (maxTop > 4) verdict(atTop && serialPanel.scrollTop >= maxTop - 2,
        `Serial: oldest→newest panel scrollTop 0→${Math.round(serialPanel.scrollTop)}/${Math.round(maxTop)}`);
      else lines.push("ℹ Serial: whole log fits on screen (Run a printing sketch to test scrolling)");
      verdict(log.scrollHeight <= log.clientHeight + 4,
        "Serial log has no inner scroll trap (cream monitor, panel scrolls)");
    } else lines.push("✗ Serial log not found");
    // Checks: outer panel to the very end (final lab/device item).
    setTab("checks");
    await frame();
    const panel = panelRef.current;
    if (panel) {
      // Layout can lag a tab switch on phones: settle, then measure.
      for (let i = 0; i < 6 && panel.scrollHeight - panel.clientHeight <= 4; i++) {
        await new Promise((r) => setTimeout(r, 120));
        await frame();
      }
      const maxTop = panel.scrollHeight - panel.clientHeight;
      panel.scrollTop = panel.scrollHeight;
      await frame();
      verdict(maxTop > 4 && panel.scrollTop >= maxTop - 2,
        `Checks: panel scrollTop ${Math.round(panel.scrollTop)}/${Math.round(maxTop)} — final item reachable, tabs stay pinned`);
    } else lines.push("✗ Checks panel not found");
    // Restore the student's exact places (tab, panel, editor, Serial).
    panelScrollRef.current = { ...savedPanel };
    editorScrollRef.current = { ...savedEditor };
    serialScrollRef.current = savedSerialTop;
    serialFollowRef.current = savedSerialFollow;
    setSerialAtBottom(savedSerialFollow);
    setTab(startTab);
    await frame();
    // setTab saved the check's end position into the live map and
    // restore may have read it: pin fresh clones of the unmutated
    // snapshot and apply the starting surface's position explicitly.
    panelScrollRef.current = { ...savedPanel };
    editorScrollRef.current = { ...savedEditor };
    serialScrollRef.current = savedSerialTop;
    serialFollowRef.current = savedSerialFollow;
    const panelEl = panelRef.current;
    if (panelEl) panelEl.scrollTop = savedPanel[startTab] ?? 0;
    if (startTab === "code" && editorRef.current) {
      editorRef.current.scrollLeft = savedEditor.left;
    }
    if (startTab === "serial" && panelEl) {
      panelEl.scrollTop = savedSerialFollow
        ? panelEl.scrollHeight
        : savedSerialTop;
    }
    await frame();
    panelScrollRef.current = { ...savedPanel };
    editorScrollRef.current = { ...savedEditor };
    serialScrollRef.current = savedSerialTop;
    serialFollowRef.current = savedSerialFollow;
    if (!startShowCode) setShowCode(false);
    setScrollCheckLines(lines);
    setStatus(`🖱 Scroll check: ${pass}/${total} measured scrolls reached their end on this device (${window.innerWidth}×${window.innerHeight}). Your tab and scroll positions were restored.`);
  }, [setTab]);

  const copyChecks = useCallback(async () => {
    const proj = projectRef.current;
    const list = validateProject(proj);
    const text = [
      `KRIYAAVID Circuit Lab — Checks for "${proj.name}"`,
      ...list.map((c) => `${c.ok ? "✓" : c.severity === "error" ? "⛔ PROBLEM" : c.severity === "advice" ? "💡 REAL-LIFE NOTE" : "⚠ WARNING"} ${c.text}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Checks copied — paste them anywhere.");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); setStatus("Checks copied — paste them anywhere."); }
      catch { setStatus("Copy was blocked by the browser — the checks are listed on screen."); }
      ta.remove();
    }
  }, []);

  /** Run the 1000-Mistake Lab: every mistake type against the real
   *  solver/validator/interpreter, with live progress. */
  const runMistakes = useCallback(async () => {
    if (mistakeLabProgress) return;
    setMistakeLabReport(null);
    setMistakeLabProgress({ done: 0, total: 1000 });
    setStatus("🧪 Running 1000 mistakes — unwired parts, power, signals, shorts, Serial truth, code, lessons, mutations, quick-connect, variants…");
    try {
      const report = await runMistakeLab((done, total) => setMistakeLabProgress({ done, total }));
      setMistakeLabReport(report);
      setStatus(report.failed === 0
        ? `🧪 1000-Mistake Lab: ${report.passed}/${report.total} passed in ${(report.durationMs / 1000).toFixed(1)}s — every mistake flagged, every reading truthful.`
        : `🧪 1000-Mistake Lab: ${report.passed}/${report.total} passed, ${report.failed} FAILED — see the failure list in Checks.`);
    } catch (e) {
      setStatus(`🧪 1000-Mistake Lab could not finish: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setMistakeLabProgress(null);
    }
  }, [mistakeLabProgress]);

  const copyMistakeReport = useCallback(async () => {
    if (!mistakeLabReport) return;
    const r = mistakeLabReport;
    const text = [
      `KRIYAAVID Circuit Lab — 1000-Mistake Lab report`,
      `${r.passed}/${r.total} passed, ${r.failed} failed, ${(r.durationMs / 1000).toFixed(1)}s`,
      ...r.categories.map((c) => `${c.passed === c.total ? "✓" : "⚠"} ${c.name}: ${c.passed}/${c.total}`),
      ...r.failures.map((f) => `✗ [${f.category}] ${f.name} — ${f.detail}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("1000-Mistake Lab report copied — paste it anywhere.");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); setStatus("1000-Mistake Lab report copied — paste it anywhere."); }
      catch { setStatus("Copy was blocked by the browser — the report is listed on screen."); }
      ta.remove();
    }
  }, [mistakeLabReport]);

  /** 318-item catalogue recheck × 3 passes (lanes 31–40). */
  const runRecheck = useCallback(async () => {
    if (recheckProgress) return;
    const token = { cancelled: false };
    recheckTokenRef.current = token;
    setRecheckReport(null);
    setRecheckProgress({ done: 0, total: 318 });
    setStatus("🔁 Rechecking all 318 items × 3 passes — run, disconnect/wrong-pin/code-edit/save-reload, visibility…");
    try {
      const report = await runRecheck318((done, total) => setRecheckProgress({ done, total }), token);
      setRecheckReport(report);
      setStatus(report.cancelled
        ? `🔁 318 recheck CANCELLED-PARTIAL: ${report.runItems}/318 items run — partial counts, not a pass. Denominator stays 318; run again to complete.`
        : report.failures.length === 0
        ? `🔁 318 recheck: Pass 1 ${report.pass1.passed}/318 run · Pass 2 disconnect ${report.pass2.disconnectPassed}/954 · wrong-pin ${report.pass2.wrongPinPassed}/318 · code-edit ${report.pass2.codeEditPassed}/318 · save/reload ${report.pass2.saveReloadPassed}/318 · Pass 3 ${report.pass3.passed}/${report.pass3.run} — all clean.`
        : `🔁 318 recheck: ${report.failures.length} failure(s) named in Checks — nothing hidden.`);
    } catch (e) {
      setStatus(`🔁 318 recheck could not finish: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRecheckProgress(null);
    }
  }, [recheckProgress]);

  /** 1000 NEW system-bug hunt NB-0001…NB-1000 (lanes 41–50). */
  const runNewBugs = useCallback(async () => {
    if (newBugProgress) return;
    setNewBugReport(null);
    setNewBugProgress({ done: 0, total: 1000 });
    setStatus("🐛 Hunting 1000 NEW system bugs (NB-0001…NB-1000) — wiring, power, code, layout, touch, save, 3D, 360°, projects/Pi, a11y…");
    try {
      const report = await runNewBugHunt((done, total) => setNewBugProgress({ done, total }));
      setNewBugReport(report);
      setStatus(report.failed === 0
        ? `🐛 1000 NEW bugs hunt: ${report.passed}/${report.total} passed in ${(report.durationMs / 1000).toFixed(1)}s — no lying, corrupting or silent-pass path found.`
        : `🐛 1000 NEW bugs hunt: ${report.passed}/${report.total} passed, ${report.failed} FAILED — named NB ids in Checks.`);
    } catch (e) {
      setStatus(`🐛 1000 NEW bugs hunt could not finish: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setNewBugProgress(null);
    }
  }, [newBugProgress]);

  /** 2000-Bug Lab B2K-0001…B2K-2000: Pass A to (forward), Pass B fro
   *  (reverse undo/restore). Device-owed counted separately. */
  const runBug2000 = useCallback(async () => {
    if (bug2000Progress) return;
    const token: Bug2000CancelToken = { cancelled: false };
    bug2000TokenRef.current = token;
    setBug2000Report(null);
    setBug2000Progress({ pass: "A", done: 0, total: 2000 });
    setStatus("🐛 2000-Bug Lab: Pass A (to) B2K-0001→2000 across 50 lanes, then Pass B (fro) reverse undo/restore…");
    try {
      let lastProgressAt = 0;
      const report = await runBugLab2000((pass, done, total) => {
        // Throttle progress re-renders: the bench SVG is heavy and
        // 200 full re-renders would jank the run itself.
        const now = Date.now();
        if (done === total || now - lastProgressAt >= 200) {
          lastProgressAt = now;
          setBug2000Progress({ pass, done, total });
        }
      }, token);
      setBug2000Report(report);
      setStatus(report.cancelled
        ? `🐛 2000-Bug Lab cancelled honestly: Pass A ${report.passA.passed}/${report.passA.run} run, Pass B ${report.passB.passed}/${report.passB.run} run — partial counts, not a pass.`
        : report.failures.length === 0
          ? `🐛 2000-Bug Lab: Pass A ${report.passA.passed}/${report.passA.run} + Pass B ${report.passB.passed}/${report.passB.run} headless clean · ${report.deviceOwed} DEVICE-OWED (real phone) · ${(report.durationMs / 1000).toFixed(1)}s.`
          : `🐛 2000-Bug Lab: ${report.failures.length} failure(s) named by B2K id in Checks — nothing hidden.`);
    } catch (e) {
      setStatus(`🐛 2000-Bug Lab could not finish: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      bug2000TokenRef.current = null;
      setBug2000Progress(null);
    }
  }, [bug2000Progress]);

  const copyBug2000Report = useCallback(async () => {
    if (!bug2000Report) return;
    const r = bug2000Report;
    const text = [
      "KRIYAAVID Circuit Lab — 2000-Bug Lab report (B2K-0001…B2K-2000)",
      `Pass A (to): ${r.passA.passed}/${r.passA.run} headless passed, ${r.passA.failed} failed`,
      `Pass B (fro): ${r.passB.passed}/${r.passB.run} headless passed, ${r.passB.failed} failed`,
      `DEVICE-OWED: ${r.deviceOwed} (${r.deviceOwedIds.join(", ")})`,
      r.cancelled ? "CANCELLED — partial counts" : "Completed both passes",
      `Bugs FOUND by hunt: ${BUG2000_HUNT_LEDGER.length} · FIXED: ${BUG2000_HUNT_LEDGER.length} · STILL FAILING: ${r.failures.length}${r.failures.length ? ` (${r.failures.map((f) => f.id).join(", ")})` : ""}`,
      ...BUG2000_HUNT_LEDGER.map((h) => `FOUND+FIXED ${h.ids}: ${h.bug} → ${h.fix}`),
      ...r.lanes.map((l) => `Lane ${String(l.lane).padStart(2, "0")} ${l.name}: A ${l.passA}/40 · B ${l.passB}/40 · owed ${l.deviceOwed}`),
      ...r.failures.map((f) => `✗ ${f.id} [lane ${f.lane} ${f.laneName}] ${f.name} — ${f.detail}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setStatus("2000-Bug Lab report copied — paste it anywhere.");
    } catch {
      setStatus("Copy was blocked by the browser — the report is listed on screen.");
    }
  }, [bug2000Report]);

  /** Double-click/drag places directly; the popover Add button forces
   *  one explicit placement. Rapid tile clicks still add only once. */
  const addFromTile = useCallback((type: CompType, variant?: string, force = false) => {
    const now = Date.now();
    const last = lastTileAddRef.current;
    if (!force && last && last.type === type && now - last.at < 350) return;
    lastTileAddRef.current = { type, at: now };
    addComponent(type, undefined, variant);
  }, [addComponent]);

  /** Tap-tap wiring (keyboard Enter/Space on a pin, and tap fallback). */
  const onPinClick = useCallback((end: WireEnd) => {
    const pending = pendingRef.current;
    if (!pending) {
      setPendingPin(end);
      const c = projectRef.current.components.find((x) => x.id === end.comp);
      setStatus(`Wire start: ${c ? compLabel(c) : ""} pin ${end.pin}. Now tap the pin it should connect to.`);
      return;
    }
    setPendingPin(null);
    setWireHover(null);
    if (pending.comp === end.comp && pending.pin === end.pin) {
      setStatus("Wire cancelled.");
      return;
    }
    completeWire(pending, end);
  }, [completeWire]);

  /** Press on a pin: drag to another pin and release to wire; a plain tap
   *  arms tap-tap mode instead. Snaps to the nearest pin on both ends. */
  const onPinPointerDown = useCallback((end: WireEnd, e: React.PointerEvent) => {
    e.stopPropagation();
    if (pinchRef.current) return;
    const [bx, bz] = toBench(e.clientX, e.clientY);
    const snapped = nearestPin(bx, bz) ?? end;
    const pending = pendingRef.current;
    if (pending && (pending.comp !== snapped.comp || pending.pin !== snapped.pin)) {
      // Second tap of tap-tap wiring.
      setPendingPin(null);
      setWireHover(null);
      completeWire(pending, snapped);
      return;
    }
    // Breadboard holes cover most of the board (retest 2026-12-21:
    // "hole-drag creates wire instead of move"): dragging from a
    // hole MOVES the breadboard (with seated parts); a plain tap
    // on a hole still starts tap-tap wiring on release.
    const snappedComp = projectRef.current.components.find((x) => x.id === snapped.comp);
    if (snappedComp?.type === "breadboard" && !pending) {
      dragRef.current = {
        kind: "comp", id: snappedComp.id,
        dx: bx - snappedComp.x, dz: bz - snappedComp.z,
        start: projectRef.current, moved: false,
        sx: e.clientX, sy: e.clientY,
        groupIds: [snappedComp.id,
          ...seatedOnBreadboard(projectRef.current, snappedComp).map((x) => x.id)],
        startX: snappedComp.x, startZ: snappedComp.z,
        tapPin: snapped,
      };
      setSelectedId(snappedComp.id);
      setSelectedWireId(null);
      return;
    }
    setPendingPin(snapped);
    setPointer([bx, bz]);
    setWireHover(null);
    dragRef.current = {
      kind: "wire",
      from: snapped,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
      wasPending: pending !== null,
    };
    const c = projectRef.current.components.find((x) => x.id === snapped.comp);
    setStatus(`Wiring from ${c ? compLabel(c) : ""} pin ${displayPinName(snapped.pin)} — drag to the destination pin and release, or tap it.`);
  }, [completeWire, nearestPin, toBench]);

  /** Pointer released anywhere: finish a wire drag / component drag cleanly,
   *  even if the finger/mouse ends outside the bench. */
  const finishPointer = useCallback((clientX: number, clientY: number) => {
    benchMoveFlushRef.current?.();
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    if (drag.kind === "endpoint") {
      const [bx, bz] = toBench(clientX, clientY);
      const target = nearestPin(bx, bz, drag.other);
      setWireHover(null);
      setPendingPin(null);
      if (!drag.moved || !target) {
        setStatus("Wire end move cancelled — release on a pin to move it, the wire is unchanged.");
        return;
      }
      const proj = projectRef.current;
      const movedProj = moveWireEndpoint(proj, drag.wireId, drag.end, target);
      if (!movedProj) {
        setStatus("Wire end not moved — that pin is already the wire's other end or an identical wire exists.");
        return;
      }
      commit(movedProj);
      setSelectedWireId(drag.wireId);
      const tc = proj.components.find((x) => x.id === target.comp);
      const warn = codeMismatchWarnings(movedProj)[0];
      setStatus(
        `Wire end moved to ${tc ? compLabel(tc) : ""} ${displayPinName(target.pin)} (one Undo restores the old pin).${warn ? ` ⚠ ${warn}` : ""}`,
      );
      return;
    }
    if (drag.kind === "comp" && !drag.moved && drag.tapPin) {
      // Breadboard hole tap = start wiring from that hole.
      setPendingPin(drag.tapPin);
      setStatus(`Wiring from Breadboard pin ${displayPinName(drag.tapPin.pin)} — tap the destination pin. Drag the breadboard itself to move it.`);
    } else if (drag.kind === "comp" && !drag.moved) {
      // Tap a switch part on the bench = toggle it (drag still moves
      // it). A dead-looking switch was the Solar Car P0: the only
      // toggle lived far below the bench.
      const comp = projectRef.current.components.find((x) => x.id === drag.id);
      if (comp && ((AB_SWITCH_TYPES.has(comp.type) && comp.type !== "pushbutton")
        || comp.type === "toggle_switch" || comp.type === "microswitch")) {
        setPressed((prev) => {
          const next = new Set(prev);
          if (next.has(comp.id)) next.delete(comp.id); else next.add(comp.id);
          setStatus(`${compLabel(comp)}: ${next.has(comp.id) ? "ON — circuit closed" : "OFF — circuit open, motor/output stopped"}.`);
          return next;
        });
      }
    } else if (drag.kind === "comp" && drag.moved) {
      lastCompDragMovedAtRef.current = Date.now();
      // Transform-only drag commits here: project was frozen during
      // the move (DOM transforms only), now one state change lands it.
      clearDragTransformsRef.current?.();
      const landed = moveGroup(drag.start, new Set(drag.groupIds), drag.curDx ?? 0, drag.curDz ?? 0);
      projectRef.current = landed;
      // Drop-on-part: only the dropped part slides to free space;
      // every existing part stays exactly where the student put it.
      const { project: settled, slid } = resolveDrop(snapIfEnabled(landed, drag.groupIds), drag.groupIds);
      setProject(settled);
      if (slid) {
        setStatus("Moved here so parts don't hide each other — every part sits separately, freely.");
      }
      setDraggingComp(false);
      dragLabelRef.current = null;
      pastRef.current = [...pastRef.current.slice(-99), drag.start];
      futureRef.current = [];
      setHistTick((n) => n + 1);
    } else if (drag.kind === "wire") {
      const [bx, bz] = toBench(clientX, clientY);
      const target = nearestPin(bx, bz, drag.from);
      setWireHover(null);
      if (drag.moved && target) {
        setPendingPin(null);
        completeWire(drag.from, target);
      } else if (!drag.moved) {
        if (drag.wasPending) {
          // Tapping the armed start pin again cancels tap-tap wiring.
          setPendingPin(null);
          setStatus("Wire cancelled.");
        }
        // Plain first tap: stay armed for tap-tap.
      } else {
        setPendingPin(null);
        setStatus("Wire cancelled — release on a pin to connect, or tap a pin then tap its partner.");
      }
    }
  }, [completeWire, nearestPin, toBench, commit]);
  const finishPointerRef = useRef(finishPointer);
  finishPointerRef.current = finishPointer;
  useEffect(() => {
    const up = (e: PointerEvent) => finishPointerRef.current(e.clientX, e.clientY);
    const cancel = () => {
      // Touch interrupted (call, gesture): cancel-with-restore, never
      // leave a part moved with no undo step.
      const drag = dragRef.current;
      if (drag?.kind === "wire" || drag?.kind === "endpoint") setPendingPin(null);
      if (drag?.kind === "comp" && drag.moved) { clearDragTransformsRef.current?.(); setProject(drag.start); }
      dragRef.current = null;
      setDraggingComp(false);
      dragLabelRef.current = null;
      setWireHover(null);
      // Toggled buttons/switches stay as the student left them; an
      // interrupted touch elsewhere never releases them.
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    // P0 cancel-drag: losing the window mid-drag (call, app switch,
    // tab hidden) restores exactly like Esc — never a split bench.
    window.addEventListener("blur", cancel);
    const onVis = () => { if (document.hidden) cancel(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Palette drag by the tile's drag handle (touch/pen/mouse): a ghost
  // follows the finger and the part lands at the drop point. Whole-tile
  // HTML5 drag-and-drop also works on desktop (onDrop on the bench).
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = tileDragRef.current;
      if (!d) return;
      if (!d.dragging && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 10) d.dragging = true;
      if (d.dragging) setDragGhost({ type: d.type, x: e.clientX, y: e.clientY });
    };
    const up = (e: PointerEvent) => {
      const d = tileDragRef.current;
      tileDragRef.current = null;
      setDragGhost(null);
      if (!d || !d.dragging) return;
      const rect = benchSectionRef.current?.getBoundingClientRect();
      if (rect && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        addComponent(d.type, bench3d ? undefined : toBench(e.clientX, e.clientY), d.variant);
      } else {
        setStatus("Drag cancelled — drop the part on the bench to place it, or tap its tile to add it.");
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [addComponent, bench3d, toBench]);

  /** Spread out: separate every part, keep the student's rough layout. */
  const spreadOut = useCallback(() => {
    const next = spreadProject(projectRef.current);
    commit(next);
    fitTo(next);
    setStatus(overlapPairs(next).length === 0
      ? "Spread out — every part sits separately, freely. Wiring is unchanged. Undo brings the old layout back."
      : "Spread out as far as the bench allows — drag any part to free space.");
  }, [commit, fitTo]);
  /** Tidy: zone shelves — board left, sensors top, actuators separated. */
  const tidyBench = useCallback(() => {
    const next = tidyProject(projectRef.current);
    commit(next);
    fitTo(next);
    setStatus("Tidied into zones — board left, sensors on top, motors separated. Wiring is unchanged. Undo brings the old layout back.");
  }, [commit, fitTo]);

  const deleteSelected = useCallback(() => {
    const proj = projectRef.current;
    if (selectedWireId) {
      commit({ ...proj, wires: proj.wires.filter((w) => w.id !== selectedWireId) });
      setSelectedWireId(null);
      setStatus("Wire deleted.");
    } else if (selectedId) {
      commit({
        ...proj,
        components: proj.components.filter((c) => c.id !== selectedId),
        wires: proj.wires.filter((w) => w.from.comp !== selectedId && w.to.comp !== selectedId),
      });
      setSelectedId(null);
      setStatus("Component and its wires deleted.");
    }
  }, [commit, selectedId, selectedWireId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "SELECT");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (typing) return;
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if (!typing && (e.key === "Delete" || e.key === "Backspace")) {
        if (selectedId || selectedWireId) { e.preventDefault(); deleteSelected(); }
      } else if (!typing && !e.ctrlKey && !e.metaKey && (e.key === "t" || e.key === "T")) {
        e.preventDefault();
        spreadOut();
      } else if (!typing && (e.key === "f" || e.key === "F")) {
        e.preventDefault();
        fitTo(projectRef.current);
        setStatus("Fitting the whole circuit in the bench…");
      } else if (!typing && !e.ctrlKey && !e.metaKey && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        setShowPalette((v) => !v);
      } else if (!typing && !e.ctrlKey && !e.metaKey && (e.key === "c" || e.key === "C")) {
        e.preventDefault();
        setShowCode((v) => !v);
      } else if (e.key === "Escape") {
        // Live-tab error 2026-12-24: Escape closed Mentor and reset
        // the lesson to Step 1 (prediction lost). Escape now closes
        // ONE top layer only and NEVER closes Mentor — step,
        // prediction and progress always survive.
        if (variantPicker) { setVariantPicker(null); lastTileClickRef.current = null; return; }
        if (showProjects || showLessons || showAppSettings) return; // their own Escape closes them
        const drag = dragRef.current;
        if (drag?.kind === "comp" && drag.moved) {
          // Restore parts + letters + wires exactly; leaving the
          // drag transforms behind stranded letters off their part.
          clearDragTransformsRef.current?.();
          setProject(drag.start);
          setStatus("Drag cancelled — part restored to its exact origin.");
        }
        dragRef.current = null;
        setDraggingComp(false);
        dragLabelRef.current = null;
        setPendingPin(null);
        setWireHover(null);
        setSelectedId(null);
        setSelectedWireId(null);
        setShowSettings(false);
        // Esc closes ONE layer: Inspector, else the Sketch·Serial·
        // Checks dock (restoring the exact scroll), else the
        // palette. Mentor is never closed by Escape.
        if (inspectTypeRef.current) { setInspectType(null); if (layoutRef.current.slot === "inspector") applyLayout("closeSlot"); }
        else if (layoutRef.current.tabs) closeDock();
        else if (layoutRef.current.palette) applyLayout("closePalette");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, deleteSelected, selectedId, selectedWireId, fitTo, spreadOut, applyLayout, setInspectType, variantPicker, showProjects, showLessons, showAppSettings, closeDock]);

  const isDesktopWidth = () =>
    typeof window !== "undefined"
    && window.matchMedia("(min-width: 1024px)").matches;
  /** Explicit Mentor tap: open in-flow (phone: below the bench, page
   *  scrolls to it; nothing is covered). Remembers the bench scroll
   *  position so closing returns the exact bench view. */
  const openMentor = () => {
    if (!isDesktopWidth()) mentorReturnScrollRef.current = window.scrollY;
    setShowCode(false);
    setShowMentor(true);
    if (!isDesktopWidth()) {
      window.setTimeout(() => {
        (() => { const r = mentorWrapRef.current?.getBoundingClientRect();
        if (r && (r.bottom < 80 || r.top > window.innerHeight - 80))
          mentorWrapRef.current?.scrollIntoView({ block: "start", behavior: "smooth" }); })();
      }, 60);
    }
  };
  const closeMentor = () => {
    setShowMentor(false);
    setMentorSession((ms) => ({ ...ms, mode: settingsRef.current.mentorMode, fresh: false }));
    const y = mentorReturnScrollRef.current;
    if (!isDesktopWidth() && y !== null) {
      window.setTimeout(() => window.scrollTo(0, y), 60);
    }
    mentorReturnScrollRef.current = null;
  };
  /** Loading a lesson/project is not a Mentor tap: Mentor stays a
   *  compact pill, Serial closed UNKNOWN, palette collapses below
   *  1280px — the bench is dominant from the first frame. Explicit
   *  Mentor start (startMentorItem) opens Mentor as the one slot. */
  const openMentorOnDesktopOnly = () => {
    setLayout((s) => layoutOnLoad(s, viewportWRef.current, false));
  };

  /** Catalogue loads only: separate neatly + fit, per teacher settings.
   *  A student's own restored/saved bench is never moved by these. */
  const catalogueTidy = (raw: Project): Project =>
    settingsRef.current.autoSeparate ? autoTidyOnLoad(raw) : raw;
  const maybeFit = (proj: Project) => {
    if (settingsRef.current.benchFit) fitTo(proj);
  };
  const loadExample = (name: string) => {
    const ex = EXAMPLES.find((e) => e.name === name);
    if (!ex) return;
    snapshotBeforeLoad();
    stop();
    const built = catalogueTidy(migrateProjectPins(ex.build()));
    commit(built);
    maybeFit(built);
    pendingFirstRunRef.current = true;
    setExampleName(name);
    setMentorItemId(`example-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);
    setMentorSession((ms) => ({ ...ms, mode: settingsRef.current.mentorMode, fresh: false }));
    setMentorSnapshot(null); setMentorGhost(null);
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setSerial([`Example "${name}" loaded — circuit wired, ready code loaded. Press ▶ Run.`]);
    setOledLines([]); setServoAngles({});
    setStatus(`${name} loaded with matching wiring + ready code. Press ▶ Run — ready code is in Blocks + Code if you want to change it.`);
  };

  const loadLesson = (rawBuilt: Project, no: number, autoRun = false) => {
    snapshotBeforeLoad();
    stop();
    const built = catalogueTidy(rawBuilt);
    commit(built);
    projectRef.current = built;
    maybeFit(built);
    pendingFirstRunRef.current = true;
    setShowLessons(false);
    setShowProjects(false);
    setMentorItemId(`lesson-${no}`);
    setMentorSession((ms) => ({ ...ms, mode: settingsRef.current.mentorMode, fresh: false }));
    openMentorOnDesktopOnly();
    setMentorSnapshot(null); setMentorGhost(null);
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setSerial([`Lesson #${no} loaded on the bench — circuit wired, ready code loaded. Press ▶ Run, then move the sliders/buttons.`]);
    setOledLines([]); setServoAngles({});
    setStatus(`Lesson #${no} loaded and wired, ready code loaded. Press ▶ Run to see it work — Blocks + Code is editable if you want.`);
    if (autoRun) void run();
  };

  const loadProject30 = (proj30: Project30, autoRun = false) => {
    snapshotBeforeLoad();
    stop();
    const built = catalogueTidy(proj30.build());
    commit(built);
    projectRef.current = built;
    maybeFit(built);
    pendingFirstRunRef.current = true;
    setShowProjects(false);
    setMentorItemId(mentorIdForProject30(proj30));
    setMentorSession((ms) => ({ ...ms, mode: settingsRef.current.mentorMode, fresh: false }));
    openMentorOnDesktopOnly();
    setMentorSnapshot(null); setMentorGhost(null);
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setSerial([NOCODE250.includes(proj30 as never)
      ? `No-Code Project "${proj30.title}" (${proj30.band}) loaded — pre-wired, NO microcontroller, NO code. Press ▶ Run to power it, then use the switch/button/slider under the bench.`
      : `Project "${proj30.title}" (${proj30.band}) loaded — circuit pre-wired, ready code loaded. Press ▶ Run, then move the sliders/buttons.`]);
    setOledLines([]); setServoAngles({});
    setStatus(teacherMode
      ? `Project loaded: ${proj30.title} (${proj30.band}). Press ▶ Run. Optional challenge (only if you want): ${proj30.challenge}`
      : NOCODE250.includes(proj30 as never)
        ? `No-Code Project loaded: ${proj30.title} (${proj30.band}) — no microcontroller, no code. Press ▶ Run, then flip the switch / hold the button / move the slider.`
        : `Project loaded: ${proj30.title} (${proj30.band}) — ready code loaded. Press ▶ Run to see it work — build, wire, observe; Blocks + Code editable if you want.`);
    if (autoRun) void run();
  };

  /** Mentor: start an item from scratch/guided/challenge.
   *  READY-CODE LAW (boss 2026-12-21): the project's ready code is
   *  loaded by default in EVERY mode — Scratch students place+wire
   *  everything themselves, Guided starts with board+breadboard
   *  placed, Challenge hides step bodies until hints — but nobody
   *  is given coding/typing steps for an existing project. Work is
   *  never wiped by switching modes — only by this explicit
   *  restart/pick. */
  const startMentorItem = (itemId: string, mode: MentorMode) => {
    const found = mentorItemById(itemId);
    if (!found) return;
    const item = { plan: buildMentorPlan(found) };
    stop();
    const sol = catalogueTidy(item.plan.solution);
    const keep = sol.components.filter(
      (c) => BOARD_TYPES.has(c.type) || c.type === "breadboard");
    const starter: Project = {
      name: item.plan.item.title,
      components: keep.map((c) => ({ ...c, props: { ...c.props } })),
      wires: [],
      // Ready code by default, every mode — never starter code to type.
      code: sol.code,
      explanation: sol.explanation,
    };
    commit(starter);
    projectRef.current = starter;
    fitTo(sol);
    setMentorItemId(itemId);
    setMentorSession((ms) => ({ n: ms.n + 1, mode, fresh: true }));
    setMentorSnapshot(null);
    setMentorGhost(null);
    openMentor();
    setShowLessons(false);
    setShowProjects(false);
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setSerial([`Mentor ready: ${item.plan.item.kindLabel} “${item.plan.item.title}” (${mode} mode) — ready code loaded, board and breadboard placed for you, everything else is yours to build and wire step by step.`]);
    setOledLines([]); setServoAngles({});
    setStatus(`🧭 Mentor: ${item.plan.item.title} — ready code loaded, ${item.plan.steps.length} steps: understand, parts, build, wire, Run, observe. Coding is optional, never required. Step 1 is in the mentor panel.`);
  };

  /** Ready-code law escape hatch: a catalogue bench whose code was
   *  edited before this law (or by a teacher) restores its ready
   *  code in one tap — students are never trapped fixing code. */
  const restoreReadyCode = () => {
    const id = mentorItemIdForProjectName(projectRef.current.name);
    const item = id ? mentorItemById(id) : undefined;
    if (!item) return;
    stop();
    const next = { ...projectRef.current, code: buildMentorPlan(item).solution.code };
    commit(next);
    projectRef.current = next;
    setNoCodeOffer(false);
    setCompileMsg("");
    setSerial([`✓ Ready code restored for “${item.title}” — Blocks + Code is editable if you want. Build, wire, then press ▶ Run.`]);
    setStatus("✓ Ready code restored. Build, wire, press ▶ Run and observe.");
  };

  const mentorLoadSolution = (item: MentorItem) => {
    stop();
    setMentorSnapshot(projectRef.current);
    const sol = catalogueTidy(item.build());
    commit(sol);
    projectRef.current = sol;
    maybeFit(sol);
    setMentorGhost(null);
    setSerial([`Finished build shown for “${item.title}” (assisted). Press ▶ Run to see it work, or Undo in the mentor to get your own build back.`]);
    setStatus(`Finished build loaded (assisted) — Run it, study the wiring, then Undo to continue your own build.`);
  };

  const mentorUndoSolution = () => {
    if (!mentorSnapshot) return;
    stop();
    commit(mentorSnapshot);
    projectRef.current = mentorSnapshot;
    fitTo(mentorSnapshot);
    setMentorSnapshot(null);
    setStatus("Your own build is back. Mentor verdicts re-check it live.");
  };

  /** Show-me-where: select the matching live part, draw a dashed ghost
   *  wire for wire steps, name exact part + pin in the status line. */
  const mentorHighlight = (step: MentorStep, plan: ReturnType<typeof buildMentorPlan>) => {
    const benchRect = benchSectionRef.current?.getBoundingClientRect();
    if (benchRect && (benchRect.bottom < 80 || benchRect.top > window.innerHeight - 80)) {
      benchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const live = projectRef.current;
    const solById = new Map(plan.solution.components.map((c) => [c.id, c]));
    const liveOf = (solId?: string) => {
      if (!solId) return undefined;
      const sol = solById.get(solId);
      if (!sol) return undefined;
      const sameType = plan.solution.components.filter((c) => c.type === sol.type);
      const nth = sameType.findIndex((c) => c.id === solId);
      const liveSame = live.components.filter((c) => c.type === sol.type);
      return liveSame[Math.min(nth, liveSame.length - 1)] ?? liveSame[0];
    };
    if (step.wire) {
      const f = liveOf(step.wire.fromComp);
      const t = liveOf(step.wire.toComp);
      const solF = solById.get(step.wire.fromComp);
      const solT = solById.get(step.wire.toComp);
      if (f && t) {
        setMentorGhost({
          from: { comp: f.id, pin: step.wire.fromPin },
          to: { comp: t.id, pin: step.wire.toPin },
          label: `${solF ? exactPartName(solF) : ""} ${step.wire.fromPin} → ${solT ? exactPartName(solT) : ""} ${step.wire.toPin}`,
        });
        setSelectedId(f.id);
        setStatus(`📍 Dashed ghost wire: connect ${solF ? exactPartName(solF) : ""} pin ${step.wire.fromPin} to ${solT ? exactPartName(solT) : ""} pin ${step.wire.toPin}. Drag pin to pin to make it real.`);
        return;
      }
      setStatus(`📍 Place ${solF ? exactPartName(solF) : "the exact part"} and ${solT ? exactPartName(solT) : "the other exact part"} first (open Parts), then this wire: ${step.wire.fromPin} → ${step.wire.toPin}.`);
      return;
    }
    setMentorGhost(null);
    // Pre-set every tile of this type (group tile + Common preset)
    // to the exact variant, so one tap places the correct part.
    const presetTiles = (type: CompType, variant?: string) => {
      if (!variant) return;
      setTileVariants((prev) => {
        const next = { ...prev, [`part:${type}`]: variant };
        for (const preset of COMMON_PART_PRESETS) {
          if (preset.type === type) next[`common:${preset.id}`] = variant;
        }
        return next;
      });
    };
    if (step.phase === "parts") {
      // Show-me on "Get these parts": open Parts on the first part
      // still missing, tile already set to its exact variant
      // (boss 2026-12-24: Amber LED was demanded but unpickable).
      const row = diffBench(plan, live).placed.find((p) => p.have < p.need);
      const solPart = row
        ? solById.get(row.solIds[row.have] ?? row.solIds[0] ?? "")
        : undefined;
      if (row && solPart) {
        setShowPalette(true);
        setPaletteSearch(COMP_META[solPart.type].name);
        presetTiles(solPart.type, exactPaletteVariant(solPart));
        setStatus(`📍 Still to collect: ${exactPartName(solPart)} — Parts opened with its tile set to exactly that (${exactPartSpec(solPart)}). Tap the tile, then Add.`);
        return;
      }
      setStatus("📍 All parts are on your bench — tap Next to start placing and wiring.");
      return;
    }
    const target = liveOf(step.solCompId);
    if (target) {
      setSelectedId(target.id);
      setStatus(`📍 ${exactPartName(target)} is selected on the bench — ${step.title}.`);
    } else if (step.compType) {
      setShowPalette(true);
      setPaletteSearch(COMP_META[step.compType].name);
      const solPart = step.solCompId ? solById.get(step.solCompId) : undefined;
      // Pre-set the tile to the exact variant (220 ohm, 5V, red LED…)
      // so one tap places the correct component at the beginning.
      presetTiles(step.compType, solPart ? exactPaletteVariant(solPart) : undefined);
      setStatus(`📍 ${solPart ? exactPartName(solPart) : COMP_META[step.compType].name} is not on your bench yet — Parts palette opened. Tap its tile, set the exact variant${solPart ? ` (${exactPartSpec(solPart)})` : ""}, then place it.`);
    } else if (step.phase === "observe") {
      setShowCode(true);
      setTab("serial");
      setStatus("📍 Serial opened — press ▶ Run and watch the live values here.");
    } else if (step.phase === "troubleshoot" || problems.length > 0) {
      setShowCode(true);
      setTab("checks");
      setStatus(problems.length
        ? `📍 Checks opened — first fix: ${problems[0]?.text ?? "see the list"}.`
        : "📍 Checks opened — no wiring problems. Press ▶ Run and watch Serial.");
    } else if (live.components.length > 0) {
      const first = live.components.find((c) => BOARD_TYPES.has(c.type)) ?? live.components[0];
      if (first) setSelectedId(first.id);
      setStatus(`📍 ${first ? compLabel(first) : "Bench"} selected — ${step.title}. Pick your prediction in Mentor, then Next unlocks.`);
    } else {
      setShowPalette(true);
      setStatus(`📍 Bench is empty — Parts opened. ${step.title}: add the first part from Parts, or load the project from Projects.`);
    }
  };

  const [snapshotName, setSnapshotName] = useState<string | null>(() => {
    try {
      const raw = safeGet(SNAPSHOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { project?: Project };
      return parsed.project && parsed.project.components.length > 0
        ? parsed.project.name : null;
    } catch { return null; }
  });
  /** Opening anything never destroys the current bench: snapshot it
   *  first (recoverable from Projects → My Projects), then load. */
  const snapshotBeforeLoad = useCallback(() => {
    const cur = projectRef.current;
    if (cur.components.length === 0) return;
    if (safeSet(SNAPSHOT_KEY, JSON.stringify({ savedAt: nowMs(), project: cur }))) {
      setSnapshotName(cur.name);
    }
  }, []);
  const [emptyArm, setEmptyArm] = useState(false);
  const [wireMode, setWireMode] = useState(false);
  const clearBench = () => {
    // Teacher setting "Ask before emptying" is real: Always ask arms a
    // confirm tap first. Only-if-unsaved asks when bench has parts.
    const askSetting = settingsRef.current.askBeforeEmpty;
    const ask = askSetting === "always"
      || (askSetting === "unsaved" && !(projectRef.current.name in saved));
    if (ask && !emptyArm && projectRef.current.components.length > 0) {
      setEmptyArm(true);
      setStatus("Empty the bench? Tap ＋ New again to confirm — Undo can still restore it.");
      window.setTimeout(() => setEmptyArm(false), 4000);
      return;
    }
    setEmptyArm(false);
    stop();
    fitTo({ name: "", components: [], wires: [], code: "", explanation: [] });
    commit(emptyBenchProject());
    setMentorItemId("example-blink");
    setMentorSession((m) => ({ n: m.n + 1, mode: m.mode, fresh: true }));
    setMentorSnapshot(null);
    setMentorGhost(null);
    setSerial([]);
    setSerialStale(false);
    setHardBlock(null);
    setCompileMsg("");
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setStatus("Empty bench. Add components from the palette and wire them pin to pin. Undo restores the old bench.");
  };

  const snapIfEnabled = (proj: Project, ids: string[]): Project => {
    if (!settingsRef.current.gridSnap) return proj;
    const snap = (v: number) => Math.round(v / 0.25) * 0.25;
    return {
      ...proj,
      components: proj.components.map((c) =>
        ids.includes(c.id) ? { ...c, x: snap(c.x), z: snap(c.z) } : c),
    };
  };
  const updateComp = (id: string, patch: Partial<Comp>, history = true) => {
    const proj = projectRef.current;
    const next = {
      ...proj,
      components: proj.components.map((c) => (c.id === id ? { ...c, ...patch, props: { ...c.props, ...(patch.props ?? {}) } } : c)),
    };
    if (history) commit(next); else setProject(next);
  };

  const compile = () => {
    const compileBoard = project.components.find((c) => BOARD_TYPES.has(c.type));
    // Pi Python is checked as Python, never as an Arduino sketch
    // (lane16: Compile button checked Pi code as Arduino).
    const err = compileBoard && PI_TYPES.has(compileBoard.type)
      ? checkPiPython(project.code)
      : checkSketch(project.code, compileBoard ? boardLayout(compileBoard.type)?.pwm : undefined);
    if (err) {
      setCompileMsg(`Compile error: ${err}`);
      setStatus(`Compile error: ${err}`);
    } else {
      const bad = checks.filter((c) => !c.ok && c.severity !== "advice");
      setCompileMsg(project.components.length === 0
        ? "Sketch compiles, but the bench is empty — add a board and parts before Run."
        : bad.length ? `Compiled OK. Wiring warnings: ${bad.map((c) => c.text).join(" · ")}` : "Compiled OK — no errors, wiring checks pass.");
      setStatus("Compiled OK.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { projects } = await api.listProjects({});
        if (cancelled) return;
        const ids: Record<string, number> = {};
        const merged: SavedMap = { ...savedRef.current };
        // Deleted-name tombstones: a delete that failed offline must
        // never resurrect on reload — skip + retry the server delete.
        let tomb: string[] = [];
        try { tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as string[]; } catch { tomb = []; }
        for (const row of projects) {
          if (tomb.includes(row.name)) {
            void api.deleteProject({ id: row.id }).catch(() => { /* retry next load */ });
            delete merged[row.name];
            continue;
          }
          try {
            const clean = validateImported(JSON.parse(row.data) as unknown);
            if (clean) {
              merged[row.name] = clean;
              ids[row.name] = row.id;
            }
          } catch { /* skip a corrupt server row, keep the rest */ }
        }
        setSaved(merged);
        setSavedIds(ids);
        if (!safeSet(LS_KEY, JSON.stringify(merged))) setStorageBlocked(true);
        // No auto-migration: browser-only saves stay in this browser
        // until the student explicitly taps Save — a shared device
        // must never upload one student's saves into another's
        // account (Arena save-migration P0).
      } catch { /* offline/preview: browser saves still work */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveProjectLocal = () => {
    // Validate BEFORE taking the busy lock (lane18 P0: empty-name
    // first Save deadlocked Save for the whole session).
    const typedName = saveName.trim();
    if (!typedName && (!project.name || project.name === "My Circuit")) {
      setStatus("Give your project a name first — type it in the Save name box, then tap Save again.");
      setTab("projects");
      setShowCode(true);
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLInputElement>("#save-name");
        el?.scrollIntoView({ block: "center" });
        el?.focus({ preventScroll: true });
      });
      return;
    }
    const name = (typedName || project.name).slice(0, 80);
    if (["__proto__", "constructor", "prototype"].includes(name)) {
      setStatus(`"${name}" is a reserved name that cannot be saved safely — please choose a different project name.`);
      return;
    }
    if (project.components.length > 200 || project.wires.length > 500 || project.code.length > 60000) {
      setStatus(`This bench is too big to save safely (${project.components.length} parts, ${project.wires.length} wires — limits 200 parts / 500 wires). Export JSON to keep it, or remove some parts first.`);
      return;
    }
    // Exactly-once: a rapid double-tap / Enter+Space cannot double-save.
    if (saveBusyRef.current) return;
    saveBusyRef.current = true;
    setSaveBusy(true);
    const entry = { ...project, name };
    if (project.name !== name) setProject((prev) => ({ ...prev, name }));
    try {
      const tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as string[];
      if (tomb.includes(name)) safeSet("kriyaavid-deleted", JSON.stringify(tomb.filter((t) => t !== name)));
    } catch { /* ignore */ }
    // Write-time two-tab merge: re-read storage so a project saved
    // in another tab since this tab loaded is never erased.
    const onDisk = parseSavedRaw(safeGet(LS_KEY)) ?? {};
    const next = { ...mergeSavedMaps(savedRef.current, onDisk, tombstoneNames().filter((t) => t !== name)), [name]: entry };
    setSaved(next);
    const persistedLocal = safeSet(LS_KEY, JSON.stringify(next));
    if (!persistedLocal) setStorageBlocked(true);
    setSavedMeta((prev) => ({
      ...prev,
      [name]: { seq: nextSeq(), savedAt: nowMs() },
    }));
    lastSavedSigRef.current = simSignature(entry);
    setSaveName("");
    setStatus(`Saving "${name}"…`);
    void (async () => {
      try {
        const res = await api.saveProject({ name, data: JSON.stringify(entry) });
        setSavedIds((prev) => ({ ...prev, [name]: res.id }));
        setStatus(`Saved "${name}" under your name in this Space — only you see it, and it will be here next time you open the lab.`);
      } catch (e) {
        const noIdentity = e instanceof Error && /No verified viewer/.test(e.message);
        setStatus(
          !persistedLocal
            ? `Not saved — storage is blocked in this browser (${storageStatus()}). "${name}" works this session only; Export JSON to keep it.`
            : noIdentity
              ? `Saved "${name}" in this browser only — this public lab has no accounts, so nothing is uploaded. Export JSON to keep it as a file.`
              : `Saved "${name}" in this browser only — the Space database could not be reached, so it may not survive clearing browser data.`,
        );
      } finally {
        saveBusyRef.current = false;
        setSaveBusy(false);
      }
    })();
  };

  const exportJson = (filename?: string) => {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
    const safeName = (filename?.trim() || project.name || "circuit")
      .replace(/[\\/:*?"<>|]/g, "-").trim() || "circuit";
    const fileName = `${safeName}-${stamp}.json`;
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const file = new File([blob], fileName, { type: "application/json" });
    const nav = navigator as Navigator & {
      canShare?: (d: { files: File[] }) => boolean;
      share?: (d: { files: File[]; title: string }) => Promise<void>;
    };
    if (nav.canShare?.({ files: [file] }) && nav.share) {
      void nav.share({ files: [file], title: fileName })
        .then(() => setStatus("Project JSON shared."))
        .catch(() => setStatus("Share cancelled — tap Export again to download instead."));
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setStatus("Project JSON exported.");
  };

  const importJson = async (file: File) => {
    // A real project file is well under 400 KB; refuse oversize files
    // before reading them into memory on a school phone.
    if (file.size > 1_000_000) {
      setStatus("Import rejected: that file is over 1 MB — a KRIYAAVID circuit project is much smaller. Nothing was loaded.");
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const report = validateImportedWithReport(parsed);
      const clean = report.project;
      if (!clean) {
        setStatus(`Import rejected: ${report.error ?? "that file is not a valid KRIYAAVID circuit project"}. Nothing was loaded.`);
        return;
      }
      // Import never destroys unsaved work (lane18 B2/B5).
      snapshotBeforeLoad();
      stop();
      commit(clean);
      maybeFit(clean);
      setSelectedId(null); setSelectedWireId(null);
      const notes = [
        ...report.droppedWires.map((d) => `dropped wire: ${d}`),
        ...report.fixed,
      ];
      setStatus(
        `Imported "${clean.name}" (${clean.components.length} components, ${clean.wires.length} wires).`
        + (notes.length
          ? ` Import report — ${notes.length} thing${notes.length === 1 ? "" : "s"} could not be read as sent: ${notes.slice(0, 4).join("; ")}${notes.length > 4 ? `; and ${notes.length - 4} more` : ""}. Check Checks before Run.`
          : " Press ▶ Run when ready."));
    } catch {
      setStatus("Import rejected: file could not be read as JSON. Nothing was loaded.");
    }
  };

  // ---- teacher destructive actions (confirm lives in Settings) ----
  const exportAllSaved = () => {
    const blob = new Blob([JSON.stringify(savedRef.current, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kriyaavid-saved-projects.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatus("All saved projects on this device exported as one file.");
  };
  const clearSavedProjects = () => {
    clearedSavedRef.current = { ...savedRef.current };
    // Tombstone every cleared name so a failed server delete cannot
    // resurrect them on reload; Undo clears the tombstones.
    try {
      const tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as string[];
      safeSet("kriyaavid-deleted", JSON.stringify([...new Set([...tomb, ...Object.keys(savedRef.current)])]));
    } catch { /* best-effort */ }
    setCanUndoClear(true);
    setSaved({});
    if (!safeSet(LS_KEY, JSON.stringify({}))) setStorageBlocked(true);
    for (const id of Object.values(savedIds)) {
      void api.deleteProject({ id }).catch(() => undefined);
    }
    setSavedIds({});
    setStatus("Saved projects deleted on this device. Undo in Settings brings them back.");
  };
  const undoClearSaved = () => {
    const back = clearedSavedRef.current;
    if (!back) return;
    clearedSavedRef.current = null;
    setCanUndoClear(false);
    try {
      const tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as string[];
      safeSet("kriyaavid-deleted", JSON.stringify(tomb.filter((t) => !(t in back))));
    } catch { /* best-effort */ }
    setSaved(back);
    if (!safeSet(LS_KEY, JSON.stringify(back))) setStorageBlocked(true);
    for (const [name, proj] of Object.entries(back)) {
      void api.saveProject({ name, data: JSON.stringify(proj) })
        .then((res) => setSavedIds((prev) => ({ ...prev, [name]: res.id })))
        .catch(() => undefined);
    }
    setStatus("Saved projects are back.");
  };
  const resetClassroomSettings = () => {
    applySettings({ ...FACTORY_SETTINGS });
    setTextOverride(null);
    setSimpleOverride(null);
    setProjectBand("All");
    setProjectView("lessons");
    setSoundOn(true);
    setSpeed(1);
    setStatus("Classroom settings are back to defaults. Bench and saved projects untouched.");
  };
  const resetEverything = () => {
    stop();
    clearedSavedRef.current = null;
    setCanUndoClear(false);
    setSaved({});
    safeSet(LS_KEY, JSON.stringify({}));
    for (const id of Object.values(savedIds)) {
      void api.deleteProject({ id }).catch(() => undefined);
    }
    setSavedIds({});
    safeRemove(BENCH_KEY);
    safeRemove(SNAPSHOT_KEY);
    setSnapshotName(null);
    resetClassroomSettings();
    commit(emptyBenchProject());
    setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
    setShowAppSettings(false);
    exitTeacherMode();
    setStatus("Fresh device: empty bench, standard settings, student view.");
  };

  // ---- component drawing (original SVG) ----
  const renderComp = (c: Comp, layer: "body" | "labels" = "body") => {
    const meta = COMP_META[c.type];
    const rot = c.props.rotation ?? 0;
    const isSel = c.id === selectedId;
    const label = compLabel(c);
    const rawVal = c.props.value ?? 512;
    const mappedVal = c.props.vmin !== undefined && c.props.vmax !== undefined
      ? Math.trunc(c.props.vmin + (rawVal / 1023) * (c.props.vmax - c.props.vmin))
      : Math.trunc((rawVal / 1023) * 100);
    const act = actuatorStates.get(c.id);
    const valText = `${mappedVal}${c.props.unit ? ` ${c.props.unit}` : ""}`;
    const pcb = (_legacyFill: string) => (
      <g>
        <rect x={-meta.w / 2} y={-meta.d / 2 + 0.07} width={meta.w} height={meta.d} rx={0.1}
          fill="#0b1e42" opacity={0.55} pointerEvents="none" />
        <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.1}
          fill={bodyColor(c.type, c.props.variant)} stroke="#0b1e42" strokeWidth={0.035} />
        <g stroke="#ffffff" strokeOpacity={0.18} strokeWidth={0.028} fill="none" pointerEvents="none">
          <path d={`M ${-meta.w / 2 + 0.16} ${-meta.d / 5} L ${-meta.w / 8} ${-meta.d / 5} L 0 0 L ${meta.w / 2 - 0.2} 0`} />
          <path d={`M ${-meta.w / 2 + 0.16} ${meta.d / 4} L ${meta.w / 8} ${meta.d / 4} L ${meta.w / 4} ${meta.d / 8}`} />
        </g>
        <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.1}
          fill="url(#pcb-sheen)" pointerEvents="none" />
        {/* silkscreen corner marks + mounting holes, like a real module PCB */}
        <g fill="none" stroke="#ffffff" strokeOpacity="0.55" strokeWidth={0.025}>
          <path d={`M ${-meta.w / 2 + 0.07} ${-meta.d / 2 + 0.2} L ${-meta.w / 2 + 0.07} ${-meta.d / 2 + 0.07} L ${-meta.w / 2 + 0.2} ${-meta.d / 2 + 0.07}`} />
          <path d={`M ${meta.w / 2 - 0.2} ${meta.d / 2 - 0.07} L ${meta.w / 2 - 0.07} ${meta.d / 2 - 0.07} L ${meta.w / 2 - 0.07} ${meta.d / 2 - 0.2}`} />
        </g>
        <circle cx={-meta.w / 2 + 0.14} cy={meta.d / 2 - 0.14} r={0.06} fill="url(#gold-pin)" />
        <circle cx={-meta.w / 2 + 0.14} cy={meta.d / 2 - 0.14} r={0.038} fill="#14100a" />
        <circle cx={meta.w / 2 - 0.14} cy={-meta.d / 2 + 0.14} r={0.06} fill="url(#gold-pin)" />
        <circle cx={meta.w / 2 - 0.14} cy={-meta.d / 2 + 0.14} r={0.038} fill="#14100a" />
        <text x={-meta.w / 2 + 0.09} y={meta.d / 2 - 0.09} fontSize={0.16} fontWeight={800}
          fill="#ffffff" opacity={0.92} pointerEvents="none">{shortCode(c.type)}</text>
      </g>
    );
    const valueLabel = (y: number = meta.d / 2 - 0.12, fill = "#fff8ec") => (
      <text x={0} y={y} textAnchor="middle" fontSize={0.22} fontWeight={800} fill={fill}
        stroke={fill === "#fff8ec" ? "none" : "#fffdf6"} strokeWidth={0.06} paintOrder="stroke">
        {valText}
      </text>
    );
    let body: React.ReactNode = null;
    if (signatureOf(c.type)) {
      // Signature organ silhouette — same drawing as palette / 3D / 360°.
      // Badge beside the board stays short ("86 %"); the slider +
      // readout below the bench carry the full unit words.
      const stateText = ULTRASONIC_TYPES.has(c.type)
        ? `${c.props.distance ?? 100} cm`
        : meta.kind === "sensor" || meta.kind === "module"
          ? `${mappedVal}${c.props.unit ? ` ${c.props.unit.split(" ")[0]}` : ""}`
          : act ? (act.on ? `ON ${Math.round(act.level * 100)}%` : "OFF") : undefined;
      body = <ModuleFace type={c.type} variant={c.props.variant} valueText={stateText} label={compLabel(c)} />;
    } else switch (c.type) {
      case "arduino_uno":
      case "esp32":
      case "arduino_nano":
      case "arduino_mega":
      case "arduino_micro":
      case "attiny85_board":
      case "raspberry_pi_pico":
      case "stm32_bluepill":
      case "teensy_board":
      case "esp32_s3_board":
      case "raspberry_pi_4":
      case "raspberry_pi_5":
        // Distinct natural board face per type (colour, proportions, USB,
        // antenna/shield/castellation/jumpers) from the identity table.
        body = <BoardFace type={c.type} variant={c.props.variant} running={running}
          titleUnits={(view.k < 0.5 ? 16 : view.k < 1 ? 18 : 22) / Math.max(8, benchMeetFit(benchPx, vbH).scale * view.k)}
          minorSilk={view.k >= 1} />;
        break;
      case "breadboard": {
        const perfboard = (c.props.variant ?? "").includes("perfboard");
        const holes: React.ReactNode[] = [];
        for (const pin of pinDefs("breadboard")) {
          const [lx, lz] = pinLocalRotated({ ...c, props: { ...c.props, rotation: 0 } }, pin);
          holes.push(perfboard ? (
            <g key={pin}>
              <circle cx={lx} cy={lz} r={0.085} fill="#d9a441" />
              <circle cx={lx} cy={lz} r={0.04} fill="#173d2b" />
            </g>
          ) : <circle key={pin} cx={lx} cy={lz} r={0.055} fill="#8a7a55" />);
        }
        body = perfboard ? (
          <g>
            <rect x={-meta.w / 2} y={-meta.d / 2 + 0.08} width={meta.w} height={meta.d} rx={0.12} fill="#123d2b" pointerEvents="none" />
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.12} fill="#1f6b4a" stroke="#14532d" strokeWidth={0.045} />
            {holes}
            <text x={0} y={meta.d / 2 - 0.12} textAnchor="middle" fontSize={0.24} fontWeight={800} fill="#ffffff">PERFBOARD 5×7cm · ISOLATED PADS</text>
          </g>
        ) : (
          <g>
            <rect x={-meta.w / 2} y={-meta.d / 2 + 0.08} width={meta.w} height={meta.d} rx={0.12} fill="#cfc4a4" pointerEvents="none" />
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.12} fill="#fdf6e3" stroke="#d9c9a3" strokeWidth={0.045} />
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.12} fill="url(#glass-face)" opacity={0.5} pointerEvents="none" />
            <line x1={-2.62} y1={-0.9} x2={2.62} y2={-0.9} stroke="#e63946" strokeWidth={0.055} />
            <line x1={-2.62} y1={0.9} x2={2.62} y2={0.9} stroke="#2d7bff" strokeWidth={0.055} />
            <text x={-2.78} y={-0.8} fontSize={0.3} fontWeight={800} fill="#e63946">+</text>
            <text x={-2.78} y={1.0} fontSize={0.3} fontWeight={800} fill="#2d7bff">−</text>
            <line x1={-2.62} y1={0} x2={2.62} y2={0} stroke="#d9c9a3" strokeWidth={0.08} />
            {"abcdefghij".split("").map((letter, col) => {
              const z = col < 5 ? -0.6 + col * 0.15 : 0.15 + (col - 5) * 0.15;
              return (<g key={letter} fontSize={0.17} fontWeight={700} fill="#8a7a55">
                <text x={-2.84} y={z + 0.06}>{letter}</text>
                <text x={2.7} y={z + 0.06}>{letter}</text>
              </g>);
            })}
            {[1, 5, 10, 15].map((n) => {
              const x = -2.55 + (n - 1) * (5.1 / 14);
              return (<g key={n} fontSize={0.16} fontWeight={700} fill="#8a7a55" textAnchor="middle">
                <text x={x} y={-1.0}>{n}</text>
                <text x={x} y={1.08}>{n}</text>
              </g>);
            })}
            {holes}
          </g>
        );
        break;
      }
      case "led": {
        // Real 5 mm LED (boss 2026-12-21 screenshot: white dome +
        // big halo read as a light bulb): narrow cylinder body,
        // domed top, flat flange at the base, two straight legs.
        // Glow stays inside the part's own footprint reach.
        const rawColor = LED_COLORS[c.props.color ?? "red"] ?? "#ff2d20";
        const b = ledStates.get(c.id)?.brightness ?? 0;
        const isWhite = (c.props.color ?? "red") === "white";
        const color = isWhite ? (b > 0.02 ? "#fff2c4" : "#e9edf5") : rawColor;
        const lens = "M -0.23 0.1 L -0.23 -0.18 A 0.23 0.23 0 0 1 0.23 -0.18 L 0.23 0.1 Z";
        body = (
          <g>
            {b > 0.02 && <circle cx={0} cy={-0.12} r={0.42 + b * 0.14} fill={isWhite ? "#ffd60a" : rawColor} opacity={0.22 * b + 0.05} />}
            <line x1={-0.2} y1={0.1} x2={-0.2} y2={0.45} stroke="#9aa3b2" strokeWidth={0.055} />
            <line x1={0.2} y1={0.1} x2={0.2} y2={0.45} stroke="#9aa3b2" strokeWidth={0.055} />
            <path d={lens} fill={color} opacity={0.82 + b * 0.18} stroke="#17233b" strokeWidth={0.04} strokeLinejoin="round" />
            {/* Inner reflector cup + die + post inside the lens */}
            <path d="M -0.13 0.08 L -0.07 -0.16 L 0.03 -0.16 L 0.06 0.08 Z" fill="#e8ecf4" opacity={0.85} pointerEvents="none" />
            <circle cx={-0.02} cy={-0.14} r={0.06} fill="#ffffff" opacity={0.55 + b * 0.45} pointerEvents="none" />
            <line x1={0.12} y1={0.08} x2={0.12} y2={-0.22} stroke="#e8ecf4" strokeWidth={0.04} opacity={0.8} pointerEvents="none" />
            <path d={lens} fill="url(#led-dome)" pointerEvents="none" />
            <ellipse cx={-0.11} cy={-0.24} rx={0.055} ry={0.11} fill="#ffffff" opacity={0.6} pointerEvents="none" />
            {/* Base flange — the flat ring every 5 mm LED has */}
            <rect x={-0.3} y={0.1} width={0.6} height={0.09} rx={0.03} fill={color} opacity={0.95} stroke="#17233b" strokeWidth={0.025} />
          </g>
        );
        break;
      }
      case "resistor": {
        const bands = resistorBands(c.props.resistance ?? 220);
        body = (
          <g>
            <path d="M -0.68 0.22 L -0.68 0 L 0.68 0 L 0.68 0.22" fill="none" stroke="#9aa3b2" strokeWidth={0.055} />
            <path d="M -0.68 0.2 L -0.68 -0.02 L 0.68 -0.02" fill="none" stroke="#e8ecf4" strokeWidth={0.02} opacity={0.7} />
            <rect x={-0.44} y={-0.18} width={0.88} height={0.36} rx={0.16} fill="url(#ceramic-body)" stroke="#b89b5e" strokeWidth={0.035} />
            <rect x={-0.44} y={-0.18} width={0.88} height={0.36} rx={0.16} fill="url(#pcb-sheen)" pointerEvents="none" />
            {bands.map((col, i) => (
              <rect key={i} x={-0.3 + i * 0.18} y={-0.18} width={0.1} height={0.36} fill={col} />
            ))}
          </g>
        );
        break;
      }
      case "pushbutton": {
        const isPressed = pressed.has(c.id);
        body = (
          <g>
            <rect x={-0.44} y={-0.44} width={0.88} height={0.88} rx={0.1} fill="url(#epoxy-face)" stroke="#17233b" strokeWidth={0.03} />
            <rect x={-0.38} y={-0.38} width={0.76} height={0.76} rx={0.08} fill="none" stroke="#ffffff" strokeOpacity={0.2} strokeWidth={0.025} pointerEvents="none" />
            <circle cx={0} cy={0} r={isPressed ? 0.22 : 0.28}
              fill="url(#plastic-red)" stroke="#7a1e2b" strokeWidth={0.03}
              pointerEvents="none" />
            <ellipse cx={-0.09} cy={-0.11} rx={0.08} ry={0.05} fill="#ffffff" opacity={0.55} pointerEvents="none" />
            {/* Generous invisible hold target for thumbs */}
            <circle
              cx={0} cy={0} r={0.52}
              fill="transparent"
              style={{ cursor: "pointer", touchAction: "none" }}
              onPointerDown={(e) => {
                e.stopPropagation();
                ensureAudio(); // doorbell press itself unlocks/resumes audio
                setPressed((prev) => new Set(prev).add(c.id));
                // Press AND potential drag: a tap/hold presses, but
                // moving past the drag threshold releases the press
                // and moves the part (browser-318: button drags only
                // pressed, the part never moved).
                (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                const [bx, bz] = toBench(e.clientX, e.clientY);
                dragRef.current = {
                  kind: "comp", id: c.id, dx: bx - c.x, dz: bz - c.z,
                  start: projectRef.current, moved: false,
                  sx: e.clientX, sy: e.clientY, groupIds: [c.id],
                  startX: c.x, startZ: c.z, pressId: c.id,
                };
                setSelectedId(c.id);
              }}
              onPointerUp={() => setPressed((prev) => { const s = new Set(prev); s.delete(c.id); return s; })}
              onPointerCancel={() => setPressed((prev) => { const s = new Set(prev); s.delete(c.id); return s; })}
              onPointerLeave={() => setPressed((prev) => { const s = new Set(prev); s.delete(c.id); return s; })}
              onContextMenu={(e) => e.preventDefault()}
            >
              <title>Tap the button under the bench to press/release</title>
            </circle>
          </g>
        );
        break;
      }
      case "potentiometer": {
        const v = c.props.value ?? 512;
        const ang = -135 + (v / 1023) * 270;
        body = (
          <g>
            <rect x={-0.48} y={-0.48} width={0.96} height={0.96} rx={0.1} fill="url(#epoxy-face)" />
            <circle cx={0} cy={-0.02} r={0.38} fill="url(#epoxy-face)" stroke="url(#gold-pin)" strokeWidth={0.05} />
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <line key={i} x1={0.33 * Math.cos(a)} y1={-0.02 + 0.33 * Math.sin(a)}
                x2={0.38 * Math.cos(a)} y2={-0.02 + 0.38 * Math.sin(a)}
                stroke="#8a8d91" strokeWidth={0.03} pointerEvents="none" />;
            })}
            <line
              x1={0} y1={-0.02}
              x2={0.31 * Math.sin((ang * Math.PI) / 180)}
              y2={-0.02 - 0.31 * Math.cos((ang * Math.PI) / 180)}
              stroke="#ffe9a8" strokeWidth={0.09} strokeLinecap="round"
            />
            <text x={0} y={-0.66} textAnchor="middle" fontSize={0.27} fontWeight={800} fill="#46536e" stroke="#fffdf6" strokeWidth={0.07} paintOrder="stroke">{v}</text>
          </g>
        );
        break;
      }
      case "ultrasonic_hcsr04":
        body = (
          <g>
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.08} fill="#1d4e89" stroke="#102a5c" strokeWidth={0.03} />
            {[-0.44, 0.44].map((cx) => (
              <g key={cx} pointerEvents="none">
                <circle cx={cx} cy={-0.06} r={0.32} fill="url(#metal-pin)" stroke="#46536e" strokeWidth={0.03} />
                <circle cx={cx} cy={-0.06} r={0.26} fill="none" stroke="#6b7280" strokeWidth={0.025} />
                <circle cx={cx} cy={-0.06} r={0.2} fill="none" stroke="#8a8d91" strokeWidth={0.025} />
                <path d={`M ${cx - 0.2} -0.24 L ${cx + 0.2} 0.12 M ${cx + 0.2} -0.24 L ${cx - 0.2} 0.12`}
                  stroke="#5a6270" strokeWidth={0.018} opacity={0.65} />
                <circle cx={cx} cy={-0.06} r={0.13} fill="#46536e" />
                <ellipse cx={cx - 0.11} cy={-0.19} rx={0.07} ry={0.045} fill="#ffffff" opacity={0.7} />
              </g>
            ))}
            <text x={0} y={-0.68} textAnchor="middle" fontSize={0.27} fontWeight={800} fill="#46536e" stroke="#fffdf6" strokeWidth={0.07} paintOrder="stroke">
              {c.props.distance ?? 100} cm
            </text>
          </g>
        );
        break;
      case "oled_ssd1306":
      case "oled_sh1106": {
        // Real module (2026-12-21, was a green terminal box): blue
        // PCB, black glass offset below the 4-pin header row,
        // mounting holes, white silkscreen, white dot-matrix
        // pixels on black — like the SSD1306/SH1106 boards schools
        // actually buy. Unwired = blank glass (no fake reading).
        const dispWired = project.wires.some((w) => w.from.comp === c.id || w.to.comp === c.id);
        const lines = dispWired && oledLines.length
          ? displayScreenLines(oledLines, 18, 3, true)
          : [];
        const gx = -meta.w / 2 + 0.13; // glass left
        const gy = -meta.d / 2 + 0.34; // glass top, below header
        const gw = meta.w - 0.26;
        const gh = meta.d - 0.46;
        const silk = ["GND", "VCC", "SCL", "SDA"];
        body = (
          <g>
            {/* blue PCB with soft edge shadow */}
            <rect x={-meta.w / 2} y={-meta.d / 2 + 0.06} width={meta.w} height={meta.d} rx={0.07}
              fill="#0b1e42" opacity={0.5} pointerEvents="none" />
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.07}
              fill="#14418f" stroke="#0b2a5e" strokeWidth={0.035} />
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.07}
              fill="url(#pcb-sheen)" pointerEvents="none" />
            {/* header holes + silkscreen along the top edge */}
            {silk.map((name, i) => (
              <g key={name} pointerEvents="none">
                <circle cx={-0.6 + i * 0.4} cy={-meta.d / 2 + 0.16} r={0.075}
                  fill="url(#gold-pin)" stroke="#0b2a5e" strokeWidth={0.02} />
                <circle cx={-0.6 + i * 0.4} cy={-meta.d / 2 + 0.16} r={0.04} fill="#101418" />
                <text x={-0.6 + i * 0.4} y={-meta.d / 2 + 0.315} textAnchor="middle"
                  fontSize={0.105} fontWeight={800} fill="#ffffff" opacity={0.92}>{name}</text>
              </g>
            ))}
            {/* mounting holes */}
            {[[-meta.w / 2 + 0.13, meta.d / 2 - 0.13], [meta.w / 2 - 0.13, meta.d / 2 - 0.13]].map(([hx, hy]) => (
              <g key={`${hx}`} pointerEvents="none">
                <circle cx={hx} cy={hy} r={0.07} fill="url(#gold-pin)" />
                <circle cx={hx} cy={hy} r={0.04} fill="#0b2a5e" />
              </g>
            ))}
            {/* black glass + flex ribbon at its bottom edge */}
            <rect x={gx} y={gy} width={gw} height={gh} rx={0.03}
              fill="#05070a" stroke="#2a3444" strokeWidth={0.03} />
            <rect x={gx} y={gy} width={gw} height={gh} fill="url(#oled-pixels)" pointerEvents="none" />
            <rect x={gx + 0.08} y={gy + gh - 0.01} width={gw - 0.16} height={0.045}
              fill="#c98a2d" opacity={0.85} pointerEvents="none" />
            <path d={`M ${gx + 0.06} ${gy + 0.05} L ${gx + gw * 0.42} ${gy + 0.05} L ${gx + gw * 0.24} ${gy + gh - 0.06} L ${gx + 0.06} ${gy + gh - 0.06} Z`}
              fill="#ffffff" opacity={0.06} pointerEvents="none" />
            {lines.length > 0 ? lines.map((line, i) => (
              <text key={i} x={gx + 0.09}
                y={gy + (lines.length <= 2 ? 0.3 + i * 0.3 : 0.25 + i * 0.23)}
                fontSize={fitDisplayFont(lines, gw, lines.length <= 2 ? 0.23 : 0.19)}
                fontWeight={700} fontFamily="ui-monospace, monospace" fill="#f4f8ff">
                {line}
              </text>
            )) : dispWired ? (
              <text x={0} y={gy + gh / 2 + 0.07} textAnchor="middle"
                fontSize={0.19} fontWeight={700} fontFamily="ui-monospace, monospace"
                fill="#f4f8ff" opacity={0.75}>128×64</text>
            ) : null}
            <text x={0} y={meta.d / 2 - 0.03} textAnchor="middle"
              fontSize={0.09} fontWeight={800} fill="#ffffff" opacity={0.85} pointerEvents="none">
              {c.type === "oled_sh1106" ? "SH1106" : "SSD1306"}
            </text>
          </g>
        );
        break;
      }
      case "buzzer":
      case "speaker": {
        const st = buzzerStates.get(c.id);
        body = (
          <g>
            <circle cx={0} cy={-0.06} r={0.42} fill="url(#epoxy-face)" stroke="#46536e" strokeWidth={0.05} />
            <circle cx={0} cy={-0.06} r={0.3} fill="none" stroke="#39415a" strokeWidth={0.03} pointerEvents="none" />
            <ellipse cx={-0.15} cy={-0.24} rx={0.1} ry={0.06} fill="#ffffff" opacity={0.35} pointerEvents="none" />
            <circle cx={0} cy={-0.06} r={0.15} fill="#0b0d11" stroke="#39415a" strokeWidth={0.025} />
            {st?.on && running && (
              <g stroke="#7a1e2b" strokeWidth={0.07} fill="none" strokeLinecap="round">
                <path d="M 0.4 -0.32 A 0.48 0.48 0 0 1 0.4 0.2" />
                <path d="M 0.56 -0.45 A 0.68 0.68 0 0 1 0.56 0.33" />
              </g>
            )}
            {/* No Hz text here: it sat exactly under the part-name
                label and was hidden (verified 2026-12-20 doorbell).
                The sounded frequency reads in the strip BELOW the
                bench, beside the display readout — never over parts. */}
          </g>
        );
        break;
      }
      case "servo":
      case "servo_mg996r":
      case "servo_fs90r": {
        const angle = servoAngles[c.id] ?? c.props.angle ?? 90;
        body = (
          <g>
            <rect x={-0.58} y={-0.36} width={1.16} height={0.72} rx={0.1} fill="url(#plastic-blue)" stroke="#102a5c" strokeWidth={0.03} />
            <line x1={-0.58} y1={0.08} x2={0.58} y2={0.08} stroke="#102a5c" strokeWidth={0.03} opacity={0.65} pointerEvents="none" />
            {([[-0.46, -0.24], [0.46, -0.24], [-0.46, 0.24], [0.46, 0.24]] as Array<[number, number]>).map(([sx, sy]) => (
              <g key={`${sx}-${sy}`} pointerEvents="none">
                <circle cx={sx} cy={sy} r={0.05} fill="url(#metal-pin)" />
                <line x1={sx - 0.035} y1={sy} x2={sx + 0.035} y2={sy} stroke="#39415a" strokeWidth={0.02} />
              </g>
            ))}
            <circle cx={0} cy={-0.36} r={0.19} fill="#f5f7ff" stroke="#46536e" strokeWidth={0.03} />
            <g transform={`rotate(${angle - 90} 0 -0.36)`}>
              <rect x={-0.09} y={-1.25} width={0.18} height={0.92} rx={0.08} fill="#f5f7ff" stroke="#46536e" strokeWidth={0.025} />
              <circle cx={0} cy={-1.08} r={0.06} fill="#46536e" />
            </g>
            <text x={0} y={0.16} textAnchor="middle" fontSize={0.26} fontWeight={800} fill="#fff8ec">
              {Math.round(angle)}°
            </text>
          </g>
        );
        break;
      }
      case "battery":
        body = (
          <g>
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.09} fill="url(#plastic-red)" stroke="#4d1019" strokeWidth={0.035} />
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d * 0.4} rx={0.09} fill="#ffffff" opacity={0.14} pointerEvents="none" />
            <rect x={0.56} y={-0.19} width={0.17} height={0.38} fill="url(#gold-pin)" />
            <text x={-0.1} y={0.1} textAnchor="middle" fontSize={0.3} fontWeight={800} fill="#ffe9a8">5V</text>
            <text x={0.82} y={-0.14} fontSize={0.28} fontWeight={800} fill="#e63946">+</text>
            <text x={0.82} y={0.4} fontSize={0.28} fontWeight={800} fill="#2d7bff">−</text>
          </g>
        );
        break;
      // ---- +56 realistic components (original drawings, bounded) ----
      case "dht11":
        body = (
          <g>
            <rect x={-0.42} y={-0.55} width={0.84} height={1.0} rx={0.08} fill="url(#plastic-blue)" stroke="#102a5c" strokeWidth={0.035} />
            {[-0.32, -0.12, 0.08, 0.28].map((y) => (
              <g key={y} pointerEvents="none">
                <line x1={-0.3} y1={y + 0.035} x2={0.3} y2={y + 0.035} stroke="#dbeafe" strokeWidth={0.035} strokeLinecap="round" opacity={0.75} />
                <line x1={-0.3} y1={y} x2={0.3} y2={y} stroke="#0b1e42" strokeWidth={0.07} strokeLinecap="round" />
              </g>
            ))}
            <text x={0} y={0.62} textAnchor="middle" fontSize={0.22} fontWeight={800} fill="#46536e" stroke="#fffdf6" strokeWidth={0.06} paintOrder="stroke">{valText}</text>
          </g>
        );
        break;
      case "lm35":
      case "hall_sensor":
        body = (
          <g>
            <path d="M -0.34 0.18 L -0.34 -0.18 A 0.34 0.34 0 0 1 0.34 -0.18 L 0.34 0.18 Z" fill="#17233b" stroke="#46536e" strokeWidth={0.03} />
            <text x={0} y={-0.02} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#ffe9a8">{c.type === "lm35" ? "LM35" : "A3144"}</text>
            {[-0.24, 0, 0.24].map((x) => (
              <line key={x} x1={x} y1={0.18} x2={x} y2={0.48} stroke="#9aa3b2" strokeWidth={0.05} />
            ))}
            <text x={0} y={-0.62} textAnchor="middle" fontSize={0.22} fontWeight={800} fill="#46536e" stroke="#fffdf6" strokeWidth={0.06} paintOrder="stroke">{valText}</text>
          </g>
        );
        break;
      case "ntc_thermistor":
        body = (
          <g>
            <line x1={-0.14} y1={0.02} x2={-0.3} y2={0.48} stroke="#9aa3b2" strokeWidth={0.045} />
            <line x1={0.14} y1={0.02} x2={0.3} y2={0.48} stroke="#9aa3b2" strokeWidth={0.045} />
            <circle cx={0} cy={-0.14} r={0.26} fill="#17233b" stroke="#46536e" strokeWidth={0.03} />
            <circle cx={-0.08} cy={-0.22} r={0.07} fill="#ffffff" opacity={0.5} />
            <text x={0} y={-0.58} textAnchor="middle" fontSize={0.22} fontWeight={800} fill="#46536e" stroke="#fffdf6" strokeWidth={0.06} paintOrder="stroke">{valText}</text>
          </g>
        );
        break;
      case "mq2_gas":
      case "mq135_air":
        body = (
          <g>
            <rect x={-meta.w / 2} y={0.18} width={meta.w} height={0.3} rx={0.05} fill="#1d4e89" />
            <rect x={-0.36} y={-0.52} width={0.72} height={0.72} rx={0.16} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.035} />
            {[-0.2, 0, 0.2].map((x) => [-0.34, -0.14, 0.06].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={0.035} fill="#6b7280" />
            )))}
            <circle cx={0.42} cy={0.33} r={0.07} fill={rawVal > 512 ? "#ff2d20" : "#5a2d2d"} />
            <text x={-0.12} y={0.42} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#fff8ec">{c.type === "mq2_gas" ? "MQ-2" : "MQ-135"}</text>
          </g>
        );
        break;
      case "vibration_sensor_sw420":
        body = (
          <g>
            {pcb("#1d4e89")}
            <rect x={-0.34} y={-0.34} width={0.68} height={0.44} rx={0.2} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.03} />
            <path d="M -0.26 -0.12 q 0.13 -0.16 0.26 0 q 0.13 0.16 0.26 0" fill="none" stroke="#46536e" strokeWidth={0.045} />
            {valueLabel()}
          </g>
        );
        break;
      case "tilt_switch":
      case "reed_switch": {
        const on = pressed.has(c.id);
        body = (
          <g>
            <line x1={-0.62} y1={0.28} x2={-0.42} y2={0.28} stroke="#9aa3b2" strokeWidth={0.05} />
            <line x1={0.42} y1={0.28} x2={0.62} y2={0.28} stroke="#9aa3b2" strokeWidth={0.05} />
            <rect x={-0.42} y={-0.02} width={0.84} height={0.6} rx={0.28}
              fill={c.type === "reed_switch" ? "#dbeafe" : "#c0c6d4"} fillOpacity={c.type === "reed_switch" ? 0.65 : 1}
              stroke="#8a8d91" strokeWidth={0.035} />
            {c.type === "reed_switch" ? (
              <g stroke="#46536e" strokeWidth={0.05}>
                <line x1={-0.42} y1={0.28} x2={-0.04} y2={0.28} />
                <line x1={0.42} y1={0.28} x2={on ? -0.04 : 0.1} y2={on ? 0.28 : 0.14} />
              </g>
            ) : (
              <circle cx={on ? 0.22 : -0.22} cy={0.36} r={0.15} fill="#46536e" />
            )}
            <text x={0} y={-0.22} textAnchor="middle" fontSize={0.24} fontWeight={800}
              fill={on ? "#1e7a46" : "#46536e"} stroke="#fffdf6" strokeWidth={0.06} paintOrder="stroke">
              {on ? "ON" : "OFF"}
            </text>
          </g>
        );
        break;
      }
      case "rotary_encoder": {
        const ang = -135 + (mappedVal / 20) * 270;
        body = (
          <g>
            <rect x={-0.48} y={-0.48} width={0.96} height={0.96} rx={0.08} fill="#46536e" />
            <circle cx={0} cy={-0.05} r={0.4} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.04} />
            <circle cx={0} cy={-0.05} r={0.3} fill="#e5e7eb" />
            <line x1={0} y1={-0.05} x2={0.34 * Math.sin((ang * Math.PI) / 180)}
              y2={-0.05 - 0.34 * Math.cos((ang * Math.PI) / 180)}
              stroke="#7a1e2b" strokeWidth={0.08} strokeLinecap="round" />
            {valueLabel(0.62, "#46536e")}
          </g>
        );
        break;
      }
      case "keypad_4x4":
        body = (
          <g>
            <rect x={-0.68} y={-0.72} width={1.36} height={1.36} rx={0.1} fill="#17233b" stroke="#46536e" strokeWidth={0.035} />
            {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((col) => {
              const idx = r * 4 + col;
              const keys = "123A456B789C*0#D";
              return (
                <g key={idx}>
                  <rect x={-0.58 + col * 0.31} y={-0.62 + r * 0.31} width={0.26} height={0.26} rx={0.05}
                    fill={mappedVal === idx ? "#ffd60a" : "#f5f7ff"} />
                  <text x={-0.45 + col * 0.31} y={-0.43 + r * 0.31} textAnchor="middle" fontSize={0.17} fontWeight={800} fill="#17233b">
                    {keys[idx]}
                  </text>
                </g>
              );
            }))}
          </g>
        );
        break;
      case "rfid_rc522":
        body = (
          <g>
            {pcb("#1d4e89")}
            <rect x={-0.72} y={-0.42} width={1.44} height={0.72} rx={0.12} fill="none" stroke="#f5c518" strokeWidth={0.045} />
            <rect x={-0.58} y={-0.3} width={1.16} height={0.48} rx={0.09} fill="none" stroke="#f5c518" strokeWidth={0.035} />
            <rect x={-0.2} y={-0.14} width={0.4} height={0.28} rx={0.03} fill="#17233b" />
            {valueLabel()}
          </g>
        );
        break;
      case "rtc_ds3231":
        body = (
          <g>
            {pcb("#1d4e89")}
            <rect x={-0.52} y={-0.36} width={0.62} height={0.5} rx={0.04} fill="#17233b" />
            <circle cx={0.38} cy={-0.1} r={0.26} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.03} />
            <text x={-0.21} y={0.02} textAnchor="middle" fontSize={0.24} fontWeight={800} fill="#ffe9a8">
              {String(mappedVal).padStart(2, "0")}:00
            </text>
            {valueLabel()}
          </g>
        );
        break;
      case "mpu6050":
      case "bmp280":
      case "max30102_spo2":
      case "apds9960_gesture":
      case "ina219_current":
      case "tsl2561_lux":
        body = (
          <g>
            {pcb(c.type === "max30102_spo2" ? "#17233b" : "#1d4e89")}
            <rect x={-0.26} y={-0.34} width={0.52} height={0.44} rx={0.04} fill="#101418" stroke="#46536e" strokeWidth={0.025} />
            {c.type === "max30102_spo2" && (
              <g>
                <circle cx={-0.12} cy={-0.12} r={0.07} fill="#ff2d20" />
                <circle cx={0.12} cy={-0.12} r={0.07} fill="#22e06c" />
              </g>
            )}
            {c.type === "tsl2561_lux" && <circle cx={0} cy={-0.12} r={0.13} fill="#ffd60a" opacity={0.35 + rawVal / 1023 * 0.65} />}
            {c.type === "apds9960_gesture" && (
              <text x={0} y={0.02} textAnchor="middle" fontSize={0.34} fill="#7ee2ff">✋</text>
            )}
            {c.type === "ina219_current" && <rect x={-0.42} y={0.14} width={0.84} height={0.14} rx={0.03} fill="#c0c6d4" />}
            {valueLabel()}
          </g>
        );
        break;
      case "tcs3200":
        body = (
          <g>
            {pcb("#14666b")}
            <circle cx={0} cy={-0.14} r={0.3} fill={`hsl(${mappedVal} 85% 55%)`} stroke="#f5f7ff" strokeWidth={0.05} />
            {[-0.44, 0.44].map((x) => (
              <circle key={x} cx={x} cy={-0.14} r={0.08} fill="#fff8ec" />
            ))}
            {valueLabel()}
          </g>
        );
        break;
      case "pulse_sensor":
        body = (
          <g>
            <circle cx={0} cy={-0.1} r={0.44} fill="#17233b" stroke="#46536e" strokeWidth={0.04} />
            <circle cx={0} cy={-0.1} r={0.2} fill="#22e06c" opacity={0.45} />
            <text x={0} y={0.02} textAnchor="middle" fontSize={0.36} fill="#ff5a76">♥</text>
            {valueLabel(0.62, "#46536e")}
          </g>
        );
        break;
      case "stepper_motor":
        body = (
          <g>
            <rect x={-meta.w / 2} y={0.28} width={meta.w} height={0.3} rx={0.05} fill="#1d4e89" />
            {[0, 1, 2, 3].map((i) => (
              <circle key={i} cx={-0.45 + i * 0.3} cy={0.43} r={0.06}
                fill={act?.on ? "#ff2d20" : "#5a2d2d"} />
            ))}
            <circle cx={-0.28} cy={-0.18} r={0.42} fill="#2456c8" stroke="#102a5c" strokeWidth={0.04} />
            <g>
              {act?.on && (
                <animateTransform attributeName="transform" type="rotate"
                  from="0 -0.28 -0.18" to="360 -0.28 -0.18"
                  dur={`${Math.max(0.4, 2 - (act?.level ?? 0) * 1.5)}s`} repeatCount="indefinite" />
              )}
              <rect x={-0.34} y={-0.56} width={0.12} height={0.76} rx={0.05} fill="#c0c6d4" />
            </g>
            <circle cx={-0.28} cy={-0.18} r={0.11} fill="#f5c518" stroke="#8a6d1a" strokeWidth={0.025} />
            <text x={0.42} y={-0.08} textAnchor="middle" fontSize={0.22} fontWeight={800} fill="#46536e">
              {act?.on ? `STEP ${Math.round((act?.level ?? 0) * 100)}%` : "OFF"}
            </text>
          </g>
        );
        break;
      case "motor_driver_l298n":
        body = (
          <g>
            {pcb("#a41623")}
            {[-0.3, -0.1, 0.1, 0.3].map((x) => (
              <rect key={x} x={x - 0.06} y={-0.5} width={0.12} height={0.62} rx={0.02} fill="#2b3448" />
            ))}
            <rect x={-0.72} y={0.18} width={0.34} height={0.26} rx={0.03} fill="#14666b" />
            <rect x={0.38} y={0.18} width={0.34} height={0.26} rx={0.03} fill="#14666b" />
            <circle cx={0} cy={0.3} r={0.08} fill={act?.on ? "#22e06c" : "#5a2d2d"} />
            <text x={0} y={0.58} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#fff8ec">
              L298N {act?.on ? `${Math.round((act?.level ?? 0) * 100)}%` : "OFF"}
            </text>
          </g>
        );
        break;
      case "solenoid":
        body = (
          <g>
            <rect x={-0.55} y={-0.34} width={0.85} height={0.62} rx={0.08} fill="#b45309" stroke="#7c2d12" strokeWidth={0.035} />
            {[-0.42, -0.22, -0.02, 0.18].map((x) => (
              <line key={x} x1={x} y1={-0.34} x2={x} y2={0.28} stroke="#f59e0b" strokeWidth={0.06} />
            ))}
            <rect x={act?.on ? 0.12 : 0.3} y={-0.12} width={0.42} height={0.24} rx={0.04} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.03} />
            <text x={0} y={0.52} textAnchor="middle" fontSize={0.22} fontWeight={800} fill={act?.on ? "#1e7a46" : "#46536e"}>
              {act?.on ? "PULLED IN" : "OFF"}
            </text>
          </g>
        );
        break;
      case "neopixel_strip": {
        const level = act?.level ?? 0;
        body = (
          <g>
            <rect x={-0.92} y={-0.3} width={1.84} height={0.6} rx={0.08} fill="#17233b" stroke="#46536e" strokeWidth={0.03} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <circle key={i} cx={-0.78 + i * 0.223} cy={0} r={0.085}
                fill={level > 0.03 ? `hsl(${Math.round(level * 360 + i * 18) % 360} 90% 58%)` : "#3a4a6b"}
                opacity={0.35 + level * 0.65} />
            ))}
          </g>
        );
        break;
      }
      case "vibration_motor":
        body = (
          <g>
            <g>
              {act?.on && (
                <animateTransform attributeName="transform" type="translate"
                  values="0 0; 0.035 0.02; -0.035 -0.02; 0 0"
                  dur={`${Math.max(0.08, 0.3 - (act?.level ?? 0) * 0.2)}s`} repeatCount="indefinite" />
              )}
              <circle cx={0} cy={-0.12} r={0.4} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.04} />
              <path d="M 0 -0.12 L 0.34 -0.34 A 0.4 0.4 0 0 1 0.34 0.1 Z" fill="#46536e" />
              <circle cx={0} cy={-0.12} r={0.09} fill="#17233b" />
            </g>
            <text x={0} y={0.56} textAnchor="middle" fontSize={0.22} fontWeight={800} fill={act?.on ? "#1e7a46" : "#46536e"}>
              {act?.on ? `BUZZ ${Math.round((act?.level ?? 0) * 100)}%` : "OFF"}
            </text>
          </g>
        );
        break;
      case "toggle_switch": {
        const on = pressed.has(c.id);
        body = (
          <g>
            <rect x={-0.34} y={-0.05} width={0.68} height={0.5} rx={0.06} fill="#46536e" />
            <line x1={0} y1={0.05} x2={on ? 0.34 : -0.34} y2={-0.48}
              stroke="#c0c6d4" strokeWidth={0.13} strokeLinecap="round" />
            <circle cx={on ? 0.36 : -0.36} cy={-0.5} r={0.11} fill="#17233b" />
            <text x={0} y={0.62} textAnchor="middle" fontSize={0.22} fontWeight={800} fill={on ? "#1e7a46" : "#46536e"}>
              {on ? "COM→NO" : "COM→NC"}
            </text>
          </g>
        );
        break;
      }
      case "dip_switch": {
        const mask = Math.round((rawVal / 1023) * 15);
        body = (
          <g>
            <rect x={-0.58} y={-0.42} width={1.16} height={0.84} rx={0.06} fill="#a41623" stroke="#7a1e2b" strokeWidth={0.035} />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x={-0.48 + i * 0.27} y={-0.3} width={0.2} height={0.6} rx={0.03} fill="#7a1e2b" />
                <rect x={-0.46 + i * 0.27} y={(mask & (1 << i)) ? -0.28 : 0.02} width={0.16} height={0.26} rx={0.03} fill="#f5f7ff" />
              </g>
            ))}
            {valueLabel(0.62, "#46536e")}
          </g>
        );
        break;
      }
      case "ttp223_touch":
        body = (
          <g>
            {pcb("#a41623")}
            <circle cx={0} cy={-0.12} r={0.34} fill="none" stroke="#f5c518" strokeWidth={0.06} />
            <circle cx={0} cy={-0.12} r={0.2} fill="none" stroke="#f5c518" strokeWidth={0.045} />
            <circle cx={0.4} cy={0.32} r={0.07} fill={rawVal > 512 ? "#22e06c" : "#5a2d2d"} />
            {valueLabel()}
          </g>
        );
        break;
      case "ir_receiver":
        body = (
          <g>
            <path d="M -0.3 0.22 L -0.3 -0.1 A 0.3 0.34 0 0 1 0.3 -0.1 L 0.3 0.22 Z" fill="#101418" stroke="#46536e" strokeWidth={0.03} />
            <circle cx={0} cy={-0.14} r={0.13} fill="#3b0764" />
            {[-0.22, 0, 0.22].map((x) => (
              <line key={x} x1={x} y1={0.22} x2={x} y2={0.48} stroke="#9aa3b2" strokeWidth={0.045} />
            ))}
            {valueLabel(-0.62, "#46536e")}
          </g>
        );
        break;
      case "hc05_bluetooth":
        body = (
          <g>
            {pcb("#1d4e89")}
            <rect x={-0.5} y={-0.38} width={0.78} height={0.66} rx={0.04} fill="#101418" />
            <path d="M 0.34 -0.34 l 0.22 0.14 l -0.22 0.14 l 0.22 0.14 l -0.22 0.14" fill="none" stroke="#f5c518" strokeWidth={0.05} />
            <circle cx={-0.34} cy={0.36} r={0.07} fill={rawVal > 512 ? "#ff2d20" : "#5a2d2d"} />
            <text x={0.12} y={0.44} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#fff8ec">HC-05 sim</text>
          </g>
        );
        break;
      case "esp8266_wifi":
        body = <BoardFace type={c.type} variant={c.props.variant} running={running}
          titleUnits={(view.k < 0.5 ? 16 : view.k < 1 ? 18 : 22) / Math.max(8, benchMeetFit(benchPx, vbH).scale * view.k)}
          minorSilk={view.k >= 1} />;
        break;
      case "diode_1n4007":
        body = (
          <g>
            <line x1={-0.68} y1={0} x2={0.68} y2={0} stroke="#9aa3b2" strokeWidth={0.055} />
            <rect x={-0.4} y={-0.19} width={0.8} height={0.38} rx={0.16} fill="#17233b" stroke="#46536e" strokeWidth={0.03} />
            <rect x={0.2} y={-0.19} width={0.13} height={0.38} fill="#c0c6d4" />
            <text x={0} y={-0.36} textAnchor="middle" fontSize={0.24} fontWeight={800} fill="#46536e" stroke="#fffdf6" strokeWidth={0.06} paintOrder="stroke">1N4007 ▷|</text>
          </g>
        );
        break;
      case "transistor_2n2222":
        body = (
          <g>
            <path d="M -0.36 0.2 L -0.36 -0.16 A 0.36 0.36 0 0 1 0.36 -0.16 L 0.36 0.2 Z" fill="#17233b" stroke="#46536e" strokeWidth={0.03} />
            <text x={0} y={0.02} textAnchor="middle" fontSize={0.19} fontWeight={800} fill="#ffe9a8">2N2222</text>
            {[-0.26, 0, 0.26].map((x) => (
              <line key={x} x1={x} y1={0.2} x2={x} y2={0.52} stroke="#9aa3b2" strokeWidth={0.05} />
            ))}
          </g>
        );
        break;
      case "mosfet_irf540n":
      case "voltage_regulator_7805":
        body = (
          <g>
            <rect x={-0.34} y={-0.56} width={0.68} height={0.34} rx={0.04} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.03} />
            <circle cx={0} cy={-0.39} r={0.1} fill="#fffdf6" stroke="#8a8d91" strokeWidth={0.025} />
            <rect x={-0.42} y={-0.24} width={0.84} height={0.58} rx={0.05} fill="#17233b" stroke="#46536e" strokeWidth={0.03} />
            <text x={0} y={0.12} textAnchor="middle" fontSize={0.21} fontWeight={800} fill="#ffe9a8">
              {c.type === "mosfet_irf540n" ? "IRF540N" : "LM7805"}
            </text>
            {[-0.28, 0, 0.28].map((x) => (
              <line key={x} x1={x} y1={0.34} x2={x} y2={0.56} stroke="#9aa3b2" strokeWidth={0.055} />
            ))}
          </g>
        );
        break;
      case "ds18b20":
        body = (
          <g>
            <path d="M 0.18 0.3 q 0.4 0.34 0.52 0.08" fill="none" stroke="#17233b" strokeWidth={0.09} strokeLinecap="round" />
            <rect x={-0.66} y={-0.24} width={0.95} height={0.42} rx={0.21} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.04} />
            <rect x={0.16} y={-0.18} width={0.24} height={0.3} rx={0.05} fill="#17233b" />
            {valueLabel(-0.48, "#46536e")}
          </g>
        );
        break;
      case "dust_sensor":
        body = (
          <g>
            <rect x={-0.52} y={-0.48} width={1.04} height={0.88} rx={0.1} fill="#6b7280" stroke="#46536e" strokeWidth={0.035} />
            <circle cx={-0.2} cy={-0.12} r={0.2} fill="#101418" />
            <circle cx={0.28} cy={-0.12} r={0.11} fill="#7ee2ff" opacity={0.8} />
            {valueLabel()}
          </g>
        );
        break;
      case "load_cell_hx711":
        body = (
          <g>
            <rect x={-0.82} y={-0.42} width={1.1} height={0.44} rx={0.06} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.035} />
            <circle cx={-0.62} cy={-0.2} r={0.09} fill="#fffdf6" stroke="#8a8d91" strokeWidth={0.025} />
            <circle cx={0.02} cy={-0.2} r={0.09} fill="#fffdf6" stroke="#8a8d91" strokeWidth={0.025} />
            <rect x={0.34} y={-0.44} width={0.52} height={0.72} rx={0.05} fill="#14666b" />
            <rect x={0.46} y={-0.3} width={0.28} height={0.24} rx={0.03} fill="#101418" />
            {valueLabel(0.42, "#46536e")}
          </g>
        );
        break;
      case "flex_sensor": {
        const bend = mappedVal / 90;
        body = (
          <g>
            <path d={`M -0.7 0.28 Q 0 ${0.28 - bend * 0.75} 0.7 0.28`}
              fill="none" stroke="#f59e0b" strokeWidth={0.24} strokeLinecap="round" />
            <path d={`M -0.7 0.28 Q 0 ${0.28 - bend * 0.75} 0.7 0.28`}
              fill="none" stroke="#b45309" strokeWidth={0.07} strokeDasharray="0.12 0.1" />
            {valueLabel(-0.52, "#46536e")}
          </g>
        );
        break;
      }
      case "force_sensor_fsr":
        body = (
          <g>
            <circle cx={-0.12} cy={-0.16} r={0.38} fill="#46536e" stroke="#17233b" strokeWidth={0.035} />
            <circle cx={-0.12} cy={-0.16} r={0.24} fill="#c0c6d4" opacity={0.35 + rawVal / 1023 * 0.6} />
            <rect x={0.08} y={0.08} width={0.52} height={0.24} rx={0.05} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.03} />
            {valueLabel(0.62, "#46536e")}
          </g>
        );
        break;
      case "uv_sensor":
        body = (
          <g>
            {pcb("#4a2d82")}
            <rect x={-0.22} y={-0.36} width={0.44} height={0.4} rx={0.04} fill="#101418" />
            <circle cx={0} cy={-0.16} r={0.12} fill="#c084fc" opacity={0.4 + rawVal / 1023 * 0.6} />
            {valueLabel()}
          </g>
        );
        break;
      case "co2_sensor":
        body = (
          <g>
            <rect x={-0.42} y={-0.5} width={0.84} height={0.78} rx={0.3} fill="#c9a227" stroke="#8a6d1a" strokeWidth={0.04} />
            <rect x={-0.3} y={-0.62} width={0.6} height={0.18} rx={0.06} fill="#8a6d1a" />
            <text x={0} y={0.02} textAnchor="middle" fontSize={0.24} fontWeight={800} fill="#17233b">CO₂</text>
            {valueLabel(0.52, "#46536e")}
          </g>
        );
        break;
      case "fingerprint_sensor":
        body = (
          <g>
            <rect x={-0.46} y={-0.52} width={0.92} height={0.92} rx={0.12} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
            {[0.3, 0.22, 0.14].map((r) => (
              <path key={r} d={`M ${-r} 0.08 A ${r} ${r * 1.25} 0 0 1 ${r} 0.08`}
                fill="none" stroke="#7ee2ff" strokeWidth={0.04} />
            ))}
            {valueLabel(0.62, "#46536e")}
          </g>
        );
        break;
      case "camera_module":
        body = (
          <g>
            {pcb("#14666b")}
            <circle cx={0} cy={-0.12} r={0.36} fill="#101418" stroke="#c0c6d4" strokeWidth={0.05} />
            <circle cx={0} cy={-0.12} r={0.2} fill="#1d4e89" />
            <circle cx={-0.07} cy={-0.2} r={0.06} fill="#7ee2ff" />
            {valueLabel()}
          </g>
        );
        break;
      case "sd_card_module":
        body = (
          <g>
            {pcb("#1d4e89")}
            <rect x={-0.44} y={-0.42} width={0.88} height={0.62} rx={0.05} fill="#c0c6d4" stroke="#8a8d91" strokeWidth={0.035} />
            <rect x={-0.3} y={-0.34} width={0.6} height={0.42} rx={0.04} fill="#17233b" />
            <text x={0} y={-0.06} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#ffe9a8">microSD</text>
            {valueLabel()}
          </g>
        );
        break;
      case "shift_register_74hc595":
      case "timer_ne555":
      case "opamp_lm358": {
        const byte = mappedVal;
        body = (
          <g>
            {[-0.55, -0.33, -0.11, 0.11, 0.33, 0.55].map((x) => (
              <line key={`t${x}`} x1={x} y1={-0.42} x2={x} y2={-0.56} stroke="#9aa3b2" strokeWidth={0.045} />
            ))}
            <rect x={-0.68} y={-0.42} width={1.36} height={0.72} rx={0.06} fill="#101418" stroke="#46536e" strokeWidth={0.035} />
            <circle cx={-0.54} cy={-0.28} r={0.06} fill="#46536e" />
            <text x={0.06} y={-0.08} textAnchor="middle" fontSize={0.23} fontWeight={800} fill="#f5f7ff">
              {c.type === "shift_register_74hc595" ? "74HC595" : c.type === "timer_ne555" ? "NE555" : "LM358"}
            </text>
            {c.type === "shift_register_74hc595" ? (
              [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <circle key={i} cx={-0.56 + i * 0.16} cy={0.16} r={0.055}
                  fill={act?.on && (byte & (1 << i)) ? "#ffd60a" : "#3a4a6b"} />
              ))
            ) : (
              <text x={0.06} y={0.2} textAnchor="middle" fontSize={0.2} fontWeight={700} fill="#ffe9a8">{valText}</text>
            )}
          </g>
        );
        break;
      }
      case "led_bar_graph": {
        const lit = Math.round((act?.level ?? 0) * 10);
        body = (
          <g>
            <rect x={-0.82} y={-0.34} width={1.64} height={0.62} rx={0.06} fill="#17233b" stroke="#46536e" strokeWidth={0.035} />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <rect key={i} x={-0.74 + i * 0.155} y={-0.24} width={0.11} height={0.42} rx={0.02}
                fill={i < lit ? (i < 6 ? "#22e06c" : i < 8 ? "#ffd60a" : "#ff2d20") : "#3a4a6b"}
                opacity={i < lit ? 1 : 0.55} />
            ))}
          </g>
        );
        break;
      }
      case "led_matrix_8x8": {
        const lit = Math.round((act?.level ?? 0) * 64);
        body = (
          <g>
            <rect x={-0.66} y={-0.66} width={1.32} height={1.32} rx={0.08} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
              <circle key={`${r}-${col}`} cx={-0.52 + col * 0.149} cy={-0.52 + r * 0.149} r={0.052}
                fill={r * 8 + col < lit ? "#ff2d20" : "#3a2d2d"} />
            )))}
          </g>
        );
        break;
      }
      case "tft_display":
      case "tft_st7735":
        body = (
          <g>
            <rect x={-meta.w / 2} y={-meta.d / 2} width={meta.w} height={meta.d} rx={0.08} fill="#101418" stroke="#46536e" strokeWidth={0.04} />
            <rect x={-meta.w / 2 + 0.1} y={-meta.d / 2 + 0.1} width={meta.w - 0.2} height={meta.d - 0.2}
              fill={act?.on ? "#0b2a4a" : "#1f2937"} />
            {act?.on && (
              <g>
                {["#ff2d20", "#ffd60a", "#22e06c", "#2d7bff"].map((col, i) => (
                  <rect key={col} x={-meta.w / 2 + 0.14 + i * 0.36} y={-meta.d / 2 + 0.14} width={0.3} height={0.14} fill={col} />
                ))}
                {(() => { const tl = displayScreenLines(oledLines.length ? oledLines : ["TFT Colour", "display"], 13, 2); return tl.map((line, i) => (
                  <text key={i} x={-meta.w / 2 + 0.14} y={0.04 + i * 0.3} fontSize={fitDisplayFont(tl, meta.w - 0.2, 0.21)} fontWeight={700} fontFamily="monospace" fill="#a5f3fc">
                    {line}
                  </text>
                )); })()}
              </g>
            )}
            {!act?.on && (
              <text x={0} y={0.08} textAnchor="middle" fontSize={0.24} fontWeight={800} fill="#8a8d91">TFT · wire VCC</text>
            )}
          </g>
        );
        break;
      case "peltier_module":
        body = (
          <g>
            <rect x={-0.55} y={-0.5} width={0.55} height={1.0} rx={0.05}
              fill={act?.on ? "#2d7bff" : "#93c5fd"} stroke="#46536e" strokeWidth={0.03} />
            <rect x={0} y={-0.5} width={0.55} height={1.0} rx={0.05}
              fill={act?.on ? "#ff2d20" : "#fca5a5"} stroke="#46536e" strokeWidth={0.03} />
            <text x={-0.27} y={0.08} textAnchor="middle" fontSize={0.3} fill="#fff8ec">❄</text>
            <text x={0.27} y={0.08} textAnchor="middle" fontSize={0.3} fill="#fff8ec">♨</text>
          </g>
        );
        break;
      case "electromagnet":
        body = (
          <g>
            <path d="M -0.42 0.34 L -0.42 -0.4 L 0.42 -0.4 L 0.42 0.34" fill="none" stroke="#46536e" strokeWidth={0.24} />
            {[-0.42, 0.42].map((x) => [-0.24, -0.02, 0.2].map((y) => (
              <line key={`${x}-${y}`} x1={x - 0.15} y1={y} x2={x + 0.15} y2={y} stroke="#b45309" strokeWidth={0.07} />
            )))}
            <g transform={`translate(0 ${act?.on ? 0.42 : 0.62})`}>
              <rect x={-0.3} y={-0.07} width={0.6} height={0.14} rx={0.06} fill="none" stroke="#8a8d91" strokeWidth={0.05} />
            </g>
            <text x={0} y={-0.56} textAnchor="middle" fontSize={0.22} fontWeight={800} fill={act?.on ? "#1e7a46" : "#46536e"}>
              {act?.on ? "ATTRACTING" : "OFF"}
            </text>
          </g>
        );
        break;
      case "tcrt5000_line":
        body = (
          <g>
            {pcb("#17233b")}
            <circle cx={-0.22} cy={-0.14} r={0.16} fill="#7ee2ff" opacity={0.85} />
            <circle cx={0.22} cy={-0.14} r={0.16} fill="#101418" stroke="#46536e" strokeWidth={0.03} />
            {valueLabel()}
          </g>
        );
        break;
      case "water_flow_yfs201":
        body = (
          <g>
            <rect x={-0.68} y={-0.3} width={0.34} height={0.6} rx={0.06} fill="#f5f7ff" stroke="#8a8d91" strokeWidth={0.035} />
            <rect x={0.34} y={-0.3} width={0.34} height={0.6} rx={0.06} fill="#f5f7ff" stroke="#8a8d91" strokeWidth={0.035} />
            <circle cx={0} cy={0} r={0.42} fill="#17233b" stroke="#46536e" strokeWidth={0.04} />
            <g>
              {rawVal > 40 && (
                <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0"
                  dur={`${Math.max(0.35, 2.2 - rawVal / 600)}s`} repeatCount="indefinite" />
              )}
              {[0, 60, 120].map((a) => (
                <rect key={a} x={-0.06} y={-0.34} width={0.12} height={0.68} rx={0.05} fill="#2d7bff"
                  transform={`rotate(${a})`} />
              ))}
            </g>
            <circle cx={0} cy={0} r={0.09} fill="#f5f7ff" />
            {valueLabel(0.62, "#46536e")}
          </g>
        );
        break;
      case "mlx90614_ir_thermometer":
        body = (
          <g>
            {pcb("#1d4e89")}
            <circle cx={0} cy={-0.16} r={0.34} fill="url(#metal-pin)" stroke="#46536e" strokeWidth={0.04} />
            <circle cx={0} cy={-0.16} r={0.2} fill="#17233b" />
            <circle cx={-0.07} cy={-0.24} r={0.07} fill="#7ee2ff" opacity={0.9} />
            <text x={0} y={0.22} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#ffe9a8">MLX90614</text>
            {valueLabel()}
          </g>
        );
        break;
      case "pca9685_servo_driver":
        body = (
          <g>
            {pcb("#14666b")}
            <rect x={-0.42} y={-0.34} width={0.84} height={0.42} rx={0.04} fill="#14181f" stroke="#3a4256" strokeWidth={0.025} />
            {Array.from({ length: 16 }, (_, i) => (
              <g key={`pca${i}`}>
                <rect x={-1.42 + i * 0.185} y={-0.52} width={0.12} height={0.13} fill="#14181f" />
                <circle cx={-1.36 + i * 0.185} cy={-0.455} r={0.035} fill="url(#metal-pin)" />
              </g>
            ))}
            <text x={0} y={0.16} textAnchor="middle" fontSize={0.21} fontWeight={800} fill="#ffe9a8">PCA9685 · 16 PWM · 0x40</text>
            {valueLabel(0.42)}
          </g>
        );
        break;
      case "laser_module_ky008":
        body = (
          <g>
            {pcb("#5b3a1e")}
            <rect x={-0.52} y={-0.3} width={0.72} height={0.42} rx={0.18} fill="url(#metal-pin)" stroke="#6b7280" strokeWidth={0.035} />
            <circle cx={0.28} cy={-0.09} r={0.13} fill="#7a1e2b" stroke="#17233b" strokeWidth={0.03} />
            {act?.on && <circle cx={0.28} cy={-0.09} r={0.3} fill="#ff2d20" opacity={0.35} />}
            {act?.on && <circle cx={0.28} cy={-0.09} r={0.07} fill="#ff2d20" />}
            <text x={0} y={0.34} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#ffe9a8">KY-008 LASER</text>
            <text x={0} y={0.55} textAnchor="middle" fontSize={0.2} fontWeight={800} fill={act?.on ? "#ff8a80" : "#c8ccd4"}>{act?.on ? "DOT ON" : "OFF"}</text>
          </g>
        );
        break;
      case "dfplayer_mini_mp3":
        body = (
          <g>
            {pcb("#4a2d82")}
            <rect x={-0.62} y={-0.42} width={0.72} height={0.5} rx={0.05} fill="#c0c6d4" stroke="#46536e" strokeWidth={0.035} />
            <rect x={-0.54} y={-0.34} width={0.56} height={0.34} rx={0.03} fill="#17233b" />
            <text x={-0.26} y={-0.1} textAnchor="middle" fontSize={0.18} fontWeight={800} fill="#ffe9a8">microSD</text>
            <rect x={0.28} y={-0.38} width={0.42} height={0.42} rx={0.04} fill="#14181f" stroke="#3a4256" strokeWidth={0.025} />
            <text x={0} y={0.22} textAnchor="middle" fontSize={0.2} fontWeight={800} fill="#ffe9a8">DFPLAYER MINI</text>
            {valueLabel()}
          </g>
        );
        break;
      default: {
        const act = actuatorStates.get(c.id);
        const rgb = rgbStates.get(c.id);
        const v = c.props.value ?? 512;
        const mapped = c.props.vmin !== undefined && c.props.vmax !== undefined
          ? Math.trunc(c.props.vmin + (v / 1023) * (c.props.vmax - c.props.vmin))
          : Math.trunc((v / 1023) * 100);
        const spinning = (c.type === "dc_motor" || c.type === "fan") && act?.on;
        const stateText =
          meta.kind === "sensor" || meta.kind === "module" || c.type === "solar_panel" || c.type === "keypad"
            ? `${mapped}${c.props.unit ? ` ${c.props.unit.split(" ")[0]}` : ""}`
            : act ? (act.on ? `ON ${Math.round(act.level * 100)}%` : "OFF")
            : c.type === "switch" ? (pressed.has(c.id) ? "ON" : "OFF")
            : undefined;
        body = (
          <g>
            {/* Natural module face: real PCB colour + sensing motif + code.
                Live-state overlays (RGB glow, LCD text, spinning fan…)
                draw on top; the motif carries identity when idle. */}
            <ModuleFace type={c.type} variant={c.props.variant} valueText={stateText} label={compLabel(c)} />
            {c.type === "solar_panel" && (
              <g stroke="#7ee2ff" strokeWidth={0.03}>
                <line x1={-0.4} y1={-0.5} x2={-0.4} y2={0.5} /><line x1={0} y1={-0.5} x2={0} y2={0.5} />
                <line x1={0.4} y1={-0.5} x2={0.4} y2={0.5} /><line x1={-0.75} y1={0} x2={0.75} y2={0} />
              </g>
            )}
            {c.type === "rgb_led" && rgb ? (
              <g>
                <circle cx={0} cy={-0.12} r={0.44} fill={`rgb(${rgb.r},${rgb.g},${rgb.b})`} opacity={0.35 + Math.max(rgb.r, rgb.g, rgb.b) / 255 * 0.65} stroke="#17233b" strokeWidth={0.04} />
                <circle cx={-0.2} cy={0.32} r={0.09} fill="#ff2d20" opacity={0.3 + rgb.r / 255 * 0.7} />
                <circle cx={0} cy={0.32} r={0.09} fill="#22e06c" opacity={0.3 + rgb.g / 255 * 0.7} />
                <circle cx={0.2} cy={0.32} r={0.09} fill="#2d7bff" opacity={0.3 + rgb.b / 255 * 0.7} />
              </g>
            ) : c.type === "lcd" || c.type === "lcd_20x4" || c.type === "epaper_29" || c.type === "smartphone" ? (
              <g>
                <rect x={-meta.w / 2 + 0.08} y={-meta.d / 2 + 0.08} width={meta.w - 0.16} height={meta.d - 0.16}
                  fill={c.type === "epaper_29" ? "#f2f0e9" : "#0b2a4a"} />
                {displayScreenLines(
                  c.type !== "smartphone" && !project.wires.some((w) => w.from.comp === c.id || w.to.comp === c.id)
                    ? []
                    : oledLines.length ? oledLines
                    : c.type === "smartphone" ? ["KRIYAAVID", "App", "virtual"]
                    : [c.type === "epaper_29" ? "E-Paper" : c.type === "lcd_20x4" ? "LCD 20x4" : "LCD 16x2", "virtual"],
                  c.type === "smartphone" ? 9 : c.type === "lcd_20x4" ? 11 : 13, 3, true).map((line, i, arr) => (
                  <text key={i} x={-meta.w / 2 + 0.15} y={-meta.d / 2 + 0.36 + i * 0.27}
                    fontSize={fitDisplayFont(arr, meta.w - 0.16, 0.2)} fontWeight={700} fontFamily="monospace"
                    fill={c.type === "epaper_29" ? "#171717" : "#a5f3fc"}>
                    {line}
                  </text>
                ))}
              </g>
            ) : c.type === "seven_segment" ? (
              <text x={0} y={0.32} textAnchor="middle" fontSize={0.85} fontWeight={800} fontFamily="monospace"
                fill={act?.on ? "#ff2d20" : "#5a2d2d"}>
                {act?.on ? Math.min(9, Math.round(act.level * 9)) : 8}
              </text>
            ) : spinning || c.type === "dc_motor" || c.type === "fan" ? (
              <g>
                <circle cx={0} cy={-0.08} r={0.4} fill="#f5f7ff" opacity={0.92} />
                <g>
                  {spinning && (
                    <animateTransform attributeName="transform" type="rotate" from="0 0 -0.08" to="360 0 -0.08"
                      dur={`${Math.max(0.25, 1.4 - (act?.level ?? 0))}s`} repeatCount="indefinite" />
                  )}
                  {[0, 60, 120].map((a) => (
                    <rect key={a} x={-0.07} y={-0.46} width={0.14} height={0.76} rx={0.07} fill="#46536e"
                      transform={`rotate(${a} 0 -0.08)`} />
                  ))}
                </g>
                <circle cx={0} cy={-0.08} r={0.1} fill="#c9a227" />
              </g>
            ) : c.type === "capacitor" ? (
              <g stroke="#ffe9a8" strokeWidth={0.09}>
                <line x1={-0.12} y1={-0.32} x2={-0.12} y2={0.2} />
                <line x1={0.12} y1={-0.32} x2={0.12} y2={0.2} />
              </g>
            ) : c.type === "switch" ? (
              <g>
                <line x1={-0.38} y1={0.12} x2={pressed.has(c.id) ? 0.38 : 0.3} y2={pressed.has(c.id) ? 0.12 : -0.3}
                  stroke="#ffe9a8" strokeWidth={0.1} strokeLinecap="round" />
                <circle cx={-0.38} cy={0.12} r={0.09} fill="#ffe9a8" />
                <circle cx={0.38} cy={0.12} r={0.09} fill={pressed.has(c.id) ? "#22e06c" : "#8a8d91"} />
              </g>
            ) : c.type === "keypad" ? (
              <g>
                {[0, 1, 2].map((r) => [0, 1, 2].map((col) => (
                  <rect key={`${r}-${col}`} x={-0.36 + col * 0.27} y={-0.48 + r * 0.27} width={0.2} height={0.2} rx={0.04}
                    fill={mapped === r * 3 + col + 1 ? "#ffd60a" : "#f5f7ff"} />
                )))}
              </g>
            ) : c.type === "joystick" ? (
              <g>
                <circle cx={0} cy={-0.05} r={0.4} fill="#101418" />
                <line x1={0} y1={-0.05} x2={((v - 512) / 512) * 0.3} y2={-0.05 + (((c.props.value2 ?? 512) - 512) / 512) * 0.3}
                  stroke="#ffd60a" strokeWidth={0.09} strokeLinecap="round" />
                <circle cx={((v - 512) / 512) * 0.3} cy={-0.05 + (((c.props.value2 ?? 512) - 512) / 512) * 0.3} r={0.13} fill="#e63946" />
              </g>
            ) : null}
          </g>
        );
        break;
      }
    }
    const isBoard = BOARD_TYPES.has(c.type);
    // Pin/name text comes from the collision-free label plan overlay;
    // this layer draws pin dots + the problem badge only.
    return (
      <g key={`${c.id}-${layer}`} data-drag-comp={c.id} transform={`translate(${c.x} ${c.z})`}>
        {layer === "body" && isSel && (
          <rect
            x={-(rot % 180 === 90 ? meta.d : meta.w) / 2 - 0.2}
            y={-(rot % 180 === 90 ? meta.w : meta.d) / 2 - 0.55}
            width={(rot % 180 === 90 ? meta.d : meta.w) + 0.4}
            height={(rot % 180 === 90 ? meta.w : meta.d) + 1.15}
            rx={0.18} fill="none" stroke="#7a1e2b" strokeWidth={0.05} strokeDasharray="0.16 0.1"
          />
        )}
        {layer === "body" && (
          <ellipse
            cx={0.08} cy={0.11}
            rx={(rot % 180 === 90 ? meta.d : meta.w) / 2 + 0.16}
            ry={(rot % 180 === 90 ? meta.w : meta.d) / 2 + 0.16}
            fill="url(#contact-shadow)" pointerEvents="none"
          />
        )}
        {layer === "body" && (
        <g
          transform={`rotate(${rot})`}
          filter="url(#part-shadow)"
          style={{ cursor: "grab", touchAction: "none" }}
          onPointerDown={(e) => {
            if (pinchRef.current) return;
            if ((e.target as Element).closest("[data-pin]")) return;
            // Live-tab error 2026-12-24: tap pin -> tap breadboard
            // hole missed the tiny hole, selected the breadboard and
            // left wire mode hanging. While a wire is pending, a tap
            // on the breadboard body completes to the nearest hole.
            if (c.type === "breadboard" && pendingRef.current) {
              const [hx, hz] = toBench(e.clientX, e.clientY);
              const hole = nearestPin(hx, hz);
              if (hole && hole.comp === c.id) {
                e.stopPropagation();
                const pending = pendingRef.current;
                setPendingPin(null);
                setWireHover(null);
                completeWire(pending, hole);
                return;
              }
            }
            e.stopPropagation();
            (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
            const [bx, bz] = toBench(e.clientX, e.clientY);
            const groupIds = c.type === "breadboard"
              ? [c.id, ...seatedOnBreadboard(projectRef.current, c).map((x) => x.id)]
              : [c.id];
            dragRef.current = {
              kind: "comp", id: c.id, dx: bx - c.x, dz: bz - c.z,
              start: projectRef.current, moved: false,
              sx: e.clientX, sy: e.clientY, groupIds, startX: c.x, startZ: c.z,
            };
            setSelectedId(c.id);
            setSelectedWireId(null);
          }}
        >
          <title>{label} — drag to move</title>
          {/* Padded invisible grab area so small parts are easy to drag */}
          <rect x={-meta.w / 2 - 0.22} y={-meta.d / 2 - 0.22}
            width={meta.w + 0.44} height={meta.d + 0.44} fill="transparent" />
          {body}
        </g>
        )}
        {layer === "labels" && !isBoard && c.type !== "breadboard" && (() => {
          const wiredAny = project.wires.some((w) => w.from.comp === c.id || w.to.comp === c.id);
          const hasProblem = problems.some((chk) => chk.compId === c.id);
          if (wiredAny && !hasProblem) return null;
          const bx = Math.max(meta.w / 2, 0.42);
          const by = -Math.max(meta.d / 2, 0.42);
          return (
            <g pointerEvents="none">
              <title>{wiredAny ? `${label}: wiring problem — open Checks` : `${label}: not wired`}</title>
              <circle cx={bx} cy={by} r={0.23} fill={wiredAny ? "#e8a100" : "#c62828"} stroke="#ffffff" strokeWidth={0.05} />
              <text x={bx} y={by + 0.11} textAnchor="middle" fontSize={0.32} fontWeight={900} fill="#ffffff">!</text>
            </g>
          );
        })()}
        {layer === "labels" && pinDefs(c.type).map((pin) => {
          const [lx, lz] = pinLocalRotated(c, pin);
          const isPending = pendingPin?.comp === c.id && pendingPin.pin === pin;
          const wired = project.wires.some(
            (w) => (w.from.comp === c.id && w.from.pin === pin) || (w.to.comp === c.id && w.to.pin === pin),
          );
          return (
            <g key={pin}>
              <circle
                data-pin={pin}
                cx={lx} cy={lz} r={pendingPin && c.type === "breadboard" ? 0.18 : pinHitRadius(c.type)}
                fill="transparent"
                style={{ cursor: pendingPin ? "crosshair" : "grab", touchAction: "none" }}
                onPointerDown={(e) => onPinPointerDown({ comp: c.id, pin }, e)}
                onPointerEnter={() => setHoverPin({ comp: c.id, pin })}
                onPointerLeave={() => setHoverPin((h) => (h?.comp === c.id && h.pin === pin ? null : h))}
              />
              <circle
                cx={lx} cy={lz}
                r={isPending ? 0.17 : c.type === "breadboard" ? 0.06 : c.type === "pca9685_servo_driver" ? 0.07 : isBoard ? 0.085 : 0.115}
                fill={isPending ? "#e63946" : wired ? "#c9a227" : "#f5f7ff"}
                stroke="#17233b" strokeWidth={0.035}
                pointerEvents="none"
              />
            </g>
          );
        })}
      </g>
    );
  };

  const codeLines = project.code.split("\n").length;
  const pots = project.components.filter((c) => c.type === "potentiometer");
  const ultras = project.components.filter((c) => ULTRASONIC_TYPES.has(c.type));
  const buttons = project.components.filter((c) => c.type === "pushbutton");
  const switches = project.components.filter((c) =>
    (AB_SWITCH_TYPES.has(c.type) && c.type !== "pushbutton") || c.type === "toggle_switch" || c.type === "microswitch");
  // Encoder/joystick SW push-button: signalValue reads pressed.has(id)
  // for the SW pin, but no control ever added those ids — the select
  // button could never be pressed (deep-318 sweep, Rotary Menu).
  const swButtons = project.components.filter((c) =>
    c.type === "rotary_encoder" || c.type === "joystick");
  // Only parts with a declared unit get a slider: a display/module
  // with no quantity must never show a fake slider (output-truth).
  const virtualInputs = project.components.filter(
    (c) => (COMP_META[c.type].kind === "sensor" || COMP_META[c.type].kind === "module"
        || c.type === "solar_panel" || c.type === "dip_switch")
      && c.type !== "potentiometer" && !ULTRASONIC_TYPES.has(c.type)
      && (c.props.unit !== undefined || c.type === "solar_panel" || c.type === "dip_switch"),
  );
  const mappedValue = (c: Comp) => {
    const v = c.props.value ?? 512;
    return c.props.vmin !== undefined && c.props.vmax !== undefined
      ? Math.trunc(c.props.vmin + (v / 1023) * (c.props.vmax - c.props.vmin))
      : Math.trunc((v / 1023) * 100);
  };

  if (showLessons) {
    return (
      <div className="lab-page-scroll bg-[var(--bg)] text-[var(--text)]">
        <ErrorBoundary surface="Lessons Library" onBack={() => setShowLessons(false)} backLabel="Back to bench">
          <LessonsDrawer teacherMode={teacherMode} initialBand={LESSON_BAND_FOR_CLASS[settings.classBand] ?? "All bands"} bandLocked={lockedForStudent} onClose={() => setShowLessons(false)} onLoadLesson={loadLesson}
            onMentorLesson={(no) => startMentorItem(`lesson-${no}`, settings.mentorMode)} />
        </ErrorBoundary>
        <LabFooter onProjects={() => { setShowLessons(false); openProjects(); }} />
      </div>
    );
  }

  // Hidden dev contact sheet (#/dev/contact-sheet, unlinked, noindex).
  // Hooks live with the other state above — never after an early return.
  if (teacherMode && showContactSheet) return (
    <ErrorBoundary surface="Contact sheet">
      <ContactSheet />
    </ErrorBoundary>
  );

  if (showProjects) {
    const q = projectSearch.trim();
    // Searching spans EVERY collection (retest fix: "CO2" found
    // nothing while standing in the wrong collection tab); the
    // collection tabs only scope the no-search browse list.
    // Search spans every VISIBLE collection only (lane19 P1:
    // teacher-hidden and Pi age-gated collections leaked via search).
    const visibleLists: Project30[] = [
      ...(collectionVisible("nocode") ? NOCODE250 : []),
      ...(collectionVisible("new") ? PROJECTS100 : []),
      ...(collectionVisible("more") ? PROJECTS_MORE100 : []),
      ...(collectionVisible("classic") ? PROJECTS30 : []),
      ...(collectionVisible("pi") ? PI_PROJECTS : []),
      ...(collectionVisible("examples") ? EXAMPLE_CARDS : []),
    ];
    const viewList: Project30[] = q
      ? visibleLists
      : projectView === "nocode" ? NOCODE250 :
      projectView === "more" ? PROJECTS_MORE100 :
      projectView === "new" ? PROJECTS100 :
      projectView === "classic" ? PROJECTS30 :
      projectView === "pi" ? PI_PROJECTS : EXAMPLE_CARDS;
    const matchesQuery = (pr: Project30) => {
      // Search tags: "non microcontroller" / "without microcontroller"
      // / "nocode" must find the 250 (their cards say "No
      // microcontroller", which token search alone missed).
      const tags = NOCODE250.includes(pr as never)
        ? "non microcontroller no microcontroller without microcontroller nocode no code battery solar"
        : "microcontroller coded arduino esp32";
      return searchMatches(`${pr.title} ${pr.band} ${pr.goal} ${pr.parts.join(" ")} ${pr.challenge} ${pr.expected ?? ""} ${tags}`, q);
    };
    const list = viewList.filter((pr) =>
      bandMatches(pr.band, projectBand) && matchesQuery(pr))
      .sort((a, b) => searchRank(a.title, q) - searchRank(b.title, q));
    // Teacher chip counts are query ∩ band (lane19 B7): searching
    // "servo" must not jump the All chip to the whole catalogue.
    const bandCount = (band: string) => viewList.filter((pr) =>
      bandMatches(pr.band, band) && matchesQuery(pr)).length;
    const bandChips = projectView === "more"
      ? ["All", "Std 3–5", "Std 6–8", "Std 9–10", "Std 11–12", "Std 6–12"] as const
      : PROJECT_BANDS;
    // One library, honest counts: 71+250+30+100+100+7+10=568.
    // Boss 2026-12-24 "Where is non microcontroller projects": they
    // were the third chip, labelled No-Code first, while Projects
    // opens on Lessons — easy to miss. Boss's exact words first and
    // second in the row so it is on the first line at phone width.
    const allChips: Array<{ id: ProjectView; label: string }> = [
      { id: "mine", label: `My Projects · ${Object.keys(saved).length}` },
      { id: "nocode", label: "Non-Microcontroller · 250 (No-Code)" },
      { id: "lessons", label: "Lessons · 71" },
      { id: "new", label: "New Projects · 100" },
      { id: "more", label: "More Projects · 100" },
      { id: "classic", label: "Classic Projects · 30" },
      { id: "examples", label: "Examples · 7" },
      { id: "pi", label: "Raspberry Pi · 10 (Std 9–12)" },
    ];
    const viewChips = allChips.filter((chip) => collectionVisible(chip.id));
    return (
      <div ref={projectsScrollRef} className="lab-page-scroll lab-projects-page bg-[var(--bg)] text-[var(--text)]"
        onScroll={(e) => {
          projectsScrollByViewRef.current[projectViewRef.current] = e.currentTarget.scrollTop;
        }}>
        <div className="mx-auto max-w-[1500px] px-3 py-3 pb-safe sm:px-4">
          {/* Chips + Back stay sticky at top-0 so
              the collection door is never covered after scrolling the
              long Lessons/Projects list — 2026-12-20 verification. */}
          <div className="lab-projects-head sticky top-0 z-40 -mx-1 bg-[var(--bg)] px-1 py-2 pt-safe shadow-[0_1px_0_var(--border)]">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="min-w-0 flex-1 text-xl font-extrabold text-[var(--navy)]">Projects</h2>
            <button type="button" className={btnPrimary} aria-label="Back to bench, close Projects"
              onClick={closeProjects}>
              ← Back to bench
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Project collections">
            {viewChips.map((chip) => (
              <button key={chip.id} type="button"
                aria-pressed={projectView === chip.id}
                aria-label={`Show ${chip.label}`}
                className={projectView === chip.id ? btnPrimary : btnSecondary}
                onClick={() => selectProjectTab(chip.id)}>
                {projectView === chip.id ? "✓ " : ""}{chip.label}{teacherMode && !settings.collections[chip.id] ? " · Hidden from students" : ""}
              </button>
            ))}
          </div>
          </div>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {teacherMode
              ? "250 No-Code Projects (battery/solar, switches, sensors, transistors, relays — no microcontroller, no computer, no code) · 100 More Projects · 100 New Projects · 30 Classic Projects · 71 Lessons · 7 Examples, plus a separate 10-project Raspberry Pi pack = 568 catalogue items (497 project cards here + 71 lessons). Coded cards load pre-wired with ready code; No-Code cards load pre-wired with no code at all."
              : "Load a build ready-made, run it, or build it step by step with the mentor. The 250 Non-Microcontroller projects (battery/solar, no microcontroller, no computer, no code) are in the Non-Microcontroller · 250 tab above."}
            {" "}Practice safely here first — then build the real circuit with your teacher.
          </p>
          {projectView !== "nocode" && collectionVisible("nocode") && (
            <button type="button"
              aria-label="Open Non-Microcontroller projects — 250 projects with no microcontroller, no computer and no code"
              className="mt-2 flex min-h-14 w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 border-[var(--gold)] bg-[var(--navy)] px-4 py-3 text-left text-white shadow-sm hover:brightness-110"
              onClick={() => selectProjectTab("nocode")}>
              <span className="text-lg font-extrabold">🔋 Non-Microcontroller Projects · 250</span>
              <span className="text-sm font-semibold text-[#f3ead2]">No microcontroller · No computer · No code — battery/solar + switches, sensors, transistors, relays. Tap to open →</span>
            </button>
          )}
          {projectView === "nocode" && (
            <div className="mt-2 rounded-2xl border-2 border-[var(--gold)] bg-[var(--navy)] px-4 py-3 text-white" role="status">
              <p className="text-lg font-extrabold">🔋 Non-Microcontroller Projects · 250</p>
              <p className="text-sm font-semibold text-[#f3ead2]">You are here: every project below runs with no microcontroller, no computer and no code — battery/solar power, switches, sensors, transistors and relays do the work. Tap Load &amp; Run, then use the switch/button/slider under the bench.</p>
            </div>
          )}
          {projectView === "mine" ? (
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 flex-1 text-base font-extrabold text-[var(--navy)]">My Projects</h3>
                <button type="button" className={btnSecondary} aria-label="New empty circuit"
                  onClick={() => { setShowProjects(false); clearBench(); }}>
                  New empty circuit
                </button>
              </div>
              <p className="mt-1 text-sm text-[var(--dim)]">
                Saved in this browser on this device only — nothing is uploaded. Your bench also
                autosaves here, so returning restores your work.
              </p>
              {snapshotName && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--gold)] bg-[var(--surface2)] px-3 py-2">
                  <span className="min-w-0 flex-1 text-sm font-semibold">
                    Previous bench kept safe: {snapshotName}
                  </span>
                  <button type="button" className={btnPrimary} aria-label="Restore previous bench"
                    onClick={() => {
                      try {
                        const raw = safeGet(SNAPSHOT_KEY);
                        const parsed = raw ? JSON.parse(raw) as { project?: Project } : null;
                        const clean = parsed?.project ? validateImported(parsed.project) : null;
                        if (!clean) { setStatus("That kept bench could not be read. Your current bench is untouched."); return; }
                        snapshotBeforeLoad();
                        stop();
                        commit(clean);
                        projectRef.current = clean;
                        maybeFit(clean);
                        setShowProjects(false);
                        setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
                        setStatus(`Your previous bench "${clean.name}" is back. Press Run when ready.`);
                      } catch {
                        setStatus("That kept bench could not be read. Your current bench is untouched.");
                      }
                    }}>
                    Back to my circuit
                  </button>
                </div>
              )}
              {Object.keys(saved).length === 0 ? (
                <p className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm font-semibold">
                  No saved projects yet. Build something on the bench, tap Save, and it will live here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2" aria-label="My saved projects">
                  {Object.entries(saved).map(([name, proj]) => (
                    <li key={name} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <strong className="block text-sm">{name}</strong>
                        <span className="text-xs text-[var(--dim)]">
                          {proj.components.length} parts · {proj.wires.length} wires
                          {savedMeta[name] ? ` · ${savedAtLabel(savedMeta[name]?.savedAt ?? 0)}` : ""}
                        </span>
                      </span>
                      <button type="button" className={btnPrimary}
                        aria-label={`Open my project ${name}`}
                        onClick={() => {
                          const clean = validateImported(proj);
                          if (!clean) { setStatus("That saved project failed validation and was not loaded. Your bench is untouched."); return; }
                          snapshotBeforeLoad();
                          stop();
                          commit(clean);
                          projectRef.current = clean;
                          maybeFit(clean);
                          lastSavedSigRef.current = simSignature(clean);
                          setShowProjects(false);
                          setSelectedId(null); setSelectedWireId(null); setPendingPin(null);
                          setStatus(`Opened "${name}". Press Run when ready.`);
                        }}>
                        Open
                      </button>
                      <button type="button" className={btnSecondary}
                        aria-label={loadArm === `del:${name}` ? `Confirm delete my project ${name}` : `Delete my project ${name}`}
                        onClick={() => {
                          if (loadArm !== `del:${name}`) {
                            setLoadArm(`del:${name}`);
                            setStatus(`Delete "${name}"? Tap Delete again to confirm.`);
                            return;
                          }
                          setLoadArm(null);
                          const next = { ...savedRef.current };
                          delete next[name];
                          try {
                            const tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as string[];
                            if (!tomb.includes(name)) safeSet("kriyaavid-deleted", JSON.stringify([...tomb, name]));
                          } catch { /* tombstone best-effort */ }
                          setSaved(next);
                          if (!safeSet(LS_KEY, JSON.stringify(next))) setStorageBlocked(true);
                          const serverId = savedIds[name];
                          if (serverId !== undefined) {
                            setSavedIds((prev) => {
                              const copy = { ...prev };
                              delete copy[name];
                              return copy;
                            });
                            void api.deleteProject({ id: serverId }).catch(() => {
                              setStatus(`Deleted "${name}" here, but the Space copy could not be removed — it may reappear on reload.`);
                            });
                          }
                          setStatus(`Deleted "${name}".`);
                        }}>
                        {loadArm === `del:${name}` ? "Delete?" : "Delete"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : projectView === "lessons" ? (
            <ErrorBoundary surface="Lessons Library" onBack={() => setShowProjects(false)} backLabel="Back to bench">
              <LessonsDrawer embedded teacherMode={teacherMode} initialBand={LESSON_BAND_FOR_CLASS[settings.classBand] ?? "All bands"} bandLocked={lockedForStudent} onClose={() => setShowProjects(false)} onLoadLesson={loadLesson}
                onMentorLesson={(no) => startMentorItem(`lesson-${no}`, settings.mentorMode)} />
            </ErrorBoundary>
          ) : (<>
          <label className="mt-2 block text-sm font-bold">
            Search projects
            <input type="search" aria-label="Search projects" placeholder="Try: non microcontroller, blink, servo, plant"
              className="lab-project-search mt-1 w-full rounded-full border border-neutral-300 bg-white px-3 text-base text-black sm:max-w-md"
              value={projectSearch} onChange={(e) => { setProjectSearch(e.target.value); setCatalogueShown(CATALOGUE_PAGE); }} />
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter projects by Std band">
            {bandChips.map((band) => (
              <button key={band} type="button" aria-pressed={projectBand === band}
                aria-label={teacherMode ? `Show projects for ${band}, ${bandCount(band)} projects` : `Show projects for ${band}`}
                className={projectBand === band ? btnPrimary : btnSecondary}
                onClick={() => {
                  if (lockedForStudent) { setStatus("Your teacher set this for the class."); return; }
                  setProjectBand(band);
                  setCatalogueShown(CATALOGUE_PAGE);
                }}>
                {band}{teacherMode ? ` (${bandCount(band)})` : ""}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm font-semibold" role="status">
            {teacherMode
              ? q
                ? `${list.length} found in all visible collections (${viewList.length} searched) for "${q}"`
                : `${list.length} of ${viewList.length} ${projectView === "nocode" ? "Non-Microcontroller projects (No-Code)" : projectView === "more" ? "more projects (20+20+20+20+20 Pi-mixed)" : projectView === "new" ? "new projects" : projectView === "classic" ? "classic projects" : projectView === "pi" ? "Raspberry Pi projects" : "examples"}`
              : list.length === 0 ? "No projects match. Clear the search and band to see them all."
              : `${list.length} project${list.length === 1 ? "" : "s"}${q ? " found in all collections" : ""} — tap one to load it, run it, or build it with the mentor.`}
          </p>
          {list.length === 0 && (
            <button type="button" className={btnPrimary} aria-label="Clear filters, show all projects in this collection"
                onClick={() => { setProjectSearch(""); setCatalogueShown(CATALOGUE_PAGE); setProjectBand(lockedForStudent ? settings.classBand : "All"); }}>
              Clear filters — show all
            </button>
          )}
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-catalogue-window={`${Math.min(catalogueShown, list.length)}/${list.length}`}>
            {list.slice(0, catalogueShown).map((pr) => (
              <article key={`${NOCODE250.includes(pr as never) ? "nocode" : PROJECTS100.includes(pr) ? "new" : PROJECTS_MORE100.includes(pr) ? "more" : PROJECTS30.includes(pr) ? "classic" : PI_PROJECTS.includes(pr) ? "pi" : "example"}:${pr.title}`} className="lab-project-card flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <ProjectThumb pr={pr} />
                <p className="mt-2 text-xs font-extrabold uppercase tracking-wide text-[var(--burgundy)]">
                  {NOCODE250.includes(pr as never) ? `No-Code Project ${NOCODE250.indexOf(pr as never) + 1} of 250 · No microcontroller · No code`
                    : PROJECTS_MORE100.includes(pr) ? `More Project ${PROJECTS_MORE100.indexOf(pr) + 1} of 100`
                    : PROJECTS100.includes(pr) ? `New Project ${PROJECTS100.indexOf(pr) + 1} of 100`
                    : PROJECTS30.includes(pr) ? `Classic Project ${PROJECTS30.indexOf(pr) + 1} of 30`
                    : PI_PROJECTS.includes(pr) ? `Raspberry Pi ${PI_PROJECTS.indexOf(pr) + 1} of 10 · Linux · Python · 3.3V GPIO · No analog in`
                    : `Example ${EXAMPLE_CARDS.indexOf(pr) + 1} of 7`} · {pr.band}
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-[var(--navy)]">{pr.title}</h3>
                <p className="mt-1 text-sm">{pr.goal}</p>
                <p className="lab-project-expected mt-1 rounded-xl bg-[var(--surface2)] px-2 py-1 text-xs font-semibold">
                  ▶ {pr.expected ?? "Run → Serial shows live values from the wired parts."}
                </p>
                <p className="mt-1 text-xs text-[var(--dim)]"><strong>Parts — take exactly{teacherMode ? ` (${exactPartsFor(pr).length})` : ""}:</strong> {exactPartsFor(pr).join(", ")}</p>
                <details className="mt-2 text-sm">
                  <summary className="min-h-11 cursor-pointer font-bold">Preview: wiring steps + optional challenge</summary>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                    {pr.wiring.map((w, j) => <li key={j}>{w}</li>)}
                  </ol>
                  <p className="mt-1"><strong>Optional challenge (only if you want):</strong> {pr.challenge}</p>
                  {NOCODE250.includes(pr as never)
                    ? <p className="mt-1 font-semibold">✓ No microcontroller, no computer, no code — battery/solar + switch/sensor + wires do the work. Press Run to power it, then use the controls under the bench.</p>
                    : <p className="mt-1 font-semibold">✓ Ready code loads by default — build, wire, Run, observe. Blocks + Code is visible and editable if you want to change it; Restore ready code brings the original back. Mentor never requires coding.</p>}
                </details>
                <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2">
                  <button type="button" className={`${btnPrimary} col-span-2 min-h-12 text-base`}
                    aria-label={`Load and run project ${pr.title}`}
                    onClick={() => loadProject30(pr, true)}>
                    ▶ Load &amp; Run
                  </button>
                  <button type="button" className={btnSecondary}
                    aria-label={`Load project ${pr.title} on bench without running`}
                    onClick={() => loadProject30(pr)}>
                    Load only
                  </button>
                  <button type="button" className={btnSecondary}
                    aria-label={NOCODE250.includes(pr as never) ? `Build no-code project ${pr.title} with the mentor, step by step — no microcontroller, you build and wire` : `Build project ${pr.title} with the mentor, step by step — ready code loaded, you build and wire`}
                    onClick={() => startMentorItem(mentorIdForProject30(pr), settings.mentorMode)}>
                    Build with Mentor
                  </button>
                </div>
              </article>
            ))}
          </div>
          {list.length > catalogueShown && (
            <div ref={catalogueSentinel} className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className={btnPrimary}
                aria-label={`Show more projects, ${list.length - catalogueShown} remaining`}
                onClick={() => setCatalogueShown((n) => n + CATALOGUE_PAGE)}>
                Show more projects ({list.length - catalogueShown} remaining)
              </button>
              <span role="status" className="text-sm font-semibold text-[var(--dim)]">
                Showing {Math.min(catalogueShown, list.length)} of {list.length}
              </span>
            </div>
          )}
          </>)}
        </div>
        <LabFooter onProjects={() => openProjects()} />
      </div>
    );
  }

  // ---- Components palette (Common presets + expanded categories) ----
  const paletteGroupAllowed = (group: string): boolean => teacherMode
    || settings.paletteScope === "all"
    || (settings.paletteScope === "groups" && settings.paletteGroups.includes(group))
    || (settings.paletteScope === "band"
      && (BAND_PALETTE_GROUPS[settings.classBand]?.includes(group) ?? true));
  const paletteQuery = paletteSearch.trim();
  const visibleCommonPresets = COMMON_PART_PRESETS.filter((preset) =>
    paletteGroupAllowed(preset.type ? GROUP_OF[preset.type] : "Breadboards & Wires"));
  // Search searches EVERY part: band/group scope must never hide a
  // part the student typed by name (OLED search fault).
  const paletteMatchCount = PALETTE.filter((type) =>
    paletteMatches(type, paletteQuery, GROUP_OF[type])).length
    + (wireMatchesSearch(paletteQuery) ? 1 : 0);
  // Scroll-jump law (boss 2026-12-21): selecting a component must
  // never jump the Components list up. Adding a part / opening the
  // variant picker changes page + column heights, which clamped
  // the palette scrollTop. Capture and restore it after paint.
  const preservePaletteScroll = () => {
    const el = paletteScrollRef.current;
    if (!el) return;
    const top = el.scrollTop;
    const pageY = window.scrollY;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const now = paletteScrollRef.current;
      if (now && Math.abs(now.scrollTop - top) > 1) now.scrollTop = top;
      if (Math.abs(window.scrollY - pageY) > 1 && window.innerWidth >= 1024) {
        window.scrollTo(0, pageY);
      }
    }));
  };
  const closeVariantPicker = () => {
    setVariantPicker(null);
    lastTileClickRef.current = null;
  };
  const clearPaletteSearch = () => {
    setPaletteSearch("");
    setCollapsedGroups(new Set());
    closeVariantPicker();
    if (paletteScrollRef.current) paletteScrollRef.current.scrollTop = 0;
  };
  const renderPartTile = (args: {
    tileKey: string;
    type: CompType;
    preset?: CommonPartPreset;
  }) => {
    const { tileKey, type, preset } = args;
    const variantDef = variantOf(type);
    const searchVariant = (() => {
      const q = paletteSearch.trim().toLowerCase();
      if (!q || !variantDef) return undefined;
      return variantDef.options.find((o) => {
        const ol = o.toLowerCase().replace(/ω/g, " ohm").replace(/µ/g, "u");
        return q.split(/\s+/).some((tok) => tok.length >= 2 && ol.split(/\s+/).includes(tok))
          || ol.replace(/\s+/g, "") === q.replace(/\s+/g, "");
      });
    })();
    const tileVariant = searchVariant ?? tileVariants[tileKey] ?? preset?.variant ?? defaultVariantOf(type);
    const label = preset ? commonPresetLabel(preset, tileVariant) : tileDisplayName(type, tileVariant);
    const fullName = canonicalTileName(type, tileVariant);
    return (
      <div key={tileKey} data-part-tile={type} data-tile-key={tileKey}
        className="lab-tile relative flex min-w-0 overflow-hidden rounded-[12px] border border-[var(--border)] bg-white text-black hover:border-[var(--navy)]">
        <div className="lab-tile-main">
          <button
            type="button"
            draggable
            aria-haspopup={variantDef ? "dialog" : undefined}
            aria-expanded={variantDef ? variantPicker?.tileKey === tileKey : undefined}
            aria-label={variantDef
              ? `Choose ${variantDef.label} for ${label}, current ${tileVariant}. Double-click or drag to place it.`
              : `Add ${label}`}
            title={`${fullName} — ${COMP_META[type].spec}`}
            onClick={(e) => {
              preservePaletteScroll();
              if (!variantDef) {
                addFromTile(type, tileVariant);
                return;
              }
              const now = Date.now();
              const last = lastTileClickRef.current;
              if (last?.tileKey === tileKey && now - last.at < 700) {
                lastTileClickRef.current = null;
                setVariantPicker(null);
                addFromTile(type, tileVariant);
                return;
              }
              const r = e.currentTarget.getBoundingClientRect();
              lastTileClickRef.current = {
                tileKey, at: now, type, variant: tileVariant,
                rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
              };
              setVariantPicker({
                tileKey, type, label, variant: tileVariant, custom: "", error: "",
              });
            }}
            onDoubleClick={(e) => e.preventDefault()}
            onDragStart={(e) => {
              setVariantPicker(null);
              lastTileClickRef.current = null;
              e.dataTransfer.setData("text/kriyaavid-comp", type);
              if (tileVariant) e.dataTransfer.setData("text/kriyaavid-variant", tileVariant);
              e.dataTransfer.effectAllowed = "copy";
            }}
            className="lab-tile-add"
          >
            <span className="lab-tile-art relative block flex-none">
              <PartArt type={type} variant={tileVariant} className="rounded-lg" />
              {ledCountBadge(type, tileVariant) && (
                <span aria-hidden className="absolute -bottom-1 -left-1 rounded-full border border-[var(--border)] bg-white px-1 py-px text-xs font-extrabold leading-none text-[var(--navy)]">
                  {ledCountBadge(type, tileVariant)}
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="lab-tile-name block font-bold [overflow-wrap:anywhere]" title={fullName}>{label}</span>
              <span className="lab-tile-variant-text" title={tileVariant}>
                {variantDef ? `${tileVariant ?? variantDef.label} ▾` : "Tap to add"}
              </span>
            </span>
          </button>
        </div>
        <div className="lab-tile-side flex flex-none flex-col border-l border-[var(--border)]">
          <button
            type="button"
            aria-label={`Inspect ${fullName} in 360 degrees`}
            title="Inspect in 360°"
            onClick={() => setInspectType(type, tileVariant)}
            className="lab-tile-360 inline-flex flex-1 items-center justify-center text-xs font-extrabold text-[var(--navy)] hover:bg-[var(--surface2)]"
          >
            360°
          </button>
          <button
            type="button"
            aria-label={`Drag ${fullName} onto the bench`}
            title="Drag onto the bench"
            className="lab-tile-drag inline-flex flex-1 items-center justify-center border-t border-[var(--border)] text-sm font-extrabold text-[var(--dim)] hover:bg-[var(--surface2)]"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              setVariantPicker(null);
              tileDragRef.current = { type, variant: tileVariant, sx: e.clientX, sy: e.clientY, dragging: false };
            }}
            onClick={(e) => e.preventDefault()}
          >
            ⠿
          </button>
        </div>
      </div>
    );
  };
  const renderWireTile = (tileKey: string) => (
    <div key={tileKey} data-part-tile="wire" data-tile-key={tileKey}
      className="lab-tile relative min-w-0 overflow-hidden rounded-[12px] border border-[var(--border)] bg-white text-black hover:border-[var(--navy)]">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={variantPicker?.tileKey === tileKey}
        aria-label={`Choose jumper wire colour, current ${WIRE_COLOUR_NAMES[wireColor] ?? wireColor}`}
        title="Jumper wire — drag pin to pin on the bench to place wires"
        onClick={() => { preservePaletteScroll(); setVariantPicker({
          tileKey, type: null, label: "Wire", custom: "", error: "",
        }); }}
        className="lab-tile-add lab-wire-tile"
      >
        <span className="lab-tile-art relative block flex-none">
          <svg viewBox="0 0 80 58" className="rounded-lg" aria-hidden="true">
            <rect x="1" y="1" width="78" height="56" rx="9" fill="#fff8e7" />
            <path d="M12 44 C 28 12, 52 12, 68 40" fill="none" stroke={wireColor} strokeWidth="5" strokeLinecap="round" />
            <circle cx="12" cy="44" r="5" fill="#102a5c" />
            <circle cx="68" cy="40" r="5" fill="#102a5c" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="lab-tile-name block font-bold">Wire</span>
          <span className="lab-tile-variant-text">
            <span aria-hidden className="lab-wire-dot" style={{ background: wireColor }} />
            Colour {WIRE_COLOUR_NAMES[wireColor] ?? wireColor} ▾
          </span>
        </span>
      </button>
    </div>
  );
  const renderVariantPicker = () => {
    if (!variantPicker) return null;
    const pickerType = variantPicker.type;
    const variantDef = pickerType ? variantOf(pickerType) : null;
    const numericHelp = pickerType ? numericVariantHelp(pickerType) : null;
    const selectedVariant = variantPicker.variant
      ?? (pickerType ? defaultVariantOf(pickerType) : undefined);
    const options = variantDef
      ? (selectedVariant && !variantDef.options.includes(selectedVariant)
        ? [selectedVariant, ...variantDef.options]
        : variantDef.options)
      : [];
    const addPicked = (variant: string | undefined) => {
      if (!pickerType) return;
      if (variant) {
        setTileVariants((prev) => ({ ...prev, [variantPicker.tileKey]: variant }));
      }
      closeVariantPicker();
      addFromTile(pickerType, variant, true);
    };
    return (
      <div className="lab-variant-backdrop" role="presentation"
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const last = lastTileClickRef.current;
          if (last?.type && last.rect && Date.now() - last.at < 700
            && e.clientX >= last.rect.left && e.clientX <= last.rect.right
            && e.clientY >= last.rect.top && e.clientY <= last.rect.bottom) {
            // Second tap of a double-tap on the tile itself: place
            // exactly one part with the tile's exact variant.
            lastTileClickRef.current = null;
            setVariantPicker(null);
            addFromTile(last.type, last.variant);
            return;
          }
          closeVariantPicker();
        }}>
        <section
          className="lab-variant-popover"
          role="dialog"
          aria-modal="true"
          aria-labelledby="variant-picker-title"
          onKeyDown={(e) => { if (e.key === "Escape") closeVariantPicker(); }}
        >
          <div className="flex items-start gap-3">
            {pickerType ? (
              <span className="lab-variant-art" aria-hidden="true">
                <PartArt type={pickerType} variant={selectedVariant} className="rounded-lg" />
              </span>
            ) : (
              <span className="lab-variant-art" aria-hidden="true">
                <svg viewBox="0 0 80 58" className="rounded-lg">
                  <rect x="1" y="1" width="78" height="56" rx="9" fill="#fff8e7" />
                  <path d="M12 44 C 28 12, 52 12, 68 40" fill="none" stroke={wireColor} strokeWidth="5" strokeLinecap="round" />
                  <circle cx="12" cy="44" r="5" fill="#102a5c" />
                  <circle cx="68" cy="40" r="5" fill="#102a5c" />
                </svg>
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h3 id="variant-picker-title" className="text-base font-extrabold text-[var(--navy)]">
                {pickerType ? tileDisplayName(pickerType, selectedVariant) : "Jumper Wire"}
              </h3>
              <p className="mt-0.5 text-xs leading-snug text-[var(--dim)]">
                {pickerType ? COMP_META[pickerType].spec : "Drag pin → pin on the bench to place a wire in this colour."}
              </p>
            </div>
            <button type="button" className="lab-variant-close"
              ref={variantCloseRef}
              aria-label="Close variant picker" onClick={closeVariantPicker}>✕</button>
          </div>

          {pickerType && variantDef ? (
            <>
              <p className="mt-3 text-sm font-extrabold text-[var(--navy)]">
                {variantDef.label}: <span className="text-[var(--burgundy)]">{selectedVariant}</span>
              </p>
              <div className="lab-variant-options" role="group"
                aria-label={`${variantDef.label} options for ${variantPicker.label}`}>
                {options.map((option) => (
                  <button key={option} type="button"
                    aria-pressed={option === selectedVariant}
                    aria-label={`Select ${option} for ${variantPicker.label}`}
                    onClick={() => setVariantPicker((prev) => prev
                      ? { ...prev, variant: option, error: "" }
                      : prev)}>
                    {option}
                  </button>
                ))}
              </div>
              {numericHelp && (
                <form className="lab-variant-custom"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = parseCustomVariant(pickerType, variantPicker.custom);
                    if ("error" in parsed) {
                      setVariantPicker((prev) => prev ? { ...prev, error: parsed.error } : prev);
                      return;
                    }
                    addPicked(parsed.variant);
                  }}>
                  <label>
                    <span>{numericHelp.label} <small>({numericHelp.hint})</small></span>
                    <span className="lab-variant-custom-row">
                      <input
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${numericHelp.label} for ${variantPicker.label}`}
                        placeholder={numericHelp.placeholder}
                        value={variantPicker.custom}
                        onChange={(e) => setVariantPicker((prev) => prev
                          ? { ...prev, custom: e.target.value, error: "" }
                          : prev)}
                      />
                      <button type="submit"
                        aria-label={`Add ${variantPicker.label} with custom ${numericHelp.label.toLowerCase()}`}>
                        Add custom
                      </button>
                    </span>
                  </label>
                  {variantPicker.error && (
                    <p className="lab-variant-error" role="alert">{variantPicker.error}</p>
                  )}
                </form>
              )}
              <div className="lab-variant-actions">
                <button type="button" className="lab-variant-360"
                  aria-label={`Inspect ${canonicalTileName(pickerType, selectedVariant)} in 360 degrees`}
                  onClick={() => {
                    closeVariantPicker();
                    setInspectType(pickerType, selectedVariant);
                  }}>
                  360°
                </button>
                <button type="button" className="lab-variant-add"
                  aria-label={`Add ${canonicalTileName(pickerType, selectedVariant)} to bench`}
                  onClick={() => addPicked(selectedVariant)}>
                  ＋ Add {selectedVariant}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-extrabold text-[var(--navy)]">
                Colour: <span className="text-[var(--burgundy)]">{WIRE_COLOUR_NAMES[wireColor] ?? wireColor}</span>
              </p>
              <div className="lab-wire-colours" role="group" aria-label="Jumper wire colours">
                {WIRE_COLORS.map((colour) => (
                  <button key={colour} type="button"
                    aria-label={`Wire colour ${colour}`}
                    aria-pressed={wireColor === colour}
                    style={{ background: colour }}
                    onClick={() => {
                      setWireColor(colour);
                      setStatus(`Jumper wire colour set to ${colour}. Drag pin to pin on the bench to place wires.`);
                    }} />
                ))}
              </div>
              <div className="lab-variant-actions">
                <button type="button" className="lab-variant-add"
                  aria-label={`Use jumper wire colour ${WIRE_COLOUR_NAMES[wireColor] ?? wireColor}`}
                  onClick={closeVariantPicker}>
                  Use this colour
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    );
  };

  /** One bench pointermove, rAF-coalesced by the SVG handler below.
   *  Pointer position state only updates while wiring (preview line);
   *  plain hover/drag never re-renders for a cursor nobody draws. */
  const processBenchMove = (clientX: number, clientY: number, pointerType: string) => {
    const [bx, bz] = toBench(clientX, clientY);
    const dragNow = dragRef.current;
    if (pendingRef.current || dragNow?.kind === "wire" || dragNow?.kind === "endpoint") {
      setPointer([bx, bz]);
    }
    if (pointerType === "mouse" && !dragNow) {
      const hit = [...projectRef.current.components].reverse().find((c) => {
        if (c.type === "breadboard") return false;
        const { w, d } = partDims(c);
        return Math.abs(bx - c.x) <= w / 2 + 0.12
          && Math.abs(bz - c.z) <= d / 2 + 0.12;
      });
      setHoverCompId((prev) => (prev === (hit?.id ?? null) ? prev : hit?.id ?? null));
    }
    if (pinchRef.current && pointersRef.current.size >= 2) return;
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === "wire") {
      if (Math.hypot(clientX - drag.sx, clientY - drag.sy) > 8) drag.moved = true;
      setWireHover(drag.moved ? nearestPin(bx, bz, drag.from) : null);
    } else if (drag.kind === "endpoint") {
      if (isDragDistance(clientX - drag.sx, clientY - drag.sy)) drag.moved = true;
      setWireHover(drag.moved ? nearestPin(bx, bz, drag.other) : null);
    } else if (drag.kind === "comp") {
      if (!drag.moved && !isDragDistance(clientX - drag.sx, clientY - drag.sy)) return;
      if (!drag.moved) {
        dragLabelRef.current = {
          plan: labelPlanRef.current, groupIds: new Set(drag.groupIds),
        };
        setDraggingComp(true);
        if (drag.pressId) {
          const pid = drag.pressId;
          setPressed((prev) => { const s = new Set(prev); s.delete(pid); return s; });
        }
      }
      drag.moved = true;
      // Clamp wider than the tidy layout ever places parts
      // (Lessons 57/60/63: tidy puts parts at x 7.8–9.3, so the
      // old ±7.5 clamp made those parts jump left and stick —
      // they could never be dragged from where they sat).
      // Never drag a part farther off-screen than where it started
      // (browser-318: controller pushed off the top, only pins left),
      // but never clamp inside the start point either (57/60/63).
      // Clamp inside the VISIBLE bench (zoom/pan aware), inset by
      // the dragged part's half size, so a part can never be
      // dragged off the bench and lost — at any zoom. A part that
      // started outside the visible frame may stay where it was.
      const dragComp = drag.start.components.find((c) => c.id === drag.id);
      const dims = dragComp ? partDims(dragComp) : { w: 1, d: 1 };
      const visL = (-5.4 - viewRef.current.x) / viewRef.current.k + dims.w / 2;
      const visR = (5.4 - viewRef.current.x) / viewRef.current.k - dims.w / 2;
      const visT = (-vbHRef.current / 2 - viewRef.current.y) / viewRef.current.k + dims.d / 2;
      const visB = (vbHRef.current / 2 - viewRef.current.y) / viewRef.current.k - dims.d / 2;
      const nx = Math.max(Math.min(visL, drag.startX), Math.min(Math.max(visR, drag.startX), bx - drag.dx));
      const nz = Math.max(Math.min(visT, drag.startZ), Math.min(Math.max(visB, drag.startZ), bz - drag.dz));
      const ddx = nx - drag.startX;
      const ddz = nz - drag.startZ;
      drag.curDx = ddx;
      drag.curDz = ddz;
      // Transform-only drag (20-lane): no React state per frame.
      // Parts, pin hit targets, labels and wire paths move by direct
      // DOM transform/path writes; project commits once on drop.
      const root = benchSectionRef.current;
      if (root) {
        const group = new Set(drag.groupIds);
        let cache = dragDomCacheRef.current;
        if (!cache || cache.start !== drag.start) {
          const base = new Map(drag.start.components.map((c) => [c.id, c]));
          cache = {
            start: drag.start,
            comps: Array.from(root.querySelectorAll<SVGGElement>("[data-drag-comp]"))
              .flatMap((el) => {
                const c0 = base.get(el.getAttribute("data-drag-comp") ?? "");
                return c0 && group.has(c0.id) ? [{ el, x: c0.x, z: c0.z }] : [];
              }),
            // Pin hit circles only — pin letter pills also carry
            // data-pin-comp and must move by CSS transform below.
            pins: Array.from(root.querySelectorAll<SVGCircleElement>("circle[data-pin-comp]"))
              .filter((el) => group.has(el.getAttribute("data-pin-comp") ?? "")),
            labels: Array.from(root.querySelectorAll<HTMLElement>("[data-label-comp]"))
              .filter((el) => group.has(el.getAttribute("data-label-comp") ?? "")),
            ticks: Array.from(root.querySelectorAll<SVGGElement>("[data-tick-comp]"))
              .filter((el) => group.has(el.getAttribute("data-tick-comp") ?? "")),
            wires: Array.from(root.querySelectorAll<SVGPathElement>("[data-wire-d]"))
              .filter((el) => {
                const w = drag.start.wires.find((x) => x.id === el.getAttribute("data-wire-d"));
                return w !== undefined && (group.has(w.from.comp) || group.has(w.to.comp));
              }),
          };
          dragDomCacheRef.current = cache;
        }
        for (const n of cache.comps) {
          n.el.setAttribute("transform", `translate(${n.x + ddx} ${n.z + ddz})`);
        }
        for (const el of cache.pins) {
          el.setAttribute("transform", `translate(${ddx} ${ddz})`);
        }
        // One uniform meet-fit scale (same as the SVG + overlay):
        // letters move exactly with their part at any aspect/zoom.
        const pxPerUnit = benchMeetFit(benchPx, vbH).scale * view.k;
        for (const el of cache.labels) {
          el.style.transform = labelDragTransform(ddx * pxPerUnit, ddz * pxPerUnit);
        }
        for (const el of cache.ticks) {
          el.setAttribute("transform", `translate(${ddx * pxPerUnit} ${ddz * pxPerUnit})`);
        }
        const touched = new Set(drag.start.wires
          .filter((w) => group.has(w.from.comp) || group.has(w.to.comp))
          .map((w) => w.id));
        const fast = routeAllWiresFast(moveGroup(drag.start, group, ddx, ddz), touched);
        for (const el of cache.wires) {
          const route = fast.get(el.getAttribute("data-wire-d") ?? "");
          if (route) el.setAttribute("d", route.path);
        }
      }
    } else {
      viewDirtyRef.current = true;
      const [sx, sy] = clientToSvg(clientX, clientY);
      setView((v) => clampView({
        ...v,
        x: drag.vx + (sx - drag.sx),
        y: drag.vy + (sy - drag.sy),
      }));
    }
  };
  clearDragTransformsRef.current = () => {
    const root = benchSectionRef.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>("[data-label-comp]").forEach((el) => {
      el.style.transform = "";
    });
    root.querySelectorAll("[data-tick-comp]").forEach((el) => el.removeAttribute("transform"));
    root.querySelectorAll("circle[data-pin-comp]").forEach((el) => el.removeAttribute("transform"));
    // Parts + wires too: on cancel (Esc / pinch / touch interrupt)
    // the project never changed, so React would not repaint the
    // imperatively-moved bodies — letters and parts stayed split.
    const base = new Map(projectRef.current.components.map((c) => [c.id, c]));
    root.querySelectorAll<SVGGElement>("[data-drag-comp]").forEach((el) => {
      const c0 = base.get(el.getAttribute("data-drag-comp") ?? "");
      if (c0) el.setAttribute("transform", `translate(${c0.x} ${c0.z})`);
    });
    root.querySelectorAll<SVGPathElement>("[data-wire-d]").forEach((el) => {
      const route = wireRoutes.get(el.getAttribute("data-wire-d") ?? "");
      if (route) el.setAttribute("d", route.path);
    });
  };
  benchMoveFlushRef.current = () => {
    if (moveRafRef.current) cancelAnimationFrame(moveRafRef.current);
    moveRafRef.current = 0;
    const pending = movePendingRef.current;
    movePendingRef.current = null;
    if (pending) processBenchMove(pending.x, pending.y, pending.type);
  };
  const scheduleBenchMove = (clientX: number, clientY: number, pointerType: string) => {
    movePendingRef.current = { x: clientX, y: clientY, type: pointerType };
    if (moveRafRef.current) return;
    moveRafRef.current = requestAnimationFrame(() => {
      moveRafRef.current = 0;
      const pending = movePendingRef.current;
      movePendingRef.current = null;
      if (pending) processBenchMove(pending.x, pending.y, pending.type);
    });
  };

  return (
    <div className={`lab-shell bg-[var(--bg)] text-[var(--text)]${draggingComp ? " lab-dragging" : ""}`}>
      <a className="skip-link" href="#bench-heading">Skip to circuit bench</a>
      {!showOpening && !online && !offlineDismissed && (
        <div data-offline-banner="true" role="alert" title="Offline — your bench is preserved on this device. Saves and sync are paused; Serial reads STALE/UNKNOWN until you reconnect."
          className="lab-offline lab-banner-overlay flex flex-nowrap items-center gap-2 border-b-2 border-[var(--gold)] bg-[#fff3d6] px-3 py-1 text-sm font-bold text-[#7a5200]">
          <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
            ⚠ Offline — your bench is safe here.
          </span>
          <button type="button" className={btnSecondary} aria-label="Retry connection"
            onClick={() => {
              if (navigator.onLine) { setOnline(true); setStatus("Back online — bench and counts unchanged."); }
              else setStatus("Still offline — your work stays preserved here. Reconnect, then Retry.");
            }}>Retry</button>
          <button type="button" className={btnSecondary} aria-label="Dismiss offline message, back to bench"
            onClick={() => setOfflineDismissed(true)}>Back<span className="lab-hide-phone"> to bench</span></button>
        </div>
      )}
      {!showOpening && storageBlocked && (
        <div role="alert"
          className="lab-banner-overlay flex flex-nowrap items-center gap-2 border-b-2 border-[var(--gold)] bg-[#fff3d6] px-3 py-1 text-sm font-bold text-[#7a5200]">
          <span className="min-w-0 flex-1">
            ⚠ Saving is blocked in this browser ({storageStatus()}) — your
            bench works this session, but browser saves will not persist.
            Export to keep it. Nothing here will claim “Saved” falsely.
          </span>
          <button type="button" className={btnSecondary} aria-label="Export project JSON to keep your work"
            onClick={() => { setExportName(project.name); setExportOpen(true); }}>Export JSON</button>
          <button type="button" className={btnSecondary} aria-label="Dismiss storage blocked message"
            onClick={() => setStorageBlocked(false)}>Back to bench</button>
        </div>
      )}
      {teacherMode && selfTestMode && (
        <section aria-label={`${PALETTE.length}-part self-test results`} className="border-b-4 border-[var(--navy)] bg-[var(--surface)] px-3 py-3">
          <h2 className="text-base font-extrabold text-[var(--navy)]">
            🔬 Self-test {PALETTE.length} — every part through the public bench
          </h2>
          {selfTestReport ? (
            <>
              <p className="mt-1 text-sm font-bold" role="status">
                {selfTestReport.running ? "Running… " : "Done. "}
                {selfTestReport.pass} pass · {selfTestReport.fail} fail · {selfTestReport.blocked} blocked
                {" "}of {selfTestReport.total} · 0 skipped · {selfTestReport.consoleErrors} console error(s)
                {" "}({selfTestReport.results.length}/{selfTestReport.total} reported)
              </p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--surface2)]" aria-hidden="true">
                <div className="h-full bg-[var(--burgundy)] transition-all"
                  style={{ width: `${(selfTestReport.results.length / Math.max(1, selfTestReport.total)) * 100}%` }} />
              </div>
              {selfTestReport.results.filter((r) => r.status !== "pass").length > 0 && (
                <ul className="mt-2 space-y-1 text-sm">
                  {selfTestReport.results.filter((r) => r.status !== "pass").map((r) => (
                    <li key={r.type}>
                      <strong>{r.status.toUpperCase()}</strong> {r.name} ({r.type}) — {r.reason}
                    </li>
                  ))}
                </ul>
              )}
              <details className="mt-2 text-sm">
                <summary className="min-h-11 cursor-pointer font-bold">All {selfTestReport.results.length} per-part results</summary>
                <ul className="space-y-1">
                  {selfTestReport.results.map((r) => (
                    <li key={r.type}>
                      <strong>{r.status.toUpperCase()}</strong> {r.name} ({r.type}) — {r.steps.join(" · ")}
                    </li>
                  ))}
                </ul>
              </details>
            </>
          ) : (
            <p className="mt-1 text-sm">Starting…</p>
          )}
        </section>
      )}

      {/* Ideal idle bar (2026-12-20): header + toolbar are ONE sticky
          bar that never scrolls away and never scrolls internally.
          Desktop: brand/nav row, then one toolbar row. Phone: title
          row, primary row, secondary row. Labels never split. */}
      <div className="lab-top">
      <header className="text-black">
        <div className="lab-bar" role="toolbar" aria-label="KRIYAAVID Circuit Lab toolbar">
          <div className="lab-brand">
            <img src={crestUrl} width={48} height={48} alt="KRIYAAVID original circular crest"
              fetchPriority="high" decoding="sync" className="lab-crest" />
            <div className="lab-brand-text">
              <h1 className="lab-title">
                <span className="text-[var(--navy)]">KRIYAAVID</span> <span className="text-[var(--burgundy)]">Circuit Lab</span>
              </h1>
              <p className="lab-subtitle">STEM &amp; ROBOTICS · BUILD THE FUTURE · Std 3–12</p>
            </div>
          </div>
          <button type="button" id="projects-button" className={`${btnSecondary} lab-btn lab-nav lab-projects font-extrabold text-[var(--navy)]`}
            aria-label="Open Projects" title="568 projects — 250 Non-Microcontroller (No-Code), 71 Lessons, 100 New, 100 More, 30 Classic, 7 Examples, 10 Raspberry Pi" aria-expanded={showProjects}
            onClick={() => openProjects()}>
            Projects
          </button>
          <button type="button" className={`${btnSecondary} lab-btn lab-nav lab-mentor`} aria-pressed={showMentor}
            aria-label={showMentor ? "Hide mentor panel" : "Show mentor panel — step-by-step help"} title="Mentor tells you each step"
            onClick={() => (showCode && showMentor ? setShowCode(false) : showMentor ? closeMentor() : openMentor())}>
            Mentor
          </button>
          <button type="button" className={`${btnSecondary} lab-btn lab-nav lab-settings lab-head-secondary`} aria-expanded={showAppSettings}
            aria-label="Settings" title="Sound, text size and teacher settings" onClick={() => setShowAppSettings((v) => !v)}>
            <span className="lab-show-phone" aria-hidden="true">⚙</span><span className="lab-hide-phone">Settings</span>
          </button>
          <span className="lab-break lab-break-1" aria-hidden="true" />
          {!running ? (
            <button type="button" aria-label="Run simulation" title="Run your circuit" onClick={() => void run()}
              className="lab-btn lab-run inline-flex min-w-[92px] items-center justify-center gap-1.5 rounded-full bg-black font-extrabold text-white hover:bg-neutral-800">
              ▶ Run
            </button>
          ) : (
            <button type="button" aria-label="Stop simulation" title="Stop your circuit" onClick={() => stop("Stopped — old Serial values. Press ▶ Run for fresh values.", true)}
              className="lab-btn lab-run inline-flex min-w-[92px] items-center justify-center gap-1.5 rounded-full bg-[var(--burgundy)] font-extrabold text-white">
              ■ Stop
            </button>
          )}
          <span className="lab-break lab-break-mid" aria-hidden="true" />
          <button type="button" className={`${btnSecondary} lab-btn lab-reset lab-head-secondary`} aria-label="Reset simulation" title="Start the run again" onClick={resetSim}><span className="lab-hide-phone" aria-hidden="true">↺ </span>Reset</button>
          <button type="button" className={`${btnSecondary} lab-btn lab-sound lab-head-secondary`} aria-pressed={soundOn}
            aria-label={soundOn ? "Buzzer sound on — tap to mute" : "Buzzer sound muted — tap to unmute"}
            onClick={() => {
              if (lockedForStudent) { setStatus("Your teacher set this for the class."); return; }
              const next = !soundOn;
              setSoundOn(next);
              // Persist: a muted lab must stay muted after reload,
              // never surprise-beep in class (quiet level preserved).
              applySettings({ sound: next ? (settings.sound === "quiet" ? "quiet" : "on") : "off" });
              if (next) ensureAudio(true);
              setStatus(next ? "Buzzer sound ON — tone() and driven buzzers will beep while running." : "Buzzer sound muted.");
            }}>
            {soundOn ? "Sound" : "Muted"}
          </button>
          <label className="lab-speed lab-head-secondary">
            <span className="lab-hide-medium">Speed</span>
            <select aria-label={lockedForStudent ? "Simulation speed — locked by your teacher" : "Simulation speed"} value={speed} disabled={lockedForStudent}
              onChange={(e) => {
                if (lockedForStudent) { setStatus("Your teacher set this for the class."); return; }
                setSpeed(Number(e.target.value));
                applySettings({ simSpeed: Number(e.target.value) });
              }}
              className="lab-speed-select rounded-full border border-neutral-300 bg-white text-black">
              <option value={0.25}>0.25×</option>
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={2}>2×</option>
              <option value={4}>4×</option>
            </select>
          </label>
          <button type="button"
            className={`${emptyArm ? `${btn} bg-[var(--burgundy)] text-white` : btnSecondary} lab-btn lab-new`}
            aria-label="New empty bench — one tap, Undo restores" title="Clear the bench and start new"
            onClick={clearBench}>
            <>＋ New</>
          </button>
          <button type="button" className={`${btnSecondary} lab-btn lab-parts ${showPalette ? "lab-parts-open" : ""}`} aria-expanded={showPalette}
            aria-label={showPalette ? "Hide parts palette (bigger bench)" : "Show parts palette"}
            title="Show or hide parts" onClick={() => setShowPalette((v) => !v)}>＋ Parts</button>
          <button type="button" className={`${btnSecondary} lab-btn lab-code`} aria-expanded={showCode}
            aria-label={isReadyCodeProject
              ? (showCode && tab === "code" ? "Hide Blocks + Code panel (bigger bench)" : "Show Blocks + Code — ready code loaded, change it only if you want, Restore ready code anytime")
              : (showCode ? "Hide Blocks + Code panel (bigger bench)" : "Show Blocks + Code — editable")}
            title={isReadyCodeProject ? "Ready code loaded by default — Blocks + Code editable if you want, Restore ready code anytime" : "Blocks + Code — editable, synced both ways"}
            onClick={() => {
              if (showCode && (tab === "code" || tab === "blocks")) setShowCode(false);
              else { if (isReadyCodeProject) setBlocksTogether(true); setTab(isReadyCodeProject ? "code" : settings.blocksCode === "blocks" ? "blocks" : "code"); setShowCode(true); }
            }}>{isNoCodeBench ? "✓ No code" : isReadyCodeProject ? "✓ Ready code" : <>{'</>'} Code</>}{running && <span aria-hidden className="lab-code-live">● LIVE</span>}</button>
          <button type="button" className={`${btnSecondary} lab-btn lab-3d lab-3d-gold`} aria-pressed={bench3d}
            aria-label={bench3d ? "Switch to 2D wiring bench" : "Switch to realistic 3D bench"}
            onClick={() => {
              if (!bench3d) {
                layoutBefore3dRef.current = layoutRef.current;
                applyLayout("closeAll");
              } else if (layoutBefore3dRef.current) {
                setLayout(revalidateLayout(layoutBefore3dRef.current,
                  viewportWRef.current, window.innerHeight));
                layoutBefore3dRef.current = null;
              }
              setBench3d((v) => !v);
              setStatus(bench3d ? "2D wiring bench — drag pin to pin." : "Realistic 3D bench — drag to orbit, tap pins to wire, drag parts to move.");
            }}>
            {bench3d ? <>⬢ 2D</> : <>⬢ 3D</>}
          </button>
          <button type="button" className={`${btnSecondary} lab-btn lab-checks ${project.components.length === 0 ? "lab-checks-empty" : problems.length ? "lab-checks-bad" : guidance.length ? "lab-checks-advice" : advice.length ? "lab-checks-advice" : "lab-checks-good"}`}
            aria-label={project.components.length === 0 ? "Open Checks — bench is empty"
              : problems.length ? `Open Checks — ${problems.length} wiring problems`
              : guidance.length ? `Open Checks — still building, ${guidance.length} still to connect`
              : advice.length ? `Open Checks — can run, ${advice.length} real-life notes`
              : "Open Checks — all good"}
            onClick={() => openChecks()}>
            {project.components.length === 0 ? "Checks"
              : problems.length ? <>⚠ Checks <span aria-hidden className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--burgundy)] px-1.5 py-0.5 text-xs font-extrabold leading-none text-white">{problems.length}</span></>
              : guidance.length ? <>◐ Checks <span aria-hidden className="inline-flex min-w-6 items-center justify-center rounded-full bg-[var(--navy)] px-1.5 py-0.5 text-xs font-extrabold leading-none text-white">{guidance.length}</span></>
              : advice.length ? <>Checks <span aria-hidden className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#b45309] px-1.5 py-0.5 text-xs font-extrabold leading-none text-white">{advice.length}</span></>
              : "✓ Checks"}
            {teacherMode && deviceCounts ? (
              <span className="lab-hide-phone">{deviceCounts.fail > 0
                ? ` · Device FAIL`
                : ` · Device ${deviceCounts.auto + deviceCounts.boss}/29`}</span>
            ) : ""}
          </button>
          <button type="button" className={`${btnSecondary} lab-btn lab-save`} disabled={saveBusy}
            aria-label={saveBusy ? "Saving, please wait" : "Save my project"} title="Save your work"
            onClick={saveProjectLocal}>
            {saveBusy ? "Saving…" : "Save"}
          </button>
          <span className="lab-header-more-wrap">
            <button type="button" className={`${btnSecondary} lab-btn lab-header-more`} aria-expanded={headerMore}
              aria-label={headerMore ? "Close tools menu" : "Tools — Settings, Reset, Sound, Speed, New bench, 3D bench"}
              onClick={() => setHeaderMore((v) => !v)}>
              Tools {headerMore ? "▴" : "▾"}
            </button>
            {headerMore && (
              <>
                <span aria-hidden className="lab-menu-backdrop" onClick={() => setHeaderMore(false)} />
                <span className="lab-menu" role="menu" aria-label="Tools">
                  {([
                    ["Settings", ".lab-settings"], ["Reset simulation", ".lab-reset"],
                    [soundOn ? "Sound on — tap to mute" : "Sound muted — tap to unmute", ".lab-sound"],
                    ["New empty bench", ".lab-new"],
                    [bench3d ? "Switch to 2D bench" : "Switch to 3D bench", ".lab-3d"],
                    [showPalette ? "Hide parts palette" : "Show parts palette", ".lab-parts"],
                    [isReadyCodeProject ? (showCode ? "Hide Blocks + Code panel" : "Show Blocks + Code (ready code, editable if you want)") : (showCode ? "Hide Blocks + Code panel" : "Show Blocks + Code (editable)"), ".lab-code"],
                    [`Checks${problems.length && project.components.length > 0 ? ` (${problems.length} to fix)` : ""}`, ".lab-checks"],
                    ["Save my project", ".lab-save"],
                    ["Ecosystem links", ".lab-ecosystem"],
                  ] as const).map(([label, sel]) => (
                    <button key={sel} type="button" role="menuitem" className={`lab-menu-item ${[".lab-parts", ".lab-code", ".lab-checks", ".lab-save"].includes(sel) ? "lab-menu-phone-only" : ""}`}
                      aria-label={label}
                      onClick={() => { setHeaderMore(false); document.querySelector<HTMLElement>(sel)?.click(); }}>
                      {label}
                    </button>
                  ))}
                  <label className="lab-menu-item lab-menu-speed">
                    Speed
                    <select aria-label="Simulation speed (menu)" value={speed}
                      onChange={(e) => { if (!lockedForStudent) { setSpeed(Number(e.target.value)); applySettings({ simSpeed: Number(e.target.value) }); } }}
                      className="lab-speed-select rounded-[10px] border border-[#dde3ec] bg-white text-black">
                      <option value={0.25}>0.25×</option><option value={0.5}>0.5×</option>
                      <option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
                    </select>
                  </label>
                </span>
              </>
            )}
          </span>
          <button type="button" className={`${btnSecondary} lab-btn lab-ecosystem font-extrabold text-[var(--burgundy)]`}
            aria-label="Ecosystem links — Explore, Guides, Contact and social pages" title="KRIYAAVID ecosystem links"
            onClick={() => {
              // Close covering sheets first (phone Mentor sheet sits
              // over the footer), then scroll to the visible links.
              closeMentor(); setShowPalette(false); setShowCode(false);
              window.dispatchEvent(new Event("kriyaavid-open-ecosystem"));
              requestAnimationFrame(() => document.getElementById("kriyaavid-ecosystem")?.scrollIntoView({ behavior: "smooth", block: "start" }));
            }}>
            Ecosystem
          </button>
          <span className="lab-break lab-break-2" aria-hidden="true" />
        </div>
        {showAppSettings && (
          <div className="lab-settings-scroll mx-auto max-w-[880px] px-3 pb-3 sm:px-4" role="group" aria-label="Settings">
            <div className="lab-settings-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="lab-settings-head flex items-center gap-2">
                <h2 className="min-w-0 flex-1 text-base font-extrabold text-[var(--navy)]">Settings</h2>
                <button type="button" className={btnSecondary} aria-label="Close settings"
                  onClick={() => setShowAppSettings(false)}>
                  ✕ Close
                </button>
              </div>
              {teacherMode ? (
                <TeacherSettings
                  settings={settings}
                  onChange={(patch) => applySettings(patch)}
                  storageNote={settingsNote}
                  savedCount={Object.keys(saved).length}
                  canUndoClear={canUndoClear}
                  onExitTeacher={exitTeacherMode}
                  onOpenTeacherTools={() => {
                    setTeacherToolsOpen(true);
                    setShowCode(true);
                    setTab("checks");
                    setShowAppSettings(false);
                  }}
                  onExportAllSaved={exportAllSaved}
                  onClearSaved={clearSavedProjects}
                  onUndoClear={undoClearSaved}
                  onResetSettings={resetClassroomSettings}
                  onResetEverything={resetEverything}
                />
              ) : (
                <StudentSettings
                  soundOn={soundOn}
                  soundLocked={lockedForStudent}
                  onSound={(on) => {
                    setSoundOn(on);
                    applySettings({ sound: on ? (settings.sound === "quiet" ? "quiet" : "on") : "off" });
                    if (on) ensureAudio(true);
                    setStatus(on ? "Sound on." : "Sound off.");
                  }}
                  textSize={effTextSize}
                  onTextSize={(v) => { applySettings({ textSize: v }); setStatus(`Text size: ${v === "xs" ? "Extra small" : v === "xl" ? "Extra large" : v[0]?.toUpperCase() + v.slice(1)}. Normal is in the middle if you want it back.`); }}
                  simpleWords={effSimpleWords}
                  onSimpleWords={(on) => setSimpleOverride(on)}
                  teacherConfirm={teacherConfirm}
                  onTeacherEntry={() => setTeacherConfirm(true)}
                  onTeacherConfirm={() => {
                    setTeacherConfirm(false);
                    setTeacherMode(true);
                    teacherActivityRef.current = Date.now();
                    setStatus("Teacher mode is on. Classroom settings are below — they apply at once. Exit before handing the device to students.");
                  }}
                  onTeacherCancel={() => setTeacherConfirm(false)}
                />
              )}
            </div>
          </div>
        )}
        {teacherMode && (
          <div role="status" aria-label="Teacher tools on"
            className="lab-teacher-banner flex flex-wrap items-center gap-2 border-t-2 border-[var(--gold)] bg-[#fff3d6] px-3 py-1.5 text-sm font-extrabold text-[#7a5200] sm:px-4">
            <span className="min-w-0 flex-1">Teacher mode is on{settings.classLabel ? ` · ${settings.classLabel}` : ""}</span>
            {autoExitWarn && (
              <span role="alert" className="flex flex-wrap items-center gap-2">
                Teacher tools will turn off soon — tap to stay.
                <button type="button" className={btnPrimary} aria-label="Stay in teacher mode"
                  onClick={() => { teacherActivityRef.current = Date.now(); setAutoExitWarn(false); }}>
                  Stay
                </button>
              </span>
            )}
            <button type="button" className={btnPrimary}
              aria-label="Open teacher tools"
              onClick={() => { setTeacherToolsOpen(true); setShowCode(true); setTab("checks"); }}>
              Teacher tools
            </button>
            <button type="button" className={btnSecondary}
              aria-label="Exit teacher mode"
              onClick={exitTeacherMode}>
              Exit teacher mode
            </button>
          </div>
        )}
      </header>
      </div>

      {/* App grid: Components | bench minmax(0,1fr) | right panel
          (Mentor, with Sketch · Serial · Checks opening upon it).
          The bench never shrinks for Serial values. */}
      <main className="lab-main mx-auto grid max-w-[1920px] gap-2 px-2 py-0.5 sm:px-3"
        style={viewportW >= 1024 ? {
          // Classic three columns (before screenshot): Components
          // left, bench centre, Mentor right — from 1024px up.
          gridTemplateColumns: [
            // Panels fit law (boss Fire video: left/right cut off):
            // side columns shrink at tablet/small-desktop widths so
            // palette + bench + right panel always fit the viewport
            // with the bench dominant; full widths only when wide.
            showPalette ? (viewportW >= 1440 ? "308px" : viewportW >= 1280 ? "236px" : "192px") : viewportW >= 1440 ? "52px" : null,
            "minmax(0,1fr)",
            (layout.slot !== "closed" || layout.tabs)
              ? (viewportW >= 1440 ? "clamp(280px,25vw,380px)" : viewportW >= 1280 ? "clamp(244px,23vw,308px)" : "clamp(216px,23vw,264px)")
              : null,
          ].filter(Boolean).join(" "),
        } : undefined}>
        {/* Parts rail: palette collapsed form (52px, labelled) on wide
            screens; below 1440 the toolbar Parts button is the rail. */}
        {!showPalette && (
          <div className="order-1 hidden min-[1440px]:block">
            <button type="button" aria-expanded={false}
              aria-label="Show parts palette"
              className="flex min-h-44 w-[52px] flex-col items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-1 py-3 text-xs font-extrabold text-[var(--navy)]"
              onClick={() => setShowPalette(true)}>
              <span aria-hidden>＋</span>
              <span className="[writing-mode:vertical-rl]">Parts</span>
            </button>
          </div>
        )}
        {/* Palette */}
        <aside aria-labelledby="palette-heading" className={`lab-palette order-2 min-w-0 lg:order-1 ${showPalette ? "block" : "hidden"}`}>
          <div className="lab-palette-card flex h-full min-h-0 flex-col rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-2.5">
            <div className="lab-palette-head flex items-center gap-2">
              <div className="min-w-0">
                <h2 id="palette-heading" className="whitespace-nowrap text-base font-extrabold text-[var(--navy)]">Components</h2>
                <p className="lab-palette-total">{PALETTE.length} parts · {VARIANT_EXPANDED_TOTAL} forms</p>
              </div>
              <span className="ml-auto flex items-center">
                <button type="button" className="lab-text-action lab-palette-close" aria-label="Hide parts palette"
                  onClick={() => { closeVariantPicker(); setShowPalette(false); }}>✕</button>
              </span>
            </div>
            <p className="lab-palette-help text-xs text-[var(--dim)]">
              Tap a part to choose its variant, then Add. Drag or double-tap to place it. Tap 360° to see every side.
            </p>
            <label className="lab-palette-search mt-1.5 block">
              <span className="lab-search-label">Search parts</span>
              <span className="lab-search-wrap">
                <input type="search" aria-label="Search components" placeholder="e.g. red led, servo SG90"
                  className="w-full rounded-[10px] border border-[#dde3ec] bg-white px-3 text-base text-black"
                  value={paletteSearch} onChange={(e) => setPaletteSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") clearPaletteSearch(); }} />
                {paletteQuery && (
                  <button type="button" className="lab-search-clear" aria-label="Clear search — back to Common first"
                    onClick={clearPaletteSearch}>✕</button>
                )}
              </span>
              {paletteQuery && (
                <span className="lab-search-count" role="status">
                  {paletteMatchCount} part{paletteMatchCount === 1 ? "" : "s"} match “{paletteQuery}”
                </span>
              )}
            </label>
            <div className="lab-expand-row">
              <button type="button" aria-label="Expand all component groups"
                aria-pressed={collapsedGroups.size === 0} disabled={collapsedGroups.size === 0}
                onClick={() => { preservePaletteScroll(); setCollapsedGroups(new Set()); }}>Expand all</button>
              <button type="button" aria-label="Collapse all component groups"
                aria-pressed={collapsedGroups.size >= PART_GROUPS.length} disabled={collapsedGroups.size >= PART_GROUPS.length}
                onClick={() => { setCollapsedGroups(new Set(PART_GROUPS)); if (paletteScrollRef.current) paletteScrollRef.current.scrollTop = 0; }}>Collapse all</button>
            </div>
            <div className="lab-palette-scrollwrap">
              <div ref={paletteScrollRef} className="panel-scroll lab-palette-scroll min-h-0 flex-1 overflow-y-auto pr-0.5"
                onScroll={(e) => { paletteScrollTopRef.current = e.currentTarget.scrollTop; }}
                tabIndex={0} role="region" aria-label="Components list — scrollable, Common first, all categories">
                {!paletteQuery && visibleCommonPresets.length > 0 && (
                  <section aria-labelledby="common-parts-heading" className="lab-common-parts">
                    <h3 id="common-parts-heading" className="lab-common-heading">
                      <span>Common</span>
                      <span>{visibleCommonPresets.length}</span>
                    </h3>
                    <div className="lab-tile-grid mt-0.5">
                      {visibleCommonPresets.map((preset) => preset.type
                        ? renderPartTile({ tileKey: `common:${preset.id}`, type: preset.type, preset })
                        : renderWireTile(`common:${preset.id}`))}
                    </div>
                  </section>
                )}
                {PALETTE_GROUPS.map((group) => {
                  if (!paletteQuery && !paletteGroupAllowed(group)) return null; // search finds every part (OLED)
                  const order = GROUP_MEMBERS[group] ?? [];
                  const items = PALETTE.filter((t) => GROUP_OF[t] === group && paletteMatches(t, paletteQuery, group))
                    .sort((a, b) => (order.indexOf(a) < 0 ? 999 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 999 : order.indexOf(b)));
                  const showWire = group === "Breadboards & Wires" && wireMatchesSearch(paletteQuery);
                  const tileCount = items.length + (showWire ? 1 : 0);
                  const variantCount = items.reduce((sum, t) => sum + Math.max(1, variantOf(t)?.options.length ?? 1), 0) + (showWire ? 1 : 0);
                  if (tileCount === 0) return null;
                  const collapsed = !paletteQuery && collapsedGroups.has(group);
                  return (
                    <div key={group} className="lab-palette-group mt-2">
                      <h3>
                        <button type="button" aria-expanded={!collapsed}
                          aria-label={`${collapsed ? "Expand" : "Collapse"} ${group} components`}
                          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-1 text-left text-xs font-extrabold uppercase tracking-wide text-[var(--navy)]"
                          onClick={() => { preservePaletteScroll(); setCollapsedGroups((prev) => {
                            const next = new Set(prev);
                            if (next.has(group)) next.delete(group); else next.add(group);
                            return next;
                          }); }}>
                          <span>{group} <span className="font-bold normal-case tracking-normal text-[var(--dim)]">({tileCount} tiles · {variantCount} variants)</span></span>
                          <span aria-hidden>{collapsed ? "▸" : "▾"}</span>
                        </button>
                      </h3>
                      {!collapsed && (
                        <div className="lab-tile-grid mt-0.5">
                          {items.map((type) => renderPartTile({ tileKey: `part:${type}`, type }))}
                          {showWire && renderWireTile("part:wire")}
                        </div>
                      )}
                    </div>
                  );
                })}
                {paletteQuery && paletteMatchCount === 0 && (
                  <div className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-semibold" role="status">
                    <p>No parts match “{paletteQuery}”. Try: red led, servo SG90, LCD1602, ultrasonic, OLED, relay, soil…</p>
                    <button type="button" className={`${btnSecondary} mt-2`} onClick={clearPaletteSearch}>
                      Clear search — show Common and all {PALETTE.length} parts
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Bench */}
        <section ref={benchSectionRef} data-bench-region="true" aria-labelledby="bench-heading"
          aria-label={`Bench, ${project.components.length} part${project.components.length === 1 ? "" : "s"}, ${project.wires.length} wire${project.wires.length === 1 ? "" : "s"}, simulation ${running ? "running" : serialStale ? "stopped, Serial STALE" : "stopped"}`}
          className={`lab-bench-section order-1 min-w-0 bg-[var(--bg)] lg:order-2 ${wireMode ? "lab-wire-mode" : ""}`}>
          {/* Mobile vertical game mode: Mentor quest strip. Level and
              stars are derived from the real bench — never fake. */}
          <div className="lab-quest" role="status" aria-label="Mentor quest progress">
            {(() => {
              const placed = project.components.length > 0;
              const wired = project.wires.length > 0;
              const checksClean = placed && wired && problems.length === 0 && guidance.length === 0;
              const ranFresh = running && !serialStale && problems.length === 0;
              const observed = ranFresh && serial.length > 1;
              // Stars only for verified milestones: Checks-clean
              // wiring, fresh successful Run, real observation.
              const stars = [checksClean, ranFresh, observed].filter(Boolean).length;
              const level = !placed ? 1 : !wired ? 2 : !ranFresh ? 3 : 4;
              const questText = !placed ? "Tap Parts, add a board"
                : !wired ? "Tap a pin, then tap a pin"
                : !ranFresh ? "Press the big ▶ Run button"
                : "It runs! Watch it, then try a change";
              return (<>
                <span className="lab-quest-level">Level {level}</span>
                <span className="lab-quest-text">{questText}</span>
                <span className="lab-quest-stars" aria-label={`${stars} of 3 quest stars earned`}>
                  {[0, 1, 2].map((i) => <span key={i} aria-hidden className={i < stars ? "lab-star-on" : "lab-star-off"}>★</span>)}
                </span>
                <button type="button" className="lab-quest-mentor" aria-label="Open Mentor quest help"
                  onClick={() => openMentor()}>Mentor</button>
                {ranFresh && serialGen && (
                  <span key={serialGen.run} className="lab-confetti" aria-hidden>
                    {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 53) % 100}%`, animationDelay: `${(i % 6) * 90}ms`, background: ["#c9a227", "#7a1e2b", "#102a5c", "#1e7a46"][i % 4] }} />)}
                  </span>
                )}
              </>);
            })()}
          </div>
          <div className="lab-bench-card relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1">
            <div className="bench-tools relative flex min-w-0 flex-wrap items-center gap-1.5 px-1 sm:gap-2">
              <h2 id="bench-heading" tabIndex={-1} title={project.name}
                className="lab-project-name min-w-0 text-base font-extrabold text-[var(--navy)]">
                {project.name}
              </h2>
              <button type="button" className={btnSecondary} aria-label={pastRef.current.length === 0 ? "Undo — nothing to undo yet" : "Undo"} title={pastRef.current.length === 0 ? "Nothing to undo yet" : "Undo last change"} data-reason={pastRef.current.length === 0 ? "Nothing to undo yet" : undefined} disabled={pastRef.current.length === 0} onClick={undo}>↩<span className="hidden min-[1600px]:inline"> Undo</span></button>
              <button type="button" className={btnSecondary} aria-label={futureRef.current.length === 0 ? "Redo — nothing to redo yet" : "Redo"} title={futureRef.current.length === 0 ? "Nothing to redo yet" : "Redo last undone change"} data-reason={futureRef.current.length === 0 ? "Nothing to redo yet" : undefined} disabled={futureRef.current.length === 0} onClick={redo}>↪<span className="hidden min-[1600px]:inline"> Redo</span></button>
              <button type="button" className={`${btnSecondary} min-h-11 min-w-11`} aria-label="Zoom in" disabled={view.k >= 2.5}
                onClick={() => { viewDirtyRef.current = true; setView((v) => { const k = Math.min(2.5, v.k * 1.15); const r = k / v.k; return clampView({ k, x: v.x * r, y: v.y * r }); }); }}>＋ Zoom</button>
              <button type="button" className={`${btnSecondary} min-h-11 min-w-11`} aria-label="Zoom out" disabled={view.k <= 0.25}
                onClick={() => { viewDirtyRef.current = true; setView((v) => { const k = Math.max(0.25, v.k / 1.15); const r = k / v.k; return clampView({ k, x: v.x * r, y: v.y * r }); }); }}>－</button>
              <button type="button" className={`${btnSecondary} lab-see-whole`} aria-label="See whole circuit — fit it in the bench"
                title="Fit the whole circuit on the bench" onClick={() => {
                  fitTo(project, true);
                  // The bench box can sit below the fold (header +
                  // toolbar above it) — "See whole" must also bring
                  // the whole bench on screen, breadboard lower
                  // rows and minus rail included.
                  benchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  setStatus("Whole circuit in view.");
                }}>See whole</button>
              <span className="lab-zoom-pct text-sm font-bold text-[var(--dim)]" aria-live="polite" aria-label={`Zoom ${Math.round(view.k * 100)} percent`}>
                {Math.round(view.k * 100)}%
              </span>
              <span className="lab-bench-more-wrap">
                <button type="button" className={btnSecondary} aria-expanded={benchMore}
                  aria-label={benchMore ? "Close arrange menu" : "Arrange — Separate parts, Arrange neatly, Bigger bench"}
                  onClick={() => setBenchMore((v) => !v)}>
                  Arrange {benchMore ? "▴" : "▾"}
                </button>
                {benchMore && (
                  <>
                    <span aria-hidden className="lab-menu-backdrop" onClick={() => setBenchMore(false)} />
                    <span className="lab-menu lab-menu-bench" role="menu" aria-label="Arrange">
                      <button type="button" role="menuitem" className="lab-menu-item"
                        aria-label="Separate parts — spread all parts so nothing hides"
                        onClick={() => { setBenchMore(false); spreadOut(); }}>
                        Separate parts
                      </button>
                      <button type="button" role="menuitem" className="lab-menu-item"
                        aria-label="Arrange neatly — parts into zones"
                        onClick={() => { setBenchMore(false); tidyBench(); }}>
                        Arrange neatly
                      </button>
                      <button type="button" role="menuitem" className="lab-menu-item"
                        aria-label="Bigger bench — close drawers and go fullscreen where available"
                        onClick={() => {
                          setBenchMore(false);
                          applyLayout("biggerBench");
                          fitTo(project);
                          setStatus("Bigger bench — drawers closed, fitting the whole circuit.");
                          const el = benchSectionRef.current;
                          if (el && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
                          else if (el?.requestFullscreen) void el.requestFullscreen().catch(() => setStatus("Bigger bench — drawers closed, fitting the whole circuit. Fullscreen is not available here."));
                          else setStatus("Bigger bench — drawers closed, fitting the whole circuit.");
                        }}>
                        Bigger bench
                      </button>
                    </span>
                  </>
                )}
              </span>
            </div>
            <div className="lab-bench-table-wrap relative">
            {bench3d ? (
              <div className="lab-bench-table relative mt-1 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[#f5efdc]">
                <Suspense fallback={<p role="status" className="px-3 py-10 text-center text-sm font-bold text-[var(--navy)]">Loading 3D bench…</p>}>
                <Bench3D
                  project={project}
                  brightness={new Map([...ledStates].map(([id, st]) => [id, st.brightness]))}
                  pressed={pressed}
                  oledLines={oledLines}
                  selectedId={selectedId}
                  selectedWireId={selectedWireId}
                  pendingPin={pendingPin}
                  resetSignal={0}
                  onSelect={setSelectedId}
                  onSelectWire={setSelectedWireId}
                  onPinClick={onPinClick}
                  onMove={(id, x, z, phase) => {
                    if (phase === "start") {
                      dragRef.current = {
                        kind: "comp", id, dx: 0, dz: 0,
                        start: projectRef.current, moved: false,
                        sx: 0, sy: 0, groupIds: [id], startX: x, startZ: z,
                      };
                      setDraggingComp(true);
                    } else if (phase === "move") {
                      if (dragRef.current?.kind === "comp") dragRef.current.moved = true;
                      setProject((prev) => ({ ...prev, components: prev.components.map((c) => (c.id === id ? { ...c, x, z } : c)) }));
                    } else if (phase === "end") {
                      const drag = dragRef.current;
                      dragRef.current = null;
                      setDraggingComp(false);
                      if (drag?.kind === "comp" && drag.moved) {
                        const { project: settled, slid } = resolveDrop(snapIfEnabled(projectRef.current, [id]), [id]);
                        if (slid) {
                          setProject(settled);
                          setStatus("Moved here so parts don't hide each other — every part sits separately, freely.");
                        }
                        pastRef.current = [...pastRef.current.slice(-99), drag.start];
                        futureRef.current = [];
                        setHistTick((n) => n + 1);
                      }
                    }
                  }}
                  onButtonPress={(id, isPressed) => { if (isPressed) ensureAudio(); setPressed((prev) => {
                    const next = new Set(prev);
                    if (isPressed) next.add(id); else next.delete(id);
                    return next;
                  }); }}
                  onPotChange={(id, value) => updateComp(id, { props: { value } }, false)}
                />
                </Suspense>
                <p className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
                  3D bench · drag to orbit 360° · tap a pin, tap its partner to wire · same netlist + Serial truth as 2D
                </p>
              </div>
            ) : (
            <div className="lab-bench-svgwrap">
            <svg
              ref={svgCallbackRef}
              data-bench-svg="true"
              role="region"
              aria-label={`Bench, ${project.components.length} part${project.components.length === 1 ? "" : "s"}, ${project.wires.length} wire${project.wires.length === 1 ? "" : "s"}, simulation ${running ? "running" : serialStale ? "stopped, Serial STALE" : "stopped"}. Drag empty bench to move the view. Use the Zoom in and Zoom out buttons to change zoom. Components and pins are tappable; use the palette to add parts.`}
              viewBox={`-5.4 ${-vbH / 2} 10.8 ${vbH}`}
              className="lab-bench-table w-full touch-none select-none overflow-hidden rounded-xl border border-[var(--border)] bg-[#fffdf0]" data-bench-table="true"
              style={{ WebkitTouchCallout: "none" }}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDownCapture={(e) => {
                pointersRef.current.set(e.pointerId, [e.clientX, e.clientY]);
                if (pointersRef.current.size === 2) {
                  // Second finger down: pinch zoom/pan takes over; cancel
                  // any one-finger drag so nothing jumps.
                  const pts = [...pointersRef.current.values()];
                  const a = pts[0] ?? [0, 0];
                  const b = pts[1] ?? [0, 0];
                  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
                  pinchRef.current = {
                    dist: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])),
                    benchMid: toBench(mid[0], mid[1]),
                    k: view.k,
                  };
                  // Declared policy: pinch cancels any one-finger drag
                  // and restores its origin; pinch then owns zoom/pan.
                  if (dragRef.current?.kind === "wire" || dragRef.current?.kind === "endpoint") setPendingPin(null);
                  if (dragRef.current?.kind === "comp" && dragRef.current.moved) {
                    clearDragTransformsRef.current?.();
                    setProject(dragRef.current.start);
                  }
                  dragRef.current = null;
                  setDraggingComp(false);
                  dragLabelRef.current = null;
                  setWireHover(null);
                }
              }}
              onPointerMoveCapture={(e) => {
                if (pointersRef.current.has(e.pointerId)) {
                  pointersRef.current.set(e.pointerId, [e.clientX, e.clientY]);
                }
                const pinch = pinchRef.current;
                if (pinch && pointersRef.current.size >= 2) {
                  const pts = [...pointersRef.current.values()];
                  const a = pts[0] ?? [0, 0];
                  const b = pts[1] ?? [0, 0];
                  const dist = Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]));
                  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
                  const [mx, my] = clientToSvg(mid[0], mid[1]);
                  const k = pinchScale(pinch.k, pinch.dist, dist);
                  viewDirtyRef.current = true;
                  setView(clampView({
                    k,
                    x: mx - k * pinch.benchMid[0],
                    y: my - k * pinch.benchMid[1],
                  }));
                }
              }}
              onPointerUpCapture={(e) => {
                pointersRef.current.delete(e.pointerId);
                if (pointersRef.current.size < 2) pinchRef.current = null;
              }}
              onPointerCancelCapture={(e) => {
                pointersRef.current.delete(e.pointerId);
                if (pointersRef.current.size < 2) pinchRef.current = null;
              }}
              onPointerDown={(e) => {
                if (pinchRef.current) return;
                const [sx, sy] = clientToSvg(e.clientX, e.clientY);
                dragRef.current = { kind: "pan", sx, sy, vx: view.x, vy: view.y };
                setSelectedId(null);
                setSelectedWireId(null);
              }}
              onPointerMove={(e) => scheduleBenchMove(e.clientX, e.clientY, e.pointerType)}
              onPointerUp={(e) => finishPointer(e.clientX, e.clientY)}
              onPointerCancel={() => {
                const drag = dragRef.current;
                if (drag?.kind === "wire" || drag?.kind === "endpoint") setPendingPin(null);
                if (drag?.kind === "comp" && drag.moved) {
                  clearDragTransformsRef.current?.();
                  setProject(drag.start);
                }
                dragRef.current = null;
                setDraggingComp(false);
                dragLabelRef.current = null;
                setWireHover(null);
              }}
              onPointerLeave={() => setHoverCompId(null)}
              onWheel={(e) => {
                // Wheel NEVER zooms the bench. Ctrl/Cmd+wheel (trackpad
                // pinch) is swallowed so it cannot zoom either; plain
                // wheel is left alone to scroll panels/page naturally.
                if (e.ctrlKey || e.metaKey) e.preventDefault();
              }}
              onDoubleClick={(e) => e.preventDefault()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const type = e.dataTransfer.getData("text/kriyaavid-comp") as CompType;
                const variant = e.dataTransfer.getData("text/kriyaavid-variant");
                if (type && PALETTE.includes(type)) {
                  addComponent(type, toBench(e.clientX, e.clientY),
                    variant && variant.length <= 40 ? variant : undefined);
                }
              }}
            >
              <defs>
                <pattern id="bench-grid" width={0.5} height={0.5} patternUnits="userSpaceOnUse">
                  <rect width={0.5} height={0.5} fill="#fffdf0" />
                  <circle cx={0.25} cy={0.25} r={0.03} fill="#d9c9a3" />
                </pattern>
                {/* OLED pixel grid: real 128×64 dot matrix texture */}
                <pattern id="oled-pixels" width={0.055} height={0.055} patternUnits="userSpaceOnUse">
                  <rect width={0.055} height={0.055} fill="none" />
                  <rect width={0.04} height={0.04} fill="#ffffff" opacity={0.05} />
                </pattern>
                {/* Realistic shading: PCB sheen, metal, plastic, LED dome, soft shadow */}
                <linearGradient id="pcb-sheen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
                  <stop offset="45%" stopColor="#ffffff" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                </linearGradient>
                <linearGradient id="metal-pin" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7d8590" />
                  <stop offset="45%" stopColor="#e8ecf4" />
                  <stop offset="100%" stopColor="#6b7280" />
                </linearGradient>
                <radialGradient id="led-dome" cx="0.35" cy="0.3" r="0.85">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="35%" stopColor="#ffffff" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
                </radialGradient>
                <filter id="part-shadow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="0.05" dy="0.09" stdDeviation="0.055" floodColor="#3a2c10" floodOpacity="0.35" />
                </filter>
                {/* Shared material gradients (materials.ts classes, 2D form):
                    gold pins, epoxy ICs, display glass, ceramic, plastic */}
                <linearGradient id="gold-pin" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffe9a8" />
                  <stop offset="38%" stopColor="#d4a017" />
                  <stop offset="72%" stopColor="#8a6d1a" />
                  <stop offset="100%" stopColor="#e8c85a" />
                </linearGradient>
                <linearGradient id="epoxy-face" x1="0" y1="0" x2="0.55" y2="1">
                  <stop offset="0%" stopColor="#3d4457" />
                  <stop offset="42%" stopColor="#1c2027" />
                  <stop offset="100%" stopColor="#0b0d11" />
                </linearGradient>
                <linearGradient id="glass-face" x1="0" y1="0" x2="0.7" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
                  <stop offset="30%" stopColor="#ffffff" stopOpacity="0.1" />
                  <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
                </linearGradient>
                <linearGradient id="ceramic-body" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f0d9ae" />
                  <stop offset="42%" stopColor="#d9b380" />
                  <stop offset="100%" stopColor="#a87f4c" />
                </linearGradient>
                <linearGradient id="plastic-blue" x1="0" y1="0" x2="0.55" y2="1">
                  <stop offset="0%" stopColor="#5b84e8" />
                  <stop offset="45%" stopColor="#2456c8" />
                  <stop offset="100%" stopColor="#16336e" />
                </linearGradient>
                <linearGradient id="plastic-red" x1="0" y1="0" x2="0.55" y2="1">
                  <stop offset="0%" stopColor="#e85a5a" />
                  <stop offset="45%" stopColor="#c62828" />
                  <stop offset="100%" stopColor="#6e1414" />
                </linearGradient>
                <radialGradient id="contact-shadow" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0%" stopColor="#241c0c" stopOpacity="0.36" />
                  <stop offset="62%" stopColor="#241c0c" stopOpacity="0.17" />
                  <stop offset="100%" stopColor="#241c0c" stopOpacity="0" />
                </radialGradient>
                {/* Hard clip: no component, halo or preview paints outside the bench */}
                <clipPath id="bench-clip">
                  <rect x={-5.4} y={-vbH / 2} width={10.8} height={vbH} />
                </clipPath>
              </defs>
              <g clipPath="url(#bench-clip)">
              <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
                <rect x={-16} y={-14} width={32} height={28} fill="url(#bench-grid)" />
                <rect x={-16} y={-14} width={32} height={28} fill="url(#glass-face)" opacity={0.35} pointerEvents="none" />
                {/* Wires behind parts, in separate orthogonal lanes;
                    endpoints, dots and labels render on top. */}
                {project.wires.map((w) => {
                  const route = wireRoutes.get(w.id);
                  if (!route) return null;
                  const d = route.path;
                  const isSel = w.id === selectedWireId;
                  const isHover = w.id === hoverWireId;
                  const dim = (hoverWireId !== null && !isHover) || (selectedWireId !== null && !isSel && hoverWireId === null);
                  const fc = project.components.find((x) => x.id === w.from.comp);
                  const tc = project.components.find((x) => x.id === w.to.comp);
                  const wireName = `${fc ? compLabel(fc) : ""} ${w.from.pin} → ${tc ? compLabel(tc) : ""} ${w.to.pin}`;
                  return (
                    <g key={w.id} opacity={dim ? 0.32 : 1}>
                      <path d={d} fill="none" stroke="transparent" strokeWidth={0.34}
                        style={{ cursor: "grab" }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerEnter={() => setHoverWireId(w.id)}
                        onPointerLeave={() => setHoverWireId((cur) => (cur === w.id ? null : cur))}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedWireId(w.id);
                          setSelectedId(null);
                          setStatus(`Wire selected: ${wireName}. Delete it or change its colour below.`);
                        }}>
                        <title>{`Wire ${wireName} — tap to select`}</title>
                      </path>
                      {(isSel || isHover) && <path data-wire-d={w.id} d={d} fill="none" stroke="#7a1e2b" strokeWidth={0.17} strokeLinecap="round" strokeLinejoin="round" opacity={0.5} pointerEvents="none" />}
                      <path data-wire-d={w.id} d={d} fill="none" stroke="#000000" strokeWidth={0.085} strokeLinecap="round" strokeLinejoin="round" opacity={0.28} pointerEvents="none" />
                      <path data-wire-d={w.id} d={d} fill="none" stroke={w.color} strokeWidth={isHover || isSel ? 0.085 : 0.062} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
                      <path data-wire-d={w.id} d={d} fill="none" stroke="#ffffff" strokeWidth={0.02} strokeLinecap="round" strokeLinejoin="round" opacity={0.4} pointerEvents="none" transform="translate(-0.012 -0.016)" />
                    </g>
                  );
                })}
                {project.components.map((c) => renderComp(c, "body"))}
                {project.components.map((c) => renderComp(c, "labels"))}
                <g pointerEvents="none">
                {/* Hovered/selected wire: name it, ring both endpoints */}
                  {(() => {
                    const w = project.wires.find((x) => x.id === (hoverWireId ?? selectedWireId));
                    if (!w) return null;
                    const route = wireRoutes.get(w.id);
                    const a = pinWorld(project, w.from);
                    const b = pinWorld(project, w.to);
                    if (!route || !a || !b) return null;
                    void route;
                    // No on-bench wire name text (boss Fire video):
                    // the full "ESP32 Board (virtual) GPIO21 → OLED
                    // SSD1306 · 0.96\" I2C SDA" line duplicated the
                    // part names and garbled over pin pills. Rings
                    // mark both ends; the wire's full name lives in
                    // the status line + below-bench wire controls.
                    return (
                      <g>
                        <circle cx={a[0]} cy={a[1]} r={0.24} fill="none" stroke="#7a1e2b" strokeWidth={0.055} />
                        <circle cx={b[0]} cy={b[1]} r={0.24} fill="none" stroke="#1e7a46" strokeWidth={0.055} />
                      </g>
                    );
                  })()}
                </g>
                {/* Selected wire drag-end handles, above everything */}
                {selectedWire && (["from", "to"] as const).map((end) => {
                  const mine = end === "from" ? selectedWire.from : selectedWire.to;
                  const other = end === "from" ? selectedWire.to : selectedWire.from;
                  const pos = pinWorld(project, mine);
                  if (!pos) return null;
                  return (
                    <g key={end}>
                      <circle cx={pos[0]} cy={pos[1]} r={0.34} fill="transparent"
                        role="button" tabIndex={0}
                        aria-label={`Drag wire end from pin ${mine.pin} to another pin`}
                        style={{ cursor: "grab", touchAction: "none" }}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          if (pinchRef.current) return;
                          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                          dragRef.current = {
                            kind: "endpoint", wireId: selectedWire.id, end, other,
                            sx: e.clientX, sy: e.clientY, moved: false,
                          };
                          setPendingPin(other);
                          setPointer(toBench(e.clientX, e.clientY));
                          setStatus(`Moving wire end from ${mine.pin} — drag to the new pin and release. Release on empty bench cancels.`);
                        }}>
                        <title>{`Drag to move this wire end from ${mine.pin}`}</title>
                      </circle>
                      <circle cx={pos[0]} cy={pos[1]} r={0.2} fill="none"
                        stroke="#7a1e2b" strokeWidth={0.055} pointerEvents="none" />
                      {/* No "drag end" text on the board — it garbled
                          over pin pills; instruction is below bench. */}
                    </g>
                  );
                })}
                {pendingPin && pointer && (() => {
                  const a = pinWorld(project, pendingPin);
                  if (!a) return null;
                  const snap = wireHover ? pinWorld(project, wireHover) : null;
                  const end = snap ?? pointer;
                  return (
                    <g pointerEvents="none">
                      <path d={wirePath(a, end)} fill="none" stroke={wireColor}
                        strokeWidth={snap ? 0.1 : 0.07}
                        strokeDasharray={snap ? undefined : "0.16 0.1"}
                        strokeLinecap="round" />
                      <circle cx={a[0]} cy={a[1]} r={0.2} fill="none" stroke="#e63946" strokeWidth={0.05} />
                      {snap && wireHover && (
                        <circle cx={snap[0]} cy={snap[1]} r={0.26} fill="none" stroke="#1e7a46" strokeWidth={0.06}>
                          <animate attributeName="r" values="0.22;0.3;0.22" dur="0.9s" repeatCount="indefinite" />
                        </circle>
                      )}
                    </g>
                  );
                })()}
                {mentorGhost && (() => {
                  const a = pinWorld(project, mentorGhost.from);
                  const b = pinWorld(project, mentorGhost.to);
                  if (!a || !b) return null;
                  return (
                    <g pointerEvents="none" aria-hidden="true">
                      <path d={wirePath(a, b)} fill="none" stroke="#7a1e2b"
                        strokeWidth={0.07} strokeDasharray="0.18 0.12" strokeLinecap="round" opacity={0.9} />
                      <circle cx={a[0]} cy={a[1]} r={0.24} fill="none" stroke="#7a1e2b" strokeWidth={0.055}>
                        <animate attributeName="r" values="0.2;0.3;0.2" dur="1s" repeatCount="indefinite" />
                      </circle>
                      <circle cx={b[0]} cy={b[1]} r={0.24} fill="none" stroke="#1e7a46" strokeWidth={0.055}>
                        <animate attributeName="r" values="0.2;0.3;0.2" dur="1s" repeatCount="indefinite" />
                      </circle>
                    </g>
                  );
                })()}
                {/* pin hit targets above wires so wiring taps always land */}
                {project.components.flatMap((c) =>
                  pinDefs(c.type).map((pin) => {
                    const [lx, lz] = pinLocalRotated(c, pin);
                    return (
                      <circle
                        key={`hit-${c.id}-${pin}`}
                        cx={c.x + lx} cy={c.z + lz}
                        r={pendingPin && c.type === "breadboard" ? 0.18 : pinHitRadius(c.type)}
                        fill="transparent"
                        role={c.type === "breadboard" ? undefined : "button"}
                        aria-label={c.type === "breadboard" ? undefined : `${compLabel(c)} pin ${displayPinName(pin)}`}
                        data-pin-dot={pin}
                        data-pin-comp={c.id}
                        tabIndex={c.type === "breadboard" ? -1 : 0}
                        style={{ cursor: pendingPin ? "crosshair" : "grab", touchAction: "none" }}
                        onPointerDown={(e) => onPinPointerDown({ comp: c.id, pin }, e)}
                        onPointerEnter={() => setHoverPin({ comp: c.id, pin })}
                        onPointerLeave={() => setHoverPin((h) => (h?.comp === c.id && h.pin === pin ? null : h))}
                        onFocus={() => setHoverPin({ comp: c.id, pin })}
                        onBlur={() => setHoverPin((h) => (h?.comp === c.id && h.pin === pin ? null : h))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onPinClick({ comp: c.id, pin });
                          }
                        }}
                      />
                    );
                  }),
                )}
              </g>
              </g>
            </svg>
            <BoardLabels
              project={project} plan={labelPlan} view={view} vbH={vbH}
              benchPx={benchPx} selectedId={selectedId}
              focusedId={focusedBoardId}
              wirePaths={[...wireRoutes.values()].map((r) => r.points)}
              pendingCompId={pendingPin?.comp ?? null}
              projector={settings.projector}
              pinLabelsMode={effPinLabels} partLabelsMode={effPartLabels}
              onReadPins={(id) => { if (Date.now() - lastCompDragMovedAtRef.current < 350) return; setSelectedId(id); setReadPinsQuery(""); setReadPinsId(id); }}
              onNamePointerDown={(id, e) => {
                const c = projectRef.current.components.find((x) => x.id === id);
                if (!c || pinchRef.current) return;
                e.stopPropagation();
                (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                const [bx, bz] = toBench(e.clientX, e.clientY);
                const groupIds = c.type === "breadboard"
                  ? [c.id, ...seatedOnBreadboard(projectRef.current, c).map((x) => x.id)]
                  : [c.id];
                dragRef.current = {
                  kind: "comp", id: c.id, dx: bx - c.x, dz: bz - c.z,
                  start: projectRef.current, moved: false,
                  sx: e.clientX, sy: e.clientY, groupIds, startX: c.x, startZ: c.z,
                };
                setSelectedId(c.id);
                setSelectedWireId(null);
              }}
            />
            </div>
            )}
            {project.components.length === 0 && (
              /* Clean empty bench (boss 2026-12-21): NO starter card
                 covering the bench, no extra buttons — one faint
                 hint line only; Projects / ＋ Parts / Mentor live
                 in the toolbar. pointer-events-none so the bench
                 itself is always touchable. */
              <p className="pointer-events-none absolute left-1/2 top-1/2 z-10 w-[min(420px,calc(100%-32px))] -translate-x-1/2 -translate-y-1/2 text-center text-[15px] font-bold leading-relaxed text-[var(--dim)]"
                role="status">
                Empty bench. Tap <span className="text-[var(--navy)]">Projects</span> to pick a lesson
                or one of the <span className="text-[var(--navy)]">250 Non-Microcontroller projects</span>,
                or <span className="text-[var(--navy)]">＋ Parts</span> to add parts.
              </p>
            )}
            </div>
            {/* Selected-part card BELOW the bench (boss video
                Lesson 21): quick-connect + actions + all settings in
                flow after the bench table, never a popup covering
                the breadboard/parts. Escape or × closes it. */}
            {selected && (() => {
              const suggestions = quickConnectSuggestions(project, selected.id);
              const wiredAny = project.wires.some((w) => w.from.comp === selected.id || w.to.comp === selected.id);
              const hasBoard = project.components.some((c) => BOARD_TYPES.has(c.type));
              return (
              <div className="lab-part-card panel-scroll mt-2 max-h-[min(460px,65dvh)] w-full overflow-y-auto rounded-2xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-2" data-part-card-below-bench="true" role="group" aria-label={`${compLabel(selected)} card`}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <strong className="block break-words text-sm">{exactPartName(selected)}{compLabel(selected) !== exactPartName(selected) ? ` · ${compLabel(selected)}` : ""}</strong>
                    <span className="block text-xs font-bold text-[var(--navy)]">Exact variant: {exactPartSpec(selected)}</span>
                    <span className="block text-xs text-[var(--dim)]">{COMP_META[selected.type].spec}</span>
                  </div>
                  <button type="button" aria-label="Close part card"
                    className="inline-flex min-h-11 min-w-11 flex-none items-center justify-center rounded-full bg-black text-base font-extrabold text-white"
                    onClick={() => { setSelectedId(null); setShowSettings(false); }}>
                    ×
                  </button>
                </div>
                {selected.type === "breadboard" && !(selected.props.variant ?? "").includes("perfboard") && (
                  <div className="mt-1 rounded-lg bg-[#eaf2ff] px-2 py-1.5 text-xs font-semibold text-[var(--navy)]">
                    <strong>How a breadboard connects:</strong> red <strong>+ rail</strong> = power (wire board 5V here),
                    blue <strong>− rail</strong> = GND (wire board GND here). Holes <strong>a–e</strong> in one column are joined;
                    <strong> f–j</strong> in one column are joined; the <strong>centre gap</strong> separates a–e from f–j.
                    Rails run the full length. Tap a hole to start a wire from it.
                  </div>
                )}
                {!wiredAny && !BOARD_TYPES.has(selected.type) && selected.type !== "breadboard" && (
                  <p className="mt-1 rounded-lg bg-[#fdf0f0] px-2 py-1 text-xs font-bold text-[#c62828]">
                    🔴 Not wired — Simulate is blocked until this part is connected.
                  </p>
                )}
                <div className="mt-2">
                  <strong className="text-sm text-[var(--navy)]">⚡ Quick connect</strong>
                  {quickConnectNote(project, selected.id) && (
                    <p className="mt-1 rounded-lg bg-[var(--surface2)] px-2 py-1 text-xs font-semibold text-[var(--navy)]">
                      {quickConnectNote(project, selected.id)}
                    </p>
                  )}
                  {suggestions.length > 0 ? (
                    <ul className="mt-1 space-y-1.5 pr-1" aria-label="Quick connect suggestions">
                      {suggestions.map((sug) => (
                        <li key={`${sug.fromPin}-${sug.toComp}-${sug.toPin}`}>
                          <button type="button"
                            aria-label={`Quick connect ${sug.label}`}
                            className="min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 py-1.5 text-left text-black hover:border-black"
                            onClick={() => quickConnect(selected.id, sug.fromPin, sug.toComp, sug.toPin, sug.viaResistor)}>
                            <span className="block text-sm font-extrabold">⚡ {sug.label}</span>
                            <span className="block text-xs text-[var(--dim)]">{sug.reason}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs font-semibold text-[var(--dim)]">
                      {!hasBoard && !BOARD_TYPES.has(selected.type)
                        ? "Add a Controller Board first — then quick-connect suggestions appear here."
                        : wiredAny
                          ? "✓ No unwired pins need a suggestion — drag pin to pin for any extra wires."
                          : "No safe automatic suggestion for this part — drag pin to pin to wire it by hand."}
                    </p>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" className={btnSecondary}
                    aria-label={`Read pins on ${compLabel(selected)} — big pin table`}
                    onClick={() => { setReadPinsQuery(""); setReadPinsId(selected.id); }}>
                    🔎 Read pins
                  </button>
                  <button type="button" className={btnSecondary}
                    aria-label={`Rotate ${compLabel(selected)}`}
                    onClick={() => {
                      const rotated: Comp = { ...selected, props: { ...selected.props, rotation: ((selected.props.rotation ?? 0) + 90) % 360 } };
                      const nextProj = { ...project, components: project.components.map((c) => (c.id === selected.id ? rotated : c)) };
                      const { project: settled, slid } = resolveDrop(nextProj, [selected.id]);
                      commit(settled);
                      setStatus(slid
                        ? `${compLabel(selected)} rotated and moved to free space so parts don't hide each other.`
                        : `${compLabel(selected)} rotated.`);
                    }}>
                    ⟳ Rotate
                  </button>
                  <button type="button" className={btnSecondary}
                    aria-label={`Duplicate ${compLabel(selected)}`}
                    onClick={() => {
                      const dupSpot = nearestFreeSpot(project, selected,
                        [selected.x + COMP_META[selected.type].w + 0.9, selected.z],
                        new Set());
                      const copy: Comp = { ...selected, id: uid(selected.type), x: dupSpot[0], z: dupSpot[1], props: { ...selected.props } };
                      commit({ ...project, components: [...project.components, copy] });
                      setSelectedId(copy.id);
                      setStatus(`${compLabel(selected)} duplicated (wires stay with the original).`);
                    }}>
                    ⧉ Duplicate
                  </button>
                  <button type="button" className={`${btn} bg-[#c62828] text-white`}
                    aria-label={`Delete ${compLabel(selected)}`} onClick={deleteSelected}>
                    🗑 Delete
                  </button>
                  <button type="button" className={btnSecondary} aria-expanded={showSettings}
                    aria-label={`All settings for ${compLabel(selected)}`}
                    onClick={() => setShowSettings((v) => !v)}>
                    ⚙ All settings
                  </button>
                  <button type="button" className={`${btn} bg-black text-white`}
                    aria-label={`Inspect ${compLabel(selected)} in 360 degrees`}
                    onClick={() => setInspectType(selected.type)}>
                    ⟳ 360° view
                  </button>
                </div>
                {showSettings && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2">
                    {selected.type === "led" && (
                      <select aria-label="Selected LED colour" value={selected.props.color ?? "red"}
                        className="min-h-11 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
                        onChange={(e) => updateComp(selected.id, { props: { color: e.target.value } })}>
                        {Object.keys(LED_COLORS).map((c) => <option key={c} value={c}>{c} LED</option>)}
                      </select>
                    )}
                    {selected.type === "resistor" && (
                      <select aria-label="Selected resistor value" value={selected.props.resistance ?? 220}
                        className="min-h-11 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
                        onChange={(e) => updateComp(selected.id, { props: { resistance: Number(e.target.value) } })}>
                        {[100, 220, 330, 470, 1000, 4700, 10000].map((v) => (
                          <option key={v} value={v}>{v >= 1000 ? `${v / 1000}kΩ` : `${v}Ω`}</option>
                        ))}
                      </select>
                    )}
                    {(COMP_META[selected.type].kind === "sensor" || COMP_META[selected.type].kind === "module" || selected.type === "solar_panel" || selected.type === "dip_switch") && !ULTRASONIC_TYPES.has(selected.type) && (
                      <label className="flex min-w-[min(220px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                        Value: {mappedValue(selected)}{selected.props.unit ? ` ${selected.props.unit}` : ""}
                        <input type="range" min={0} max={1023} step={1} value={selected.props.value ?? 512}
                          aria-label={`${compLabel(selected)} slider${selected.props.unit ? ` (${selected.props.unit})` : ""} — drag, tap the track, or use arrow keys`} className="min-w-0 flex-1"
                          onChange={(e) => updateComp(selected.id, { props: { value: Number(e.target.value) } }, false)} />
                      </label>
                    )}
                    {["dht11", "temp_humidity", "sht31_temp_humidity", "bme280_env"].includes(selected.type) && (
                      <label className="flex min-w-[min(220px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                        Humidity: {Math.trunc(((selected.props.value2 ?? 512) / 1023) * 100)}% RH
                        <input type="range" min={0} max={1023} step={1} value={selected.props.value2 ?? 512}
                          aria-label={`${compLabel(selected)} humidity slider (% RH)`} className="min-w-0 flex-1"
                          onChange={(e) => updateComp(selected.id, { props: { value2: Number(e.target.value) } }, false)} />
                      </label>
                    )}
                    {(AB_SWITCH_TYPES.has(selected.type) || selected.type === "toggle_switch" || selected.type === "microswitch") && (
                      <button type="button" className={btnSecondary} aria-pressed={pressed.has(selected.id)}
                        onClick={() => setPressed((prev) => {
                          const next = new Set(prev);
                          if (next.has(selected.id)) next.delete(selected.id); else next.add(selected.id);
                          return next;
                        })}>
                        ⇄ Toggle switch ({pressed.has(selected.id) ? "ON" : "OFF"})
                      </button>
                    )}
                    {(selected.type === "rotary_encoder" || selected.type === "joystick") && (
                      <button type="button" className={btnSecondary} aria-pressed={pressed.has(selected.id)}
                        aria-label={pressed.has(selected.id) ? `Release ${compLabel(selected)} button (SW)` : `Press ${compLabel(selected)} button (SW)`}
                        onClick={() => setPressed((prev) => {
                          const next = new Set(prev);
                          if (next.has(selected.id)) next.delete(selected.id); else next.add(selected.id);
                          return next;
                        })}>
                        🔘 SW button ({pressed.has(selected.id) ? "PRESSED — tap to release" : "tap to press, tap again to release"})
                      </button>
                    )}
                    {variantOf(selected.type) && (
                      <label className="flex items-center gap-1 text-sm font-bold">
                        {variantOf(selected.type)?.label}
                        <select aria-label={`${compLabel(selected)} variant`}
                          value={exactPaletteVariant(selected) ?? selected.props.variant ?? defaultVariantOf(selected.type)}
                          className="min-h-11 rounded-full border border-neutral-300 bg-white px-3 text-base text-black"
                          onChange={(e) => updateComp(selected.id, { props: applyVariantProps(selected.type, e.target.value) })}>
                          {selected.props.variant && !variantOf(selected.type)?.options.includes(selected.props.variant) && (
                            <option value={selected.props.variant}>{selected.props.variant} (custom)</option>
                          )}
                          {variantOf(selected.type)?.options.map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      </label>
                    )}
                    <p className="w-full text-xs text-[var(--dim)]">
                      Pins: {pinDefs(selected.type).slice(0, 12).map(displayPinName).join(", ")}{pinDefs(selected.type).length > 12 ? ` … (${pinDefs(selected.type).length} total)` : ""} · drag pin to pin to wire by hand · Esc closes this card.
                    </p>
                  </div>
                )}
              </div>
              );
            })()}

            {/* Warning BELOW the bench (boss 18:21 + 18:39 IST): in
                flow after the bench table, never an overlay — it
                must never cover the bench toolbar (Zoom +/-, …). */}
            {problems.length > 0 && (project.components.length > 0 || hardBlock) && (
              <div role="alert" data-warning-below-bench="true" className="lab-problem-alert mt-1.5 flex flex-nowrap items-center gap-2 rounded-xl border-2 border-[var(--burgundy)] bg-[#fdf0f0] px-3 py-0.5">
                <strong className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-sm text-[var(--burgundy)]" title={problems.map((pr) => pr.text).join(" · ")}>
                  ⚠ {problems.length} to fix — {problems[0]?.text}
                </strong>
                <button type="button" className={`${btnSecondary} flex-none`} aria-label="Open Checks panel"
                  onClick={() => openChecks()}>Show me</button>
              </div>
            )}

            {/* Instruction strip (boss 18:21 IST): anything to say,
                order or warn sits BELOW the bench in this reserved
                strip — never over the board, components or wires. */}
            <p aria-hidden={!pendingPin && !hoverPin} className={`lab-wiring-hint ${pendingPin || hoverPin ? "" : "invisible"} mt-2 flex min-h-11 items-center justify-center rounded-xl border border-[var(--border)] bg-white px-3 py-1.5 text-center text-xs font-bold text-[var(--navy)]`} role="status" data-hover-pin={hoverPin ? displayPinName(hoverPin.pin) : undefined}>
              Drag pin → pin to wire (or tap, tap) · drag parts to move
              <span className="hidden sm:inline"> · drag empty bench to move the view · use ＋ Zoom / － above to zoom · tap a wire to select it</span>.
              {pendingPin
                ? <strong className="text-[var(--burgundy)]"> Wiring from {displayPinName(pendingPin.pin)}{(wireHover ?? hoverPin) && (wireHover ?? hoverPin)?.pin !== pendingPin.pin ? ` → ${displayPinName((wireHover ?? hoverPin)?.pin ?? "")} (release to connect)` : " — drag to the destination pin"} (Esc cancels).</strong>
                : hoverPin && <strong className="text-[var(--burgundy)]"> Pin: {compLabel(project.components.find((x) => x.id === hoverPin.comp) ?? { id: hoverPin.comp, type: "led", x: 0, z: 0, props: {} })} · {displayPinName(hoverPin.pin)} — drag to another pin to wire, or tap then tap.</strong>}
            </p>

            {/* Display readout (boss 18:15 IST): enlarged readable
                value sits in this reserved strip BELOW the bench —
                never over components, wires or pins. The display
                face itself stays readable in place on the bench. */}
            {project.components.some((c) => COMP_META[c.type].kind === "display") && (
              <div className="lab-display-strip mt-2 flex flex-wrap items-stretch gap-2"
                aria-label="Display readings, beside the bench">
                {project.components
                  .filter((c) => COMP_META[c.type].kind === "display")
                  .map((c) => {
                    const wired = displaySignalWired(project, c);
                    const live = running && !serialStale && wired;
                    return (
                      <div key={`disp-${c.id}`} className="lab-display-readout"
                        data-display-readout={c.type}>
                        <span className="lab-display-readout-head">
                          📟 {compLabel(c)} · {!wired ? "○ not wired — no reading" : live ? "● LIVE" : oledLines.length ? "■ STALE" : "○ no reading yet"}
                        </span>
                        <span className="lab-display-readout-lines">
                          {!wired
                            ? "Wire power + signal pins (SDA/SCL or DIN/CLK) to the board — an unwired display shows nothing."
                            : oledLines.length
                            ? displayScreenLines(oledLines, 28, 3).join("  ·  ")
                            : "Press ▶ Run — the reading shows here and on the display face."}
                        </span>
                        <button type="button" className="lab-display-enlarge"
                          aria-label={!wired
                            ? `${compLabel(c)} display, not wired — no reading. Enlarged readable view`
                            : `${compLabel(c)} display, ${live ? "LIVE" : oledLines.length ? "STALE" : "no reading yet"}: ${oledLines.slice(-3).join(", ") || "no reading yet"}. Enlarged readable view`}
                          onClick={() => setDisplayViewId(c.id)}>
                          Enlarge
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Buzzer readout (sound check 2026-12-20): sounded
                frequency / mute / blocked state in this reserved
                strip BELOW the bench — the old in-bench Hz text hid
                under the part name. Frequency shown is the one the
                oscillator actually sounds (100–8000 Hz cap named). */}
            {project.components.some((c) => c.type === "buzzer" || c.type === "speaker") && (
              <div className="lab-buzzer-strip mt-2 flex flex-wrap items-stretch gap-2"
                aria-label="Buzzer sound, beside the bench">
                {project.components
                  .filter((c) => c.type === "buzzer" || c.type === "speaker")
                  .map((c) => {
                    const st = buzzerStates.get(c.id);
                    const latch = buzzerLatchRef.current.get(c.id);
                    const latched = running && !!latch && Date.now() - latch.at < 700;
                    const effOn = !!st?.on || latched;
                    const effFreq = st?.on && st.freq > 0 ? st.freq : latch?.freq ?? 0;
                    const sounded = effFreq > 0
                      ? Math.max(100, Math.min(8000, effFreq))
                      : 2000;
                    const capped = effFreq > 0 && sounded !== effFreq;
                    const state = !effOn
                      ? "○ silent"
                      : !running
                        ? "○ driven — press ▶ Run to hear it"
                        : !soundOn
                          ? `🔕 BEEP ${sounded} Hz (sound off — tap Sound to unmute)`
                          : audioBlocked
                            ? `⚠ ${sounded} Hz — sound blocked, tap Run or the button again`
                            : `🔔 BEEP ${sounded} Hz${capped ? ` (tone ${effFreq} Hz capped for hearing)` : ""} ● LIVE`;
                    return (
                      <div key={`bz-${c.id}`} className="lab-display-readout"
                        data-buzzer-readout={c.type} role="status"
                        aria-label={`${compLabel(c)}: ${state}`}>
                        <span className="lab-display-readout-head">
                          🔔 {compLabel(c)} · {state}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Live bench controls for inputs */}
            {(buttons.length > 0 || pots.length > 0 || ultras.length > 0 || switches.length > 0 || virtualInputs.length > 0) && (
              <div className="lab-live-controls mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2"
                aria-label="Live bench controls — sliders and switches">
                {buttons.map((b) => (
                  <button key={b.id} type="button"
                    aria-label={`Hold to press ${compLabel(b)} — release to let go`}
                    aria-pressed={pressed.has(b.id)}
                    className={`${btn} touch-none select-none ${pressed.has(b.id) ? "bg-[var(--burgundy)] text-white" : "bg-[var(--surface)] text-[var(--navy)] border-2 border-[var(--navy)]"}`}
                    onPointerDown={(e) => { e.preventDefault(); ensureAudio(); setPressed((prev) => new Set(prev).add(b.id)); }}
                    onPointerUp={() => setPressed((prev) => { const n = new Set(prev); n.delete(b.id); return n; })}
                    onPointerLeave={() => setPressed((prev) => { const n = new Set(prev); n.delete(b.id); return n; })}
                    onPointerCancel={() => setPressed((prev) => { const n = new Set(prev); n.delete(b.id); return n; })}
                    onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { ensureAudio(); setPressed((prev) => new Set(prev).add(b.id)); } }}
                    onKeyUp={() => setPressed((prev) => { const n = new Set(prev); n.delete(b.id); return n; })}
                    onBlur={() => setPressed((prev) => { const n = new Set(prev); n.delete(b.id); return n; })}>
                    🔘 {compLabel(b)}: {pressed.has(b.id) ? "PRESSED — let go to release" : "hold to press"}
                  </button>
                ))}
                {pots.map((p) => (
                  <label key={p.id} className="flex min-w-[min(220px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                    {compLabel(p)}: {p.props.value ?? 512}
                    <input type="range" min={0} max={1023} step={1} value={p.props.value ?? 512}
                      aria-label={`${compLabel(p)} value 0 to 1023`} className="min-w-0 flex-1"
                      onChange={(e) => updateComp(p.id, { props: { value: Number(e.target.value) } }, false)} />
                  </label>
                ))}
                {switches.map((sw) => (
                  <button key={sw.id} type="button" aria-label={`Toggle ${compLabel(sw)}`}
                    aria-pressed={pressed.has(sw.id)}
                    className={`${btn} ${pressed.has(sw.id) ? "bg-[#1e7a46] text-white" : "bg-[var(--surface)] text-[var(--navy)] border-2 border-[var(--navy)]"}`}
                    onClick={() => { ensureAudio(); setPressed((prev) => {
                      const next = new Set(prev);
                      if (next.has(sw.id)) next.delete(sw.id); else next.add(sw.id);
                      return next;
                    }); }}>
                    ⇄ {compLabel(sw)}: {pressed.has(sw.id) ? "ON" : "OFF"}
                  </button>
                ))}
                {swButtons.map((sw) => (
                  <button key={`sw-${sw.id}`} type="button"
                    aria-label={`Hold to press ${compLabel(sw)} button (SW) — release to let go`}
                    aria-pressed={pressed.has(sw.id)}
                    className={`${btn} touch-none select-none ${pressed.has(sw.id) ? "bg-[var(--burgundy)] text-white" : "bg-[var(--surface)] text-[var(--navy)] border-2 border-[var(--navy)]"}`}
                    onPointerDown={(e) => { e.preventDefault(); ensureAudio(); setPressed((prev) => new Set(prev).add(sw.id)); }}
                    onPointerUp={() => setPressed((prev) => { const n = new Set(prev); n.delete(sw.id); return n; })}
                    onPointerLeave={() => setPressed((prev) => { const n = new Set(prev); n.delete(sw.id); return n; })}
                    onPointerCancel={() => setPressed((prev) => { const n = new Set(prev); n.delete(sw.id); return n; })}
                    onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { ensureAudio(); setPressed((prev) => new Set(prev).add(sw.id)); } }}
                    onKeyUp={() => setPressed((prev) => { const n = new Set(prev); n.delete(sw.id); return n; })}
                    onBlur={() => setPressed((prev) => { const n = new Set(prev); n.delete(sw.id); return n; })}>
                    🔘 {compLabel(sw)} SW: {pressed.has(sw.id) ? "PRESSED — let go" : "hold to press"}
                  </button>
                ))}
                {virtualInputs.map((c) => (
                  <span key={c.id} className="contents">{" "}
                  <label className="flex min-w-[min(230px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                    {compLabel(c)}: {mappedValue(c)}{c.props.unit ? ` ${c.props.unit}` : ""}
                    {teacherMode && settings.serialRaw ? ` · raw ${c.props.value ?? 512}/1023` : ""}
                    <input type="range" min={0} max={1023} step={1} value={c.props.value ?? 512}
                      aria-label={`${compLabel(c)} slider${c.props.unit ? ` (${c.props.unit})` : ""} — drag, tap the track, or use arrow keys`} className="min-w-0 flex-1"
                      onChange={(e) => updateComp(c.id, { props: { value: Number(e.target.value) } }, false)} />
                  </label>{" "}
                  {["dht11", "temp_humidity", "sht31_temp_humidity", "bme280_env"].includes(c.type)
                    && !/humidity|% RH/i.test(`${compLabel(c)} ${c.props.unit ?? ""}`)
                    // No duplicate humidity slider when the build
                    // already has its own Humidity part (L64 retest:
                    // two humidity sliders disagreed).
                    && !project.components.some((o) => o.id !== c.id
                      && ["dht11", "temp_humidity", "sht31_temp_humidity", "bme280_env"].includes(o.type)
                      && /humidity|% RH/i.test(`${compLabel(o)} ${o.props.unit ?? ""}`)) && (
                    <label className="flex min-w-[min(230px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                      {compLabel(c)} humidity: {Math.trunc(((c.props.value2 ?? 512) / 1023) * 100)}% RH
                      <input type="range" min={0} max={1023} step={1} value={c.props.value2 ?? 512}
                        aria-label={`${compLabel(c)} humidity slider (% RH)`} className="min-w-0 flex-1"
                        onChange={(e) => updateComp(c.id, { props: { value2: Number(e.target.value) } }, false)} />
                    </label>
                  )}
                  </span>
                ))}
                {project.components.filter((c) => c.type === "joystick").map((c) => (
                  <label key={`${c.id}-y`} className="flex min-w-[min(230px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                    {compLabel(c)} Y: {Math.trunc(((c.props.value2 ?? 512) / 1023) * 100)}%
                    <input type="range" min={0} max={1023} step={1} value={c.props.value2 ?? 512}
                      aria-label={`${compLabel(c)} Y value`} className="min-w-0 flex-1"
                      onChange={(e) => updateComp(c.id, { props: { value2: Number(e.target.value) } }, false)} />
                  </label>
                ))}
                {(() => {
                  const solar = project.components.find((c) => c.type === "solar_panel");
                  const sw = switches[0];
                  const motor = project.components.find((c) => c.type === "dc_motor" || c.type === "dc_gear_motor");
                  if (!solar || !sw || !motor) return null;
                  const pct = mappedValue(solar);
                  const on = pressed.has(sw.id);
                  return (
                    <p role="status" className="w-full text-sm font-extrabold text-[var(--navy)]">
                      {!on
                        ? `■ ${compLabel(motor)} stopped — ${compLabel(sw)} is OFF. Tap the switch ON (here or on the bench) to run it.`
                        : pct <= 0
                          ? `■ ${compLabel(motor)} stopped — sunlight is 0%. Slide the ${compLabel(solar)} sunlight slider up.`
                          : `▶ ${compLabel(motor)} running at about ${pct}% — speed follows the sunlight slider. Lower it to 0% or switch OFF to stop.`}
                    </p>
                  );
                })()}
                {ultras.map((u) => (
                  <label key={u.id} className="flex min-w-[min(220px,100%)] flex-1 flex-wrap items-center gap-2 text-sm font-bold">
                    Distance: {u.props.distance ?? 100} cm
                    <input type="range" min={2} max={u.props.vmax ?? 200} step={1} value={u.props.distance ?? 100}
                      aria-label="Ultrasonic distance in centimetres" className="min-w-0 flex-1"
                      onChange={(e) => updateComp(u.id, { props: { distance: Number(e.target.value) } }, false)} />
                  </label>
                ))}
              </div>
            )}

            {selectedWire && (
              <div className="lab-wire-controls flex flex-wrap items-center gap-2 rounded-xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-1" role="group" aria-label="Selected wire controls">
                <strong className="text-sm">Wire {displayPinName(selectedWire.from.pin)} → {displayPinName(selectedWire.to.pin)}
                  {settings.wireColourNames ? ` · ${WIRE_COLOUR_NAMES[selectedWire.color] ?? selectedWire.color} wire` : ""}
                  {" "}· drag a round “drag end” handle on the bench to move that end to another pin (one Undo restores it)</strong>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Change wire colour">
                  {WIRE_COLORS.map((col) => (
                    <button key={col} type="button" aria-label={`Set wire colour ${col}`}
                      className="h-11 w-11 rounded-full border-2 border-[var(--border)]" style={{ background: col }}
                      onClick={() => commit({
                        ...project,
                        wires: project.wires.map((w) => (w.id === selectedWire.id ? { ...w, color: col } : w)),
                      })} />
                  ))}
                </div>
                <button type="button" className={`${btn} bg-[var(--burgundy)] text-white`} onClick={deleteSelected}>
                  🗑 Delete wire
                </button>
              </div>
            )}

            <span role="status" aria-live="polite" className="lab-status lab-status-bar">
              {statusAt && status
                ? status
                : hardBlock
                ? "⚠ Something is wrong. Tap Checks, fix it, then press Run."
                : running
                  ? "● Running — watch the bench. Tap Serial to see the values."
                  : project.components.length === 0
                    ? "Tap Projects, pick a lesson, follow Mentor, then press Run."
                    : problems.length > 0
                      ? `⚠ ${problems.length} thing${problems.length > 1 ? "s" : ""} to fix. Tap Checks.`
                      : guidance.length > 0
                        ? `◐ Still building — ${guidance.length} still to connect. Follow Mentor.`
                      : serialStale
                        ? "■ Stopped. Press ▶ Run to see it work."
                        : "Ready. Press ▶ Run."}
            </span>
            {/* Wiring checks */}
            <div className={`lab-checks-summary rounded-xl bg-[var(--surface2)] px-3 ${detailedChecks ? "lab-checks-detailed" : ""}`} aria-label="Circuit checks">
              <strong className="text-sm text-[var(--navy)]">Circuit checks</strong> <span className="text-xs text-[var(--dim)]">Safety first: low-voltage bench work only, teacher-supervised. No mains wiring.</span>
              {detailedChecks ? (
              <ul className="mt-1 space-y-0.5 text-sm">
                {checks.map((c, i) => (
                  <li key={i} className={c.ok ? "text-[#1e7a46]" : c.severity === "todo" ? "font-semibold text-[var(--navy)]" : "font-bold text-[var(--burgundy)]"}>
                    {c.ok ? "✓" : c.severity === "todo" ? "◐" : "⚠"} {c.text}
                  </li>
                ))}
              </ul>
              ) : (
              <p className="mt-1 text-sm font-bold" role="status">
                {project.components.length === 0
                  ? "Add a part to start."
                  : problems.length === 0
                  ? (guidance.length > 0 ? `◐ Still building — ${guidance.length} still to connect. Follow Mentor step by step; Checks turns ✓ when every wire is in.`
                    : advice.length > 0 ? `✓ You can press Run. ${advice.length} real-life note${advice.length > 1 ? "s" : ""} in Checks.`
                    : "✓ All good. You can press Run.")
                  : problems.length === 1 ? "1 thing to fix — open Checks." : `${problems.length} things to fix — open Checks.`}
              </p>
              )}
              {visibleExplanation.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-[var(--dim)]">
                  {visibleExplanation.map((line, i) => <li key={i}>{line}</li>)}
                </ul>
              )}
            </div>
          </div>
        </section>

        {(showMentor || showCode) && (
          <div ref={mentorWrapRef} className="lab-right-wrap lab-mentor-wrap order-3 min-w-0 scroll-mt-[168px] lg:scroll-mt-2">
          {showMentor && (
          <div className={`lab-mentor-holder ${showCode ? "hidden" : ""}`} aria-hidden={showCode}>
            <ErrorBoundary surface="Mentor panel" onBack={closeMentor} backLabel="Hide mentor">
              <MentorPanel
                key={`${mentorItemId}:${mentorSession.n}`}
                itemId={mentorItemId}
                initialMode={mentorSession.mode}
                freshStart={mentorSession.fresh}
                live={project}
                running={running}
                ranFresh={Boolean(serialGen && !serialStale && simSignature(project) === serialGen.sig)}
                serialStale={serialStale}
                assistedSnapshot={mentorSnapshot !== null}
                teacherMode={teacherMode}
                hintCap={settings.hints === "full" ? 3 : settings.hints === "first" ? 1 : 0}
                solutionVisibility={settings.solution}
                predictionPolicy={settings.prediction}
                simpleWords={settings.simpleWords === "always" ? true
                  : settings.simpleWords === "never" ? false
                  : simpleOverride ?? undefined}
                onSimpleWords={(on) => setSimpleOverride(on)}
                readAloudAuto={settings.readAloud === "auto" && soundOn}
                soundOn={soundOn}
                readingSpeed={settings.readingSpeed}
                modeLocked={lockedForStudent}
                panelHidden={showCode}
                allowedKinds={teacherMode ? null : new Set(
                  (["lessons", "nocode", "classic", "new", "more", "examples", "pi"] as CollectionKey[])
                    .filter((k) => collectionVisible(k))
                    .map((k) => (k === "lessons" ? "lesson" : k === "examples" ? "example" : k)))}
                onPickItem={(item, mode) => startMentorItem(item.id, mode)}
                onStartMode={(item, mode) => startMentorItem(item.id, mode)}
                onLoadSolution={mentorLoadSolution}
                onUndoSolution={mentorUndoSolution}
                onHighlight={mentorHighlight}
                onRun={() => void run()}
                inputSignature={[...pressed].sort().join(",")}
                readyCodeState={catalogueItemId === mentorItemId
                  ? (project.code === readySolutionCode ? "loaded" : "changed")
                  : "not-started"}
                canRestoreReadyCode={readyCodeChanged}
                onRestoreReadyCode={restoreReadyCode}
                onOpenCode={() => { setBlocksTogether(true); setShowCode(true); setTab("code"); }}
                onOpenChecks={() => openChecks()}
                onClose={closeMentor}
              />
            </ErrorBoundary>
          </div>
          )}
        {/* Sketch · Serial · Checks — opens UPON the Mentor panel
            (boss 2026-12-20 11:15 IST): the tab strip sits on top of
            the right panel so values are beside the running project
            while the bench stays big in the centre. Mentor stays
            mounted underneath (step preserved); ✕ Close restores it
            exactly. Never a bottom dock, never covering the bench.
            One scroll region (the dock body) per tab — the cream
            editor/Serial inside never trap the wheel. */}
        <aside id="tools-panel" data-premium-panel="true" aria-label="Sketch, Serial and Checks panel"
          data-panel-mode={showCode ? "open" : "closed"}
          className={`lab-dock min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] ${showCode ? "lab-dock-open" : "lab-dock-strip"}`}>
          <div className="lab-dock-head flex flex-wrap items-center gap-1.5 px-2 py-1.5">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isReadyCodeProject ? "Blocks + Code (ready code), Serial, Checks" : "Blocks + Code, Serial, Checks"}
              onKeyDown={(e) => {
                const keys = ["code", "serial", "checks"] as const;
                const cur = tab === "blocks" ? "code" : tab;
                const idx = keys.indexOf(cur as typeof keys[number]);
                let next: (typeof keys)[number] | null = null;
                if (e.key === "ArrowRight") next = keys[(idx + 1) % keys.length] ?? null;
                else if (e.key === "ArrowLeft") next = keys[(idx - 1 + keys.length) % keys.length] ?? null;
                else if (e.key === "Home") next = keys[0];
                else if (e.key === "End") next = keys[keys.length - 1] ?? null;
                if (next) {
                  e.preventDefault();
                  setTab(next);
                  setShowCode(true);
                  requestAnimationFrame(() =>
                    document.getElementById(`panel-tab-${next}`)?.focus({ preventScroll: true }),
                  );
                }
              }}>
              {([
                ["code", isReadyCodeProject ? "Ready code" : "Sketch"],
                ["serial", "Serial"],
                ["checks", "Checks"],
              ] as const).map(([key, label]) => {
                const selected = tab === key || (key === "code" && tab === "blocks");
                return (
                <button key={key} type="button" role="tab" id={`panel-tab-${key}`}
                  aria-selected={selected}
                  aria-expanded={showCode}
                  aria-controls={`panel-${key}`}
                  aria-label={key === "checks"
                    ? shownProblems.length
                      ? `Checks, ${shownProblems.length} wiring problems${shownAdvice.length ? `, ${shownAdvice.length} real-life notes` : ""}`
                      : shownGuidance.length
                        ? `Checks, still building, ${shownGuidance.length} still to connect`
                        : "Checks, all good"
                    : key === "serial"
                      ? `Serial Monitor — ${running ? "LIVE" : serialStale ? "old values, not live" : "no reading yet"}`
                      : isReadyCodeProject ? "Blocks + Code — ready code loaded, editable if you want, Restore ready code anytime" : "Blocks + Code — editable code editor"}
                  className={`lab-dock-tab ${selected && showCode ? "lab-dock-tab-on" : ""}`}
                  onClick={() => {
                    if (!showCode && checksReturnScrollRef.current === null && typeof window !== "undefined")
                      checksReturnScrollRef.current = window.scrollY;
                    setTab(key); setShowCode(true);
                  }}>
                  {label}
                  {key === "serial" && (
                    <span aria-hidden className={`lab-serial-dot ${running ? "lab-serial-live" : serialStale ? "lab-serial-stale" : "lab-serial-unknown"}`}>
                      {running ? "● LIVE" : serialStale ? "■ OLD" : "○"}
                    </span>
                  )}
                  {key === "checks" && problems.length > 0 && project.components.length > 0 && (
                    <span aria-hidden className="lab-dock-badge">{problems.length}</span>
                  )}
                  {key === "checks" && problems.length === 0 && guidance.length > 0 && project.components.length > 0 && (
                    <span aria-hidden className="lab-dock-badge" style={{ background: "var(--navy)" }}>{guidance.length}</span>
                  )}
                </button>
                );
              })}
            </div>
            {showCode && (
            <button type="button" className={`${btnSecondary} lab-dock-close flex-none`} aria-expanded={showCode}
              aria-label="Close Blocks + Code, Serial and Checks panel — back to Mentor"
              onClick={closeDock}>
              ✕ Close
            </button>
            )}
          </div>
          <div className={`lab-dock-bodywrap ${showCode ? "" : "hidden"}`}>
          <div ref={panelRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              panelScrollRef.current[tabRef.current] = el.scrollTop;
              if (tabRef.current === "serial") {
                serialScrollRef.current = el.scrollTop;
                const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
                serialFollowRef.current = atBottom;
                setSerialAtBottom(atBottom);
              }
            }}
            className="lab-dock-body panel-scroll px-3 pb-3">
            <div className="flex flex-wrap items-center gap-1.5 pt-1" role="group" aria-label="More panel tools">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">More:</span>
              {(([
                ["blocks", "Blocks"],
                ["wiring", "Wiring"],
                ["projects", "Saved projects"],
              ] as const)).map(([key, label]) => (
                <button key={key} type="button" id={`panel-tab-${key}`}
                  aria-pressed={tab === key}
                  aria-label={key === "blocks" ? "Blocks — editable, synced with code" : label}
                  className={`lab-dock-more ${tab === key ? "lab-dock-more-on" : ""}`}
                  onClick={() => setTab(key)}>
                  {label}
                </button>
              ))}
              <span className="min-w-0 flex-1 truncate text-right text-xs font-semibold text-[var(--dim)]">
                {tab === "code" ? (isReadyCodeProject ? "ready code · Blocks below" : "sketch.ino · Blocks below") : tab === "blocks" ? "blocks · synced with code" : tab === "serial" ? "Serial Monitor" : tab === "checks" ? "Circuit checks" : ""}
              </span>
            </div>
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`panel-tab-${tab}`}
              tabIndex={0} aria-label={`${tab} panel — scrollable`} className="outline-none focus-visible:outline-[3px] focus-visible:outline-[var(--burgundy)]">

            <div className={tab === "code" ? "mt-3" : "hidden"} aria-hidden={tab !== "code"}>
                {isNoCodeBench && (
                  <div role="status" className="mb-2 rounded-2xl border-2 border-[#1e7a46] bg-[#eaf6ee] px-3 py-2 text-sm font-bold text-[#14532d]">
                    ✓ No code needed — this circuit has no microcontroller and no computer.
                    The notes below are wiring notes only, not a sketch to fix.
                    Press ▶ Run to power it, then use the switch, button or slider under the bench.
                  </div>
                )}
                {isReadyCodeProject && (
                  <div role="status" className="mb-2 rounded-2xl border-2 border-[#1e7a46] bg-[#eaf6ee] px-3 py-2 text-sm font-bold text-[#14532d]">
                    {readyCodeChanged
                      ? "✎ You changed the ready code — that is allowed. Run it, or restore the original anytime."
                      : "✓ Ready code loaded by default — build, wire, ▶ Run, observe. Coding is optional, never required."}
                    {" "}Blocks + Code below is editable if you want to change it.
                    <span className="mt-1.5 block">
                      <button type="button" className={btnPrimary}
                        aria-label="Restore the ready code for this project"
                        onClick={restoreReadyCode}>
                        ↩ Restore ready code
                      </button>
                    </span>
                  </div>
                )}
                <div className="lab-editor flex rounded-2xl border border-[var(--border)] bg-[#fffdf4]" data-sketch-editor="true"
                  style={{ height: Math.max(200, codeLines * (effCodePx + 7) + 28) }}>
                  <div ref={gutterRef} aria-hidden
                    className="lab-editor-gutter select-none overflow-hidden bg-[#f3ead2] px-2 text-right font-mono text-[#6b6250]"
                    style={{ fontSize: effCodePx, lineHeight: `${effCodePx + 7}px` }}>
                    <div className="lab-editor-gutter-inner">
                    {Array.from({ length: codeLines }, (_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                    </div>
                  </div>
                  <div className="relative min-w-0 flex-1">
                    <pre ref={highlightRef} aria-hidden
                      className="lab-editor-highlight pointer-events-none absolute inset-0 overflow-hidden whitespace-pre px-3 font-mono text-[#26221a]"
                      style={{ fontSize: effCodePx, lineHeight: `${effCodePx + 7}px` }}>
                      {highlightCode(project.code)}
                    </pre>
                    <label className="sr-only" htmlFor="sketch-editor">{isReadyCodeProject ? "Ready code editor — change only if you want" : "Arduino sketch code editor"}</label>
                    <span id="sketch-editor-help" className="sr-only">
                      Multi-line sketch, {codeLines} lines, {shownProblems.length} wiring problem{shownProblems.length === 1 ? "" : "s"}
                      {compileMsg ? `, ${compileMsg}` : ", no compile error shown"}.
                    </span>
                    <textarea
                      ref={editorRef}
                      id="sketch-editor"
                      value={project.code}
                      spellCheck={false}
                      wrap="off"
                      aria-label={isReadyCodeProject ? "Ready code editor — change only if you want, Restore ready code anytime" : "Arduino sketch code editor — editable"}
                      aria-describedby="sketch-editor-help"
                      className="lab-editor-input absolute inset-0 h-full w-full resize-none whitespace-pre bg-transparent px-3 font-mono text-transparent caret-[#7a1e2b] selection:bg-[#f5d76e]/60"
                      style={{ fontSize: effCodePx, lineHeight: `${effCodePx + 7}px` }}
                      onChange={(e) => setProject((prev) => ({ ...prev, code: e.target.value }))}
                      onSelect={(e) => {
                        const el = e.currentTarget;
                        setCaretLine(el.value.slice(0, el.selectionStart).split("\n").length);
                      }}
                      onScroll={(e) => syncEditorLayers(e.currentTarget)}
                      onKeyDown={(e) => {
                        const el = e.currentTarget;
                        const { selectionStart: s, selectionEnd: en, value } = el;
                        const insert = (text: string, caret: number) => {
                          e.preventDefault();
                          const next = `${value.slice(0, s)}${text}${value.slice(en)}`;
                          setProject((prev) => ({ ...prev, code: next }));
                          requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = caret; });
                        };
                        if (e.key === "Tab") {
                          insert("  ", s + 2);
                        } else if (e.key === "Enter") {
                          // Auto-indent: keep current indent, +2 after {
                          const lineStart = value.lastIndexOf("\n", s - 1) + 1;
                          const indent = /^[ \t]*/.exec(value.slice(lineStart, s))?.[0] ?? "";
                          const extra = value.slice(lineStart, s).trimEnd().endsWith("{") ? "  " : "";
                          if (extra && value[s] === "}") {
                            insert(`\n${indent}  \n${indent}`, s + 1 + indent.length + 2);
                          } else {
                            insert(`\n${indent}${extra}`, s + 1 + indent.length + extra.length);
                          }
                        } else if (["}", ")", "]"].includes(e.key) && s === en && value[s] === e.key) {
                          e.preventDefault();
                          requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 1; });
                        } else if (e.key === "Backspace" && s === en && s > 0
                          && ["{}", "()", "[]"].includes(value.slice(s - 1, s + 1))) {
                          e.preventDefault();
                          const next = `${value.slice(0, s - 1)}${value.slice(s + 1)}`;
                          setProject((prev) => ({ ...prev, code: next }));
                          requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s - 1; });
                        } else if (["{", "(", "["].includes(e.key) && s === en) {
                          const close = e.key === "{" ? "}" : e.key === "(" ? ")" : "]";
                          insert(`${e.key}${close}`, s + 1);
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btnSecondary} aria-label="Scroll sketch to first line"
                    onClick={() => {
                      const ed = editorRef.current; const panel = panelRef.current;
                      if (!ed) return;
                      ed.focus({ preventScroll: true }); ed.setSelectionRange(0, 0);
                      ed.scrollLeft = 0; syncEditorLayers(ed);
                      if (panel) panel.scrollTop = Math.max(0,
                        panel.scrollTop + ed.getBoundingClientRect().top
                        - panel.getBoundingClientRect().top - 8);
                    }}>
                    ⤒ First line
                  </button>
                  <button type="button" className={btnSecondary} aria-label="Scroll sketch to last line"
                    onClick={() => {
                      const ed = editorRef.current; const panel = panelRef.current;
                      if (!ed) return;
                      ed.focus({ preventScroll: true });
                      const end = ed.value.length; ed.setSelectionRange(end, end);
                      if (panel) panel.scrollTop = Math.max(0,
                        panel.scrollTop + ed.getBoundingClientRect().bottom
                        - panel.getBoundingClientRect().bottom + 72);
                    }}>
                    ⤓ Last line
                  </button>
                  <button type="button" className={btnPrimary} onClick={compile}>✓ Compile / Check</button>
                  {!running ? (
                    <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-black px-5 py-2 text-sm font-extrabold text-white" onClick={() => void run()}>
                      {isReadyCodeProject ? "▶ Run" : "▶ Run sketch"}
                    </button>
                  ) : (
                    <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[var(--burgundy)] px-5 py-2 text-sm font-extrabold text-white"
                      onClick={() => stop("Stopped — old Serial values. Press ▶ Run for fresh values.", true)}>
                      {isReadyCodeProject ? "■ Stop" : "■ Stop sketch"}
                    </button>
                  )}
                </div>
                {(() => {
                  const isPiCode = project.components.some((c) => c.type === "raspberry_pi_4" || c.type === "raspberry_pi_5");
                  const ex = explainLine(project.code, Math.min(caretLine, codeLines), isPiCode);
                  const nextEx = explainLine(project.code, Math.min(caretLine + 1, codeLines), isPiCode);
                  const errT = compileMsg && /^Compile error:/i.test(compileMsg)
                    ? translateError(compileMsg, project.code) : null;
                  return (
                    <section aria-label="Understand this code line" className="mt-2 rounded-2xl border-2 border-[var(--gold)] bg-[#fff8e7] p-3">
                      <p className="text-sm font-extrabold text-[var(--navy)]">
                        {isReadyCodeProject ? "💡 Ready code line — tap any line, change only if you want" : "💡 Tap any code line"} — Line {ex.lineNo}: <span className="font-mono">{ex.text || "(blank)"}</span>
                      </p>
                      <p className="mt-1 text-[15px] leading-relaxed">{ex.simple}</p>
                      {ex.pins.length > 0 && (
                        <p className="mt-1 text-sm font-bold">Pin{ex.pins.length > 1 ? "s" : ""} in this line: {ex.pins.join(", ")} — find {ex.pins.length > 1 ? "them" : "it"} on the bench board.</p>
                      )}
                      {ex.glossary.length > 0 && (
                        <ul className="mt-1 space-y-0.5 text-sm">
                          {ex.glossary.map((g) => <li key={g.word}><strong>{g.word}</strong> — {g.meaning}</li>)}
                        </ul>
                      )}
                      {ex.numbers.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span className="self-center text-sm font-bold">What if {ex.numbers[0]} changes?</span>
                          {[0.5, 2].map((f) => (
                            <button key={f} type="button" className={btnSecondary}
                              aria-label={`What-if: change first number on line ${ex.lineNo} by ${f === 0.5 ? "half" : "double"}, restorable`}
                              onClick={() => {
                                setWhatIfBackup(project.code);
                                const lines = project.code.split("\n");
                                const idx = ex.lineNo - 1;
                                lines[idx] = (lines[idx] ?? "").replace(/-?\d+(?:\.\d+)?/, (n) => String(Math.round(Number(n) * f)));
                                setProject((prev) => ({ ...prev, code: lines.join("\n") }));
                                setStatus(`What-if applied on line ${ex.lineNo}. Predict, Run, compare — then Restore puts your exact code back.`);
                              }}>
                              {f === 0.5 ? "Half" : "Double"} it
                            </button>
                          ))}
                          {whatIfBackup !== null && (
                            <button type="button" className={btnPrimary} aria-label="Restore exact code from before what-if"
                              onClick={() => { setProject((prev) => ({ ...prev, code: whatIfBackup })); setWhatIfBackup(null); setStatus("Exact code restored from before the what-if."); }}>
                              ↩ Restore exact code
                            </button>
                          )}
                        </div>
                      )}
                      <div className="mt-2">
                        <button type="button" className={btnSecondary} aria-pressed={predictNext}
                          aria-label="Predict the next line before seeing its explanation"
                          onClick={() => setPredictNext((v) => !v)}>
                          🔮 Predict next line {predictNext ? "(showing)" : ""}
                        </button>
                        {predictNext && (
                          <p className="mt-1 text-sm font-semibold">
                            Line {nextEx.lineNo} will: {nextEx.simple} Did you predict that?
                          </p>
                        )}
                      </div>
                      {errT && (
                        <p role="alert" className="mt-2 rounded-xl bg-[#fdecec] px-3 py-2 text-sm font-semibold text-[var(--burgundy)]">
                          Error in plain words: {errT.plain} Fix: {errT.fix}
                        </p>
                      )}
                    </section>
                  );
                })()}
                {compileMsg && (
                  <p role="status" aria-live="polite" className="mt-2 rounded-lg bg-[var(--surface2)] px-3 py-2 text-sm font-semibold">
                    {compileMsg}
                  </p>
                )}
                <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                  Supported: setup()/loop() + your own functions, pinMode, digitalWrite/Read,
                  analogWrite/Read, delay/delayMicroseconds, millis/micros, pulseIn (0 = UNKNOWN, never a
                  made-up distance), map/constrain, tone/noTone, Servo attach/write/read, Serial
                  print/println/read/parseInt, display/LCD print, DHT, Keypad, virtual WiFi/Bluetooth/GPS/LoRa
                  (simulated — no real network), if/else, for, while, switch, variables, arrays, strings.
                  Pin names D0–D13, A0–A5, GPIO numbers work. Runs in a safe interpreter — your sketch
                  cannot reach the network or page.
                </p>
              </div>

            <div className={tab === "blocks" || (tab === "code" && (blocksTogether || isReadyCodeProject || settings.blocksCode === "together")) ? "mt-3" : "hidden"}
              aria-hidden={!(tab === "blocks" || (tab === "code" && (blocksTogether || isReadyCodeProject || settings.blocksCode === "together")))}>
                <p className="text-sm font-semibold text-[var(--dim)]">
                  {isReadyCodeProject
                    ? "Blocks + Code: ready code loaded by default, editable only if you want — Mentor never requires coding, and ↩ Restore ready code brings the original back. "
                    : "Blocks + Code: your own project, fully editable. "}
                  Blocks and code are the same program, synced both ways. Edit a number in a block and
                  the code changes; edit the code and blocks rebuild. Lines blocks do not know are kept
                  exactly as-is — never silently lost.
                </p>
                <div className="mt-2 grid gap-1.5" aria-label="Synced code blocks">
                  {codeToBlocks(project.code).filter((b) => b.kind !== "blank").map((b) => (
                    <div key={b.id} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-2 py-1.5">
                      <span className="flex-1 text-sm font-bold" style={{ minWidth: "55%", overflowWrap: "anywhere" }} title={b.label}>
                        <span className="text-xs font-extrabold text-[var(--dim)]">Line {b.line + 1} · </span>{b.icon} {b.label}
                        <span className="block break-all font-mono text-xs font-semibold text-[var(--dim)]">{b.raw.trim()}</span>
                      </span>
                      {b.numbers.map((n, ni) => (
                        <label key={ni} className="flex items-center gap-1 text-xs font-bold">
                          #{ni + 1}
                          <input type="number" aria-label={`Edit number ${ni + 1} in block ${b.label}`}
                            className="w-20 rounded-full border border-neutral-300 bg-white px-2 text-base text-black"
                            defaultValue={n} key={`${b.line}-${ni}-${n}`}
                            onBlur={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v) && v !== n) {
                                setProject((prev) => ({ ...prev, code: editBlockNumber(prev.code, b.line, ni, v) }));
                                setStatus(`Block updated: ${b.label} number ${ni + 1} = ${v}. Code synced — Run to see it.`);
                              }
                            }} />
                        </label>
                      ))}
                      <button type="button" className={btnSecondary} aria-label={`Move block up: ${b.label}`}
                        onClick={() => setProject((prev) => ({ ...prev, code: moveBlockLine(prev.code, b.line, -1) }))}>↑</button>
                      <button type="button" className={btnSecondary} aria-label={`Move block down: ${b.label}`}
                        onClick={() => setProject((prev) => ({ ...prev, code: moveBlockLine(prev.code, b.line, 1) }))}>↓</button>
                      <button type="button" className={btnSecondary} aria-label={`Delete block: ${b.label}`}
                        onClick={() => {
                          setProject((prev) => ({ ...prev, code: deleteBlockLine(prev.code, b.line) }));
                          setStatus(`Block deleted: ${b.label}. Undo restores it.`);
                        }}>✕</button>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm font-bold">Add a block:</p>
                <div className="mt-2 grid gap-2">
                  {([
                    ["💡 LED ON (pin 9)", "  digitalWrite(9, HIGH);"],
                    ["🌑 LED OFF (pin 9)", "  digitalWrite(9, LOW);"],
                    ["⏱ Wait 500 ms", "  delay(500);"],
                    ["🔔 Beep buzzer (pin 8)", "  tone(8, 880); delay(250); noTone(8);"],
                    ["📟 Send to Serial", '  Serial.println("Hello from blocks");'],
                    ["🖥 Show on OLED", '  display.clearDisplay(); display.println("Hello");'],
                    ["🎚 Read sensor A0", "  int reading = analogRead(A0); Serial.println(reading);"],
                    ["🔘 If button pressed (pin 2)", "  if (digitalRead(2) == LOW) { digitalWrite(9, HIGH); }"],
                    ["↻ Servo to 90° (pin 9)", "  arm.write(90);"],
                    ["⚙ Motor half speed (pin 9)", "  analogWrite(9, 128);"],
                  ] as const).map(([label, snippet]) => (
                    <button key={label} type="button" className={`${btnSecondary} justify-start`}
                      aria-label={`Add block ${label}`}
                      onClick={() => {
                        setProject((prev) => {
                          let code = prev.code;
                          // Pi Python: Arduino snippets must never be
                          // inserted into Python (lane16).
                          const piBoard = prev.components.some((c) => PI_TYPES.has(c.type));
                          if (piBoard) {
                            const py: Record<string, string> = {
                              "💡 LED ON (pin 9)": "led.on()",
                              "🌑 LED OFF (pin 9)": "led.off()",
                              "⏱ Wait 500 ms": "time.sleep(0.5)",
                              "📟 Send to Serial": 'print("Hello from blocks")',
                            };
                            const line = py[label];
                            if (!line) return prev;
                            return { ...prev, code: `${code.replace(/\s*$/, "")}\n${line}\n` };
                          }
                          // Servo block needs the Servo object + attach.
                          if (label.startsWith("↻") && !/\bServo\s+arm\b/.test(code)) {
                            code = `#include <Servo.h>\nServo arm;\n${code}`;
                            code = code.replace(/(void\s+setup\s*\(\s*\)\s*\{)/, "$1\n  arm.attach(9);");
                          }
                          // OLED block needs the display object + begin.
                          if (label.startsWith("🖥") && !/\bdisplay\b/.test(code)) {
                            code = `#include <Wire.h>\n#include <Adafruit_SSD1306.h>\nAdafruit_SSD1306 display(128, 64, &Wire, -1);\n${code}`;
                            code = code.replace(/(void\s+setup\s*\(\s*\)\s*\{)/, "$1\n  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);");
                          }
                          // Insert at the end of loop()'s body (brace-matched),
                          // never into a helper function that follows loop().
                          const loopMatch = /void\s+loop\s*\(\s*\)\s*\{/.exec(code);
                          if (loopMatch) {
                            let depth = 0;
                            let idx = -1;
                            for (let i = loopMatch.index + loopMatch[0].length - 1; i < code.length; i++) {
                              if (code[i] === "{") depth++;
                              else if (code[i] === "}") {
                                depth--;
                                if (depth === 0) { idx = i; break; }
                              }
                            }
                            if (idx > 0) {
                              let snip: string = snippet;
                              if (/\bint reading\b/.test(code) && snip.includes("int reading")) {
                                snip = snip.replace(/\breading\b/g, "reading2");
                              }
                              code = `${code.slice(0, idx)}${snip}\n${code.slice(idx)}`;
                              return { ...prev, code };
                            }
                          }
                          return { ...prev, code: `${code}\nvoid loop() {\n${snippet}\n}\n` };
                        });
                        setStatus(`Block added inside loop(): ${label}. Open sketch.ino to see it, then Run.`);
                      }}>
                      {label}
                    </button>
                  ))}
                </div>
                <button type="button" className={`${btnPrimary} mt-3`} onClick={() => setTab("code")}>
                  View as sketch.ino text
                </button>
              </div>

            <div className={tab === "serial" ? "mt-3" : "hidden"} aria-hidden={tab !== "serial"}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-[var(--navy)]">Serial Monitor</h3>
                  <span role="status" className={`lab-serial-state ${running ? "lab-serial-state-live" : serialStale ? "lab-serial-state-stale" : "lab-serial-state-unknown"}`}>
                    {running ? `● LIVE${serialGen ? ` · run #${serialGen.run}` : ""}` : serialStale ? "■ STALE — not live" : "○ UNKNOWN — no reading yet"}
                  </span>
                </div>
                {running && !serialStale && (
                  <p role="status" className="mb-2 rounded-xl border border-[#bfe3cc] bg-[#eaf7ee] px-3 py-2 text-sm font-bold text-[#14632f]">
                    ● LIVE — these lines come from your current circuit + code. Stop or change a wire and they become STALE.
                  </p>
                )}
                {!running && !serialStale && !serialGen && (
                  <p role="status" className="mb-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-bold text-[var(--navy)]">
                    ○ UNKNOWN — nothing has run yet, so there are no readings to show. Press ▶ Run for real output.
                  </p>
                )}
                {serialStale && (
                  <div role="alert" className="mb-2 rounded-xl border-2 border-[var(--burgundy)] bg-[#fdf0f0] px-3 py-2 text-sm font-bold text-[var(--burgundy)]">
                    ⚠ STALE — simulation is not running (stopped, or wiring/code changed). Readings below are NOT live.
                    Sensor values are UNKNOWN until correctly reconnected and re-run (▶ Run).
                  </div>
                )}
                {shownProblems.length > 0 && (
                  <div role="alert" className="mb-2 rounded-xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-2 text-sm font-semibold text-[var(--burgundy)]">
                    ⚠ {shownProblems.length} wiring problem{shownProblems.length > 1 ? "s" : ""}: {shownProblems[0]?.text}
                    {shownProblems.length > 1 ? ` (+${shownProblems.length - 1} more — open ⚠ Checks)` : ""}
                  </div>
                )}
                {/* aria-live off: a fast sketch prints many lines a
                    second and a live region would flood a screen
                    reader; LIVE/STALE/UNKNOWN state is announced by
                    the status pills above, lines are read by
                    navigating the log itself. */}
                <div ref={serialRef} role="log" aria-live="off" tabIndex={0}
                  aria-label="Serial monitor output — scrollable, PageUp and PageDown move through the log"
                  className="lab-serial-log whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-2xl border border-[var(--border)] bg-[#fffdf4] px-3 py-2.5 font-mono leading-relaxed text-[#26221a]"
                  style={{ fontSize: effCodePx + 1 }}>
                  {serial.map((line, i) => (
                    // Tap-to-find-code is a pointer enhancement only;
                    // no button role (it is not keyboard-operable and
                    // 200 tab stops would bury the panel). The line
                    // text itself stays readable in the log.
                    <span key={i} title="Tap to find the code line that printed this"
                      className="block cursor-pointer rounded px-1 hover:bg-[#fff3cf]"
                      onClick={() => {
                        const ln = codeLineForSerial(project.code, line);
                        if (ln) {
                          setCaretLine(ln);
                          setTab("code");
                          setStatus(isReadyCodeProject
                          ? `That Serial line came from ready code line ${ln} — explained under Blocks + Code. Change it only if you want.`
                          : `That Serial line came from code line ${ln} — explained under the sketch.`);
                          requestAnimationFrame(() => requestAnimationFrame(() => {
                            const panel = panelRef.current; const ed = editorRef.current;
                            if (panel && ed) panel.scrollTop += ed.getBoundingClientRect().top - panel.getBoundingClientRect().top + Math.max(0, (ln - 3) * 20);
                          }));
                        } else {
                          setStatus("That Serial line is a system message, not printed by a code line.");
                        }
                      }}>
                      {line || " "}
                    </span>
                  ))}
                  {serialPartial && <span className="block px-1" aria-label={`Serial partial line: ${serialPartial}`}>{serialPartial}</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnSecondary} aria-label="Scroll Serial to oldest line"
                    onClick={() => { const el = panelRef.current; if (el) el.scrollTop = 0; serialFollowRef.current = false; setSerialAtBottom(false); }}>
                    ⤒ Oldest
                  </button>
                  <button type="button" className={serialAtBottom ? btnSecondary : btnPrimary}
                    aria-label="Jump to latest Serial line and follow new output"
                    onClick={() => {
                      serialFollowRef.current = true;
                      setSerialAtBottom(true);
                      const el = panelRef.current;
                      if (el) el.scrollTop = el.scrollHeight;
                    }}>
                    ⤓ Jump to latest{serialAtBottom ? "" : " (new lines below)"}
                  </button>
                  {!serialAtBottom && (
                    <span role="status" className="text-xs font-bold text-[var(--burgundy)]">
                      Reading older lines — new output will not pull you down.
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--dim)]">
                  {teacherMode
                    ? `Showing the latest ${Math.min(serial.length, 200)} Serial lines (older lines are trimmed past 200).`
                    : "New lines appear at the bottom. Scroll up to read older lines — they will not pull you down."}
                  {teacherMode && (serialGen
                    ? ` Generation: run #${serialGen.run}, bound to netlist+code hash ${[...serialGen.sig].reduce((h, ch) => ((h * 31 + ch.charCodeAt(0)) >>> 0), 7).toString(16)} — any wiring/code edit marks it STALE; reconnecting alone never resumes it.`
                    : " No run yet — readings are UNKNOWN, never invented.")}
                  {!teacherMode && !serialGen && " No reading yet — UNKNOWN, never invented."}
                </p>
                <form className="mt-2 flex gap-2" onSubmit={(e) => {
                  e.preventDefault();
                  const text = serialInput;
                  if (!text) return;
                  for (const ch of `${text}\n`) serialQueueRef.current.push(ch.charCodeAt(0));
                  appendSerial(`> ${text}`);
                  setSerialInput("");
                  if (!running) setStatus("Sent to Serial input — press ▶ Run and the sketch can read it with Serial.read() / parseInt().");
                }}>
                  <label className="sr-only" htmlFor="serial-input">Serial input</label>
                  <span id="serial-input-help" className="sr-only">
                    Type a command to send to the sketch with Send. Serial is{" "}
                    {running ? "live" : "STALE or UNKNOWN — not live; sending queues input, it never fakes a reply"}.
                  </span>
                  <input id="serial-input" value={serialInput}
                    aria-label="Serial input"
                    aria-describedby="serial-input-help"
                    onChange={(e) => setSerialInput(e.target.value)}
                    placeholder="Type to send to sketch (Serial.read)"
                    className="min-h-11 min-w-0 flex-1 rounded-lg border-2 border-[var(--border)] bg-[var(--warm)] px-3 text-base" />
                  <button type="submit" className={btnPrimary}>Send</button>
                </form>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btnSecondary}
                    onClick={() => setSerial([
                      "Serial Monitor cleared.",
                      serialStale
                        ? "⚠ STALE — readings are not live. Press ▶ Run for fresh readings."
                        : serialGen
                          ? "Serial is live from the current run."
                          : "No reading yet — UNKNOWN, never invented.",
                    ])}>
                    Clear serial
                  </button>
                  <button type="button" className={btnSecondary} aria-label="Copy Serial log"
                    onClick={() => {
                      const head = serialStale
                        ? "Serial log — STALE (not live readings)"
                        : running
                          ? `Serial log — LIVE${serialGen ? ` run #${serialGen.run}` : ""}`
                          : "Serial log — UNKNOWN (no run yet, no readings invented)";
                      const text = `${head}\n${serial.join("\n")}\n`;
                      if (navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(text)
                          .then(() => setStatus("Serial log copied, with its LIVE/STALE/UNKNOWN state in the first line."))
                          .catch(() => setStatus("Copy was blocked by the browser — select the Serial lines and copy them by hand."));
                      } else {
                        setStatus("Copy is not available in this browser — select the Serial lines and copy them by hand.");
                      }
                    }}>
                    ⧉ Copy serial
                  </button>
                  {teacherMode && settings.serialExport && (
                    <button type="button" className={btnSecondary} aria-label="Download Serial log"
                      onClick={() => {
                        const head = serialStale
                          ? "Serial log — STALE (not live readings)"
                          : serialGen
                            ? `Serial log — live run #${serialGen.run}`
                            : "Serial log — UNKNOWN (no run yet, no readings invented)";
                        const blob = new Blob([`${head}\n${serial.join("\n")}\n`], { type: "text/plain" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = "kriyaavid-serial-log.txt";
                        a.click();
                        URL.revokeObjectURL(url);
                        setStatus("Serial log downloaded with its STALE/UNKNOWN state in the header.");
                      }}>
                      Download Serial log
                    </button>
                  )}
                </div>
              </div>

            {/* Checks stays mounted (hidden) so the Device Check
                continuous runner lives from Space open, not only while
                the tab is showing. */}
            <div className={tab === "checks" ? "mt-3" : "hidden"} aria-hidden={tab !== "checks"}>
                <h3 className="text-base font-extrabold text-[var(--navy)]">
                  Checks — your circuit now
                </h3>
                <div className="lab-wire-legend" aria-label="Wire colour legend">
                  {([["#e63946", "Power +"], ["#111111", "Ground −"], ["#e8b400", "Signal"],
                    ["#2d7bff", "Data out"], ["#1e9e57", "Data in"], ["#ef7d1a", "To motor"]] as const).map(([col, word]) => (
                    <span key={word} className="inline-flex items-center gap-1 whitespace-nowrap">
                      <span aria-hidden className="inline-block h-1.5 w-4 rounded-full" style={{ background: col }} />
                      {word}
                    </span>
                  ))}
                  <span>· crossing without a dot = not connected</span>
                </div>
                {visibleExplanation.length > 0 && (
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-[var(--dim)]">
                    {visibleExplanation.map((line, i) => <li key={i}>{line}</li>)}
                  </ul>
                )}
                {detailedChecks ? (
                  <p className="mt-1 text-sm font-semibold">
                    {shownProblems.filter((c) => c.severity === "error").length} problem(s) · {shownProblems.filter((c) => c.severity !== "error").length} warning(s) · {shownGuidance.length} still to connect · {shownAdvice.length} real-life note(s)
                    {checksRunAt ? ` · last re-run ${checksRunAt}` : " · live as you wire"}
                  </p>
                ) : (
                  <p className="mt-1 text-base font-extrabold" role="status" aria-live="polite">
                    {project.components.length === 0
                      ? "Add a part to start."
                      : shownProblems.length === 0
                        ? shownGuidance.length > 0
                          ? `Still building — ${shownGuidance.length} still to connect`
                          : "All good. You can press Run."
                        : shownProblems.length === 1
                          ? "1 thing to fix"
                          : `${shownProblems.length} things to fix`}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Re-run checks"
                    onClick={() => {
                      const empty = projectRef.current.components.length === 0;
                      const list = empty ? [] : problems;
                      const todo = empty ? 0 : guidance.length;
                      const notes = empty ? 0 : advice.length;
                      setChecksRunAt(new Date().toLocaleTimeString());
                      setStatus(list.length === 0 && todo > 0
                        ? `◐ Checks re-run: no faults — ${todo} still to connect. Follow Mentor; Run unlocks when every wire is in.`
                        : list.length === 0
                        ? `✓ Checks re-run: 0 problems${notes ? ` (${notes} real-life note${notes > 1 ? "s" : ""} — Simulate still runs)` : ""} — press ▶ Run.`
                        : `Checks re-run: ${list.length} wiring problem${list.length > 1 ? "s" : ""}. Simulate stays blocked until fixed.`);
                    }}>
                    {detailedChecks ? "↻ Re-run checks" : "↻ Check again"}
                  </button>
                  {detailedChecks && (
                    <>
                      <button type="button" className={btnSecondary} aria-label="Copy checks" onClick={() => void copyChecks()}>
                        ⧉ Copy checks
                      </button>
                      <button type="button" className={btnSecondary}
                        aria-label="Scroll check — really scroll Sketch, Serial and Checks on this device and measure each end"
                        onClick={() => void runScrollCheck()}>
                        🖱 Scroll check
                      </button>
                    </>
                  )}
                  <button type="button" className={btnSecondary} aria-label="Scroll Checks to the end"
                    onClick={() => { const p = panelRef.current; if (p) p.scrollTop = p.scrollHeight; }}>
                    ⤓ End of checks
                  </button>
                </div>
                {teacherMode && teacherToolsOpen && (
                <>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnSecondary}
                    aria-label="Run SCROLL-TRUTH-240 lab — 232 headless rows plus 8 device-owed, reported separately"
                    onClick={() => {
                      setScrollTruthProgress("SCROLL-TRUTH-240 running…");
                      void runScrollTruth240((done, total) => setScrollTruthProgress(`SCROLL-TRUTH-240: ${done}/${total} rows…`))
                        .then((r) => {
                          setScrollTruth(r);
                          setScrollTruthProgress("");
                          setStatus(`🧪 SCROLL-TRUTH-240: ${r.headlessPassed}/${r.headlessTotal} headless passed · ${r.deviceOwed} DEVICE-OWED (real phone, never counted as pass) · ${r.failures.length} failure(s).`);
                        });
                    }}>
                    🧪 SCROLL-TRUTH-240
                  </button>
                  {scrollTruthProgress && <span role="status" className="text-sm font-bold">{scrollTruthProgress}</span>}
                </div>
                {scrollTruth && (
                  <div role="status" aria-label="SCROLL-TRUTH-240 results" className="mt-2 rounded-xl border-2 border-[var(--navy)] bg-[var(--surface2)] px-3 py-2">
                    <p className="text-sm font-extrabold text-[var(--navy)]">
                      🧪 SCROLL-TRUTH-240: {scrollTruth.headlessPassed}/{scrollTruth.headlessTotal} headless passed · {scrollTruth.deviceOwed} DEVICE-OWED · {(scrollTruth.durationMs / 1000).toFixed(1)}s
                    </p>
                    {scrollTruth.failures.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-sm font-semibold text-[var(--burgundy)]">
                        {scrollTruth.failures.map((f) => <li key={f.id}>✗ {f.id} {f.label} — {f.detail}</li>)}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm font-semibold">No headless failures. The {scrollTruth.deviceOwed} DEVICE-OWED rows still need boss's real phone — never counted as passed here.</p>
                    )}
                    <ul className="mt-1 space-y-0.5 text-[13px]">
                      {scrollTruth.rows.filter((r) => r.status === "device").map((r) => (
                        <li key={r.id}>📱 {r.id} {r.label} — {r.detail}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {scrollCheckLines.length > 0 && (
                  <div role="status" aria-label="Scroll check results"
                    className="mt-2 rounded-xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-2">
                    <p className="text-sm font-extrabold text-[var(--navy)]">🖱 Scroll check — measured on this device</p>
                    <ul className="mt-1 space-y-1 text-sm font-semibold">
                      {scrollCheckLines.map((l, i) => <li key={i}>{l}</li>)}
                    </ul>
                  </div>
                )}
                </>
                )}
                {noCodeOffer && (
                  <div role="alert" className="mt-2 rounded-xl border-2 border-[var(--gold)] bg-[var(--warm)] px-3 py-2">
                    <p className="text-sm font-bold text-[var(--burgundy)]">
                      {isReadyCodeProject
                        ? "The ready code needs restoring — one tap loads it back, or fix it in Blocks + Code."
                        : "No firmware yet — the board has no setup()/loop() to run."}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {isReadyCodeProject ? (<>
                        <button type="button" className={btnPrimary} onClick={restoreReadyCode}>
                          ↩ Restore ready code
                        </button>
                        <button type="button" className={btnSecondary} onClick={() => { setBlocksTogether(true); setTab("code"); setShowCode(true); }}>
                          Open Blocks + Code
                        </button>
                      </>) : (<>
                      <button type="button" className={btnPrimary} onClick={() => { setNoCodeOffer(false); loadExample("Blink"); }}>
                        Load Blink example
                      </button>
                      <button type="button" className={btnSecondary} onClick={() => { setTab("code"); setShowCode(true); }}>
                        Open editor
                      </button>
                      </>)}
                    </div>
                  </div>
                )}
                {!detailedChecks && (
                  <>
                    {problems.length === 0 && guidance.length === 0 && project.components.length > 0 && (
                      <p className="mt-2 rounded-xl bg-[#eaf7ee] px-3 py-2 text-base font-bold text-[#1e7a46]">
                        ✓ All checks passed. You can press Run.
                      </p>
                    )}
                    {problems.length === 0 && guidance.length > 0 && project.components.length > 0 && (
                      <p className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-base font-bold text-[var(--navy)]">
                        ◐ No faults — you are still building. {guidance.length} still to connect, Mentor names each wire.
                      </p>
                    )}
                    {project.components.length === 0 && (
                      <p className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-base font-bold">
                        Add a part to start. Then press Check again.
                      </p>
                    )}
                    <ul className="mt-2 space-y-2" aria-label="Things to fix">
                      {[...shownProblems, ...shownGuidance, ...shownAdvice].map((c, i) => {
                        const comp = project.components.find((x) => x.id === c.compId);
                        const card = studentCard(c, comp ? compLabel(comp) : "A part", isReadyCodeProject);
                        return (
                          <li key={`s${i}`} className={`w-full min-w-0 rounded-2xl border-2 px-3 py-2 [overflow-wrap:anywhere] ${card.tip ? "border-[var(--navy)] bg-[var(--surface2)]" : "border-[var(--gold)] bg-[var(--warm)]"}`}>
                            <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--burgundy)]">
                              {c.severity === "todo" ? "Still to connect" : card.tip ? "Tip" : i === 0 ? "Fix this first" : `Then fix ${i + 1}`}
                            </p>
                            <p className="mt-0.5 text-base font-bold">{card.what}</p>
                            <p className="text-sm font-semibold">{card.how}
                              {settings.checksStudent === "pinDetail" && c.pin ? ` Pin: ${displayPinName(c.pin)}.` : ""}
                            </p>
                            <button type="button" className={`${btnPrimary} mt-2 min-h-12 flex-none`}
                              aria-label={`Show me: ${card.what}`}
                              onClick={() => locateCheck(c)}>
                              📍 Show me
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
                {detailedChecks && shownProblems.length === 0 && shownGuidance.length > 0 && project.components.length > 0 && (
                  <p className="mt-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-bold text-[var(--navy)]">
                    ◐ Still building — no faults, {shownGuidance.length} still to connect. Mentor names each wire; Run unlocks when every wire is in.
                  </p>
                )}
                {detailedChecks && shownProblems.length === 0 && shownGuidance.length === 0 && project.components.length > 0 && (
                  <p className="mt-2 rounded-xl bg-[#eaf7ee] px-3 py-2 text-sm font-bold text-[#1e7a46]">
                    ✓ Checks clean — every part is powered and connected, so Serial readings are real for this circuit + code. Press ▶ Run.
                    {advice.length > 0 && ` (${advice.length} real-life note${advice.length > 1 ? "s" : ""} below — the simulation runs, a real board needs the fix.)`}
                  </p>
                )}
                {detailedChecks && shownProblems.length > 0 && (
                  <>
                    {problems.some((c) => c.severity === "error") && (
                      <>
                        <h4 className="mt-3 text-sm font-extrabold text-[#c62828]">⛔ Problems (dangerous — Simulate blocked)</h4>
                        <ul className="mt-1 space-y-1.5">
                          {problems.filter((c) => c.severity === "error").map((c, i) => (
                            <li key={`e${i}`}>
                              <button type="button" className="min-h-11 w-full rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2 text-left text-sm font-semibold text-[#c62828]"
                                aria-label={`Locate problem: ${c.text}`}
                                onClick={() => locateCheck(c)}>
                                ⛔ {c.text} <span className="font-extrabold underline">Locate part</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    {problems.some((c) => c.severity === "warn") && (
                      <>
                        <h4 className="mt-3 text-sm font-extrabold text-[var(--burgundy)]">⚠ Warnings (unwired/miswired — Simulate blocked)</h4>
                        <ul className="mt-1 space-y-1.5">
                          {problems.filter((c) => c.severity === "warn").map((c, i) => (
                            <li key={`w${i}`}>
                              <button type="button" className="min-h-11 w-full rounded-xl border border-[var(--gold)] bg-[var(--warm)] px-3 py-2 text-left text-sm font-semibold text-[var(--burgundy)]"
                                aria-label={`Locate warning: ${c.text}`}
                                onClick={() => locateCheck(c)}>
                                ⚠ {c.text} <span className="font-extrabold underline">Locate part</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </>
                )}
                {detailedChecks && guidance.length > 0 && (
                  <>
                    <h4 className="mt-3 text-sm font-extrabold text-[var(--navy)]">◐ Still to connect (guided build in progress — not a fault)</h4>
                    <ul className="mt-1 space-y-1.5">
                      {guidance.map((c, i) => (
                        <li key={`g${i}`}>
                          <button type="button" className="min-h-11 w-full rounded-xl border border-[var(--navy)] bg-[var(--surface2)] px-3 py-2 text-left text-sm font-semibold text-[var(--navy)]"
                            aria-label={`Locate still-to-connect: ${c.text}`}
                            onClick={() => locateCheck(c)}>
                            ◐ {c.text} <span className="font-extrabold underline">Locate part</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {detailedChecks && advice.length > 0 && (
                  <>
                    <h4 className="mt-3 text-sm font-extrabold text-[var(--navy)]">💡 Real-life notes (Simulate still runs — fix before real hardware)</h4>
                    <ul className="mt-1 space-y-1.5">
                      {advice.map((c, i) => (
                        <li key={`a${i}`}>
                          <button type="button" className="min-h-11 w-full rounded-xl border border-[var(--navy)] bg-[var(--surface2)] px-3 py-2 text-left text-sm font-semibold text-[var(--navy)]"
                            aria-label={`Locate real-life note: ${c.text}`}
                            onClick={() => locateCheck(c)}>
                            💡 {c.text} <span className="font-extrabold underline">Locate part</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {detailedChecks && (
                <ul className="mt-2 space-y-0.5 text-sm text-[#1e7a46]" aria-label="Passing checks">
                  {checks.filter((c) => c.ok).map((c, i) => <li key={i}>✓ {c.text}</li>)}
                </ul>
                )}
                <p className="mt-2 text-xs text-[var(--dim)]">
                  {detailedChecks
                    ? "Rule: unwired or miswired parts hard-block Simulate (pre-flight). Disconnect anything while running and the simulation stops at once, Serial prints ⚠ DISCONNECTED with the part + pin, and values become UNKNOWN — never the last good reading. Reconnect correctly and press ▶ Run; readings resume from the real wiring."
                    : "If a wire comes off while running, the readings stop and say UNKNOWN — never a made-up number. Fix the wire, then press Run again."}
                </p>
                {teacherMode && !teacherToolsOpen && (
                  <p className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2 text-sm font-bold">
                    Teacher tools are on, but closed. Tap Teacher tools in the top banner to open them.
                  </p>
                )}
                {teacherMode && teacherToolsOpen && (
                <>
                  <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">Teacher tools</h3>
                <DeviceCheckPanel
                  project={project}
                  running={running}
                  serialStale={serialStale}
                  order={PALETTE_ORDER}
                  aliases={PART_ALIASES}
                  onStatus={setStatus}
                  onSummary={setDeviceCounts}
                />
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  ✅ Lessons-71 + No-Code-250 QA — output truth asserts
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Every lesson runs through the real interpreter: default
                  Run state normal (no phantom alarm), one named interaction
                  produces the titled output, polarity direction, impossible
                  states (0 sun = 0 charge, 0 throttle = 0 A, 0 signal = SOS
                  fails), hold does not repeat, OLED text fits, catalogue
                  parts = bench parts, no identical code between lessons.
                  All 250 no-code circuits: no board, battery/solar source,
                  Checks clean, interaction changes output, Mentor plan,
                  plus deliberate mistakes on every one (source
                  disconnected = all OFF, reversed LED = dark, some
                  reachable state = ON), NE555 astable blink asserts and
                  Lesson 41 thin-lens optics asserts. Full 568 catalogue:
                  unique titles, catalogue parts = bench parts, Checks
                  clean, Mentor plan for every project.
                  Simulation proof only — device HOLD 0/29, bench proof
                  0/568. Free demo ok; do not promise perfect or
                  bench/classroom-ready until physical proof exists.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Lessons 71 and No-Code 250 QA asserts"
                    disabled={qaProgress !== null}
                    onClick={() => {
                      setQaProgress({ done: 0, total: 321 });
                      void runLessonsQa((done, total) => setQaProgress({ done, total }))
                        .then((report) => {
                          setQaReport(report);
                          setStatus(`✅ QA: lessons default-normal ${report.lessons.defaultNormal}/71 · interaction ${report.lessons.interactionWorks}/71 · polarity ${report.lessons.polarity.passed}/${report.lessons.polarity.total} · impossible ${report.lessons.impossible.passed}/${report.lessons.impossible.total} · hold ${report.lessons.holdNoRepeat.passed}/${report.lessons.holdNoRepeat.total} · no-code ${report.nocode.interactionChanges}/250 · failures ${report.failures.length}.`);
                        })
                        .catch((e: unknown) => setStatus(`QA could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setQaProgress(null));
                    }}>
                    {qaProgress ? `Running… ${qaProgress.done}/${qaProgress.total}` : "✅ Run Lessons-71 + No-Code-250 QA"}
                  </button>
                </div>
                {qaReport && (
                  <div className="mt-2" role="status" aria-label="Lessons QA result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${qaReport.failures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {qaReport.failures.length === 0 ? "✓" : "⚠"} Lessons: Checks {qaReport.lessons.checksClean}/71
                      · code {qaReport.lessons.codeClean}/71
                      · default normal {qaReport.lessons.defaultNormal}/71
                      · interaction {qaReport.lessons.interactionWorks}/71
                      · OLED fits {qaReport.lessons.oledFits}/71
                      · catalogue=bench {qaReport.lessons.catalogueParity}/71
                      · no duplicate code {qaReport.lessons.noDuplicateCode}/71
                      · polarity {qaReport.lessons.polarity.passed}/{qaReport.lessons.polarity.total}
                      · impossible {qaReport.lessons.impossible.passed}/{qaReport.lessons.impossible.total}
                      · hold-no-repeat {qaReport.lessons.holdNoRepeat.passed}/{qaReport.lessons.holdNoRepeat.total}
                      · status ready {qaReport.lessons.statusCounts.ready ?? 0} / sim-only {qaReport.lessons.statusCounts["sim-only"] ?? 0} / not-simulator {qaReport.lessons.statusCounts["not-simulator"] ?? 0}
                      <br />No-Code: {qaReport.nocode.total} projects · unique {qaReport.nocode.uniqueTitles}
                      · no board {qaReport.nocode.noBoard}/250 · source {qaReport.nocode.hasSource}/250
                      · Checks {qaReport.nocode.checksClean}/250
                      · interaction {qaReport.nocode.interactionChanges}/250
                      · Mentor plans {qaReport.nocode.mentorPlans}/250
                      · some-state ON {qaReport.nocode.someStateOn}/250
                      · source-removed OFF {qaReport.nocode.sourceRemovedOff}/250
                      · reversed-LED dark {qaReport.nocode.reversedLedOff}/{qaReport.nocode.reversedLedTotal}
                      · NE555 {qaReport.timer555.passed}/{qaReport.timer555.total}
                      · optics-41 {qaReport.optics41.passed}/{qaReport.optics41.total}
                      <br />Catalogue 568: unique titles {qaReport.catalogue.uniqueTitles}/{qaReport.catalogue.total}
                      · parts=bench {qaReport.catalogue.partsParity}/{qaReport.catalogue.partsParityTotal}
                      · Checks {qaReport.catalogue.checksClean}/568
                      · Mentor {qaReport.catalogue.mentorPlans}/568
                      · shared-template code groups {qaReport.catalogue.duplicateCodeGroups} (lessons strict 0)
                      <br />Exact variant all parts: {qaReport.exactParts.passed}/{qaReport.exactParts.total} · {qaReport.exactParts.components} components in 568 projects · {qaReport.exactParts.types} palette types · wrong variant never ticks
                      <br />Live-tab errors (extra wires named + block, duplicate-instance, equivalent ground, Safety+Test every plan, Goal no leak): {qaReport.liveErrors.passed}/{qaReport.liveErrors.total}
                      · {(qaReport.durationMs / 1000).toFixed(1)}s · device HOLD 0/29 · bench HOLD 0/568
                    </p>
                    {qaReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {qaReport.failures.slice(0, 60).map((f, i) => (
                          <li key={i} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">✗ {f}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🔬 Deep-318 — every coded project, every component, one by one
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  All 318 coded catalogue projects (250 no-code proved by QA above) run in this browser through the
                  real sketch/Pi interpreters and netlist solvers under 8
                  student-reachable input scenarios (as-built, all-low,
                  all-high + buttons pressed incl. encoder/joystick SW,
                  alternating sensors, mid/quarter sliders, dynamic
                  drag-and-tap sweep). Any LED, buzzer, servo, RGB or
                  actuator that never turns on in any scenario fails by
                  name — the dead-output class the fixed-input evidence
                  run could not see. Takes about two minutes.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Deep 318 all projects sweep"
                    disabled={deepProgress !== null}
                    onClick={() => {
                      setDeepProgress({ done: 0, total: 318 });
                      void runDeep318((done, total) => setDeepProgress({ done, total }))
                        .then((report) => {
                          setDeepReport(report);
                          setStatus(`🔬 Deep-318: ${report.passed}/${report.total} projects passed · ${report.runs} runs · ${report.deadOutputs} dead outputs · ${report.failures.length} failure(s).`);
                        })
                        .catch((e: unknown) => setStatus(`Deep-318 could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setDeepProgress(null));
                    }}>
                    {deepProgress
                      ? `Running… ${deepProgress.done}/${deepProgress.total}`
                      : "🔬 Run Deep-318"}
                  </button>
                </div>
                {deepReport && (
                  <div className="mt-2" role="status" aria-label="Deep-318 result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${deepReport.failures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {deepReport.failures.length === 0 ? "✓" : "⚠"} {deepReport.passed}/{deepReport.total} projects passed
                      · {deepReport.scenarios} scenarios · {deepReport.runs} runs
                      · dead outputs {deepReport.deadOutputs}
                      · {(deepReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    {deepReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {deepReport.failures.slice(0, 60).map((f, i) => (
                          <li key={`${f.id}-${i}`} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ {f.id} {f.name} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🔤 Drag-Zoom-25 — letters move with the part
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  The 25 most complex projects (parts + wires), rechecked
                  one by one: drag every part and its name + pin letters
                  must shift by exactly the drag distance; zoom in/out
                  and pan and every letter&apos;s offset from its part must
                  scale by exactly the zoom ratio (desktop, phone and
                  letterboxed bench); zero blocking wiring errors; every
                  pin letter anchored on its exact physical pin, 50 P0
                  cancel-drag lanes (Esc + touch-interrupt per project)
                  restore letters exactly, and no catalogue project
                  wires ESP32 GPIO12 (strapping pin).
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Drag-Zoom 25 complex projects recheck"
                    disabled={dragZoomProgress !== null}
                    onClick={() => {
                      setDragZoomProgress({ done: 0, total: 25 });
                      void runDragZoom25((done, total) => setDragZoomProgress({ done, total }))
                        .then((report) => {
                          setDragZoomReport(report);
                          setStatus(`🔤 Drag-Zoom-25: ${report.passed}/${report.total} complex projects — letters move together on drag + zoom, ${report.failures.length} failure(s).`);
                        })
                        .catch((e: unknown) => setStatus(`Drag-Zoom-25 could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setDragZoomProgress(null));
                    }}>
                    {dragZoomProgress
                      ? `Running… ${dragZoomProgress.done}/${dragZoomProgress.total}`
                      : "🔤 Run Drag-Zoom-25"}
                  </button>
                </div>
                {dragZoomReport && (
                  <div className="mt-2" role="status" aria-label="Drag-Zoom-25 result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${dragZoomReport.failures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {dragZoomReport.failures.length === 0 ? "✓" : "⚠"} {dragZoomReport.passed}/{dragZoomReport.total} complex projects passed
                      · drag every part ({dragZoomReport.rows.reduce((n, r) => n + r.drags, 0)} drags)
                      · P0 cancel-drag {dragZoomReport.cancelPassed}/{dragZoomReport.cancelLanes} lanes
                      · GPIO12 projects {dragZoomReport.gpio12Projects}
                      · rendered labels {dragZoomReport.labelChecks} viewport checks:
                      overlaps {dragZoomReport.labelOverlaps} · clips {dragZoomReport.labelClips}
                      · pins in body {dragZoomReport.pinInBody}
                      · zoom/pan letters glued · {(dragZoomReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm font-semibold">
                      {dragZoomReport.rows.map((r) => (
                        <li key={r.id}>
                          {r.ok ? "✓" : "✗"} {r.id} {r.name} — {r.comps} parts · {r.wires} wires
                          · {r.names} names · {r.pins} pin letters · {r.drags} drags
                          · label overlap {r.labelOverlaps} · clip {r.labelClips} · in-body {r.pinInBody}
                        </li>
                      ))}
                    </ul>
                    {dragZoomReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {dragZoomReport.failures.slice(0, 40).map((f, i) => (
                          <li key={`${f.id}-${i}`} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ {f.id} {f.name} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  📐 Layout-1000 Lab — panel crop, title, tiles, labels
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Exactly 1000 tests in 50 lanes (LC layout · PN panels · BN bench ·
                  FN function · GT gate) against the real layout rules, DOM, solver,
                  318 catalogue and mentor code. The 20 DEVICE-OWED gate rows need a
                  real device and are never counted as passed. Found / fixed /
                  still-failing are reported separately with IDs.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Layout-1000 Lab"
                    disabled={layoutLabProgress !== null}
                    onClick={() => {
                      setLayoutLabProgress({ done: 0, total: 1000 });
                      void runLayoutLab1000((done, total) => setLayoutLabProgress({ done, total }))
                        .then((report) => {
                          setLayoutLabReport(report);
                          setStatus(`📐 Layout-1000: ${report.headlessPassed}/${report.headlessTotal} headless passed · ${report.deviceOwed} DEVICE-OWED separate · ${report.failures.length} still failing.`);
                        })
                        .catch((e: unknown) => setStatus(`Layout-1000 Lab could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setLayoutLabProgress(null));
                    }}>
                    {layoutLabProgress
                      ? `Running… ${layoutLabProgress.done}/${layoutLabProgress.total}`
                      : "📐 Run Layout-1000"}
                  </button>
                </div>
                {layoutLabReport && (
                  <div className="mt-2" role="status" aria-label="Layout-1000 Lab result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${layoutLabReport.failures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {layoutLabReport.failures.length === 0 ? "✓" : "⚠"} {layoutLabReport.headlessPassed}/{layoutLabReport.headlessTotal} headless passed
                      of {layoutLabReport.total} · {layoutLabReport.deviceOwed} DEVICE-OWED (separate, never passed here)
                      · still failing {layoutLabReport.failures.length}
                      · {(layoutLabReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm font-semibold">
                      {layoutLabReport.families.map((f) => (
                        <li key={f.family}>
                          {f.family}: {f.passed}/{f.total - f.owed} headless
                          {f.owed ? ` · ${f.owed} DEVICE-OWED` : ""}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1 text-sm">
                      Hunt ledger — Found: panel overlay crop, vertical bench title,
                      uneven palette tiles, huge part labels, vast empty bench.
                      Fixed: docked grid panel ≥1024px / full sheet below, title
                      floor + ellipsis, fixed tile geometry, labels clamped
                      ≤14px, refit on first parts. Still failing:{" "}
                      {layoutLabReport.failures.length === 0
                        ? "0 headless"
                        : layoutLabReport.failures.map((f) => f.id).join(", ")}
                      . DEVICE-OWED: {layoutLabReport.deviceOwedIds.join(", ")}.
                    </p>
                    {layoutLabReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {layoutLabReport.failures.slice(0, 40).map((f) => (
                          <li key={f.id} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ {f.id} [{f.lane}] {f.label} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🖥 Bench-Dominant Lab — BD-001…BD-240 + SEQ-01…20
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Components left, bench centre, Mentor right, and the
                  Sketch · Serial · Checks dock below the bench (Mentor
                  stays while it is open), bench floors
                  1440 ≥58% / 1024 ≥64% / 390 100% / projector ≥72%.
                  Share 60 · crop 60 · hit-test 40 · legality 30 ·
                  resize-rotate 25 · truth-locks 25, plus 20 sequence
                  tests (SEQ-13 = the 2026-12-20 Laser screenshot
                  regression). Runs the real layout state machine the UI
                  ships; device feel stays DEVICE-OWED, never fake-passed.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Bench-Dominant Lab BD-001 to BD-240"
                    onClick={() => {
                      const report = runBenchDominantLab();
                      setBdReport(report);
                      setStatus(`🖥 Bench-Dominant Lab: BD ${report.passed}/${report.total} · SEQ ${report.seqPassed}/${report.seqTotal} · still failing ${report.failures.length + report.seqFailures.length}.`);
                    }}>
                    🖥 Run Bench-Dominant Lab
                  </button>
                </div>
                {bdReport && (
                  <div className="mt-2" role="status" aria-label="Bench-Dominant Lab result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${bdReport.failures.length + bdReport.seqFailures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {bdReport.failures.length + bdReport.seqFailures.length === 0 ? "✓" : "⚠"} BD {bdReport.passed}/{bdReport.total}
                      · SEQ {bdReport.seqPassed}/{bdReport.seqTotal} (SEQ-13 screenshot regression included)
                      · still failing {bdReport.failures.length + bdReport.seqFailures.length}
                      · {(bdReport.durationMs / 1000).toFixed(2)}s
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm font-semibold">
                      {bdReport.families.map((f) => (
                        <li key={f.name}>{f.name}: {f.passed}/{f.total}</li>
                      ))}
                    </ul>
                    <p className="mt-1 text-sm">
                      Hunt ledger — Found: palette + Mentor + Serial all open
                      squeezed the bench to a miniature and cropped Serial
                      (boss screenshot 2026-12-20 06:08 IST); Run auto-opened
                      Serial; lesson load auto-opened Mentor. Fixed:
                      old-style dock below the bench (Mentor stays),
                      Components one contained scroll region, Run never
                      shrinks the bench (teacher Serial-on-Run default
                      OFF), Serial pre-wrap anywhere, Esc one layer. Still
                      failing: {bdReport.failures.length + bdReport.seqFailures.length === 0
                        ? "0 in this lab"
                        : [...bdReport.failures, ...bdReport.seqFailures].map((f) => f.id).join(", ")}.
                      Boss device check of the exact Laser spot still owed.
                    </p>
                    {[...bdReport.failures, ...bdReport.seqFailures].length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {[...bdReport.failures, ...bdReport.seqFailures].slice(0, 40).map((f) => (
                          <li key={f.id} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ {f.id} {f.label} — {f.reason}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  ☀ Solar slider/switch regression — SOL-01…SOL-17
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Solar-Powered DC Car (Lesson #12) driven through the real
                  solver: sunlight 0→50→100→0 with the Power Switch OFF and
                  ON at each step, disconnect stops the motor, save/reload
                  preserves the slider, mentor names the actual controls,
                  plus a shared slider/switch audit of all 318 catalogue
                  items. Keyboard/touch feel stays boss-device-owed.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Solar slider switch regression lab"
                    onClick={() => {
                      const report = runSliderSwitchLab();
                      setSliderReport(report);
                      setStatus(`☀ Solar slider/switch lab: ${report.passed}/${report.total} · shared audit ${report.audit.items} items, ${report.audit.withSlider} slider, ${report.audit.withSwitch} switch.`);
                    }}>
                    ☀ Run Solar slider/switch lab
                  </button>
                </div>
                {sliderReport && (
                  <div className="mt-2" role="status" aria-label="Solar slider switch lab result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${sliderReport.passed === sliderReport.total ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {sliderReport.passed === sliderReport.total ? "✓" : "⚠"} SOL {sliderReport.passed}/{sliderReport.total}
                      · shared audit {sliderReport.audit.items} items · {sliderReport.audit.withSlider} slider · {sliderReport.audit.withSwitch} switch · {sliderReport.audit.withSolar} solar
                      · {(sliderReport.ms / 1000).toFixed(2)}s
                    </p>
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {sliderReport.rows.map((r) => (
                        <li key={r.id} className={r.ok ? "" : "font-bold text-[#c62828]"}>
                          {r.ok ? "✓" : "✗"} {r.id} {r.name} — {r.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  ↔ Separate-Freely Lab — parts never sit one on one
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  All 318 catalogue loads: halo-overlap detector before/after auto-tidy,
                  netlist + Checks unchanged, wire crossings before→after with stacked
                  lanes, label collisions + near-part + fit-inside on all 318 loads (phone LOD on 31 sampled loads), add-part
                  sweep and canonical tile-name audit for all 207 parts.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Separate-Freely Lab"
                    disabled={separateBusy}
                    onClick={() => {
                      setSeparateBusy(true);
                      setSeparateReport(null);
                      void runSeparateLab()
                        .then((report) => {
                          setSeparateReport(report);
                          setStatus(`↔ Separate-Freely: overlap ${report.overlapCleanLoads}/${report.items} loads clean · crossings ${report.crossingsBefore}→${report.crossingsAfter} · labels ${report.labelSampleClean}/${report.labelSampleChecks} clean · tiles ${report.tileAuditPass}/${report.tileAuditTotal}.`);
                        })
                        .catch((e: unknown) => setStatus(`Separate-Freely Lab could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setSeparateBusy(false));
                    }}>
                    {separateBusy ? "Running…" : "↔ Run Separate-Freely Lab"}
                  </button>
                </div>
                {separateReport && (
                  <div className="mt-2" role="status" aria-label="Separate-Freely Lab result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${separateReport.failures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {separateReport.failures.length === 0 ? "✓" : "⚠"} Overlap clean {separateReport.overlapCleanLoads}/{separateReport.items} loads
                      ({separateReport.overlapAfterPairs} pairs after, {separateReport.overlapBeforeLoads} loads overlapped before) ·
                      netlist unchanged {separateReport.netlistUnchanged}/{separateReport.items} ·
                      Checks unchanged {separateReport.checksUnchanged}/{separateReport.items} ·
                      crossings {separateReport.crossingsBefore}→{separateReport.crossingsAfter}
                      (worse loads {separateReport.worseLoads.length}) · stacked {separateReport.stackedAfter} ·
                      ESP32 LiDAR crossings {separateReport.espCrossingsBefore}→{separateReport.espCrossingsAfter}, label collisions {separateReport.espLabelCollisions} ·
                      labels clean {separateReport.labelSampleClean}/{separateReport.labelSampleChecks},
                      near-part {separateReport.labelNearClean}/{separateReport.labelNearChecks} (max gap {separateReport.labelMaxGap}, Left Motor gap {separateReport.espLeftMotorGap}),
                      owner-clear {separateReport.labelOwnerClean}/{separateReport.labelOwnerChecks},
                      fit-inside {separateReport.fitClean}/{separateReport.fitChecks},
                      connected {separateReport.connectedShown}/{separateReport.connectedTotal} ·
                      add sweep {separateReport.addSweepPass}/{separateReport.addSweepTotal} ·
                      tiles {separateReport.tileAuditPass}/{separateReport.tileAuditTotal},
                      duplicate names {separateReport.duplicateTileNames.length} ·
                      LED dots {separateReport.ledDotPass}/{separateReport.ledDotTotal} ·
                      drag fixtures {separateReport.dragFixturesPass}/{separateReport.dragFixturesTotal} ·
                      deterministic {separateReport.deterministic ? "yes" : "no"} ·
                      {(separateReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    {separateReport.worseLoads.length > 0 && (
                      <p className="mt-1 text-sm font-semibold text-[#c62828]">
                        Crossings worse: {separateReport.worseLoads.join(", ")}
                      </p>
                    )}
                    {separateReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {separateReport.failures.slice(0, 40).map((f, i) => (
                          <li key={i} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">✗ {f}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🧪 1000-Mistake Lab — run every mistake type
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  1000 deliberate mistakes run against the real solver, Checks, sketch
                  compiler and all 71 lessons + 30 classic projects + 7 examples (the 100 new projects + 10 Raspberry Pi projects are rechecked the same way): unwired parts,
                  power swaps, floating signals, I2C/UART/ultrasonic mix-ups, shorts,
                  output conflicts, fake-reading traps, code errors, wire removals,
                  quick-connect safety and variants. Every one must be flagged or read
                  truthfully UNKNOWN/0.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run 1000 mistakes"
                    disabled={mistakeLabProgress !== null}
                    onClick={() => void runMistakes()}>
                    {mistakeLabProgress
                      ? `Running… ${mistakeLabProgress.done}/${mistakeLabProgress.total}`
                      : "🧪 Run 1000 mistakes"}
                  </button>
                  {mistakeLabReport && (
                    <button type="button" className={btnSecondary} aria-label="Copy 1000-Mistake Lab report"
                      onClick={() => void copyMistakeReport()}>
                      ⧉ Copy report
                    </button>
                  )}
                </div>
                {mistakeLabProgress && (
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-neutral-200" role="progressbar"
                    aria-label="1000-Mistake Lab progress"
                    aria-valuemin={0} aria-valuemax={mistakeLabProgress.total} aria-valuenow={mistakeLabProgress.done}>
                    <div className="h-full bg-[var(--burgundy)] transition-all"
                      style={{ width: `${Math.round((mistakeLabProgress.done / mistakeLabProgress.total) * 100)}%` }} />
                  </div>
                )}
                {mistakeLabReport && (
                  <div className="mt-2" role="status" aria-label="1000-Mistake Lab result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${mistakeLabReport.failed === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {mistakeLabReport.failed === 0 ? "✓" : "⚠"} {mistakeLabReport.passed}/{mistakeLabReport.total} mistakes
                      handled correctly · {mistakeLabReport.failed} failed · {(mistakeLabReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    <ul className="mt-2 space-y-0.5 text-sm">
                      {mistakeLabReport.categories.map((c) => (
                        <li key={c.name} className={c.passed === c.total ? "text-[#1e7a46]" : "font-bold text-[#c62828]"}>
                          {c.passed === c.total ? "✓" : "⚠"} {c.name}: {c.passed}/{c.total}
                        </li>
                      ))}
                    </ul>
                    {mistakeLabReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {mistakeLabReport.failures.map((f, i) => (
                          <li key={i} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ [{f.category}] {f.name} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🔁 318 catalogue recheck — 3 passes
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Every item (71 lessons + 30 classic + 100 new + 100 more + 7 examples + 10 Raspberry Pi):
                  Pass 1 checks-clean + compile + Run with Serial/output; Pass 2 three disconnect
                  probes each (954), wrong-pin, code-edit + syntax-error, save/reload identical;
                  Pass 3 counts, Std chips 25/24/25/26, duplicate titles, safety scan.
                  Failures are named by item — never hidden.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run 318 catalogue recheck, 3 passes"
                    disabled={recheckProgress !== null}
                    onClick={() => void runRecheck()}>
                    {recheckProgress
                      ? `Rechecking… ${recheckProgress.done}/${recheckProgress.total}`
                      : "🔁 Run 318 × 3 recheck"}
                  </button>
                  <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🖱️ Every-button sweep + all-types tests
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Button sweep: {CHROME_BUTTONS.length} chrome + 207 part tiles + 71 lesson cards (Lessons drawer) +
                  247 project cards (Projects surface) = {CHROME_BUTTONS.length + 206 + 71 + 247} instances, every generated
                  Load / Load &amp; Run / Mentor target built (247 + 71 = 318 catalogue, no double-count),
                  live buttons checked for names, ≥44px targets and disabled-with-reason; destructive
                  controls checked for confirm/undo, never auto-clicked. All-types: new-100
                  component-by-component build, blocks↔code sync 318, Std-3 readability 318, Pi truth
                  (3.3V, no analog, 5V-into-GPIO hard-block).
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label={`Run every-button sweep, ${CHROME_BUTTONS.length + 206 + 71 + 247} instances`}
                    onClick={() => {
                      const r = runButtonSweep();
                      setButtonSweep(r);
                      setStatus(r.ok
                        ? `🖱️ Button sweep: ${r.totalInstances} instances · ${r.generatedActions} generated actions built · dead ${r.dead.length} · unnamed live ${r.unnamedLive} — no dead buttons.`
                        : `🖱️ Button sweep: ${r.dead.length} dead, ${r.unnamedLive} unnamed — named in Checks.`);
                    }}>
                    🖱️ Run every-button sweep
                  </button>
                  <button type="button" className={btnPrimary}
                    aria-label="Run all-types tests, component by component, blocks sync, readability, Pi truth"
                    disabled={allTypesBusy}
                    title={allTypesBusy ? "All-types tests are running — wait for the result" : undefined}
                    onClick={() => {
                      setAllTypesBusy(true);
                      void runAllTypesLab()
                        .then((r) => {
                          setAllTypes(r);
                          setStatus(r.ok
                            ? `🧪 All-types: component-by-component ${r.componentByComponent.passed}/${r.componentByComponent.run} · blocks sync ${r.blocksSync.passed}/${r.blocksSync.run} · Std-3 readability ${r.readability.passed}/${r.readability.run} · Pi truth ${r.piTruth.passed}/${r.piTruth.run} — all clean.`
                            : `🧪 All-types: ${r.failures.length} failure(s) named in Checks.`);
                        })
                        .catch((e: unknown) => setStatus(`🧪 All-types could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setAllTypesBusy(false));
                    }}>
                    {allTypesBusy ? "Testing…" : "🧪 Run all-types tests"}
                  </button>
                </div>
                {buttonSweep && (
                  <div className="mt-2" role="status" aria-label="Every-button sweep result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${buttonSweep.ok ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {buttonSweep.ok ? "✓" : "⚠"} {buttonSweep.totalInstances} button instances
                      (chrome live {buttonSweep.chromeLive} · tiles {buttonSweep.partTiles} ·
                      lessons {buttonSweep.lessonCards} · cards {buttonSweep.projectCards}) ·
                      generated actions {buttonSweep.generatedActions} · dead {buttonSweep.dead.length} ·
                      unnamed live {buttonSweep.unnamedLive} · small targets {buttonSweep.smallTargets} ·
                      disabled without reason {buttonSweep.disabledWithoutReason}
                    </p>
                    {buttonSweep.notes.map((n) => (
                      <p key={n} className="mt-1 text-xs font-semibold text-[var(--dim)]">{n}</p>
                    ))}
                    {buttonSweep.dead.slice(0, 10).map((d) => (
                      <p key={d} className="mt-1 text-sm font-bold text-[#c62828]">✗ {d}</p>
                    ))}
                  </div>
                )}
                {allTypes && (
                  <div className="mt-2" role="status" aria-label="All-types test result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${allTypes.ok ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {allTypes.ok ? "✓" : "⚠"} Component-by-component {allTypes.componentByComponent.passed}/{allTypes.componentByComponent.run} ·
                      blocks↔code {allTypes.blocksSync.passed}/{allTypes.blocksSync.run} (raw lines preserved {allTypes.blocksSync.rawPreserved}) ·
                      Std-3 readability {allTypes.readability.passed}/{allTypes.readability.run} ·
                      Pi truth {allTypes.piTruth.passed}/{allTypes.piTruth.run}
                    </p>
                    {allTypes.failures.slice(0, 10).map((f) => (
                      <p key={f} className="mt-1 text-sm font-bold text-[#c62828]">✗ {f}</p>
                    ))}
                  </div>
                )}
                {recheckProgress && (
                    <button type="button" className={btnSecondary}
                      aria-label="Cancel 318 recheck"
                      onClick={() => { if (recheckTokenRef.current) recheckTokenRef.current.cancelled = true; }}>
                      Cancel recheck
                    </button>
                  )}
                </div>
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🧭 Mentor + Lessons-blank regression — all 568
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Registry must read 250 Non-Microcontroller + 71 lessons + 30 classic + 100 new + 100 more + 7 examples + 10 Pi = 568;
                  every item derives ≥10 mentor steps from its real parts/wiring/code; following the
                  mentor steps from a blank bench (student-placed parts, mentor wires, mentor code)
                  must reach Checks-clean with every wire verdict correct. This is also the permanent
                  regression for the 2026-12-20 “Lessons blank” bug (hooks after an early return —
                  fixed, plus error boundaries so no surface can silently blank).
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run mentor verification for all 568 items"
                    disabled={mentorVerifyBusy}
                    onClick={() => {
                      setMentorVerifyBusy(true);
                      void verifyMentor318()
                        .then((r) => {
                          setMentorVerify(r);
                          setStatus(r.failures.length === 0
                            ? `🧭 Mentor verify: registry ${r.registry}/568 (Non-Microcontroller ${r.byKind.nocode}/250 · lessons ${r.byKind.lesson}/71) · plans ${r.plansOk}/568 · mentor-follow from blank ${r.mentorFollowOk}/568 · min ${r.minSteps} steps — all clean.`
                            : `🧭 Mentor verify: ${r.failures.length} failure(s) named in Checks — nothing hidden.`);
                        })
                        .catch((e: unknown) => setStatus(`🧭 Mentor verify could not finish: ${e instanceof Error ? e.message : String(e)}`))
                        .finally(() => setMentorVerifyBusy(false));
                    }}>
                    {mentorVerifyBusy ? "Verifying mentor…" : "🧭 Verify mentor 568"}
                  </button>
                </div>
                {mentorVerify && (
                  <div className="mt-2" role="status" aria-label="Mentor verification result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${mentorVerify.failures.length === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {mentorVerify.failures.length === 0 ? "✓" : "⚠"} Registry {mentorVerify.registry}/568
                      (Non-Microcontroller {mentorVerify.byKind.nocode}/250 · lessons {mentorVerify.byKind.lesson}/71 · classic {mentorVerify.byKind.classic}/30 ·
                      new {mentorVerify.byKind.new}/100 · more {mentorVerify.byKind.more}/100 · examples {mentorVerify.byKind.example}/7 ·
                      Pi {mentorVerify.byKind.pi}/10) · plans {mentorVerify.plansOk}/568 ·
                      mentor-follow from blank {mentorVerify.mentorFollowOk}/568 ·
                      min {mentorVerify.minSteps} steps/item · {(mentorVerify.durationMs / 1000).toFixed(1)}s
                    </p>
                    {mentorVerify.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {mentorVerify.failures.slice(0, 20).map((f, i) => (
                          <li key={i} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">✗ {f}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                {recheckProgress && (
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-neutral-200" role="progressbar"
                    aria-label="318 recheck progress"
                    aria-valuemin={0} aria-valuemax={recheckProgress.total} aria-valuenow={recheckProgress.done}>
                    <div className="h-full bg-[var(--burgundy)] transition-all"
                      style={{ width: `${Math.round((recheckProgress.done / recheckProgress.total) * 100)}%` }} />
                  </div>
                )}
                {recheckReport && (
                  <div className="mt-2" role="status" aria-label="318 recheck result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${recheckReport.failures.length === 0 && !recheckReport.cancelled ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {recheckReport.cancelled
                        ? `⚠ CANCELLED-PARTIAL ${recheckReport.runItems}/318 items run — partial counts, not a pass. Denominator stays 318. `
                        : recheckReport.failures.length === 0 ? "✓ " : "⚠ "}
                      Pass 1 run {recheckReport.pass1.passed}/{recheckReport.cancelled ? recheckReport.pass1.run : 318} ·
                      Pass 2 disconnect {recheckReport.pass2.disconnectPassed}/954 · wrong-pin {recheckReport.pass2.wrongPinPassed}/318 ·
                      code-edit {recheckReport.pass2.codeEditPassed}/318 · save/reload {recheckReport.pass2.saveReloadPassed}/318 ·
                      Pass 3 {recheckReport.pass3.passed}/{recheckReport.pass3.run} · {(recheckReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    <ul className="mt-2 space-y-0.5 text-sm">
                      {recheckReport.pass3.notes.map((n) => (
                        <li key={n} className={n.startsWith("✓") ? "text-[#1e7a46]" : "font-bold text-[#c62828]"}>{n}</li>
                      ))}
                    </ul>
                    {recheckReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {recheckReport.failures.map((f, i) => (
                          <li key={i} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ [{f.pass}] {f.id} {f.name} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🐛 1000 NEW bugs hunt — NB-0001…NB-1000
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  System bugs, not learner mistakes: wiring topologies 140 · power limits 120 ·
                  code semantics 130 · layout 90 · touch geometry 80 · save/migration 90 ·
                  3D geometry 80 · 360° identity 70 · projects/Pi 120 · a11y/regression 80.
                  Passing means truthful BLOCK/WARN/UNKNOWN — never invented Serial.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run 1000 new bugs hunt"
                    disabled={newBugProgress !== null}
                    onClick={() => void runNewBugs()}>
                    {newBugProgress
                      ? `Hunting… ${newBugProgress.done}/${newBugProgress.total}`
                      : "🐛 Run 1000 NEW bugs"}
                  </button>
                </div>
                {newBugProgress && (
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-neutral-200" role="progressbar"
                    aria-label="1000 new bugs progress"
                    aria-valuemin={0} aria-valuemax={newBugProgress.total} aria-valuenow={newBugProgress.done}>
                    <div className="h-full bg-[var(--burgundy)] transition-all"
                      style={{ width: `${Math.round((newBugProgress.done / newBugProgress.total) * 100)}%` }} />
                  </div>
                )}
                {newBugReport && (
                  <div className="mt-2" role="status" aria-label="1000 new bugs result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${newBugReport.failed === 0 ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {newBugReport.failed === 0 ? "✓" : "⚠"} {newBugReport.passed}/{newBugReport.total} new-bug
                      cases passed · {newBugReport.failed} failed · {(newBugReport.durationMs / 1000).toFixed(1)}s
                    </p>
                    <ul className="mt-2 space-y-0.5 text-sm">
                      {newBugReport.categories.map((c) => (
                        <li key={c.name} className={c.passed === c.total ? "text-[#1e7a46]" : "font-bold text-[#c62828]"}>
                          {c.passed === c.total ? "✓" : "⚠"} {c.name}: {c.passed}/{c.total}
                        </li>
                      ))}
                    </ul>
                    {newBugReport.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {newBugReport.failures.map((f) => (
                          <li key={f.id} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ {f.id} [{f.category}] {f.name} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🎯 Deliberate-Mistake Lab — Mentor guidance under faults
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  Makes the exact mistakes students make (zero wires, broken code, wrong
                  variant, reversed LED, pressed short, output fights) and proves Mentor
                  and Checks guide correctly — never false-correct. Simulation proof only.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run Deliberate-Mistake Lab"
                    onClick={() => {
                      const r = runFaultLab();
                      setFaultReport(r);
                      setStatus(r.failures.length === 0
                        ? `🎯 Deliberate-Mistake Lab: ${r.passed}/${r.total} fault classes guided correctly.`
                        : `🎯 Deliberate-Mistake Lab: ${r.passed}/${r.total} passed, ${r.failures.length} FAILED — named below.`);
                    }}>
                    🎯 Run Deliberate-Mistake Lab
                  </button>
                  {faultReport && (
                    <span role="status" className="text-sm font-bold">
                      {faultReport.passed}/{faultReport.total} passed
                      {faultReport.failures.length > 0 && `: ${faultReport.failures.join(" · ")}`}
                    </span>
                  )}
                </div>
                <h3 className="mt-5 text-base font-extrabold text-[var(--navy)]">
                  🐛 2000-Bug Lab — B2K-0001…B2K-2000, to-and-fro
                </h3>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  50 lanes × 40 NEW system-bug tests against the real solver, Checks,
                  compiler, interpreter, registry, mentor and save code. Pass A (to) runs
                  B2K-0001→2000 forward; Pass B (fro) undoes/restores in reverse order and
                  proves the baseline returns with no stale Serial or state leak. Tests that
                  need a real phone (TalkBack, drag feel, buzzer, projector) are counted
                  DEVICE-OWED — never fake-passed here.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" className={btnPrimary}
                    aria-label="Run 2000-Bug Lab, Pass A forward then Pass B reverse"
                    disabled={bug2000Progress !== null}
                    onClick={() => void runBug2000()}>
                    {bug2000Progress
                      ? `Pass ${bug2000Progress.pass} ${bug2000Progress.pass === "A" ? "(to)" : "(fro)"}… ${bug2000Progress.done}/${bug2000Progress.total}`
                      : "🐛 Run 2000-Bug Lab (to + fro)"}
                  </button>
                  {bug2000Progress && (
                    <button type="button" className={btnSecondary}
                      aria-label="Cancel 2000-Bug Lab run"
                      onClick={() => { if (bug2000TokenRef.current) bug2000TokenRef.current.cancelled = true; }}>
                      Cancel run
                    </button>
                  )}
                  {bug2000Report && (
                    <button type="button" className={btnSecondary} aria-label="Copy 2000-Bug Lab report"
                      onClick={() => void copyBug2000Report()}>
                      ⧉ Copy report
                    </button>
                  )}
                </div>
                {bug2000Progress && (
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-neutral-200" role="progressbar"
                    aria-label={`2000-Bug Lab Pass ${bug2000Progress.pass} progress`}
                    aria-valuemin={0} aria-valuemax={bug2000Progress.total} aria-valuenow={bug2000Progress.done}>
                    <div className="h-full bg-[var(--burgundy)] transition-all"
                      style={{ width: `${Math.round((bug2000Progress.done / bug2000Progress.total) * 100)}%` }} />
                  </div>
                )}
                {bug2000Report && (
                  <div className="mt-2" role="status" aria-label="2000-Bug Lab result">
                    <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${bug2000Report.failures.length === 0 && !bug2000Report.cancelled ? "bg-[#eaf7ee] text-[#1e7a46]" : "bg-[#fdf0f0] text-[#c62828]"}`}>
                      {bug2000Report.cancelled ? "⚠ Cancelled — partial counts, not a pass. " : bug2000Report.failures.length === 0 ? "✓ " : "⚠ "}
                      Pass A (to) {bug2000Report.passA.passed}/{bug2000Report.passA.run} · Pass B (fro) {bug2000Report.passB.passed}/{bug2000Report.passB.run}
                      {" "}headless · {bug2000Report.deviceOwed} DEVICE-OWED · {bug2000Report.failures.length} failed · {(bug2000Report.durationMs / 1000).toFixed(1)}s
                    </p>
                    <ul className="mt-2 grid gap-x-4 gap-y-0.5 text-sm sm:grid-cols-2">
                      {bug2000Report.lanes.map((l) => (
                        <li key={l.lane} className={l.passA + l.deviceOwed === 40 && l.passB + l.deviceOwed === 40 ? "text-[#1e7a46]" : "font-bold text-[#c62828]"}>
                          {l.passA + l.deviceOwed === 40 && l.passB + l.deviceOwed === 40 ? "✓" : "⚠"} Lane {String(l.lane).padStart(2, "0")} {l.name}: A {l.passA}/40 · B {l.passB}/40{l.deviceOwed ? ` · owed ${l.deviceOwed}` : ""}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--warm)] px-3 py-2 text-sm">
                      <p className="font-extrabold text-[var(--navy)]">
                        Hunt ledger — Found {BUG2000_HUNT_LEDGER.length} · Fixed {BUG2000_HUNT_LEDGER.length} · Still failing {bug2000Report.failures.length}
                        {bug2000Report.failures.length > 0 ? ` (${bug2000Report.failures.map((f) => f.id).join(", ")})` : ""}
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {BUG2000_HUNT_LEDGER.map((h) => (
                          <li key={h.ids}>✓ <strong>{h.ids}</strong>: {h.bug} → {h.fix}</li>
                        ))}
                      </ul>
                    </div>
                    {bug2000Report.deviceOwedIds.length > 0 && (
                      <p className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--warm)] px-3 py-2 text-sm">
                        <strong>DEVICE-OWED ({bug2000Report.deviceOwed})</strong> — needs the boss's real phone, not counted as passed: {bug2000Report.deviceOwedIds.join(", ")}
                      </p>
                    )}
                    {bug2000Report.failures.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-[#c62828]">
                        {bug2000Report.failures.map((f) => (
                          <li key={`${f.id}-${f.detail.slice(0, 12)}`} className="rounded-xl border-2 border-[#c62828] bg-[#fdf0f0] px-3 py-2">
                            ✗ {f.id} [lane {f.lane} {f.laneName}] {f.name} — {f.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <h3 className="mt-4 text-base font-extrabold text-[var(--navy)]">
                  The {PALETTE.length}-mistakes list — one classic mistake per part ({PALETTE.length} parts)
                </h3>
                <label className="mt-2 block text-sm font-bold">
                  Search the {PALETTE.length} mistakes
                  <input type="search" aria-label={`Search the ${PALETTE.length} mistakes list`} placeholder="e.g. servo, ultrasonic, relay"
                    className="mt-1 w-full rounded-[10px] border border-[#dde3ec] bg-white px-3 text-base text-black"
                    value={mistakeSearch} onChange={(e) => setMistakeSearch(e.target.value)} />
                </label>
                {/* No inner scroll trap: the whole Checks panel scrolls as one. */}
                <ol className="mt-2 list-decimal space-y-2 pl-6 pr-1 text-sm">
                  {mistakeCatalogue()
                    .filter((m) => !mistakeSearch.trim() ||
                      `${m.part} ${m.mistake} ${m.fix}`.toLowerCase().includes(mistakeSearch.trim().toLowerCase()))
                    .map((m) => (
                      <li key={m.type}>
                        <strong>{m.part}:</strong> {m.mistake}
                        <span className="block text-[var(--dim)]">Fix: {m.fix}</span>
                      </li>
                    ))}
                </ol>
                </>
                )}
            </div>

            <div className={tab === "wiring" ? "mt-3" : "hidden"} aria-hidden={tab !== "wiring"}>
                <h3 className="text-sm font-extrabold text-[var(--navy)]">Wiring list / netlist</h3>
                {project.wires.length === 0 ? (
                  <p className="mt-1 text-sm text-[var(--dim)]">No wires yet — tap a pin, then tap another pin.</p>
                ) : (
                  <ul className="mt-1 space-y-1 text-sm">
                    {project.wires.map((w) => {
                      const fc = project.components.find((c) => c.id === w.from.comp);
                      const tc = project.components.find((c) => c.id === w.to.comp);
                      return (
                        <li key={w.id} className="flex items-center gap-2">
                          <span aria-hidden className="h-3.5 w-3.5 flex-none rounded-full border border-black/25" style={{ background: w.color }} />
                          <span>{fc ? compLabel(fc) : "?"} <strong>{w.from.pin}</strong> → {tc ? compLabel(tc) : "?"} <strong>{w.to.pin}</strong></span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

            <div className={tab === "projects" ? "mt-3" : "hidden"} aria-hidden={tab !== "projects"}>
                <label className="block text-sm font-bold" htmlFor="save-name">Save current circuit</label>
                <div className="mt-1 flex gap-2">
                  <input id="save-name" value={saveName} maxLength={80} onChange={(e) => setSaveName(e.target.value)}
                    placeholder={project.name} aria-label="Project name to save"
                    className="min-w-0 flex-1 rounded-lg border-2 border-[var(--border)] bg-[var(--warm)] px-3 text-base" />
                  <button type="button" className={btnPrimary} disabled={saveBusy}
                    aria-label={saveBusy ? "Saving, please wait" : "Save current circuit"}
                    onClick={saveProjectLocal}>{saveBusy ? "Saving…" : "Save"}</button>
                </div>
                <p className="mt-1 text-xs text-[var(--dim)]">
                  Your saves stay in this browser on this device — nothing is uploaded. Export JSON to keep or share a project file. No student data.
                  {storageBlocked ? " ⚠ Not saved — storage blocked in this browser; Export JSON to keep your work." : ""}
                </p>
                <ul className="mt-3 space-y-2" aria-label="Saved projects">
                  {Object.keys(saved).length === 0 && (
                    <li className="text-sm text-[var(--dim)]">
                      {storageBlocked
                        ? "Saves can't be read here — storage is blocked in this browser. Your bench still works this session; Export JSON to keep it."
                        : "No saved projects yet."}
                    </li>
                  )}
                  {Object.entries(saved).map(([name, proj]) => (
                    <li key={name} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--warm)] px-3 py-2">
                      <span className="min-w-0 flex-1">
                        <strong className="block break-words text-sm">{name}</strong>
                        <span className="text-xs text-[var(--dim)]">
                          {proj.components.length} components · {proj.wires.length} wires
                          {savedMeta[name] ? ` · ${savedAtLabel(savedMeta[name]?.savedAt ?? 0)}` : ""}
                        </span>
                      </span>
                      <button type="button" className={btnSecondary}
                        aria-label={loadArm === name
                          ? `Confirm load ${name}, replacing unsaved bench changes`
                          : `Load saved project ${name}`}
                        onClick={() => {
                          const clean = validateImported(proj);
                          if (!clean) { setStatus("That saved project failed validation and was not loaded. Your bench is untouched."); return; }
                          const dirty = lastSavedSigRef.current !== ""
                            && simSignature(projectRef.current) !== lastSavedSigRef.current
                            && simSignature(projectRef.current) !== simSignature(clean);
                          if (dirty && loadArm !== name) {
                            setLoadArm(name);
                            setStatus(`⚠ Your bench has unsaved changes. Tap “Replace bench” to load "${name}" anyway, or Save first. Nothing was replaced yet.`);
                            return;
                          }
                          setLoadArm(null);
                          stop();
                          commit(clean);
                          maybeFit(clean);
                          lastSavedSigRef.current = simSignature(clean);
                          setSelectedId(null); setSelectedWireId(null);
                          setStatus(`Loaded "${name}". Press ▶ Run when ready.`);
                        }}>
                        {loadArm === name ? "Replace bench" : "Load"}
                      </button>
                      <button type="button" className={`${btn} bg-[var(--burgundy)] text-white`} aria-label={`Delete saved project ${name}`}
                        onClick={() => {
                          const next = { ...savedRef.current };
                          delete next[name];
                          try {
                            const tomb = JSON.parse(safeGet("kriyaavid-deleted") ?? "[]") as string[];
                            if (!tomb.includes(name)) safeSet("kriyaavid-deleted", JSON.stringify([...tomb, name]));
                          } catch { /* tombstone best-effort */ }
                          setSaved(next);
                          if (!safeSet(LS_KEY, JSON.stringify(next))) setStorageBlocked(true);
                          const serverId = savedIds[name];
                          if (serverId !== undefined) {
                            setSavedIds((prev) => {
                              const copy = { ...prev };
                              delete copy[name];
                              return copy;
                            });
                            void api.deleteProject({ id: serverId }).catch(() => {
                              setStatus(`Deleted "${name}" here, but the Space copy could not be removed — it may reappear on reload.`);
                            });
                          }
                          setStatus(`Deleted saved project "${name}".`);
                        }}>
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                  {(teacherMode || settings.exportAccess === "students") && (
                  <button type="button" className={btnSecondary}
                    aria-label="Export project"
                    onClick={() => { setExportName(project.name); setExportOpen(true); }}>
                    {teacherMode ? "Export JSON" : "Download my project file"}
                  </button>
                  )}
                  {(teacherMode || settings.importAccess === "students") && (
                  <label className={`${btnSecondary} cursor-pointer`}>
                    {teacherMode ? "Import JSON" : "Bring in a project file"}
                    <input type="file" accept="application/json,.json" className="sr-only" aria-label="Import project JSON file"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void importJson(f);
                        e.target.value = "";
                      }} />
                  </label>
                  )}
                </div>
                {(teacherMode || settings.importAccess === "students") && (
                  <p className="mt-1 text-xs text-[var(--dim)]">Imports are schema-checked before loading; invalid files are rejected untouched.</p>
                )}
              </div>
            </div>
          </div>
          </div>
        </aside>
          </div>
        )}
      </main>
      <LabFooter onProjects={() => openProjects()} />
      {/* Mobile vertical game bar: big thumb actions, phone only. */}
      <nav className="lab-gamebar" aria-label="Build actions">
        <button type="button" aria-label="Open Parts tray"
          onClick={() => { setShowPalette((v) => !v); setStatus("Parts tray: tap a part to add it to the bench. Tap Parts again or ✕ to close."); }}>
          <span aria-hidden>🧩</span>Parts</button>
        <button type="button" aria-label={wireMode ? "Wire mode on — tap a pin, then tap another pin" : "Wire mode — tap a pin, then tap another pin to connect"}
          aria-pressed={wireMode}
          onClick={() => { setWireMode((v) => !v); benchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); setStatus(wireMode ? "Wire mode off." : "Wire mode: tap one glowing pin, then tap the pin it should connect to."); }}>
          <span aria-hidden>〰</span>Wire</button>
        <button type="button" className="lab-gamebar-run" aria-label={running ? "Stop simulation" : "Run simulation"}
          onClick={() => (running ? stop("Stopped — old Serial values. Press ▶ Run for fresh values.", true) : void run())}>
          {running ? "■ Stop" : "▶ Run"}</button>
        <button type="button" aria-label={isReadyCodeProject ? "Open Blocks + Code — ready code loaded, editable if you want" : "Open Blocks + Code — editable"}
          onClick={() => { if (isReadyCodeProject) setBlocksTogether(true); setTab(isReadyCodeProject ? "code" : settings.blocksCode === "blocks" ? "blocks" : "code"); setShowCode(true); }}>
          <span aria-hidden>{isReadyCodeProject ? "✓" : "</>"}</span>{isReadyCodeProject ? "Ready" : "Code"}</button>
        <button type="button" aria-label={`Open Checks — ${project.components.length ? problems.length : 0} wiring problems`}
          onClick={() => openChecks()}>
          <span aria-hidden>✓</span>Checks{problems.length > 0 && project.components.length > 0 ? ` ${problems.length}` : ""}</button>
      </nav>

      {dragGhost && (
        <div aria-hidden className="pointer-events-none fixed z-50 w-28 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-black bg-white p-1.5 shadow-2xl"
          style={{ left: dragGhost.x, top: dragGhost.y }}>
          <PartArt type={dragGhost.type} className="h-14 w-full rounded-xl" />
          <span className="block truncate px-1 text-xs font-extrabold text-black">{PALETTE_LABEL[dragGhost.type]}</span>
        </div>
      )}

      {renderVariantPicker()}

      {inspectType && (
        <Suspense fallback={panelLoading}>
        <Part360
          type={inspectType}
          initialVariant={inspectVariant}
          order={PALETTE_ORDER}
          onClose={() => setInspectType(null)}
          onNavigate={setInspectType}
          onAdd={(type, variant) => {
            addComponent(type, undefined, variant);
            setInspectType(null);
          }}
        />
        </Suspense>
      )}

      {exportOpen && (
        <Modal label="Export project" describedBy="export-help" initialFocus="[data-export-cancel]"
          onClose={() => setExportOpen(false)}>
          <h2 className="text-lg font-extrabold text-[var(--navy)]">Export project</h2>
          <p id="export-help" className="mt-1 text-sm text-[var(--dim)]">
            Downloads one JSON file with parts, wires and sketch. Esc cancels
            and downloads nothing. Your bench is unchanged either way.
          </p>
          <label className="mt-3 block text-sm font-bold">
            File name
            <input type="text" value={exportName} maxLength={80}
              aria-label="Export file name"
              className="mt-1 w-full rounded-[10px] border border-[#dde3ec] bg-white px-3 text-base text-black"
              onChange={(e) => setExportName(e.target.value)} />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnSecondary} data-export-cancel
              aria-label="Cancel export"
              onClick={() => setExportOpen(false)}>Cancel</button>
            <button type="button" className={btnPrimary}
              aria-label="Confirm export JSON"
              onClick={() => { exportJson(exportName); setExportOpen(false); }}>
              Export JSON
            </button>
          </div>
        </Modal>
      )}

      {displayViewId && (() => {
        const comp = project.components.find((c) => c.id === displayViewId);
        if (!comp) return null;
        const live = running && !serialStale && displaySignalWired(project, comp);
        return (
          <Modal label={`${compLabel(comp)} enlarged display`} onClose={() => setDisplayViewId(null)}>
            <h2 className="text-xl font-extrabold text-[var(--navy)]">{compLabel(comp)}</h2>
            <p className="mt-1 text-sm font-bold" role="status">
              {live ? "● LIVE — values from your current circuit + code."
                : oledLines.length ? "■ STALE — simulation stopped; these are the last readings, not live. Press ▶ Run for fresh values."
                : "○ UNKNOWN — nothing has run yet, so there are no readings. Press ▶ Run."}
            </p>
            <div className="lab-display-big" role="img"
              aria-label={`Display shows: ${oledLines.length ? oledLines.join(", ") : "no reading yet"}`}>
              {(oledLines.length ? displayScreenLines(oledLines, 28, 5) : ["— no reading —"]).map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </div>
            <button type="button" className={`${btnPrimary} mt-3`}
              aria-label="Close enlarged display" onClick={() => setDisplayViewId(null)}>
              Close
            </button>
          </Modal>
        );
      })()}

      {readPinsId && (() => {
        const comp = project.components.find((c) => c.id === readPinsId);
        if (!comp) return null;
        const q = readPinsQuery.trim().toLowerCase();
        const isPower = (pin: string) => /^(VCC|VDD|5V|3V3|3\.3V|GND|GND2|VIN|VBUS|\+|-)$/i.test(pin);
        const pins = pinDefs(comp.type)
          .filter((pin) => !q || pin.toLowerCase().includes(q))
          .sort((a, b) => Number(isPower(b)) - Number(isPower(a)));
        const connectedTo = (pin: string) => {
          const w = project.wires.find((x) =>
            (x.from.comp === comp.id && x.from.pin === pin)
            || (x.to.comp === comp.id && x.to.pin === pin));
          if (!w) return "—";
          const other = w.from.comp === comp.id ? w.to : w.from;
          const oc = project.components.find((c) => c.id === other.comp);
          return `${oc ? compLabel(oc) : "part"} · ${other.pin}`;
        };
        return (
          <Modal label={`Read pins — ${compLabel(comp)}`} onClose={() => setReadPinsId(null)}>
            <h2 className="text-xl font-extrabold text-[var(--navy)]">{compLabel(comp)} — pins</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">Power and ground first. Tap a pin row to start wiring from it.</p>
            <input type="search" value={readPinsQuery} autoComplete="off"
              aria-label="Search pins by name, for example D8 or GND"
              placeholder="Search pins — e.g. D8, GND, 3.3"
              className="mt-3 min-h-11 w-full rounded-xl border border-[var(--border)] px-3 text-base"
              onChange={(e) => setReadPinsQuery(e.target.value)} />
            <div className="panel-scroll mt-3 max-h-[52dvh] overflow-y-auto">
              <table className="w-full text-left" aria-label={`${compLabel(comp)} pin table`}>
                <thead>
                  <tr className="text-sm font-extrabold text-[var(--navy)]">
                    <th className="py-2 pr-3">Pin</th><th className="py-2 pr-3">Type</th>
                    <th className="py-2">Connected to</th>
                  </tr>
                </thead>
                <tbody>
                  {pins.map((pin) => (
                    <tr key={pin} className="border-t border-[var(--border)]">
                      <td className="py-1 pr-3">
                        <button type="button"
                          className="inline-flex min-h-11 items-center rounded-lg px-2 text-base font-extrabold text-[var(--navy)] hover:bg-[var(--surface2)]"
                          aria-label={`Start wiring from ${compLabel(comp)} pin ${pin}`}
                          onClick={() => {
                            setReadPinsId(null);
                            setSelectedId(comp.id);
                            onPinClick({ comp: comp.id, pin });
                          }}>
                          {displayPinName(pin)}
                        </button>
                      </td>
                      <td className="py-2 pr-3 text-base">{isPower(pin) ? (/GND|-/i.test(pin) ? "Ground" : "Power") : /^CH(?:[0-9]|1[0-5])$/.test(pin) ? "Servo channel" : "Signal"}</td>
                      <td className="py-2 text-base">{connectedTo(pin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pins.length === 0 && <p className="py-3 text-base font-semibold">No pin matches “{readPinsQuery}”.</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={btnSecondary}
                aria-label={`Inspect ${compLabel(comp)} in 360 degrees`}
                onClick={() => { setReadPinsId(null); setInspectType(comp.type); }}>
                360° view
              </button>
              <button type="button" className={btnPrimary} aria-label="Close pin table"
                onClick={() => setReadPinsId(null)}>Close</button>
            </div>
          </Modal>
        );
      })()}
      {hardBlock && (
        <Modal alert label="Cannot run — wiring problem" describedBy="hardblock-reasons"
          initialFocus="[data-hardblock-safe]"
          onClose={() => setHardBlock(null)}>
          <h2 className="text-lg font-extrabold text-[var(--burgundy)]">
            ⛔ Cannot run — wiring problem
          </h2>
          <div id="hardblock-reasons" className="mt-2 space-y-1.5 text-sm font-semibold">
            <p>Simulation did not start. No fake readings, outputs OFF, Serial STALE/UNKNOWN. There is no run-anyway path — fix the wiring first:</p>
            <ul className="list-disc space-y-1 pl-5">
              {hardBlock.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} data-hardblock-safe
              aria-label="Fix wiring in Checks"
              onClick={() => { setHardBlock(null); openChecks(); }}>
              Fix wiring
            </button>
            <button type="button" className={btnSecondary}
              aria-label="Close hard block dialog"
              onClick={() => setHardBlock(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}

      {showOpening && (
        /* Opening screen — 5 seconds on every open (boss
           2026-12-21), then bench + Components + Mentor open. Crest, name,
           BUILD THE FUTURE, nothing else; no panel/popup/banner. */
        <div data-opening-splash="true" role="status"
          aria-label="KRIYAAVID Circuit Lab. BUILD THE FUTURE. Opening your bench."
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-3 bg-[var(--bg)] px-6 text-center">
          <img src={crestUrl} width={132} height={132} alt="KRIYAAVID original circular crest"
            className="h-[132px] w-[132px] object-contain" />
          <p className="text-[34px] font-extrabold leading-none tracking-[0.14em] text-[var(--navy)]">KRIYAAVID</p>
          <p className="text-xl font-extrabold leading-tight text-[var(--burgundy)]">Circuit Lab</p>
          <p className="text-sm font-extrabold tracking-[0.32em] text-[var(--gold)]">BUILD THE FUTURE</p>
          <p className="text-[13px] font-bold text-[var(--dim)]">STEM &amp; Robotics · Std 3–12 · Bengaluru</p>
          <span aria-hidden="true" className="mt-3 block h-1.5 w-[min(240px,70vw)] overflow-hidden rounded-full bg-[var(--border)]">
            <span className="lab-opening-bar block h-full rounded-full bg-[var(--gold)]" />
          </span>
        </div>
      )}

    </div>
  );
}
