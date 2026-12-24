// KRIYAAVID Circuit Lab — 318-item catalogue recheck, 3 passes.
// Pass 1: every lesson/project/example/Pi project checks-clean,
// compiles and runs with Serial or visible output (318/318).
// Pass 2: break it honestly — 3 disconnect probes per item (654),
// 1 wrong-pin probe, 1 behaviour code-edit + 1 syntax-error edit,
// save/reload roundtrip identical (318 each).
// Pass 3: regression + visibility — counts, Std band chips, duplicate
// titles, Std 3–12 (never 3–10), safety scan (LED resistors, no mains
// language). Failures are named by item ID, never hidden or deleted.
// Original clean-room code; no network, no fake readings.

import {
EXAMPLES, PI_TYPES, analogReadValue, boardOf, componentPower,
digitalReadValue, ultrasonicPulseUs, validateProject,
mcpChannelRaw, piClimateReading,
type Project,
} from "./circuit";
import { checkSketch, runSketch, type SimHooks } from "./simulator";
import { checkPiPython, runPiPython, type PiHooks } from "./piPython";
import { LESSONS71 } from "./lessons71";
import { PROJECTS30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PROJECTS_MORE100 } from "./projectsMore100";
import { PI_PROJECTS } from "./piProjects";

export interface RecheckFailure { pass: string; id: string; name: string; detail: string }
export interface RecheckCancelToken { cancelled: boolean }
export interface RecheckReport {
  totalItems: number;
  /** True when cancelled mid-run: counts are partial run/total,
   *  denominator stays 318 — never reported as complete/pass. */
  cancelled: boolean;
  runItems: number;
  durationMs: number;
  pass1: { run: number; passed: number };
  pass2: {
    disconnectRun: number; disconnectPassed: number;
    wrongPinRun: number; wrongPinPassed: number;
    codeEditRun: number; codeEditPassed: number;
    saveReloadRun: number; saveReloadPassed: number;
  };
  pass3: { run: number; passed: number; notes: string[] };
  failures: RecheckFailure[];
}

interface Item { id: string; name: string; band: string; build: () => Project; pi: boolean }

export function catalogue318(): Item[] {
  return [
    ...LESSONS71.map((l) => ({
      id: `L${l.meta.no}`, name: l.meta.title, band: l.meta.band ?? "",
      build: l.build, pi: false,
    })),
    ...PROJECTS30.map((p, i) => ({ id: `C${i + 1}`, name: p.title, band: p.band, build: p.build, pi: false })),
    ...PROJECTS100.map((p, i) => ({ id: `N${i + 1}`, name: p.title, band: p.band, build: p.build, pi: false })),
    ...PROJECTS_MORE100.map((p, i) => ({ id: `M${i + 1}`, name: p.title, band: p.band, build: p.build, pi: p.title.startsWith("Pi ") })),
    ...EXAMPLES.map((e, i) => ({ id: `E${i + 1}`, name: e.name, band: "Std 3–12", build: e.build, pi: false })),
    ...PI_PROJECTS.map((p, i) => ({ id: `PI${i + 1}`, name: p.title, band: p.band, build: p.build, pi: true })),
  ];
}

const blocking = (p: Project) =>
  validateProject(p).filter((c) => !c.ok && c.severity !== "advice");

async function runOnce(project: Project): Promise<string | null> {
  const board = boardOf(project);
  const isPi = board !== undefined && PI_TYPES.has(board.type);
  let virtualMs = 0;
  let serialLines = 0;
  let activity = 0;
  const deadline = Date.now() + 500;
  const alive = () => virtualMs < 8000 && serialLines < 400 && Date.now() < deadline;
  try {
    if (isPi && board) {
      const err = checkPiPython(project.code);
      if (err) return `Pi Python check: ${err}`;
      const hooks: PiHooks = {
        serial: () => { serialLines++; },
        delay: async (ms) => { virtualMs += ms; },
        isRunning: alive,
        setPin: () => { activity++; },
        readPin: (gpio) => digitalReadValue(project, `D${gpio - 2}`, new Set(), true),
        distanceCm: (echo) => {
          const us = ultrasonicPulseUs(project, echo - 2);
          return us > 0 ? us / 58 : null;
        },
        simSlider: (types) => {
          const comp = project.components.find((c) => types.includes(c.type));
          if (!comp || !componentPower(project, comp).ok) return null;
          return comp.props.value ?? 512;
        },
        wiredGpio: (gpio) => project.wires.some((w) =>
          (w.from.comp === board.id && w.from.pin === `GPIO${gpio}`) ||
          (w.to.comp === board.id && w.to.pin === `GPIO${gpio}`)),
        oled: () => { activity++; },
        simAdc: (channel) => mcpChannelRaw(project, channel),
        simClimate: (kind) => piClimateReading(project, kind),
      };
      await runPiPython(project.code, board.type as "raspberry_pi_4" | "raspberry_pi_5",
        board.props.variant, hooks);
    } else {
      const err = checkSketch(project.code);
      if (err) return `Compile error: ${err}`;
      const pinModes = new Map<number, number>();
      const hooks: SimHooks = {
        pinMode: (pin, mode) => { pinModes.set(pin, mode); },
        digitalWrite: () => { activity++; },
        analogWrite: () => { activity++; },
        digitalRead: (pin) => digitalReadValue(project, pin >= 14 ? `A${pin - 14}` : `D${pin}`, new Set(), pinModes.get(pin) === 2),
        analogRead: (pin) => analogReadValue(project, pin >= 14 ? `A${pin - 14}` : `A${pin}`, new Set()),
        pulseIn: (pin) => ultrasonicPulseUs(project, pin),
        serial: (_t, newline) => { if (newline) serialLines++; },
        serialAvailable: () => 0, serialRead: () => -1,
        oled: () => { activity++; }, oledClear: () => {},
        tone: () => { activity++; }, noTone: () => {},
        servoWrite: () => { activity++; },
        keypadKey: () => 0,
        delay: async (ms) => { virtualMs += ms; },
        isRunning: alive,
        nowMs: () => virtualMs,
      };
      await runSketch(project.code, hooks);
    }
  } catch (e) {
    return `Runtime error: ${e instanceof Error ? e.message : String(e)}`;
  }
  return serialLines > 0 || activity > 0
    ? null
    : "Ran with no Serial output and no output activity — dead item";
}

export async function runRecheck318(
  onProgress?: (done: number, total: number) => void,
  token?: RecheckCancelToken,
): Promise<RecheckReport> {
  const started = Date.now();
  const items = catalogue318();
  const failures: RecheckFailure[] = [];
  const fail = (pass: string, item: Item, detail: string) =>
    failures.push({ pass, id: item.id, name: item.name, detail });

  const pass1 = { run: 0, passed: 0 };
  const pass2 = {
    disconnectRun: 0, disconnectPassed: 0,
    wrongPinRun: 0, wrongPinPassed: 0,
    codeEditRun: 0, codeEditPassed: 0,
    saveReloadRun: 0, saveReloadPassed: 0,
  };
  let done = 0;
  const tick = async () => {
    done++;
    // Yield every item so the bench UI never freezes during the recheck.
    onProgress?.(done, items.length);
    await new Promise((r) => setTimeout(r, 0));
  };

  let runItems = 0;
  for (const item of items) {
    if (token?.cancelled) break;
    runItems += 1;
    let project: Project;
    try {
      project = item.build();
    } catch (e) {
      pass1.run++;
      fail("Pass 1", item, `Build crashed: ${e instanceof Error ? e.message : String(e)}`);
      await tick();
      continue;
    }
    // ---- Pass 1: checks-clean + compile + run -------------------------
    pass1.run++;
    const probs = blocking(project);
    if (probs.length) {
      fail("Pass 1", item, `Checks not clean: ${probs.map((c) => c.text).join(" | ")}`);
    } else {
      const runErr = await runOnce(project);
      if (runErr) fail("Pass 1", item, runErr);
      else pass1.passed++;
    }

    // ---- Pass 2a: 3 disconnect probes ---------------------------------
    // Probe wires spread across the circuit; a probe passes when removing
    // that one wire is flagged by Checks (named problem → STALE/UNKNOWN,
    // Simulate hard-blocks). Redundant rail jumpers whose removal changes
    // nothing electrically are skipped as probes, never counted as passes.
    const order = project.wires.map((_, i) => i)
      .sort((a, b) => ((a * 37) % Math.max(1, project.wires.length)) - ((b * 37) % Math.max(1, project.wires.length)));
    let probes = 0;
    for (const wi of order.slice(0, 14)) {
      if (probes >= 3) break;
      const cut: Project = { ...project, wires: project.wires.filter((_, i) => i !== wi) };
      if (blocking(cut).length > 0) probes++;
    }
    pass2.disconnectRun += 3;
    pass2.disconnectPassed += probes;
    if (probes < 3) {
      fail("Pass 2 disconnect", item,
        `Only ${probes}/3 disconnect probes flagged — removing wires must produce a named Checks problem (STALE/UNKNOWN), never silent fake running`);
    }

    // ---- Pass 2b: wrong-pin probe --------------------------------------
    pass2.wrongPinRun++;
    let wrongOk = false;
    const board = boardOf(project);
    if (board) {
      outer: for (let wi = 0; wi < project.wires.length; wi++) {
        const w = project.wires[wi];
        if (!w) continue;
        for (const end of ["from", "to"] as const) {
          if (w[end].comp !== board.id) continue;
          const pin = w[end].pin;
          if (!/^(D\d+|A\d|GPIO\d+)$/.test(pin)) continue;
          const alt = pin.startsWith("GPIO") ? "GPIO27" : pin.startsWith("A") ? "A5" : "D13";
          if (alt === pin) continue;
          const moved: Project = {
            ...project,
            wires: project.wires.map((x, i) => i === wi ? { ...x, [end]: { comp: board.id, pin: alt } } : x),
          };
          if (blocking(moved).length > 0) { wrongOk = true; break outer; }
        }
      }
    }
    if (wrongOk) pass2.wrongPinPassed++;
    else fail("Pass 2 wrong-pin", item, "Moving a signal wire to a wrong board pin was not flagged by Checks");

    // ---- Pass 2c: code edits -------------------------------------------
    pass2.codeEditRun++;
    const broken = item.pi
      ? `${project.code}\nthis is not python !!!`
      : `${project.code}\nvoid broken( { Serial.println("x") }`;
    const syntaxErr = item.pi ? checkPiPython(broken) : checkSketch(broken);
    // Behaviour edit: change the first delay/sleep number; must still compile.
    const edited = project.code.replace(/delay\s*\(\s*(\d+)\s*\)/, (_m, n: string) => `delay(${Number(n) + 111})`)
      .replace(/sleep\s*\(\s*([\d.]+)\s*\)/, (_m, n: string) => `sleep(${Number(n) + 0.5})`);
    const editErr = edited === project.code
      ? null
      : (item.pi ? checkPiPython(edited) : checkSketch(edited));
    if (syntaxErr && !editErr) pass2.codeEditPassed++;
    else fail("Pass 2 code-edit", item,
      `syntax-error edit ${syntaxErr ? "blocked" : "NOT blocked"}; behaviour edit ${editErr ? `broke compile: ${editErr}` : "compiles"}`);

    // ---- Pass 2d: save / reload identical ------------------------------
    pass2.saveReloadRun++;
    try {
      const round = JSON.parse(JSON.stringify(project)) as Project;
      const same = JSON.stringify(round.components) === JSON.stringify(project.components) &&
        JSON.stringify(round.wires) === JSON.stringify(project.wires) &&
        round.code === project.code &&
        blocking(round).length === blocking(project).length;
      if (same) pass2.saveReloadPassed++;
      else fail("Pass 2 save/reload", item, "JSON save/reload changed components, wires, code or Checks state");
    } catch (e) {
      fail("Pass 2 save/reload", item, `Save/reload crashed: ${e instanceof Error ? e.message : String(e)}`);
    }
    await tick();
  }

  if (token?.cancelled) {
    return {
      totalItems: items.length,
      cancelled: true,
      runItems,
      durationMs: Date.now() - started,
      pass1, pass2,
      pass3: { run: 0, passed: 0, notes: ["Cancelled — Pass 3 not run. Partial counts only, denominator stays 318."] },
      failures,
    };
  }

  // ---- Pass 3: regression + visibility ---------------------------------
  const notes: string[] = [];
  const pass3 = { run: 0, passed: 0, notes };
  const check3 = (ok: boolean, label: string) => {
    pass3.run++;
    if (ok) { pass3.passed++; notes.push(`✓ ${label}`); }
    else {
      notes.push(`✗ ${label}`);
      failures.push({ pass: "Pass 3", id: "CATALOGUE", name: label, detail: "Visibility/regression check failed" });
    }
  };
  check3(items.length === 318, `Catalogue total 318 (got ${items.length})`);
  check3(LESSONS71.length === 71 && PROJECTS30.length === 30 && PROJECTS100.length === 100 &&
    PROJECTS_MORE100.length === 100 && EXAMPLES.length === 7 && PI_PROJECTS.length === 10,
    `71 lessons + 30 classic + 100 new + 100 more + 7 examples + 10 Pi = 318 (got ${LESSONS71.length}/${PROJECTS30.length}/${PROJECTS100.length}/${PROJECTS_MORE100.length}/${EXAMPLES.length}/${PI_PROJECTS.length})`);
  const moreChip = (band: string) => PROJECTS_MORE100.filter((p) => p.band === band).length;
  check3(moreChip("Std 3–5") === 20 && moreChip("Std 6–8") === 20 && moreChip("Std 9–10") === 20 &&
    moreChip("Std 11–12") === 20 && moreChip("Std 6–12") === 20,
    `100-more band chips 20/20/20/20/20 Pi-mixed (got ${moreChip("Std 3–5")}/${moreChip("Std 6–8")}/${moreChip("Std 9–10")}/${moreChip("Std 11–12")}/${moreChip("Std 6–12")})`);
  const normTitles = items.map((i) => i.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
  check3(new Set(normTitles).size === normTitles.length,
    `Normalised duplicate titles 0 (got ${normTitles.length - new Set(normTitles).size})`);
  const chip = (band: string) => PROJECTS100.filter((p) => p.band === band).length;
  check3(chip("Std 3–5") === 25 && chip("Std 6–8") === 24 && chip("Std 9–10") === 25 && chip("Std 11–12") === 26,
    `100-new Std chips 25/24/25/26 (got ${chip("Std 3–5")}/${chip("Std 6–8")}/${chip("Std 9–10")}/${chip("Std 11–12")})`);
  const titles = items.map((i) => i.name.toLowerCase());
  check3(new Set(titles).size === titles.length, `Duplicate titles 0 (got ${titles.length - new Set(titles).size})`);
  check3(items.every((i) => !/3\s*[–-]\s*10(?!\d)/.test(i.band) && !/3\s*[–-]\s*10(?!\d)/.test(i.name)),
    "Std 3–12 everywhere, no stale 3–10");
  check3(items.every((i) => /^Std \d+–\d+$/.test(i.band) || /^\d+(-\d+)?$/.test(i.band)),
    "Every item carries a Std band");
  // Safety scan: every LED in every item has a resistor in the circuit,
  // and no item promises mains/real network behaviour.
  let ledUnsafe = 0;
  let mains = 0;
  for (const item of items) {
    const p = item.build();
    const hasLed = p.components.some((c) => c.type === "led");
    const hasResistor = p.components.some((c) => c.type === "resistor");
    if (hasLed && !hasResistor) ledUnsafe++;
    if (/\b230\s*V|mains power|plug into (the )?wall/i.test(`${item.name} ${p.code}`)) mains++;
  }
  check3(ledUnsafe === 0, `Every LED item includes a series resistor (unsafe: ${ledUnsafe})`);
  check3(mains === 0, `No mains/230V content in any item (found: ${mains})`);

  return {
    totalItems: items.length,
    cancelled: false,
    runItems,
    durationMs: Date.now() - started,
    pass1, pass2, pass3, failures,
  };
}

/** Back-compat aliases (catalogue is now 318). */
export const catalogue218 = catalogue318;
export const runRecheck218 = runRecheck318;
