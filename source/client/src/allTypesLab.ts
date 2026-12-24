// All-types tests for the 100-more pass (lanes 41-50), original code:
// 1) component-by-component state machine for each new-100 project
//    (place one part -> wire -> check -> next part -> code -> run)
// 2) blocks<->code sync for all 318 (round-trip + number edit)
// 3) Std-3 readability of mentor simple lines for all 318
// 4) Pi truth (3.3V, no analog, 5V-into-GPIO blocked, MCP3008)
// Failures are named by item id, never hidden. Std 3-12, Bengaluru.

import { validateProject, type Project } from "./circuit";
import { MENTOR_ITEMS, buildMentorPlan, simpleStepText, simpleLinesOk } from "./mentor";
import { blocksRoundTrip, codeToBlocks, editBlockNumber } from "./blocksSync";
import { checkPiPython } from "./piPython";
import { checkSketch } from "./simulator";

export interface AllTypesReport {
  componentByComponent: { run: number; passed: number };
  blocksSync: { run: number; passed: number; rawPreserved: number };
  readability: { run: number; passed: number };
  piTruth: { run: number; passed: number };
  failures: string[];
  ok: boolean;
}

export async function runAllTypesLab(
  onProgress?: (done: number, total: number) => void,
): Promise<AllTypesReport> {
  const failures: string[] = [];
  const more = MENTOR_ITEMS.filter((i) => i.kind === "more");
  let cbcPassed = 0;

  // 1) Component-by-component: replay mentor steps on a blank bench.
  for (const item of more) {
    const plan = buildMentorPlan(item);
    const sol = plan.solution;
    const live: Project = { name: item.title, components: [], wires: [], code: "", explanation: [] };
    let ok = true;
    let placedCount = 0;
    for (const step of plan.steps) {
      if (step.phase === "place" && step.solCompId) {
        const c = sol.components.find((x) => x.id === step.solCompId);
        if (!c) { ok = false; failures.push(`${item.id}: place step for missing part`); break; }
        live.components.push({ ...c, props: { ...c.props } });
        placedCount++;
      } else if (step.phase === "wire" && step.wire) {
        const w = step.wire;
        const bothPlaced = live.components.some((c) => c.id === w.fromComp) &&
          live.components.some((c) => c.id === w.toComp);
        if (!bothPlaced) {
          ok = false;
          failures.push(`${item.id}: wire step before both parts placed (${w.fromComp}->${w.toComp})`);
          break;
        }
        live.wires.push({
          id: `student-${live.wires.length}`,
          from: { comp: w.fromComp, pin: w.fromPin },
          to: { comp: w.toComp, pin: w.toPin },
          color: w.color,
        });
        // Check after each wire: no crash, problems only shrink-or-hold
        // is not required mid-build, but validation must stay truthful.
        validateProject(live);
      }
    }
    if (ok) {
      live.code = sol.code;
      const problems = validateProject(live).filter((c) => !c.ok && c.severity !== "advice");
      const codeErr = item.isPi ? checkPiPython(live.code) : checkSketch(live.code);
      if (placedCount !== sol.components.length) {
        failures.push(`${item.id}: placed ${placedCount}/${sol.components.length} parts`);
      } else if (live.wires.length !== sol.wires.length) {
        failures.push(`${item.id}: wired ${live.wires.length}/${sol.wires.length}`);
      } else if (problems.length) {
        failures.push(`${item.id}: checks not clean after build: ${problems[0]?.text}`);
      } else if (codeErr) {
        failures.push(`${item.id}: code error ${codeErr}`);
      } else cbcPassed++;
    }
  }

  // 2) Blocks sync + 3) readability for all 318.
  let blocksPassed = 0;
  let rawPreserved = 0;
  let readPassed = 0;
  let done = 0;
  for (const item of MENTOR_ITEMS) {
    const code = item.build().code;
    const rt = blocksRoundTrip(code);
    rawPreserved += rt.rawKept;
    let syncOk = rt.ok;
    const withNum = codeToBlocks(code).find((b) => b.numbers.length && b.supported);
    if (withNum) {
      const edited = editBlockNumber(code, withNum.line, 0, (withNum.numbers[0] ?? 0) + 1);
      if (edited === code || !blocksRoundTrip(edited).ok) syncOk = false;
    }
    if (syncOk) blocksPassed++;
    else failures.push(`${item.id}: blocks<->code sync failed`);

    const plan = buildMentorPlan(item);
    const readOk = plan.steps.every((st) => simpleLinesOk(simpleStepText(st).lines));
    if (readOk) readPassed++;
    else failures.push(`${item.id}: Std-3 simple line over 12 words`);

    done++;
    onProgress?.(done, MENTOR_ITEMS.length);
    if (done % 40 === 0) await new Promise((r) => setTimeout(r, 0));
  }

  // 4) Pi truth probes.
  const piProbes: Array<[string, boolean]> = [
    ["analogRead on Pi blocked", checkPiPython("from gpiozero import LED\nx = analogRead(0)\n") !== null],
    ["Arduino sketch on Pi blocked", checkPiPython("void setup() {}\nvoid loop() {}\n") !== null],
    ["gpiozero LED accepted", checkPiPython("from gpiozero import LED\nimport time\nled = LED(17)\nwhile True:\n    led.toggle()\n    time.sleep(0.5)\n") === null],
    ["MCP3008 accepted", checkPiPython("from gpiozero import MCP3008\nimport time\nadc = MCP3008(channel=0)\nwhile True:\n    print(adc.value)\n    time.sleep(0.5)\n") === null],
  ];
  // 5V into GPIO: a Pi project wiring 5V to a GPIO pin must be flagged.
  const piItem = MENTOR_ITEMS.find((i) => i.isPi);
  if (piItem) {
    const proj = piItem.build();
    const board = proj.components.find((c) => c.type.startsWith("raspberry_pi"));
    if (board) {
      const bad: Project = {
        ...proj,
        wires: [...proj.wires, {
          id: "bad-5v", from: { comp: board.id, pin: "5V" }, to: { comp: board.id, pin: "GPIO17" }, color: "#e63946",
        }],
      };
      const flagged = validateProject(bad).some((c) => !c.ok && /5V|GPIO|damage|overvolt/i.test(c.text));
      piProbes.push(["5V into GPIO flagged", flagged]);
      if (!flagged) failures.push("Pi truth: 5V into GPIO17 was NOT flagged by Checks");
    }
  }
  const piPassed = piProbes.filter(([, ok]) => ok).length;
  for (const [name, ok] of piProbes) if (!ok) failures.push(`Pi truth probe failed: ${name}`);

  return {
    componentByComponent: { run: more.length, passed: cbcPassed },
    blocksSync: { run: MENTOR_ITEMS.length, passed: blocksPassed, rawPreserved },
    readability: { run: MENTOR_ITEMS.length, passed: readPassed },
    piTruth: { run: piProbes.length, passed: piPassed },
    failures,
    ok: failures.length === 0,
  };
}
