// KRIYAAVID Circuit Lab — classroom defaults (teacher settings).
// One versioned per-device store, separate from teacher mode (which is
// session-only and never persisted) and separate from project JSON /
// exports / share links: a student's saved project opened on another
// device uses that device's defaults. Factory defaults = the behaviour
// students already had, so a teacher who never opens Settings sees no
// change. Safety is NOT a setting: nothing here can bypass the
// Simulate hard-block, freshen Serial STALE/UNKNOWN, or alter the
// safer panels. Original clean-room code. Std 3–12 · Bengaluru,
// Karnataka, India · kriyaavid@gmail.com · Contact for price.

import { probeStorage, safeGet, safeSet } from "./safeStorage";

export const SETTINGS_KEY = "kriyaavid.classroomDefaults.v1";
export const PROFILES_KEY = "kriyaavid.classroomProfiles.v1";

export type ClassBand = "All" | "Std 3–5" | "Std 6–8" | "Std 9–10" | "Std 11–12";
export type CollectionKey = "mine" | "lessons" | "nocode" | "classic" | "new" | "more" | "examples" | "pi";
/** Text/UI size: smaller options BEFORE Normal, Normal in the middle
 *  and the default (boss instruction 2026-12-20). Order is fixed. */
export type TextSize = "xs" | "small" | "normal" | "large" | "xl";
export const TEXT_SIZES: Array<{ value: TextSize; label: string }> = [
  { value: "xs", label: "Extra small" },
  { value: "small", label: "Small" },
  { value: "normal", label: "Normal" },
  { value: "large", label: "Large" },
  { value: "xl", label: "Extra large" },
];
export const COLLECTION_ORDER: CollectionKey[] =
  ["mine", "lessons", "nocode", "classic", "new", "more", "examples", "pi"];
/** Tab-validity fallback: the Projects library must NEVER render a
 *  hidden/invalid tab (that reads as "Projects is not opening").
 *  Prefer the teacher "opens on" collection when visible, else the
 *  first visible collection in chip order, else Lessons. */
export function fallbackCollection(
  visible: (k: CollectionKey) => boolean,
  opensOn: CollectionKey,
): CollectionKey {
  if (visible(opensOn)) return opensOn;
  return COLLECTION_ORDER.find((k) => visible(k)) ?? "lessons";
}
export const COLLECTION_LABELS: Record<CollectionKey, string> = {
  mine: "My Projects",
  lessons: "Lessons",
  nocode: "Non-Microcontroller 250 (No-Code)",
  classic: "Classic projects",
  new: "New projects",
  more: "More projects",
  examples: "Examples (Start here)",
  pi: "Raspberry Pi (Std 9–12)",
};

export interface ClassroomSettings {
  classBand: ClassBand;
  classLabel: string;
  projectsOpensOn: CollectionKey;
  mentorMode: "guided" | "scratch" | "challenge";
  simpleWords: "auto" | "always" | "never";
  mentorPanelDesktop: "closed" | "open";
  hints: "full" | "first" | "none";
  solution: "show" | "afterHints" | "teacherOnly";
  prediction: "optional" | "required" | "off";
  blocksCode: "together" | "blocks" | "code";
  codeTextSize: "normal" | "large" | "xl";
  sound: "on" | "quiet" | "off";
  simSpeed: number;
  slowFirstRun: boolean;
  readAloud: "tap" | "auto";
  readingSpeed: "slow" | "normal" | "fast";
  projector: boolean;
  textSize: TextSize;
  strongContrast: boolean;
  reduceMotion: "device" | "always" | "full";
  pinLabels: "always" | "selected" | "wiring";
  partLabels: "always" | "selected";
  wireColourNames: boolean;
  autoSeparate: boolean;
  gridSnap: boolean;
  benchFit: boolean;
  askBeforeEmpty: "always" | "unsaved" | "never";
  collections: Record<CollectionKey, boolean>;
  piAccess: "std912" | "teacherOnly" | "all";
  paletteScope: "all" | "band" | "groups";
  paletteGroups: string[];
  checksStudent: "plain" | "pinDetail";
  teacherDetailedChecks: boolean;
  serialTimestamps: boolean;
  serialRaw: boolean;
  serialExport: boolean;
  /** Teacher opt-in (default OFF): Run may open Serial only when the
   *  code actually prints. Run otherwise never shrinks the bench. */
  serialOnRun: boolean;
  /** Present-lock: bench >=85% — panels collapse, never auto-expand. */
  presentLock: boolean;
  exportAccess: "students" | "teacherOnly";
  importAccess: "students" | "teacherOnly";
  bomAccess: "students" | "teacherOnly";
  lockSettings: boolean;
  autoExitMinutes: number;
}

/** Palette groups a Std band sees when palette scope is "My Std band
 *  only". Controllers + breadboard basics are in every band, and parts
 *  already on the bench are never removed by this filter. */
export const BAND_PALETTE_GROUPS: Record<string, string[]> = {
  "Std 3–5": [
    "Microcontrollers", "Breadboards & Wires", "LEDs & Lights", "Passives",
    "Sensors", "Inputs", "Actuators & Motors", "Displays", "Power",
  ],
  "Std 6–8": [
    "Microcontrollers", "Breadboards & Wires", "LEDs & Lights", "Passives",
    "Sensors", "Inputs", "Actuators & Motors", "Displays", "Power",
    "Logic & ICs", "Communication",
  ],
};

export const ALL_PALETTE_GROUPS = [
  "Microcontrollers", "Single-board Computers", "Breadboards & Wires",
  "LEDs & Lights", "Passives", "Sensors", "Inputs", "Actuators & Motors",
  "Displays", "Power", "Logic & ICs", "Communication",
];

export const FACTORY_SETTINGS: ClassroomSettings = {
  classBand: "All",
  classLabel: "",
  projectsOpensOn: "lessons",
  mentorMode: "guided",
  simpleWords: "auto",
  mentorPanelDesktop: "open",
  hints: "full",
  solution: "show",
  prediction: "optional",
  blocksCode: "together",
  codeTextSize: "normal",
  sound: "on",
  simSpeed: 1,
  slowFirstRun: false,
  readAloud: "tap",
  readingSpeed: "normal",
  projector: false,
  textSize: "normal",
  strongContrast: false,
  reduceMotion: "device",
  pinLabels: "always",
  partLabels: "always",
  wireColourNames: true,
  autoSeparate: true,
  gridSnap: false,
  benchFit: true,
  askBeforeEmpty: "never", // boss law: ＋ New is one tap; teacher may set Always/Unsaved
  collections: {
    mine: true, lessons: true, nocode: true, classic: true, new: true,
    more: true, examples: true, pi: true,
  },
  piAccess: "std912",
  paletteScope: "all",
  paletteGroups: [...ALL_PALETTE_GROUPS],
  checksStudent: "plain",
  teacherDetailedChecks: true,
  serialTimestamps: false,
  serialRaw: false,
  serialExport: false,
  serialOnRun: false,
  presentLock: false,
  exportAccess: "students",
  importAccess: "students",
  bomAccess: "students",
  lockSettings: false,
  autoExitMinutes: 0,
};

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}
function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/** Whitelist-validate any stored/imported settings object. Unknown keys
 *  (including anything claiming to enable teacher mode or QA tools) are
 *  ignored — a settings file can never turn teacher tools on. */
export function sanitizeSettings(raw: unknown): ClassroomSettings {
  const d = FACTORY_SETTINGS;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ...d, collections: { ...d.collections }, paletteGroups: [...d.paletteGroups] };
  const r = raw as Record<string, unknown>;
  const collections = { ...d.collections };
  if (r.collections && typeof r.collections === "object" && !Array.isArray(r.collections)) {
    for (const k of Object.keys(collections) as CollectionKey[]) {
      collections[k] = bool((r.collections as Record<string, unknown>)[k], true);
    }
  }
  // At least one collection always stays visible for students.
  if (!Object.values(collections).some(Boolean)) collections.lessons = true;
  let paletteGroups = Array.isArray(r.paletteGroups)
    ? r.paletteGroups.filter((g): g is string => typeof g === "string" && ALL_PALETTE_GROUPS.includes(g))
    : [...d.paletteGroups];
  if (paletteGroups.length === 0) paletteGroups = [...d.paletteGroups];
  // Controllers + breadboard basics can never be filtered out.
  for (const must of ["Microcontrollers", "Breadboards & Wires"]) {
    if (!paletteGroups.includes(must)) paletteGroups.push(must);
  }
  const speed = typeof r.simSpeed === "number" && [0.25, 0.5, 1, 2, 4].includes(r.simSpeed) ? r.simSpeed : d.simSpeed;
  const autoExit = typeof r.autoExitMinutes === "number" && [0, 10, 30].includes(r.autoExitMinutes)
    ? r.autoExitMinutes : d.autoExitMinutes;
  return {
    classBand: pick(r.classBand, ["All", "Std 3–5", "Std 6–8", "Std 9–10", "Std 11–12"], d.classBand),
    classLabel: typeof r.classLabel === "string" ? r.classLabel.slice(0, 24) : "",
    projectsOpensOn: pick(r.projectsOpensOn, ["mine", "lessons", "nocode", "classic", "new", "more", "examples", "pi"], d.projectsOpensOn),
    mentorMode: pick(r.mentorMode, ["guided", "scratch", "challenge"], d.mentorMode),
    simpleWords: pick(r.simpleWords, ["auto", "always", "never"], d.simpleWords),
    mentorPanelDesktop: pick(r.mentorPanelDesktop, ["closed", "open"], d.mentorPanelDesktop),
    hints: pick(r.hints, ["full", "first", "none"], d.hints),
    solution: pick(r.solution, ["show", "afterHints", "teacherOnly"], d.solution),
    prediction: pick(r.prediction, ["optional", "required", "off"], d.prediction),
    blocksCode: pick(r.blocksCode, ["together", "blocks", "code"], d.blocksCode),
    codeTextSize: pick(r.codeTextSize, ["normal", "large", "xl"], d.codeTextSize),
    sound: pick(r.sound, ["on", "quiet", "off"], d.sound),
    simSpeed: speed,
    slowFirstRun: bool(r.slowFirstRun, d.slowFirstRun),
    readAloud: pick(r.readAloud, ["tap", "auto"], d.readAloud),
    readingSpeed: pick(r.readingSpeed, ["slow", "normal", "fast"], d.readingSpeed),
    projector: bool(r.projector, d.projector),
    textSize: pick(r.textSize, ["xs", "small", "normal", "large", "xl"], d.textSize),
    strongContrast: bool(r.strongContrast, d.strongContrast),
    reduceMotion: pick(r.reduceMotion, ["device", "always", "full"], d.reduceMotion),
    pinLabels: pick(r.pinLabels, ["always", "selected", "wiring"], d.pinLabels),
    partLabels: pick(r.partLabels, ["always", "selected"], d.partLabels),
    wireColourNames: bool(r.wireColourNames, d.wireColourNames),
    autoSeparate: bool(r.autoSeparate, d.autoSeparate),
    gridSnap: bool(r.gridSnap, d.gridSnap),
    benchFit: bool(r.benchFit, d.benchFit),
    askBeforeEmpty: pick(r.askBeforeEmpty, ["always", "unsaved", "never"], d.askBeforeEmpty),
    collections,
    piAccess: pick(r.piAccess, ["std912", "teacherOnly", "all"], d.piAccess),
    paletteScope: pick(r.paletteScope, ["all", "band", "groups"], d.paletteScope),
    paletteGroups,
    checksStudent: pick(r.checksStudent, ["plain", "pinDetail"], d.checksStudent),
    teacherDetailedChecks: bool(r.teacherDetailedChecks, d.teacherDetailedChecks),
    serialTimestamps: bool(r.serialTimestamps, d.serialTimestamps),
    serialRaw: bool(r.serialRaw, d.serialRaw),
    serialExport: bool(r.serialExport, d.serialExport),
    serialOnRun: bool(r.serialOnRun, d.serialOnRun),
    presentLock: bool(r.presentLock, d.presentLock),
    exportAccess: pick(r.exportAccess, ["students", "teacherOnly"], d.exportAccess),
    importAccess: pick(r.importAccess, ["students", "teacherOnly"], d.importAccess),
    bomAccess: pick(r.bomAccess, ["students", "teacherOnly"], d.bomAccess),
    lockSettings: bool(r.lockSettings, d.lockSettings),
    autoExitMinutes: autoExit,
  };
}

export interface LoadedSettings {
  settings: ClassroomSettings;
  /** Plain teacher-only note when storage was unreadable/blocked. */
  note: string | null;
}

export function loadSettings(): LoadedSettings {
  try {
    const raw = safeGet(SETTINGS_KEY);
    if (!raw) {
      return {
        settings: sanitizeSettings(null),
        note: probeStorage() !== "ok"
          ? "Settings will reset when this tab closes — this browser is not saving them."
          : null,
      };
    }
    return { settings: { ...sanitizeSettings(JSON.parse(raw) as unknown), presentLock: false }, note: null };
  } catch {
    return {
      settings: sanitizeSettings(null),
      note: "Saved classroom settings could not be read, so standard settings are being used.",
    };
  }
}

/** Returns true only when the value really persisted on this device. */
export function saveSettings(settings: ClassroomSettings): boolean {
  return safeSet(SETTINGS_KEY, JSON.stringify({ ...settings, presentLock: false }));
}

// ---------------------------------------------------------- class profiles
export interface ClassProfile {
  name: string;
  settings: ClassroomSettings;
}
export const MAX_PROFILES = 8;

export function loadProfiles(): ClassProfile[] {
  try {
    const raw = safeGet(PROFILES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is Record<string, unknown> =>
        Boolean(p) && typeof p === "object" && !Array.isArray(p)
        && typeof (p as Record<string, unknown>).name === "string")
      .slice(0, MAX_PROFILES)
      .map((p) => ({
        name: String(p.name).slice(0, 40),
        settings: sanitizeSettings(p.settings),
      }));
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: ClassProfile[]): boolean {
  return safeSet(PROFILES_KEY, JSON.stringify(profiles.slice(0, MAX_PROFILES)));
}

/** One plain line naming what a settings file / profile will set. */
export function settingsSummary(s: ClassroomSettings): string {
  const hidden = (Object.keys(s.collections) as CollectionKey[])
    .filter((k) => !s.collections[k])
    .map((k) => COLLECTION_LABELS[k]);
  return [
    `Class ${s.classBand === "All" ? "all classes" : s.classBand}`,
    `Mentor ${s.mentorMode}`,
    `Sound ${s.sound}`,
    `Speed ${s.simSpeed}×`,
    `Text ${s.textSize}`,
    hidden.length ? `Hidden from students: ${hidden.join(", ")}` : "All collections visible",
    s.lockSettings ? "Settings locked for students" : "Settings not locked",
  ].join(" · ");
}
