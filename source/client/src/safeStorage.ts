// KRIYAAVID Circuit Lab — safe storage + clock (Device-29 lane D).
// One adapter for every localStorage touch: blocked cookies / private
// mode / quota must degrade honestly (in-memory session store + a
// visible "not saved" state), never blank the page and never claim
// "Saved" for a write that did not land. Clock: a now() provider with
// a test offset, monotonic sequence numbers for save ordering, and
// clamped relative labels so ±1 day skew can never lock out a save.
// Original clean-room code. Std 3–12 · Bengaluru, Karnataka, India ·
// kriyaavid@gmail.com · contact for price. HOLD unpublished.

export type StorageStatus = "ok" | "blocked" | "quota" | "unavailable";

const memory = new Map<string, string>();
let status: StorageStatus = "ok";
let probed = false;
/** Fault injection for the Device Check harness only. */
let fault: "throw-get" | "throw-set" | "quota" | null = null;

export function setStorageFault(f: typeof fault): void {
  fault = f;
}
export function storageStatus(): StorageStatus {
  return status;
}

function backing(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    status = "blocked";
    return null;
  }
}

/** Probe once at boot: a top-level storage throw must not kill the app. */
export function probeStorage(): StorageStatus {
  if (probed && !fault) return status;
  const ls = backing();
  if (!ls) {
    status = "unavailable";
    return status;
  }
  try {
    if (fault === "throw-set") throw new Error("storage blocked (injected)");
    if (fault === "quota") {
      const e = new Error("quota (injected)");
      e.name = "QuotaExceededError";
      throw e;
    }
    const k = "__kriyaavid_probe__";
    ls.setItem(k, "1");
    ls.removeItem(k);
    status = "ok";
  } catch (e) {
    status =
      e instanceof Error && /quota/i.test(`${e.name} ${e.message}`)
        ? "quota"
        : "blocked";
  }
  probed = true;
  return status;
}

export function safeGet(key: string): string | null {
  if (fault === "throw-get") {
    status = "blocked";
    return memory.get(key) ?? null;
  }
  const ls = backing();
  if (!ls) return memory.get(key) ?? null;
  try {
    return ls.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    status = "blocked";
    return memory.get(key) ?? null;
  }
}

/** Returns true only when the value really persisted to localStorage. */
export function safeSet(key: string, value: string): boolean {
  memory.set(key, value); // session copy always, so work survives in-tab
  const ls = backing();
  if (!ls) {
    status = "unavailable";
    return false;
  }
  try {
    if (fault === "throw-set") throw new Error("storage blocked (injected)");
    if (fault === "quota") {
      const e = new Error("quota (injected)");
      e.name = "QuotaExceededError";
      throw e;
    }
    ls.setItem(key, value);
    status = "ok";
    return true;
  } catch (e) {
    status =
      e instanceof Error && /quota/i.test(`${e.name} ${e.message}`)
        ? "quota"
        : "blocked";
    return false;
  }
}

export function safeRemove(key: string): boolean {
  memory.delete(key);
  const ls = backing();
  if (!ls) return false;
  try {
    ls.removeItem(key);
    return true;
  } catch {
    status = "blocked";
    return false;
  }
}

// ---------------------------------------------------------------- clock
let clockOffsetMs = 0;
/** Device Check fault injection: simulate ±1 day device-clock skew. */
export function setClockOffsetMs(ms: number): void {
  clockOffsetMs = ms;
}
export function nowMs(): number {
  return Date.now() + clockOffsetMs;
}
export function nowDate(): Date {
  return new Date(nowMs());
}

/** Monotonic sequence for save ordering — wall time is display only,
 *  so a skewed clock can never reorder or expire a student's save. */
let seqCounter = 0;
export function nextSeq(): number {
  seqCounter += 1;
  return seqCounter;
}
export function seedSeq(n: number): void {
  if (n > seqCounter) seqCounter = n;
}

/** Absolute, labelled timestamp. Relative text is clamped: a future or
 *  negative age shows the absolute time only — never "-23 hours ago". */
export function savedAtLabel(ts: number, at: number = nowMs()): string {
  const d = new Date(ts);
  const abs = d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const age = at - ts;
  if (age < 0 || age > 7 * 24 * 3600_000) return `Saved ${abs} (device clock)`;
  if (age < 60_000) return `Saved just now · ${abs} (device clock)`;
  if (age < 3600_000)
    return `Saved ${Math.floor(age / 60_000)} min ago · ${abs} (device clock)`;
  if (age < 24 * 3600_000)
    return `Saved ${Math.floor(age / 3600_000)} h ago · ${abs} (device clock)`;
  return `Saved ${Math.floor(age / (24 * 3600_000))} d ago · ${abs} (device clock)`;
}

/** IST stamp for evidence filenames/exports, from the real clock. */
export function istStamp(at: number = Date.now()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(at));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}-${get("hour")}${get("minute")}IST`;
}
export function istNowLabel(at: number = Date.now()): string {
  return `${new Date(at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  })} IST`;
}
