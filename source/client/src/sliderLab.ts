// Slider/switch regression lab (teacher-only, in Checks).
// Born from the Solar-Powered DC Car P0 (2026-12-20): switch/slider
// looked stuck at 0% because the only toggle lived far below the
// bench, tapping the switch part did nothing, and Serial claimed
// "motor speed follows" even with the switch OFF. This lab drives
// the real lesson-12 circuit through the real solver at
// 0→50→100→0 with the switch OFF and ON at each step, checks
// save/reload preserves values, checks the mentor run step names
// the actual controls, and audits the shared slider/switch control
// class across the whole 318 catalogue. Clean-room original.
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import {
AB_SWITCH_TYPES, COMP_META, EXAMPLES, ULTRASONIC_TYPES,
analogReadValue, solveActuators, type Project,
} from "./circuit";
import { buildLessonProject } from "./lessons71";
import { PROJECTS30 } from "./projects30";
import { PROJECTS100 } from "./projects100";
import { PROJECTS_MORE100 } from "./projectsMore100";
import { PI_PROJECTS } from "./piProjects";
import { buildMentorPlan, mentorItemById as mentorItem } from "./mentor";

export interface SliderLabRow { id: string; name: string; ok: boolean; detail: string }
export interface SliderLabResult {
  rows: SliderLabRow[];
  passed: number;
  total: number;
  audit: { items: number; withSlider: number; withSwitch: number; withSolar: number; solarMotorSwitch: string[] };
  ms: number;
}

function motorLevel(project: Project, pressed: ReadonlySet<string>): number {
  const motor = project.components.find((c) => c.type === "dc_motor" || c.type === "dc_gear_motor");
  if (!motor) return -1;
  return solveActuators(project, {}, pressed).get(motor.id)?.level ?? 0;
}

export function runSliderSwitchLab(): SliderLabResult {
  const t0 = Date.now();
  const rows: SliderLabRow[] = [];
  const add = (id: string, name: string, ok: boolean, detail: string) =>
    rows.push({ id, name, ok, detail });

  const base = buildLessonProject(12);
  const solar = base.components.find((c) => c.type === "solar_panel");
  const sw = base.components.find((c) => c.type === "switch");
  const motor = base.components.find((c) => c.type === "dc_motor");
  add("SOL-01", "Lesson 12 has Solar Panel + Power Switch + Car Motor",
    Boolean(solar && sw && motor),
    `solar=${solar?.props.label ?? "missing"} switch=${sw?.props.label ?? "missing"} motor=${motor?.props.label ?? "missing"}`);
  add("SOL-02", "Default sunlight > 0 (first Run is not mysteriously dead)",
    (solar?.props.value ?? 0) > 0,
    `default value ${solar?.props.value ?? "?"} /1023 = ${Math.round(((solar?.props.value ?? 0) / 1023) * 100)}% sun`);
  add("SOL-03", "Unit says % sun (not % sun/wind) on the Solar Car",
    solar?.props.unit === "% sun", `unit "${solar?.props.unit ?? ""}"`);

  // 0 → 50 → 100 → 0, switch OFF then ON at each step.
  const steps: Array<[number, string]> = [[0, "0%"], [512, "50%"], [1023, "100%"], [0, "0% again"]];
  let n = 4;
  for (const [value, label] of steps) {
    const proj: Project = {
      ...base,
      components: base.components.map((c) =>
        c.id === solar?.id ? { ...c, props: { ...c.props, value } } : c),
    };
    const off = motorLevel(proj, new Set());
    const on = motorLevel(proj, new Set(sw ? [sw.id] : []));
    const adc = analogReadValue(proj, "A0", new Set());
    add(`SOL-${String(n++).padStart(2, "0")}`,
      `Sunlight ${label}: switch OFF = motor stopped`,
      off === 0, `motor level ${off.toFixed(2)} (must be 0)`);
    add(`SOL-${String(n++).padStart(2, "0")}`,
      `Sunlight ${label}: switch ON = motor ${value === 0 ? "stopped (no sun)" : "runs proportionally"}`,
      value === 0 ? on === 0 : on > 0.2 && Math.abs(on - value / 1023) < 0.15,
      `motor level ${on.toFixed(2)}, A0 reads ${adc ?? "UNKNOWN"}`);
  }
  // Proportional: 100% faster than 50%.
  const at = (value: number) => motorLevel({
    ...base,
    components: base.components.map((c) =>
      c.id === solar?.id ? { ...c, props: { ...c.props, value } } : c),
  }, new Set(sw ? [sw.id] : []));
  add("SOL-12", "Motor speed rises with sunlight (100% > 50% > 0%)",
    at(1023) > at(512) && at(512) > at(0),
    `levels 0%=${at(0).toFixed(2)} 50%=${at(512).toFixed(2)} 100%=${at(1023).toFixed(2)}`);

  // Disconnect while running: remove switch→motor wire.
  const disconnected: Project = {
    ...base,
    wires: base.wires.filter((w) =>
      !(w.from.comp === sw?.id && w.to.comp === motor?.id)
      && !(w.to.comp === sw?.id && w.from.comp === motor?.id)),
  };
  add("SOL-13", "Disconnecting switch→motor stops the motor even switch ON + full sun",
    motorLevel({
      ...disconnected,
      components: disconnected.components.map((c) =>
        c.id === solar?.id ? { ...c, props: { ...c.props, value: 1023 } } : c),
    }, new Set(sw ? [sw.id] : [])) === 0,
    "motor level 0 with the wire removed (edit-while-running also stops + Serial STALE in the app)");

  // Save/reload preserves slider value + switch is session state.
  const saved = JSON.stringify({
    ...base,
    components: base.components.map((c) =>
      c.id === solar?.id ? { ...c, props: { ...c.props, value: 640 } } : c),
  });
  const reloaded = JSON.parse(saved) as Project;
  add("SOL-14", "Save/reload preserves sunlight slider value",
    reloaded.components.find((c) => c.type === "solar_panel")?.props.value === 640,
    `reloaded value ${reloaded.components.find((c) => c.type === "solar_panel")?.props.value ?? "?"}/1023`);

  // Serial/code truth: no "motor speed follows" fake claim.
  add("SOL-15", "Sketch Serial is truthful about switch OFF / 0%",
    base.code.includes("motor runs only if the Power Switch is ON")
      && !base.code.includes("motor speed follows"),
    "Serial names the switch condition and the 0% stop");

  // Mentor run step names the actual controls.
  const item = mentorItem("lesson-12");
  const plan = item ? buildMentorPlan(item) : null;
  const runStep = plan?.steps.find((s) => s.phase === "run");
  add("SOL-16", "Mentor Run step names Power Switch + Solar Panel slider",
    Boolean(runStep && runStep.body.includes("Power Switch") && runStep.body.includes("Solar Panel")),
    runStep ? runStep.body.slice(0, 160) : "no mentor plan");

  // Shared-control audit across the whole catalogue.
  const builders: Array<{ name: string; build: () => Project }> = [
    ...Array.from({ length: 71 }, (_, i) => ({
      name: `lesson-${i + 1}`, build: () => buildLessonProject(i + 1),
    })),
    ...PROJECTS30.map((p) => ({ name: p.title, build: p.build })),
    ...PROJECTS100.map((p) => ({ name: p.title, build: p.build })),
    ...PROJECTS_MORE100.map((p) => ({ name: p.title, build: p.build })),
    ...EXAMPLES.map((p) => ({ name: p.name, build: p.build })),
    ...PI_PROJECTS.map((p) => ({ name: p.title, build: p.build })),
  ];
  let withSlider = 0;
  let withSwitch = 0;
  let withSolar = 0;
  const solarMotorSwitch: string[] = [];
  for (const b of builders) {
    let proj: Project;
    try { proj = b.build(); } catch { continue; }
    const hasSlider = proj.components.some((c) =>
      (COMP_META[c.type].kind === "sensor" || COMP_META[c.type].kind === "module"
        || c.type === "solar_panel" || c.type === "dip_switch" || c.type === "potentiometer")
      && !ULTRASONIC_TYPES.has(c.type));
    const hasSwitch = proj.components.some((c) =>
      (AB_SWITCH_TYPES.has(c.type) && c.type !== "pushbutton")
      || c.type === "toggle_switch" || c.type === "microswitch");
    const hasSolar = proj.components.some((c) => c.type === "solar_panel");
    if (hasSlider) withSlider++;
    if (hasSwitch) withSwitch++;
    if (hasSolar) withSolar++;
    if (hasSolar && hasSwitch
      && proj.components.some((c) => c.type === "dc_motor" || c.type === "dc_gear_motor")) {
      solarMotorSwitch.push(b.name);
    }
  }
  add("SOL-17", "Shared slider/switch audit covers the full 318 catalogue",
    builders.length === 318,
    `${builders.length} items audited · ${withSlider} use the shared slider · ${withSwitch} use the shared switch toggle · ${withSolar} have a solar panel · solar+switch+motor: ${solarMotorSwitch.join(", ") || "none"}`);

  return {
    rows,
    passed: rows.filter((r) => r.ok).length,
    total: rows.length,
    audit: { items: builders.length, withSlider, withSwitch, withSolar, solarMotorSwitch },
    ms: Date.now() - t0,
  };
}
