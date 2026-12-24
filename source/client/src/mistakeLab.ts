// KRIYAAVID Circuit Lab — the 1000-Mistake Lab.
// Exactly 1000 deterministic mistake cases across 10 categories, run
// against the real circuit solver, validator, sketch interpreter,
// lessons/projects/examples and quick-connect. Every case asserts the
// correct behaviour: the mistake is flagged by Checks, the reading is
// truthful (UNKNOWN/0, never fake), the sketch error is named, or the
// correct circuit runs clean. Original clean-room code; no network.

import {
BOARD_TYPES, COMP_META, EXAMPLES, analogReadValue, billOfMaterials,
bomCsv, componentPower, digitalReadValue, firmwarePins,
migrateProjectPins, mistakeCatalogue, pinDefs, pinLocal, quickConnectNote,
quickConnectSuggestions, readPins, requiredPins, servosOnPin, solveActuators,
solveBuzzers, solveLeds, solveRgb, ultrasonicPulseUs, validateProject,
writePins, type Comp, type CompType, type Project,
} from "./circuit";
import { checkSketch, runSketch, type SimHooks } from "./simulator";
import { LESSONS71 } from "./lessons71";
import { PROJECTS30 } from "./projects30";
import { UNGROUPED, UNSHAPED } from "./partCatalog";

export interface MistakeFailure { category: string; name: string; detail: string }
export interface MistakeCategoryResult { name: string; total: number; passed: number }
export interface MistakeLabReport {
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
  categories: MistakeCategoryResult[];
  failures: MistakeFailure[];
}

type CaseResult = string | null; // null = pass, string = failure detail
interface MistakeCase {
  category: string;
  name: string;
  run: () => CaseResult | Promise<CaseResult>;
}

const ALL_TYPES = Object.keys(COMP_META) as CompType[];
const PART_TYPES = ALL_TYPES.filter((t) => !BOARD_TYPES.has(t) && t !== "breadboard");
const BLINK = "void setup() { pinMode(9, OUTPUT); Serial.begin(9600); }\nvoid loop() { digitalWrite(9, HIGH); delay(100); digitalWrite(9, LOW); delay(100); }";
const EMPTY_SKETCH = "void setup() {}\nvoid loop() {}";

function comp(id: string, type: CompType, props: Comp["props"] = {}): Comp {
  return { id, type, x: 0, z: 0, props };
}
const board = () => comp("ard", "arduino_uno", { label: "Controller Board" });
type WireSpec = [string, string, string, string];
function proj(comps: Comp[], wires: WireSpec[], code = EMPTY_SKETCH): Project {
  // Old generic pin names in cases migrate to named real pins, exactly
  // like a saved student project does.
  return migrateProjectPins({
    name: "mistake-lab",
    components: comps,
    wires: wires.map((w, i) => ({
      id: `w${i}`, from: { comp: w[0], pin: w[1] }, to: { comp: w[2], pin: w[3] }, color: "#111111",
    })),
    code,
    explanation: [],
  });
}
const problems = (p: Project) => validateProject(p).filter((c) => !c.ok);
const flagged = (p: Project, needle?: string): CaseResult => {
  const list = problems(p);
  if (!list.length) return "Checks stayed clean — mistake was NOT flagged";
  if (needle && !list.some((c) => c.text.toLowerCase().includes(needle.toLowerCase()))) {
    return `Flagged, but no message mentions "${needle}": ${list.map((c) => c.text).join(" | ")}`;
  }
  return null;
};
const clean = (p: Project): CaseResult => {
  // "advice" = real-life safety note; it never blocks Simulate, so a
  // lesson carrying one still counts as checks-clean for running.
  const list = problems(p).filter((c) => c.severity !== "advice");
  return list.length ? `Expected clean, got: ${list.map((c) => c.text).join(" | ")}` : null;
};
const eq = (actual: unknown, expected: unknown, label: string): CaseResult =>
  actual === expected ? null : `${label}: expected ${String(expected)}, got ${String(actual)}`;

/** Deterministic evenly-spaced selection so every sub-pool is covered. */
function pick<T>(pool: T[], quota: number): T[] {
  if (pool.length <= quota) return pool;
  const out: T[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < quota; i++) {
    const idx = Math.floor((i * pool.length) / quota);
    if (!seen.has(idx)) { seen.add(idx); const item = pool[idx]; if (item !== undefined) out.push(item); }
  }
  return out;
}
const mk = (category: string, name: string, run: MistakeCase["run"]): MistakeCase => ({ category, name, run });

// ---------------------------------------------------------------------------
// 1. Unwired parts — every one of the 193 non-board part types (193)
// ---------------------------------------------------------------------------
function unwiredCases(): MistakeCase[] {
  const cat = "Unwired parts";
  return PART_TYPES.map((t) => mk(cat, `${COMP_META[t].name} left completely unwired`, () =>
    flagged(proj([board(), comp("c", t)], []), COMP_META[t].name.split(" (")[0]?.split(" ·")[0])));
}

// ---------------------------------------------------------------------------
// 2. Power mistakes (150 = 123 generic + 27 special)
// ---------------------------------------------------------------------------
function powerCases(): MistakeCase[] {
  const cat = "Power mistakes";
  const generic: MistakeCase[] = [];
  for (const t of PART_TYPES) {
    const pins = pinDefs(t);
    if (pins.includes("VCC") && pins.includes("GND")) {
      generic.push(mk(cat, `${COMP_META[t].name}: GND wired, VCC missing`, () =>
        flagged(proj([board(), comp("c", t)], [["c", "GND", "ard", "GND"]]), "VCC")));
      generic.push(mk(cat, `${COMP_META[t].name}: VCC wired, GND missing`, () =>
        flagged(proj([board(), comp("c", t)], [["ard", "5V", "c", "VCC"]]), "GND")));
      generic.push(mk(cat, `${COMP_META[t].name}: VCC/GND swapped`, () =>
        flagged(proj([board(), comp("c", t)], [["ard", "GND", "c", "VCC"], ["c", "GND", "ard", "5V"]]))));
    }
    if (pins.includes("3V3") && pins.includes("GND")) {
      generic.push(mk(cat, `${COMP_META[t].name}: 3V3 pin fed 5V (damage risk)`, () =>
        flagged(proj([board(), comp("c", t)], [["ard", "5V", "c", "3V3"], ["c", "GND", "ard", "GND"]]), "3.3V")));
      generic.push(mk(cat, `${COMP_META[t].name}: 3V3 missing`, () =>
        flagged(proj([board(), comp("c", t)], [["c", "GND", "ard", "GND"]]), "3V3")));
    }
  }
  const sensor = (props: Comp["props"] = { value: 900 }) => comp("s", "pir_sensor", props);
  const special: MistakeCase[] = [
    mk(cat, "Sensor VCC fed through a 10kΩ resistor (starved)", () =>
      flagged(proj([board(), comp("r", "resistor", { resistance: 10000 }), sensor()],
        [["ard", "5V", "r", "A"], ["r", "B", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]), "VCC")),
    mk(cat, "Sensor VCC through a reversed diode reads UNKNOWN", () => {
      const p = proj([board(), comp("d", "diode_1n4007"), sensor()],
        [["ard", "5V", "d", "cathode"], ["d", "anode", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]);
      return flagged(p, "VCC") ?? eq(digitalReadValue(p, "D2", new Set(), false), 0, "digitalRead");
    }),
    mk(cat, "Sensor GND through a reversed diode", () =>
      flagged(proj([board(), comp("d", "diode_1n4007"), sensor()],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "d", "cathode"], ["d", "anode", "ard", "GND"], ["s", "OUT", "ard", "D2"]]), "GND")),
    mk(cat, "Sensor VCC through a correct diode is powered", () => {
      const p = proj([board(), comp("d", "diode_1n4007"), sensor()],
        [["ard", "5V", "d", "anode"], ["d", "cathode", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]);
      return eq(componentPower(p, sensor()).ok, true, "componentPower");
    }),
    mk(cat, "Sensor VCC through a capacitor (blocks DC)", () =>
      flagged(proj([board(), comp("cap", "capacitor"), sensor()],
        [["ard", "5V", "cap", "A"], ["cap", "B", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]), "VCC")),
    mk(cat, "Regulator IN/OUT swapped does not power the load", () =>
      flagged(proj([board(), comp("reg", "voltage_regulator_7805"), comp("s", "ldr", { value: 900 })],
        [["ard", "5V", "reg", "OUT"], ["reg", "GND", "ard", "GND"], ["reg", "IN", "s", "VCC"],
         ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]), "VCC")),
    mk(cat, "Regulator OUT wired but IN unpowered supplies nothing", () =>
      flagged(proj([board(), comp("reg", "voltage_regulator_7805"), comp("s", "ldr", { value: 900 })],
        [["reg", "GND", "ard", "GND"], ["reg", "OUT", "s", "VCC"],
         ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]), "VCC")),
    mk(cat, "Buck converter IN/OUT swapped", () =>
      flagged(proj([board(), comp("buck", "buck_lm2596"), comp("s", "ldr", { value: 900 })],
        [["ard", "5V", "buck", "OUT+"], ["buck", "OUT-", "ard", "GND"], ["buck", "IN+", "s", "VCC"],
         ["buck", "IN-", "ard", "GND"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]), "VCC")),
    mk(cat, "Battery reversed across the rails", () =>
      flagged(proj([board(), comp("bat", "battery")], [["bat", "+", "ard", "GND"], ["bat", "-", "ard", "5V"]]), "REVERSED")),
    mk(cat, "Solar panel reversed across the rails", () =>
      flagged(proj([board(), comp("sol", "solar_panel", { value: 800 })],
        [["sol", "+", "ard", "GND"], ["sol", "-", "ard", "5V"]]), "REVERSED")),
    mk(cat, "Electrolytic capacitor reversed across the rails", () =>
      flagged(proj([board(), comp("cap", "capacitor_electrolytic_100uf")],
        [["cap", "+", "ard", "GND"], ["cap", "-", "ard", "5V"]]), "REVERSED")),
    mk(cat, "12V relay variant fed from 5V rail", () =>
      flagged(proj([board(), comp("rel", "relay", { variant: "12V coil" })],
        [["ard", "5V", "rel", "VCC"], ["rel", "GND", "ard", "GND"], ["ard", "D8", "rel", "SIG"],
         ["ard", "5V", "rel", "COM"], ["rel", "NO", "ard", "A0"]],
        "void setup(){pinMode(8,OUTPUT);} void loop(){digitalWrite(8,HIGH);}"), "12V")),
    mk(cat, "12V pump variant fed from a digital pin", () =>
      flagged(proj([board(), comp("pump", "water_pump_12v", { variant: "12V" })],
        [["ard", "D8", "pump", "+"], ["pump", "-", "ard", "GND"]],
        "void setup(){pinMode(8,OUTPUT);} void loop(){digitalWrite(8,HIGH);}"))),
    mk(cat, "VCC wired straight to GND pin of same part", () =>
      flagged(proj([board(), sensor()], [["s", "VCC", "s", "GND"], ["s", "OUT", "ard", "D2"]]))),
    mk(cat, "Sensor powered from battery + / − correctly", () => {
      const p = proj([board(), comp("bat", "battery"), sensor()],
        [["bat", "+", "s", "VCC"], ["s", "GND", "bat", "-"], ["s", "OUT", "ard", "D2"]]);
      return eq(digitalReadValue(p, "D2", new Set(), false), 1, "digitalRead");
    }),
    mk(cat, "Sensor VCC to 3.3V is acceptable power", () => {
      const p = proj([board(), sensor()],
        [["ard", "3.3V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]);
      return eq(componentPower(p, sensor()).ok, true, "componentPower");
    }),
  ];
  // More special variants: each battery type reversed + each regulator swapped.
  for (const t of ["lipo_battery_37v", "aa_battery_pack", "nine_volt_battery", "usb_c_power_module"] as CompType[]) {
    special.push(mk(cat, `${COMP_META[t].name} reversed across the rails`, () =>
      flagged(proj([board(), comp("bat", t)], [["bat", "+", "ard", "GND"], ["bat", "-", "ard", "5V"]]), "REVERSED")));
    special.push(mk(cat, `${COMP_META[t].name} shorted + to −`, () =>
      flagged(proj([board(), comp("bat", t)], [["bat", "+", "bat", "-"]]), "SHORT")));
  }
  for (const t of ["regulator_ams1117_33", "boost_mt3608", "tp4056_charger"] as CompType[]) {
    special.push(mk(cat, `${COMP_META[t].name} left unwired`, () =>
      flagged(proj([board(), comp("c", t)], []))));
  }
  return [...pick(generic, 123), ...pick(special, 40)];
}

// ---------------------------------------------------------------------------
// 3. Signal & protocol mistakes (120 = 60 floating-signal + 60 protocol)
// ---------------------------------------------------------------------------
function signalCases(): MistakeCase[] {
  const cat = "Signal & protocol mistakes";
  const floating: MistakeCase[] = [];
  for (const t of PART_TYPES) {
    const pins = pinDefs(t);
    const wires: WireSpec[] = [];
    if (pins.includes("VCC")) wires.push(["ard", "5V", "c", "VCC"]);
    if (pins.includes("3V3")) wires.push(["ard", "3.3V", "c", "3V3"]);
    if (pins.includes("GND")) wires.push(["c", "GND", "ard", "GND"]);
    if (!wires.length) continue;
    floating.push(mk(cat, `${COMP_META[t].name}: powered but signal pin(s) floating`, () =>
      flagged(proj([board(), comp("c", t)], wires))));
  }
  const protocol: MistakeCase[] = [];
  for (const t of PART_TYPES) {
    const pins = pinDefs(t);
    if (pins.includes("SDA") && pins.includes("SCL")) {
      const power: WireSpec[] = pins.includes("VCC")
        ? [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"]]
        : [["ard", "3.3V", "c", "3V3"], ["c", "GND", "ard", "GND"]];
      protocol.push(mk(cat, `${COMP_META[t].name}: SDA/SCL swapped`, () =>
        flagged(proj([board(), comp("c", t)], [...power, ["ard", "A5", "c", "SDA"], ["ard", "A4", "c", "SCL"]]), "swapped")));
      protocol.push(mk(cat, `${COMP_META[t].name}: SDA on D4 instead of A4`, () =>
        flagged(proj([board(), comp("c", t)], [...power, ["ard", "D4", "c", "SDA"], ["ard", "A5", "c", "SCL"]]), "A4")));
    }
    if (pins.includes("TX") && pins.includes("RX") && pins.includes("VCC")) {
      protocol.push(mk(cat, `${COMP_META[t].name}: UART TX wired to board TX (not crossed)`, () =>
        flagged(proj([board(), comp("c", t)],
          [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"], ["c", "TX", "ard", "D1"], ["ard", "D0", "c", "RX"]]), "CROSS")));
    }
  }
  const ultra = (wires: WireSpec[], code: string) =>
    proj([board(), comp("u", "ultrasonic_hcsr04", { distance: 30 })],
      [["ard", "5V", "u", "VCC"], ["u", "GND", "ard", "GND"], ...wires], code);
  const ultraCode = "void setup(){pinMode(7,OUTPUT);} void loop(){long d=pulseIn(6,HIGH);}";
  protocol.push(
    mk(cat, "Ultrasonic TRIG/ECHO swapped", () =>
      flagged(ultra([["ard", "D7", "u", "ECHO"], ["u", "TRIG", "ard", "D6"]], ultraCode), "SWAPPED")),
    mk(cat, "Ultrasonic TRIG and ECHO on the same pin", () =>
      flagged(ultra([["ard", "D6", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]], ultraCode))),
    mk(cat, "Ultrasonic TRIG tied to 5V rail", () =>
      flagged(ultra([["ard", "5V", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]], ultraCode), "TRIG")),
    mk(cat, "Ultrasonic ECHO tied to GND", () =>
      flagged(ultra([["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "GND"]], ultraCode), "ECHO")),
    mk(cat, "Signal across the breadboard centre gap reads floating", () =>
      flagged(proj([board(), comp("bb", "breadboard"), comp("s", "ldr", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "bb", "3a"], ["ard", "A0", "bb", "3f"]],
        "void setup(){} void loop(){int v=analogRead(A0);}"), "Floating")),
    mk(cat, "Signal in the same breadboard bank works", () =>
      clean(proj([board(), comp("bb", "breadboard"), comp("s", "ldr", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "bb", "3a"], ["ard", "A0", "bb", "3e"]],
        "void setup(){} void loop(){int v=analogRead(A0);}"))),
    mk(cat, "Output wire to a floating breadboard row drives nothing", () =>
      flagged(proj([board(), comp("bb", "breadboard")], [["ard", "D9", "bb", "5a"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "drives nothing")),
    mk(cat, "LED reversed (anode GND, cathode signal)", () =>
      flagged(proj([board(), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "GND", "led", "anode"], ["led", "cathode", "r", "A"], ["r", "B", "ard", "D9"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "REVERSED")),
    mk(cat, "LED without a resistor", () =>
      flagged(proj([board(), comp("led", "led")],
        [["ard", "D9", "led", "anode"], ["led", "cathode", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "resistor")),
    mk(cat, "LED anode only wired", () =>
      flagged(proj([board(), comp("led", "led")], [["ard", "D9", "led", "anode"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"))),
    mk(cat, "LED cathode to a floating rail", () =>
      flagged(proj([board(), comp("bb", "breadboard"), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "bb", "-3"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"))),
    mk(cat, "Pushbutton one leg floating", () =>
      flagged(proj([board(), comp("btn", "pushbutton")], [["ard", "D2", "btn", "A"]],
        "void setup(){pinMode(2,INPUT_PULLUP);} void loop(){int v=digitalRead(2);}"))),
    mk(cat, "Servo SIG wired but VCC/GND missing", () =>
      flagged(proj([board(), comp("sv", "servo")], [["ard", "D9", "sv", "SIG"]],
        "void setup(){} void loop(){}"), "VCC")),
    mk(cat, "Relay COM wired but NO floating (switches nothing)", () =>
      flagged(proj([board(), comp("rel", "relay")],
        [["ard", "5V", "rel", "VCC"], ["rel", "GND", "ard", "GND"], ["ard", "D8", "rel", "SIG"], ["ard", "5V", "rel", "COM"]],
        "void setup(){pinMode(8,OUTPUT);} void loop(){digitalWrite(8,HIGH);}"), "NO")),
    mk(cat, "RGB LED blue channel floating", () =>
      flagged(proj([board(), comp("rgb", "rgb_led")],
        [["ard", "D9", "rgb", "R"], ["ard", "D10", "rgb", "G"], ["rgb", "GND", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);pinMode(10,OUTPUT);} void loop(){analogWrite(9,200);analogWrite(10,100);}"), "B")),
    mk(cat, "Motor + on a floating net", () =>
      flagged(proj([board(), comp("bb", "breadboard"), comp("m", "dc_motor")],
        [["m", "+", "bb", "+3"], ["m", "-", "ard", "GND"]]))),
    mk(cat, "Buzzer − on a floating net", () =>
      flagged(proj([board(), comp("bb", "breadboard"), comp("bz", "buzzer")],
        [["ard", "D8", "bz", "+"], ["bz", "-", "bb", "-3"]],
        "void setup(){pinMode(8,OUTPUT);} void loop(){digitalWrite(8,HIGH);}"))),
    mk(cat, "Joystick Y and SW floating", () =>
      flagged(proj([board(), comp("joy", "joystick", { value: 800 })],
        [["ard", "5V", "joy", "VCC"], ["joy", "GND", "ard", "GND"], ["joy", "X", "ard", "A0"]],
        "void setup(){} void loop(){int v=analogRead(A0);}"))),
    mk(cat, "Firmware reads a pin with no wire", () =>
      flagged(proj([board()], [], "void setup(){} void loop(){int v=analogRead(A0);}"), "Floating")),
    mk(cat, "Firmware drives a pin with no wire", () =>
      flagged(proj([board()], [], "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"))),
    mk(cat, "Code pin changed away from the wired pin", () =>
      flagged(proj([board(), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "ard", "GND"]],
        "void setup(){pinMode(10,OUTPUT);} void loop(){digitalWrite(10,HIGH);}"))),
  );
  protocol.push(
    mk(cat, "Motor straight off a digital pin gets a real-life driver note", () =>
      flagged(proj([board(), comp("m", "dc_motor")],
        [["ard", "D9", "m", "+"], ["m", "-", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){analogWrite(9,200);}"), "driver")),
    mk(cat, "Motor through driver OUT pins is clean and runs", () => {
      const p = proj([board(), comp("drv", "motor_driver"), comp("m", "dc_motor")],
        [["ard", "D9", "drv", "IN1"], ["drv", "IN2", "ard", "GND"],
         ["ard", "5V", "drv", "VCC"], ["drv", "GND", "ard", "GND"],
         ["drv", "OUT1", "m", "+"], ["m", "-", "drv", "OUT2"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){analogWrite(9,200);}");
      const bad = clean(p);
      if (bad) return bad;
      const st = solveActuators(p, { D9: 200 }, new Set()).get("m");
      return st?.on ? null : `motor through driver should be ON, got ${JSON.stringify(st)}`;
    }),
    mk(cat, "Motor through an UNPOWERED driver stays OFF", () => {
      const p = proj([board(), comp("drv", "motor_driver"), comp("m", "dc_motor")],
        [["ard", "D9", "drv", "IN1"], ["drv", "IN2", "ard", "GND"],
         ["drv", "OUT1", "m", "+"], ["m", "-", "drv", "OUT2"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){analogWrite(9,200);}");
      const st = solveActuators(p, { D9: 200 }, new Set()).get("m");
      return st && !st.on ? null : `unpowered driver must not run the motor, got ${JSON.stringify(st)}`;
    }),
    mk(cat, "Transistor base with no base resistor gets a note", () =>
      flagged(proj([board(), comp("q", "transistor_2n2222"), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "q", "B"], ["ard", "5V", "r", "A"], ["r", "B", "led", "anode"],
         ["led", "cathode", "q", "C"], ["q", "E", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "base resistor")),
    mk(cat, "MOSFET gate floating is flagged", () =>
      flagged(proj([board(), comp("q", "mosfet_irf540n"), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "5V", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "q", "D"], ["q", "S", "ard", "GND"]],
        "void setup(){} void loop(){}"), "gate")),
    mk(cat, "Two same-address OLEDs on one I2C bus get a note", () =>
      flagged(proj([board(), comp("o1", "oled_ssd1306"), comp("o2", "oled_ssd1306")],
        [["ard", "5V", "o1", "VCC"], ["o1", "GND", "ard", "GND"], ["ard", "A4", "o1", "SDA"], ["ard", "A5", "o1", "SCL"],
         ["ard", "5V", "o2", "VCC"], ["o2", "GND", "ard", "GND"], ["ard", "A4", "o2", "SDA"], ["ard", "A5", "o2", "SCL"]]),
        "same address")),
    mk(cat, "LED resistor bypassed by a parallel jumper is flagged", () =>
      flagged(proj([board(), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "5V", "r", "A"], ["r", "B", "led", "anode"], ["ard", "5V", "led", "anode"], ["led", "cathode", "ard", "GND"]]),
        "without a resistor")),
    mk(cat, "Two LEDs sharing one resistor get a note", () =>
      flagged(proj([board(), comp("l1", "led"), comp("l2", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "l1", "anode"], ["r", "B", "l2", "anode"],
         ["l1", "cathode", "ard", "GND"], ["l2", "cathode", "ard", "GND"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "share one")),
    mk(cat, "Button read with INPUT and no pull resistor is flagged", () =>
      flagged(proj([board(), comp("btn", "pushbutton")],
        [["ard", "D2", "btn", "A"], ["btn", "B", "ard", "GND"]],
        "void setup(){pinMode(2,INPUT);} void loop(){int v=digitalRead(2);}"), "INPUT_PULLUP")),
    mk(cat, "Button with INPUT_PULLUP is clean", () =>
      clean(proj([board(), comp("btn", "pushbutton")],
        [["ard", "D2", "btn", "A"], ["btn", "B", "ard", "GND"]],
        "void setup(){pinMode(2,INPUT_PULLUP);} void loop(){int v=digitalRead(2);}"))),
    mk(cat, "Unknown part type is named, never crashes Checks", () =>
      flagged(proj([board(), comp("x", "relay_module" as CompType)], []), "Unknown part")),
    mk(cat, "BOM CSV escapes inch marks and formula cells", () => {
      const csv = bomCsv(proj([board(), comp("o", "oled_sh1106"), comp("l", "led", { color: "=2+2" })], []));
      return csv.includes('""') && csv.includes("'=2+2") ? null : csv;
    }),
  );
  return [...pick(floating, 60), ...pick(protocol, 60)];
}

// ---------------------------------------------------------------------------
// 4. Shorts, conflicts & wire errors (55)
// ---------------------------------------------------------------------------
function shortCases(): MistakeCase[] {
  const cat = "Shorts & conflicts";
  const out = (wires: WireSpec[], comps: Comp[] = []) => proj([board(), ...comps], wires,
    "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
  const cases: MistakeCase[] = [
    mk(cat, "5V wired straight to GND", () => flagged(out([["ard", "5V", "ard", "GND"]]), "SHORT")),
    mk(cat, "3.3V wired straight to GND", () => flagged(out([["ard", "3.3V", "ard", "GND"]]), "SHORT")),
    mk(cat, "5V wired straight to 3.3V", () => flagged(out([["ard", "5V", "ard", "3.3V"]]), "SHORT")),
    mk(cat, "Short through breadboard rails", () =>
      flagged(proj([board(), comp("bb", "breadboard")],
        [["ard", "5V", "bb", "+1"], ["ard", "GND", "bb", "-1"], ["bb", "+5", "bb", "-5"]]), "SHORT")),
    mk(cat, "Short through a forward diode", () =>
      flagged(proj([board(), comp("d", "diode_1n4007")],
        [["ard", "5V", "d", "anode"], ["d", "cathode", "ard", "GND"]]), "SHORT")),
    mk(cat, "5V to GND through a resistor is a load, not a short", () => {
      const p = proj([board(), comp("r", "resistor", { resistance: 220 })],
        [["ard", "5V", "r", "A"], ["r", "B", "ard", "GND"]]);
      return problems(p).some((c) => c.text.includes("SHORT")) ? "Resistor path wrongly called a short" : null;
    }),
    mk(cat, "5V to GND through a capacitor is not a DC short", () => {
      const p = proj([board(), comp("cap", "capacitor")],
        [["ard", "5V", "cap", "A"], ["cap", "B", "ard", "GND"]]);
      return problems(p).some((c) => c.text.includes("SHORT")) ? "Capacitor path wrongly called a short" : null;
    }),
    mk(cat, "Battery + wired straight to −", () =>
      flagged(proj([board(), comp("bat", "battery")], [["bat", "+", "bat", "-"]]), "SHORT")),
    mk(cat, "Solar + wired straight to −", () =>
      flagged(proj([board(), comp("sol", "solar_panel")], [["sol", "+", "sol", "-"]]), "SHORT")),
    mk(cat, "Output pin wired straight to GND", () => flagged(out([["ard", "D9", "ard", "GND"]]), "SHORT")),
    mk(cat, "Output pin wired straight to 5V", () => flagged(out([["ard", "D9", "ard", "5V"]]), "SHORT")),
    mk(cat, "Output pin wired straight to 3.3V", () => flagged(out([["ard", "D9", "ard", "3.3V"]]), "SHORT")),
    mk(cat, "Output pin wired straight to battery +", () =>
      flagged(out([["ard", "D9", "bat", "+"], ["bat", "-", "ard", "GND"]], [comp("bat", "battery")]), "SHORT")),
    mk(cat, "Output pin through resistor to GND is safe", () => {
      const p = out([["ard", "D9", "r", "A"], ["r", "B", "ard", "GND"]], [comp("r", "resistor", { resistance: 220 })]);
      return problems(p).some((c) => c.text.includes("SHORT")) ? "Resistor load wrongly called a short" : null;
    }),
    mk(cat, "Two output pins wired together", () =>
      flagged(proj([board()], [["ard", "D8", "ard", "D9"]],
        "void setup(){pinMode(8,OUTPUT);pinMode(9,OUTPUT);} void loop(){digitalWrite(8,HIGH);digitalWrite(9,LOW);}"), "CONFLICT")),
    mk(cat, "Two outputs tied through a breadboard row", () =>
      flagged(proj([board(), comp("bb", "breadboard")], [["ard", "D8", "bb", "1a"], ["ard", "D9", "bb", "1b"]],
        "void setup(){pinMode(8,OUTPUT);pinMode(9,OUTPUT);} void loop(){digitalWrite(8,HIGH);digitalWrite(9,LOW);}"), "CONFLICT")),
    mk(cat, "Two outputs with a resistor between them is safe", () => {
      const p = proj([board(), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D8", "r", "A"], ["r", "B", "ard", "D9"]],
        "void setup(){pinMode(8,OUTPUT);pinMode(9,OUTPUT);} void loop(){digitalWrite(8,HIGH);digitalWrite(9,LOW);}");
      return problems(p).some((c) => c.text.includes("CONFLICT")) ? "Resistor-separated outputs wrongly called a conflict" : null;
    }),
    mk(cat, "Sensor OUT wired to sensor OUT", () =>
      flagged(proj([board(), comp("s1", "pir_sensor", { value: 900 }), comp("s2", "pir_sensor", { value: 100 })],
        [["ard", "5V", "s1", "VCC"], ["s1", "GND", "ard", "GND"], ["ard", "5V", "s2", "VCC"],
         ["s2", "GND", "ard", "GND"], ["s1", "OUT", "s2", "OUT"]]), "CONFLICT")),
    mk(cat, "Sensor OUT wired to a board output pin", () =>
      flagged(proj([board(), comp("s", "pir_sensor", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D9"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"), "CONFLICT")),
    mk(cat, "Duplicate wire", () => {
      const p = proj([board(), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "ard", "GND"],
         ["ard", "D9", "r", "A"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}");
      return flagged(p, "duplicate");
    }),
    mk(cat, "Wire from a pin to itself", () =>
      flagged(proj([board()], [["ard", "D9", "ard", "D9"]],
        "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}"))),
    mk(cat, "Wire to a pin that does not exist", () =>
      flagged(proj([board()], [["ard", "D99", "ard", "GND"]]), "does not exist")),
    mk(cat, "Wire to a deleted component", () => {
      const p = proj([board()], []);
      p.wires.push({ id: "ghost", from: { comp: "ghost", pin: "VCC" }, to: { comp: "ard", pin: "GND" }, color: "#111111" });
      return flagged(p, "does not exist");
    }),
    mk(cat, "No controller board on the bench", () =>
      flagged(proj([comp("led", "led")], []), "No controller board")),
    mk(cat, "Empty bench cannot simulate", () => flagged(proj([], []), "No controller board")),
    mk(cat, "Board only, code drives an unwired pin", () =>
      flagged(proj([board()], [], BLINK))),
    mk(cat, "LED_BUILTIN blink with no external LED is legitimate", () =>
      clean(proj([board()], [],
        "void setup(){pinMode(LED_BUILTIN,OUTPUT);} void loop(){digitalWrite(LED_BUILTIN,HIGH);delay(100);digitalWrite(LED_BUILTIN,LOW);delay(100);}"))),
  ];
  for (const t of BOARD_TYPES) {
    if (t === "arduino_uno") continue;
    cases.push(mk(cat, `Two boards share one sketch (${COMP_META[t].name})`, () =>
      flagged(proj([board(), comp("b2", t)], []), "boards")));
  }
  for (const t of BOARD_TYPES) {
    if (t === "arduino_uno") continue;
    cases.push(mk(cat, `${COMP_META[t].name}: 5V shorted to GND`, () =>
      flagged(proj([comp("b", t)], [["b", "5V", "b", "GND"]]), "SHORT")));
  }
  cases.push(
    mk(cat, "Short through a breadboard row bank", () =>
      flagged(proj([board(), comp("bb", "breadboard")],
        [["ard", "5V", "bb", "3a"], ["ard", "GND", "bb", "3e"]]), "SHORT")),
    mk(cat, "5V wired to battery − with GND to battery + (reversed + short risk)", () =>
      flagged(proj([board(), comp("bat", "battery")],
        [["ard", "5V", "bat", "-"], ["ard", "GND", "bat", "+"]]), "REVERSED")),
    mk(cat, "Sensor VCC and GND both on 5V", () =>
      flagged(proj([board(), comp("s", "pir_sensor", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["ard", "5V", "s", "GND"], ["s", "OUT", "ard", "D2"]]), "GND")),
    mk(cat, "Sensor VCC and GND both on GND", () =>
      flagged(proj([board(), comp("s", "pir_sensor", { value: 900 })],
        [["ard", "GND", "s", "VCC"], ["ard", "GND", "s", "GND"], ["s", "OUT", "ard", "D2"]]), "VCC")),
  );
  for (const t of ["battery", "lipo_battery_37v", "aa_battery_pack", "nine_volt_battery", "usb_c_power_module", "solar_panel"] as CompType[]) {
    cases.push(mk(cat, `${COMP_META[t].name} output pin short`, () =>
      flagged(out([["ard", "D9", "src", "+"], ["src", "-", "ard", "GND"]], [comp("src", t)]), "SHORT")));
  }
  return pick(cases, 55);
}

// ---------------------------------------------------------------------------
// 5. Serial truth — no fake readings (100 = 55 unpowered + 45 special)
// ---------------------------------------------------------------------------
function serialTruthCases(): MistakeCase[] {
  const cat = "Serial truth (no fake readings)";
  const unpowered: MistakeCase[] = [];
  for (const t of PART_TYPES) {
    const pins = pinDefs(t);
    const kind = COMP_META[t].kind;
    if (kind !== "sensor" && kind !== "module") continue;
    const signal = ["OUT", "DATA", "AO", "DO", "SIG", "OUTPUT", "TX"].find((p) => pins.includes(p));
    if (!signal || !pins.includes("GND")) continue;
    unpowered.push(mk(cat, `${COMP_META[t].name} unpowered reads UNKNOWN/0, not its slider`, () => {
      const p = proj([board(), comp("c", t, { value: 900 })],
        [["c", signal, "ard", "A0"], ["c", "GND", "ard", "GND"]],
        "void setup(){} void loop(){int v=analogRead(A0);}");
      const analog = analogReadValue(p, "A0", new Set());
      const digital = digitalReadValue(p, "A0", new Set(), false);
      return analog === 0 && digital === 0 ? null
        : `Fake reading: analog=${analog} digital=${digital} for an unpowered part`;
    }));
  }
  const ultraProj = (props: Comp["props"], wires: WireSpec[]) =>
    proj([board(), comp("u", "ultrasonic_hcsr04", props)],
      [["ard", "5V", "u", "VCC"], ["u", "GND", "ard", "GND"], ...wires]);
  const special: MistakeCase[] = [
    mk(cat, "Ultrasonic correctly wired reports its distance", () => {
      const p = ultraProj({ distance: 34 }, [["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]]);
      return eq(ultrasonicPulseUs(p, 6), 2000, "pulseIn µs for 34cm");
    }),
    mk(cat, "Ultrasonic ECHO unwired returns 0 = UNKNOWN", () =>
      eq(ultrasonicPulseUs(ultraProj({ distance: 30 }, [["ard", "D7", "u", "TRIG"]]), 6), 0, "pulseIn")),
    mk(cat, "Ultrasonic TRIG unwired returns 0 = UNKNOWN", () =>
      eq(ultrasonicPulseUs(ultraProj({ distance: 30 }, [["u", "ECHO", "ard", "D6"]]), 6), 0, "pulseIn")),
    mk(cat, "Ultrasonic distance below range returns 0", () =>
      eq(ultrasonicPulseUs(ultraProj({ distance: 1 }, [["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]]), 6), 0, "pulseIn")),
    mk(cat, "Ultrasonic distance above range returns 0", () =>
      eq(ultrasonicPulseUs(ultraProj({ distance: 9999 }, [["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]]), 6), 0, "pulseIn")),
    mk(cat, "Ultrasonic NaN distance returns 0, never NaN", () =>
      eq(ultrasonicPulseUs(ultraProj({ distance: Number.NaN }, [["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]]), 6), 0, "pulseIn")),
    mk(cat, "Analog pin wired to 3.3V reads ~675", () =>
      eq(analogReadValue(proj([board()], [["ard", "3.3V", "ard", "A0"]]), "A0", new Set()), 675, "analogRead")),
    mk(cat, "Analog pin wired to 5V reads 1023", () =>
      eq(analogReadValue(proj([board()], [["ard", "5V", "ard", "A0"]]), "A0", new Set()), 1023, "analogRead")),
    mk(cat, "Analog pin wired to GND reads 0", () =>
      eq(analogReadValue(proj([board()], [["ard", "GND", "ard", "A0"]]), "A0", new Set()), 0, "analogRead")),
    mk(cat, "Sensor slider above range is clamped to 1023", () => {
      const p = proj([board(), comp("s", "ldr", { value: 5000 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]);
      return eq(analogReadValue(p, "A0", new Set()), 1023, "analogRead");
    }),
    mk(cat, "Sensor slider below range is clamped to 0", () => {
      const p = proj([board(), comp("s", "ldr", { value: -50 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]);
      return eq(analogReadValue(p, "A0", new Set()), 0, "analogRead");
    }),
    mk(cat, "Sensor NaN slider reads 0, never NaN", () => {
      const p = proj([board(), comp("s", "ldr", { value: Number.NaN })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]);
      return eq(analogReadValue(p, "A0", new Set()), 0, "analogRead");
    }),
    mk(cat, "Powered sensor reads its real slider value", () => {
      const p = proj([board(), comp("s", "ldr", { value: 700 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "A0"]]);
      return eq(analogReadValue(p, "A0", new Set()), 700, "analogRead");
    }),
    mk(cat, "Signal through a reversed diode reads 0", () => {
      const p = proj([board(), comp("d", "diode_1n4007"), comp("s", "pir_sensor", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "d", "cathode"], ["d", "anode", "ard", "D2"]]);
      return eq(digitalReadValue(p, "D2", new Set(), false), 0, "digitalRead");
    }),
    mk(cat, "Servo with SIG but no power does not move", () =>
      eq(servosOnPin(proj([board(), comp("sv", "servo")], [["ard", "D9", "sv", "SIG"]]), 9).length, 0, "servosOnPin")),
    mk(cat, "Servo fully wired moves", () =>
      eq(servosOnPin(proj([board(), comp("sv", "servo")],
        [["ard", "D9", "sv", "SIG"], ["ard", "5V", "sv", "VCC"], ["sv", "GND", "ard", "GND"]]), 9).length, 1, "servosOnPin")),
    mk(cat, "Relay SIG HIGH but VCC missing stays OFF", () => {
      const p = proj([board(), comp("rel", "relay")],
        [["ard", "D8", "rel", "SIG"], ["rel", "GND", "ard", "GND"]]);
      return eq(solveActuators(p, { D8: 255 }, new Set()).get("rel")?.on, false, "relay on");
    }),
    mk(cat, "OLED powered but I2C floating stays OFF", () => {
      const p = proj([board(), comp("o", "oled_ssd1306")],
        [["ard", "5V", "o", "VCC"], ["o", "GND", "ard", "GND"]]);
      return eq(solveActuators(p, {}, new Set()).get("o")?.on, false, "oled on");
    }),
    mk(cat, "Motor with − floating stays OFF", () => {
      const p = proj([board(), comp("m", "dc_motor")], [["ard", "D9", "m", "+"]]);
      return eq(solveActuators(p, { D9: 255 }, new Set()).get("m")?.on, false, "motor on");
    }),
    mk(cat, "Buzzer reversed stays silent", () => {
      const p = proj([board(), comp("bz", "buzzer")],
        [["ard", "GND", "bz", "+"], ["bz", "-", "ard", "D8"]]);
      return eq(solveBuzzers(p, { D8: 255 }, new Set(), new Map()).get("bz")?.on, false, "buzzer on");
    }),
    mk(cat, "Buzzer sink wiring (+ to 5V, − to LOW pin) sounds", () => {
      const p = proj([board(), comp("bz", "buzzer")],
        [["ard", "5V", "bz", "+"], ["bz", "-", "ard", "D8"]]);
      return eq(solveBuzzers(p, { D8: 0 }, new Set(), new Map()).get("bz")?.on, true, "buzzer on");
    }),
    mk(cat, "Passive buzzer on plain DC stays silent", () => {
      const p = proj([board(), comp("bz", "buzzer", { variant: "passive" })],
        [["ard", "D8", "bz", "+"], ["bz", "-", "ard", "GND"]]);
      return eq(solveBuzzers(p, { D8: 255 }, new Set(), new Map()).get("bz")?.on, false, "buzzer on");
    }),
    mk(cat, "Passive buzzer with tone() sounds", () => {
      const p = proj([board(), comp("bz", "buzzer", { variant: "passive" })],
        [["ard", "D8", "bz", "+"], ["bz", "-", "ard", "GND"]]);
      return eq(solveBuzzers(p, { D8: 0 }, new Set(), new Map([[8, 880]])).get("bz")?.on, true, "buzzer on");
    }),
    mk(cat, "LED brightness follows PWM only when fully wired", () => {
      const p = proj([board(), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "ard", "GND"]]);
      const half = solveLeds(p, { D9: 128 }, new Set()).get("led");
      return half && Math.abs(half.brightness - 128 / 255) < 0.01 && half.connected
        ? null : `brightness=${half?.brightness} connected=${half?.connected}`;
    }),
    mk(cat, "LED with floating cathode is dark and not connected", () => {
      const p = proj([board(), comp("bb", "breadboard"), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "D9", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "bb", "-3"]]);
      const st = solveLeds(p, { D9: 255 }, new Set()).get("led");
      return st && st.brightness === 0 && !st.connected ? null : `brightness=${st?.brightness} connected=${st?.connected}`;
    }),
    mk(cat, "Common-anode RGB lights when common pin is on 5V", () => {
      const p = proj([board(), comp("rgb", "rgb_led", { variant: "common anode" })],
        [["rgb", "GND", "ard", "5V"], ["rgb", "R", "ard", "GND"], ["rgb", "G", "ard", "D10"], ["rgb", "B", "ard", "D11"]]);
      const st = solveRgb(p, { D10: 255, D11: 0 }, new Set()).get("rgb");
      return st && st.r === 255 && st.g === 0 && st.b === 255 ? null : JSON.stringify(st);
    }),
    mk(cat, "Common-anode RGB floating channel is dark, not full-on", () => {
      const p = proj([board(), comp("rgb", "rgb_led", { variant: "common anode" })],
        [["rgb", "GND", "ard", "5V"]]);
      const st = solveRgb(p, {}, new Set()).get("rgb");
      return st && st.r === 0 && st.g === 0 && st.b === 0 ? null : JSON.stringify(st);
    }),
    mk(cat, "Button with INPUT_PULLUP reads HIGH released, LOW pressed", () => {
      const p = proj([board(), comp("btn", "pushbutton")],
        [["ard", "D2", "btn", "A"], ["btn", "B", "ard", "GND"]]);
      const released = digitalReadValue(p, "D2", new Set(), true);
      const pressed = digitalReadValue(p, "D2", new Set(["btn"]), true);
      return released === 1 && pressed === 0 ? null : `released=${released} pressed=${pressed}`;
    }),
    mk(cat, "Floating digital input with pullup reads HIGH, without reads LOW", () => {
      const p = proj([board()], []);
      return digitalReadValue(p, "D2", new Set(), true) === 1 &&
        digitalReadValue(p, "D2", new Set(), false) === 0 ? null : "pullup semantics wrong";
    }),
  ];
  special.push(
    mk(cat, "Powered digital sensor HIGH above threshold, LOW below", () => {
      const hi = proj([board(), comp("s", "pir_sensor", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]);
      const lo = proj([board(), comp("s", "pir_sensor", { value: 100 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]);
      return digitalReadValue(hi, "D2", new Set(), false) === 1 &&
        digitalReadValue(lo, "D2", new Set(), false) === 0 ? null : "threshold semantics wrong";
    }),
    mk(cat, "Hall sensor OUT is active-LOW", () => {
      const p = proj([board(), comp("s", "hall_sensor", { value: 900 })],
        [["ard", "5V", "s", "VCC"], ["s", "GND", "ard", "GND"], ["s", "OUT", "ard", "D2"]]);
      return eq(digitalReadValue(p, "D2", new Set(), false), 0, "digitalRead");
    }),
    mk(cat, "Potentiometer unpowered reads 0, powered reads wiper", () => {
      const un = proj([board(), comp("pot", "potentiometer", { value: 700 })], [["pot", "OUT", "ard", "A0"]]);
      const ok = proj([board(), comp("pot", "potentiometer", { value: 700 })],
        [["ard", "5V", "pot", "VCC"], ["pot", "GND", "ard", "GND"], ["pot", "OUT", "ard", "A0"]]);
      return analogReadValue(un, "A0", new Set()) === 0 && analogReadValue(ok, "A0", new Set()) === 700
        ? null : "potentiometer truth wrong";
    }),
    mk(cat, "Joystick X/Y read their own axes", () => {
      const p = proj([board(), comp("joy", "joystick", { value: 800, value2: 200 })],
        [["ard", "5V", "joy", "VCC"], ["joy", "GND", "ard", "GND"], ["joy", "X", "ard", "A0"],
         ["joy", "Y", "ard", "A1"], ["joy", "SW", "ard", "D2"]]);
      return analogReadValue(p, "A0", new Set()) === 800 && analogReadValue(p, "A1", new Set()) === 200
        ? null : "joystick axes wrong";
    }),
    mk(cat, "Fan powered and driven spins; unpowered fan does not", () => {
      const ok = proj([board(), comp("f", "fan")], [["ard", "D9", "f", "+"], ["f", "-", "ard", "GND"]]);
      const un = proj([board(), comp("f", "fan")], [["ard", "D9", "f", "+"]]);
      return solveActuators(ok, { D9: 255 }, new Set()).get("f")?.on === true &&
        solveActuators(un, { D9: 255 }, new Set()).get("f")?.on === false ? null : "fan truth wrong";
    }),
    mk(cat, "Display powered with I2C wired is on", () => {
      const p = proj([board(), comp("o", "oled_ssd1306")],
        [["ard", "5V", "o", "VCC"], ["o", "GND", "ard", "GND"], ["ard", "A4", "o", "SDA"], ["ard", "A5", "o", "SCL"]]);
      return eq(solveActuators(p, {}, new Set()).get("o")?.on, true, "oled on");
    }),
    mk(cat, "Ultrasonic at minimum range 2cm still reports", () => {
      const p = ultraProj({ distance: 2 }, [["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]]);
      return ultrasonicPulseUs(p, 6) > 0 ? null : "2cm should report";
    }),
    mk(cat, "Ultrasonic at maximum range 400cm still reports", () => {
      const p = ultraProj({ distance: 400 }, [["ard", "D7", "u", "TRIG"], ["u", "ECHO", "ard", "D6"]]);
      return ultrasonicPulseUs(p, 6) > 0 ? null : "400cm should report";
    }),
    mk(cat, "LED sink wiring brightness follows the sink pin", () => {
      const p = proj([board(), comp("led", "led"), comp("r", "resistor", { resistance: 220 })],
        [["ard", "5V", "r", "A"], ["r", "B", "led", "anode"], ["led", "cathode", "ard", "D8"]]);
      const on = solveLeds(p, { D8: 0 }, new Set()).get("led");
      const off = solveLeds(p, { D8: 255 }, new Set()).get("led");
      return on?.brightness === 1 && off?.brightness === 0 ? null : `on=${on?.brightness} off=${off?.brightness}`;
    }),
    mk(cat, "Traffic light channels follow their pins only when grounded", () => {
      const p = proj([board(), comp("tl", "traffic_light_module")],
        [["ard", "D8", "tl", "R"], ["ard", "D9", "tl", "Y"], ["ard", "D10", "tl", "G"], ["tl", "GND", "ard", "GND"]]);
      return eq(solveActuators(p, { D8: 255 }, new Set()).get("tl")?.on, true, "traffic on");
    }),
    mk(cat, "Stepper driver with STEP floating is flagged", () =>
      flagged(proj([board(), comp("drv", "motor_driver_a4988")],
        [["ard", "5V", "drv", "VCC"], ["drv", "GND", "ard", "GND"], ["ard", "D8", "drv", "DIR"], ["ard", "D9", "drv", "EN"]]), "STEP")),
    mk(cat, "Keypad with a floating row is flagged", () =>
      flagged(proj([board(), comp("kp", "keypad_4x4")],
        [["ard", "D2", "kp", "R1"], ["ard", "D3", "kp", "R2"], ["ard", "D4", "kp", "R3"],
         ["ard", "D5", "kp", "C1"], ["ard", "D6", "kp", "C2"], ["ard", "D7", "kp", "C3"], ["ard", "D8", "kp", "C4"]]), "R4")),
    mk(cat, "Logic gate with floating input is flagged", () =>
      flagged(proj([board(), comp("ic", "ic_74hc08_and")],
        [["ard", "5V", "ic", "VCC"], ["ic", "GND", "ard", "GND"], ["ard", "D8", "ic", "A1"], ["ic", "Y1", "ard", "D9"]]), "B1")),
  );
  for (const [label, variant, expected] of [["3V battery", "3V", 614], ["5V battery", "5V", 1023], ["9V battery", "9V", 1023]] as const) {
    special.push(mk(cat, `${label} on A0 reads ${expected}`, () => {
      const p = proj([board(), comp("bat", "battery", { variant })],
        [["bat", "+", "ard", "A0"], ["bat", "-", "ard", "GND"]]);
      return eq(analogReadValue(p, "A0", new Set()), expected, "analogRead");
    }));
  }
  return [...pick(unpowered, 55), ...pick(special, 58)];
}

// ---------------------------------------------------------------------------
// 6. Code mistakes (85)
// ---------------------------------------------------------------------------
function codeCases(): MistakeCase[] {
  const cat = "Code mistakes";
  const bad: Array<[string, string, string]> = [
    ["Missing loop()", "void setup() {}", "loop()"],
    ["Missing setup()", "void loop() {}", "setup()"],
    ["Empty sketch", "", "setup()"],
    ["Missing semicolon", "void setup(){pinMode(9,OUTPUT)} void loop(){}", "semicolon"],
    ["Missing closing brace", "void setup(){pinMode(9,OUTPUT); void loop(){}", ""],
    ["Undeclared variable", "void setup(){} void loop(){int x=y+1;}", "not declared"],
    ["Undeclared function", "void setup(){} void loop(){foo();}", "not declared"],
    ["Typo in digitalWrite", "void setup(){} void loop(){digitalWriet(9,HIGH);}", "not declared"],
    ["break outside loop", "void setup(){} void loop(){break;}", "break"],
    ["continue outside loop", "void setup(){} void loop(){continue;}", "continue"],
    ["Duplicate declaration", "void setup(){int x=1; int x=2;} void loop(){}", "twice"],
    ["Return value from void loop", "void setup(){} void loop(){return 5;}", "return"],
    ["Infinite while(true) with no delay/break", "void setup(){} void loop(){while(true){}}", "Infinite"],
    ["Infinite for(;;) printing forever", "void setup(){Serial.begin(9600);} void loop(){for(;;){Serial.println(1);}}", "Infinite"],
    ["Pin 99 does not exist", "void setup(){} void loop(){digitalWrite(99,HIGH);}", "does not exist"],
    ["Negative pin", "void setup(){} void loop(){digitalWrite(-1,HIGH);}", "does not exist"],
    ["analogWrite above 255", "void setup(){} void loop(){analogWrite(9,9999);}", "0-255"],
    ["analogWrite below 0", "void setup(){} void loop(){analogWrite(9,-10);}", "0-255"],
    ["Negative delay", "void setup(){} void loop(){delay(-5);}", "negative delay"],
    ["tone with 0 Hz", "void setup(){} void loop(){tone(8,0);}", "tone"],
    ["Assignment with no value", "void setup(){} void loop(){int x = ;}", ""],
    ["Global missing semicolon", "int x=5 void setup(){} void loop(){}", "semicolon"],
    ["Unclosed string", 'void setup(){Serial.begin(9600); Serial.println("hi);} void loop(){}', ""],
    ["setup with a parameter", "void setup(int x){} void loop(){}", ""],
  ];
  const cases: MistakeCase[] = bad.map(([name, code, needle]) => mk(cat, name, () => {
    const err = checkSketch(code);
    if (!err) return "checkSketch accepted broken code";
    if (needle && !err.toLowerCase().includes(needle.toLowerCase())) return `Error did not mention "${needle}": ${err}`;
    return null;
  }));
  const good: Array<[string, string]> = [
    ["Blink compiles", BLINK],
    ["Servo sweep compiles", "#include <Servo.h>\nServo s;\nvoid setup(){s.attach(9);} void loop(){s.write(90);delay(100);}"],
    ["while(true) with delay and break compiles",
      "void setup(){pinMode(2,INPUT_PULLUP);} void loop(){while(true){if(digitalRead(2)==LOW)break;delay(10);}}"],
    ["switch/case compiles",
      "void setup(){Serial.begin(9600);} void loop(){int x=2;switch(x){case 1:Serial.println(1);break;default:Serial.println(0);break;}delay(100);}"],
    ["Array loop compiles",
      "void setup(){Serial.begin(9600);} void loop(){int a[3]={1,2,3};for(int i=0;i<3;i++)Serial.println(a[i]);delay(100);}"],
    ["Helper function compiles",
      "int add(int a,int b){return a+b;} void setup(){Serial.begin(9600);Serial.println(add(2,3));} void loop(){delay(100);}"],
    ["Float maths compiles",
      "void setup(){Serial.begin(9600);} void loop(){float v=analogRead(A0)*5.0/1023.0;Serial.println(v);delay(100);}"],
    ["Shadowing in inner block compiles",
      "void setup(){int x=1;{int x=2;}} void loop(){delay(10);}"],
    ["break inside switch compiles",
      "void setup(){} void loop(){int x=1;switch(x){case 1:break;default:break;}delay(10);}"],
  ];
  for (const [name, code] of good) {
    cases.push(mk(cat, name, () => {
      const err = checkSketch(code);
      return err ? `Valid code rejected: ${err}` : null;
    }));
  }
  // Firmware-pin detection mistakes (false alarms / missed pins)
  const pinCases: Array<[string, () => CaseResult]> = [
    ["analogRead(0) means A0, not D0", () => {
      const pins = firmwarePins("void setup(){} void loop(){int v=analogRead(0);}");
      return pins.has("A0") && !pins.has("D0") ? null : `pins=${[...pins].join(",")}`;
    }],
    ["Pin mentioned in a comment is not a wiring requirement", () =>
      eq(firmwarePins("void setup(){} void loop(){ /* digitalWrite(9,HIGH); */ }").size, 0, "firmwarePins")],
    ["Pin mentioned in a Serial string is not a requirement", () =>
      eq(firmwarePins('void setup(){Serial.begin(9600);} void loop(){Serial.println("digitalWrite(9,HIGH)");}').size, 0, "firmwarePins")],
    ["Pin in a line comment is ignored", () => {
      const pins = firmwarePins("void setup(){} void loop(){digitalWrite(9,HIGH);} // pinMode(2,INPUT)");
      return pins.has("D9") && !pins.has("D2") ? null : `pins=${[...pins].join(",")}`;
    }],
    ["Servo attach(constant) resolves the pin", () =>
      eq([...writePins("const int SERVO_PIN=9; Servo a; void setup(){a.attach(SERVO_PIN);} void loop(){}")].join(","), "D9", "writePins")],
    ["Servo attach(A0) resolves", () =>
      eq([...writePins("Servo a; void setup(){a.attach(A0);} void loop(){}")].join(","), "A0", "writePins")],
    ["#define pin resolves", () =>
      eq([...firmwarePins("#define LED 9\nvoid setup(){pinMode(LED,OUTPUT);} void loop(){digitalWrite(LED,HIGH);}")].join(","), "D9", "firmwarePins")],
    ["const int pin = A0 resolves", () =>
      eq([...readPins("const int SENSOR=A0; void setup(){} void loop(){int v=analogRead(SENSOR);}")].join(","), "A0", "readPins")],
    ["LED_BUILTIN is D13", () =>
      eq([...writePins("void setup(){} void loop(){digitalWrite(LED_BUILTIN,HIGH);}")].join(","), "D13", "writePins")],
    ["Pin array resolves every element", () => {
      const pins = firmwarePins("int leds[]={8,9,10}; void setup(){for(int i=0;i<3;i++)pinMode(leds[i],OUTPUT);} void loop(){digitalWrite(leds[0],HIGH);}");
      return pins.has("D8") && pins.has("D9") && pins.has("D10") ? null : `pins=${[...pins].join(",")}`;
    }],
    ["readPins vs writePins are separated", () => {
      const code = "void setup(){pinMode(2,INPUT);pinMode(9,OUTPUT);} void loop(){digitalWrite(9,digitalRead(2));}";
      return readPins(code).has("D2") && writePins(code).has("D9") && !writePins(code).has("D2")
        ? null : `read=${[...readPins(code)]} write=${[...writePins(code)]}`;
    }],
  ];
  for (const [name, run] of pinCases) cases.push(mk(cat, name, run));
  // Runtime mistakes must be named, not silent
  const runtimeBad: Array<[string, string, string]> = [
    ["Integer division by zero is named", "void setup(){Serial.begin(9600);} void loop(){int x=1/0;Serial.println(x);delay(100);}", "Division by zero"],
    ["Modulo by zero is named", "void setup(){Serial.begin(9600);} void loop(){Serial.println(10%0);delay(100);}", "Modulo by zero"],
    ["Array write out of bounds is named", "void setup(){} void loop(){int a[3];a[5]=7;delay(100);}", "out of bounds"],
    ["Array read out of bounds is named", "void setup(){Serial.begin(9600);} void loop(){int a[3];Serial.println(a[-1]);delay(100);}", "out of bounds"],
    ["2-D array out of bounds is named", "void setup(){} void loop(){int a[2][2];a[0][5]=1;delay(100);}", "out of bounds"],
  ];
  for (const [name, code, needle] of runtimeBad) {
    cases.push(mk(cat, name, async () => {
      let running = true;
      const hooks = stubHooks(() => running, () => { running = false; });
      try {
        await runSketch(code, hooks);
        return "Runtime mistake was silently accepted";
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return msg.includes(needle) ? null : `Error did not mention "${needle}": ${msg}`;
      }
    }));
  }
  const moreBad: Array<[string, string, string]> = [
    ["pinMode with invalid mode number", "void setup(){pinMode(9,7);} void loop(){}", "pinMode"],
    ["Serial.begin with 0 baud", "void setup(){Serial.begin(0);} void loop(){}", "baud"],
    ["loop with a parameter", "void setup(){} void loop(int x){}", "no parameters"],
    ["Missing parenthesis", "void setup(){pinMode(9,OUTPUT;} void loop(){}", ""],
    ["else without if", "void setup(){} void loop(){else {delay(1);}}", ""],
  ];
  for (const [name, code, needle] of moreBad) {
    cases.push(mk(cat, name, () => {
      const err = checkSketch(code);
      if (!err) return "checkSketch accepted broken code";
      return needle && !err.toLowerCase().includes(needle.toLowerCase())
        ? `Error did not mention "${needle}": ${err}` : null;
    }));
  }
  const moreGood: Array<[string, string]> = [
    ["millis timing pattern compiles",
      "unsigned long last=0; void setup(){pinMode(9,OUTPUT);} void loop(){if(millis()-last>500){last=millis();digitalWrite(9,HIGH);}}"],
    ["map and constrain compile",
      "void setup(){Serial.begin(9600);} void loop(){int v=constrain(map(analogRead(A0),0,1023,0,255),0,255);analogWrite(9,v);delay(50);}"],
    ["String building compiles",
      'void setup(){Serial.begin(9600);} void loop(){String s="value=";s+=analogRead(A0);Serial.println(s);delay(100);}'],
    ["Nested loops compile",
      "void setup(){Serial.begin(9600);} void loop(){for(int i=0;i<3;i++){for(int j=0;j<3;j++){Serial.println(i*3+j);}}delay(100);}"],
    ["Ternary compiles",
      'void setup(){Serial.begin(9600);} void loop(){Serial.println(analogRead(A0)>512?"bright":"dark");delay(100);}'],
    ["do-while compiles",
      "void setup(){Serial.begin(9600);} void loop(){int i=0;do{Serial.println(i);i++;}while(i<3);delay(100);}"],
    ["Struct compiles",
      "struct Point{int x;int y;}; void setup(){Serial.begin(9600);Point p;p.x=3;Serial.println(p.x);} void loop(){delay(100);}"],
  ];
  for (const [name, code] of moreGood) {
    cases.push(mk(cat, name, () => {
      const err = checkSketch(code);
      return err ? `Valid code rejected: ${err}` : null;
    }));
  }
  // Generated broken-code variants: undeclared names / bad pins / bad PWM
  for (let i = 0; i < 12; i++) {
    cases.push(mk(cat, `Undeclared variable variant ${i + 1}`, () =>
      checkSketch(`void setup(){} void loop(){int v${i}=missing${i}+1;}`) ? null : "accepted"));
    cases.push(mk(cat, `Impossible pin variant ${i + 1}`, () =>
      checkSketch(`void setup(){} void loop(){digitalWrite(${40 + i},HIGH);}`) ? null : "accepted"));
  }
  const resolveBad: Array<[string, string, string]> = [
    ["analogWrite on a non-PWM pin", "void setup(){pinMode(4,OUTPUT);} void loop(){analogWrite(4,128);}", "PWM"],
    ["analogRead of a non-analog channel", "void setup(){} void loop(){int v=analogRead(8);}", "analog"],
    ["digitalWrite with a level value", "void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,7);}", "HIGH"],
    ["tone above hearing", "void setup(){} void loop(){tone(8,99999);}", "hearing"],
    ["Servo angle over 180", "#include <Servo.h>\nServo s; void setup(){s.attach(9);} void loop(){s.write(270);}", "0–180"],
    ["digitalWrite without pinMode OUTPUT", "void setup(){} void loop(){digitalWrite(9,HIGH);}", "pinMode(9, OUTPUT)"],
    ["digitalWrite on an INPUT pin", "void setup(){pinMode(9,INPUT);} void loop(){digitalWrite(9,HIGH);}", "pinMode(9, OUTPUT)"],
  ];
  for (const [name, code, needle] of resolveBad) {
    cases.push(mk(cat, name, () => {
      const err = checkSketch(code);
      if (!err) return "checkSketch accepted broken code";
      return err.toLowerCase().includes(needle.toLowerCase())
        ? null : `Error did not mention "${needle}": ${err}`;
    }));
  }
  cases.push(mk(cat, "Unbounded recursion errors readably, never hangs", async () => {
    let running = true;
    const hooks = stubHooks(() => running, () => { running = false; });
    try {
      await runSketch("int f(int n){return f(n+1);} void setup(){Serial.begin(9600);Serial.println(f(0));} void loop(){delay(100);}", hooks);
      return "Recursion was silently accepted";
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return msg.includes("base case") ? null : `Error did not explain recursion: ${msg}`;
    }
  }));
  cases.push(mk(cat, "Bounded recursion still works", async () => {
    let running = true;
    const hooks = stubHooks(() => running, () => { running = false; });
    try {
      await runSketch("int fact(int n){return n<=1?1:n*fact(n-1);} void setup(){Serial.begin(9600);Serial.println(fact(5));} void loop(){delay(100);}", hooks);
      return null;
    } catch (e) {
      return `Bounded recursion rejected: ${e instanceof Error ? e.message : String(e)}`;
    }
  }));
  return pick(cases, 85);
}

function stubHooks(isRunning: () => boolean, stop: () => void): SimHooks {
  let virtualMs = 0;
  return {
    pinMode: () => {}, digitalWrite: () => {}, analogWrite: () => {},
    digitalRead: () => 0, analogRead: () => 0, pulseIn: () => 0,
    serial: () => {}, serialAvailable: () => 0, serialRead: () => -1,
    oled: () => {}, oledClear: () => {},
    delay: async (ms) => { virtualMs += ms; if (virtualMs > 5000) stop(); },
    isRunning, nowMs: () => virtualMs,
  };
}

// ---------------------------------------------------------------------------
// 7. Lessons, projects & examples run clean (108 = 71 + 30 + 7)
// ---------------------------------------------------------------------------
async function runProjectTruthfully(project: Project): Promise<CaseResult> {
  const list = problems(project).filter((c) => c.severity !== "advice");
  if (list.length) return `Checks not clean: ${list.map((c) => c.text).join(" | ")}`;
  const err = checkSketch(project.code);
  if (err) return `Compile error: ${err}`;
  let virtualMs = 0;
  let serialLines = 0;
  let activity = 0;
  const pinValues: Record<string, number> = {};
  const pinModes = new Map<number, number>();
  const deadline = Date.now() + 400;
  const hooks: SimHooks = {
    pinMode: (pin, mode) => { pinModes.set(pin, mode); },
    digitalWrite: (pin, value) => { pinValues[`D${pin}`] = value ? 255 : 0; activity++; },
    analogWrite: (pin, value) => { pinValues[`D${pin}`] = value; activity++; },
    digitalRead: (pin) => digitalReadValue(project, pin >= 14 ? `A${pin - 14}` : `D${pin}`, new Set(), pinModes.get(pin) === 2),
    analogRead: (pin) => analogReadValue(project, pin >= 14 ? `A${pin - 14}` : `A${pin}`, new Set()),
    pulseIn: (pin) => ultrasonicPulseUs(project, pin),
    serial: (_text, newline) => { if (newline) serialLines++; },
    serialAvailable: () => 0, serialRead: () => -1,
    oled: () => { activity++; }, oledClear: () => {},
    tone: () => { activity++; }, noTone: () => {},
    servoWrite: () => { activity++; },
    keypadKey: () => 0,
    delay: async (ms) => { virtualMs += ms; },
    isRunning: () => virtualMs < 6000 && serialLines < 300 && Date.now() < deadline,
    nowMs: () => virtualMs,
  };
  try {
    await runSketch(project.code, hooks);
  } catch (e) {
    return `Runtime error: ${e instanceof Error ? e.message : String(e)}`;
  }
  return serialLines > 0 || activity > 0
    ? null
    : "Ran with no Serial output and no output activity — dead lesson/project";
}

function lessonCases(): MistakeCase[] {
  const cat = "Lessons, projects & examples run";
  const cases: MistakeCase[] = [];
  for (const lesson of LESSONS71) {
    cases.push(mk(cat, `Lesson #${lesson.meta.no} ${lesson.meta.title} checks clean, compiles, runs`,
      () => runProjectTruthfully(lesson.build())));
  }
  for (const p of PROJECTS30) {
    cases.push(mk(cat, `Project "${p.title}" (${p.band}) checks clean, compiles, runs`,
      () => runProjectTruthfully(p.build())));
  }
  for (const ex of EXAMPLES) {
    cases.push(mk(cat, `Example "${ex.name}" checks clean, compiles, runs`,
      () => runProjectTruthfully(ex.build())));
  }
  return cases;
}

// ---------------------------------------------------------------------------
// 8. Mutations of real circuits (90 = 40 removals + 20 swaps + 20 deletions
//    + 10 code-pin changes)
// ---------------------------------------------------------------------------
function mutationCases(): MistakeCase[] {
  const cat = "Mutations of real circuits";
  const items = [
    ...LESSONS71.map((l) => ({ name: `Lesson #${l.meta.no}`, build: l.build })),
    ...PROJECTS30.map((p) => ({ name: `Project "${p.title}"`, build: p.build })),
    ...EXAMPLES.map((e) => ({ name: `Example "${e.name}"`, build: e.build })),
  ];
  const removals: MistakeCase[] = [];
  const swaps: MistakeCase[] = [];
  const deletions: MistakeCase[] = [];
  const codePins: MistakeCase[] = [];
  for (const item of items) {
    const base = item.build();
    const byId = new Map(base.components.map((c) => [c.id, c]));
    base.wires.forEach((w, i) => {
      removals.push(mk(cat, `${item.name}: remove wire ${byId.get(w.from.comp)?.type}.${w.from.pin} → ${byId.get(w.to.comp)?.type}.${w.to.pin}`, () => {
        const mutated = { ...base, wires: base.wires.filter((_, j) => j !== i) };
        if (problems(mutated).length) return null;
        // The only honest unflagged removal is an unused breadboard
        // rail feed: the circuit genuinely still works without it.
        const railFeed = (w.from.pin === "5V" || w.from.pin === "GND") &&
          byId.get(w.to.comp)?.type === "breadboard";
        return railFeed ? null : "Wire removal was NOT flagged and is not a redundant rail feed";
      }));
    });
    for (const c of base.components) {
      const pins = pinDefs(c.type);
      if (pins.includes("VCC") && pins.includes("GND")) {
        const vi = base.wires.findIndex((w) => (w.from.comp === c.id && w.from.pin === "VCC") || (w.to.comp === c.id && w.to.pin === "VCC"));
        const gi = base.wires.findIndex((w) => (w.from.comp === c.id && w.from.pin === "GND") || (w.to.comp === c.id && w.to.pin === "GND"));
        if (vi >= 0 && gi >= 0) {
          swaps.push(mk(cat, `${item.name}: swap VCC/GND on ${COMP_META[c.type].name}`, () => {
            const wires = base.wires.map((w) => ({ ...w, from: { ...w.from }, to: { ...w.to } }));
            const vWire = wires[vi]; const gWire = wires[gi];
            if (!vWire || !gWire) return "wire index vanished";
            const vEnd = vWire.from.comp === c.id ? "to" : "from";
            const gEnd = gWire.from.comp === c.id ? "to" : "from";
            const tmp = { ...vWire[vEnd] };
            vWire[vEnd] = { ...gWire[gEnd] };
            gWire[gEnd] = tmp;
            return flagged({ ...base, wires });
          }));
        }
      }
      if (!BOARD_TYPES.has(c.type)) {
        deletions.push(mk(cat, `${item.name}: delete ${COMP_META[c.type].name} (dangling wires)`, () => {
          const mutated = { ...base, components: base.components.filter((x) => x.id !== c.id) };
          // Solvers must not crash and Checks must flag the damage.
          solveLeds(mutated, { D9: 255 }, new Set());
          solveActuators(mutated, { D9: 255 }, new Set());
          solveBuzzers(mutated, {}, new Set(), new Map());
          solveRgb(mutated, {}, new Set());
          analogReadValue(mutated, "A0", new Set());
          digitalReadValue(mutated, "D2", new Set(), false);
          ultrasonicPulseUs(mutated, 6);
          return flagged(mutated);
        }));
      }
    }
    const m = /\b(digitalWrite|digitalRead|analogWrite|analogRead|pulseIn|tone)\s*\(\s*(\d+)/.exec(base.code);
    if (m) {
      const orig = Number(m[2]);
      const changed = (orig + 5) % 14;
      const changedPin = m[1] === "analogRead" && changed < 14 ? `A${changed}` : `D${changed}`;
      const wired = new Set<string>();
      const ard = base.components.find((c) => BOARD_TYPES.has(c.type));
      for (const w of base.wires) {
        if (ard && w.from.comp === ard.id) wired.add(w.from.pin);
        if (ard && w.to.comp === ard.id) wired.add(w.to.pin);
      }
      if (!wired.has(changedPin)) {
        codePins.push(mk(cat, `${item.name}: code pin ${m[1]}(${orig}) changed to ${changed}`, () => {
          const code = base.code.replace(m[0], `${m[1]}(${changed}`);
          return flagged({ ...base, code });
        }));
      }
    }
  }
  return [...pick(removals, 40), ...pick(swaps, 20), ...pick(deletions, 20), ...pick(codePins, 10)];
}

// ---------------------------------------------------------------------------
// 9. Quick-connect safety (55)
// ---------------------------------------------------------------------------
function quickConnectCases(): MistakeCase[] {
  const cat = "Quick-connect safety";
  const cases = PART_TYPES.map((t) => mk(cat, `Quick-connect every pin of ${COMP_META[t].name} creates no danger`, () => {
    const p = proj([board(), comp("c", t)], []);
    let applied = 0;
    for (let iter = 0; iter < 30; iter++) {
      const s = quickConnectSuggestions(p, "c")[0];
      if (!s) break;
      const target = p.components.find((c) => c.id === s.toComp);
      if (!target || !pinDefs(target.type).includes(s.toPin)) {
        return `Suggestion targets a non-existent pin: ${s.toComp}.${s.toPin}`;
      }
      if (s.viaResistor) {
        const rid = `qc-r${iter}`;
        p.components.push(comp(rid, "resistor", { resistance: 220 }));
        p.wires.push({ id: `qc${iter}a`, from: { comp: "c", pin: s.fromPin }, to: { comp: rid, pin: "A" }, color: "#111111" });
        p.wires.push({ id: `qc${iter}b`, from: { comp: rid, pin: "B" }, to: { comp: s.toComp, pin: s.toPin }, color: "#111111" });
      } else {
        p.wires.push({ id: `qc${iter}`, from: { comp: "c", pin: s.fromPin }, to: { comp: s.toComp, pin: s.toPin }, color: "#111111" });
      }
      applied++;
    }
    if (applied === 0) {
      return quickConnectNote(p, "c") ? null : "No quick-connect suggestion and no explanation";
    }
    const errors = problems(p).filter((c) => c.severity === "error");
    return errors.length ? `Quick-connect created danger: ${errors.map((c) => c.text).join(" | ")}` : null;
  }));
  return pick(cases, 55);
}

// ---------------------------------------------------------------------------
// 10. Variants, values & robustness (44)
// ---------------------------------------------------------------------------
function variantCases(): MistakeCase[] {
  const cat = "Variants, values & robustness";
  const cases: MistakeCase[] = [
    mk(cat, "12V relay coil does not pull in on 5V", () => {
      const p = proj([board(), comp("rel", "relay", { variant: "12V coil" })],
        [["ard", "5V", "rel", "VCC"], ["rel", "GND", "ard", "GND"], ["ard", "D8", "rel", "SIG"],
         ["ard", "5V", "rel", "COM"], ["rel", "NO", "ard", "A0"]]);
      return eq(solveActuators(p, { D8: 255 }, new Set()).get("rel")?.on, false, "relay on");
    }),
    mk(cat, "5V relay coil pulls in on 5V", () => {
      const p = proj([board(), comp("rel", "relay", { variant: "5V coil" })],
        [["ard", "5V", "rel", "VCC"], ["rel", "GND", "ard", "GND"], ["ard", "D8", "rel", "SIG"],
         ["ard", "5V", "rel", "COM"], ["rel", "NO", "ard", "A0"]]);
      return eq(solveActuators(p, { D8: 255 }, new Set()).get("rel")?.on, true, "relay on");
    }),
    mk(cat, "Catalogue has exactly 207 part types (204 + Pi 4 + Pi 5)", () => eq(ALL_TYPES.length, 207, "part types")),
    mk(cat, "Mistake catalogue has one entry per part (207 unique)", () => {
      const list = mistakeCatalogue();
      return list.length === 207 && new Set(list.map((m) => m.type)).size === 207
        ? null : `entries=${list.length} unique=${new Set(list.map((m) => m.type)).size}`;
    }),
    mk(cat, "Every part is grouped and has 360° artwork shape", () =>
      UNGROUPED.length === 0 && UNSHAPED.length === 0 ? null
        : `ungrouped=${UNGROUPED.join(",")} unshaped=${UNSHAPED.join(",")}`),
    mk(cat, "Every part has required-pin metadata", () => {
      const missing = ALL_TYPES.filter((t) => requiredPins(t).length === 0);
      return missing.length ? `missing: ${missing.join(",")}` : null;
    }),
    mk(cat, "Every pin of every part has finite bench coordinates", () => {
      for (const t of ALL_TYPES) {
        for (const pin of pinDefs(t)) {
          const [x, z] = pinLocal(t, pin);
          if (!Number.isFinite(x) || !Number.isFinite(z)) return `${t}.${pin} -> ${x},${z}`;
        }
      }
      return null;
    }),
    mk(cat, "Pin names are unique within every part", () => {
      for (const t of ALL_TYPES) {
        const pins = pinDefs(t);
        if (new Set(pins).size !== pins.length) return `${t} has duplicate pins`;
      }
      return null;
    }),
    mk(cat, "71 lessons, 30 projects, 7 examples present", () =>
      LESSONS71.length === 71 && PROJECTS30.length === 30 && EXAMPLES.length === 7
        ? null : `lessons=${LESSONS71.length} projects=${PROJECTS30.length} examples=${EXAMPLES.length}`),
    mk(cat, "BOM of an empty bench is empty with a header-only CSV", () => {
      const empty = proj([], []);
      return billOfMaterials(empty).length === 0 && bomCsv(empty).startsWith("Item,Specification,Quantity")
        ? null : "BOM empty-state wrong";
    }),
  ];
  // Catalogue build-clean cases (Examples + Classic): every shipped
  // build must be wired clean and its sketch must compile.
  for (const item of [
    ...EXAMPLES.map((e) => ({ title: `Example ${e.name}`, build: e.build })),
    ...PROJECTS30.slice(0, 12).map((p) => ({ title: `Classic ${p.title}`, build: p.build })),
  ]) {
    cases.push(mk(cat, `Catalogue build "${item.title}" is clean and compiles`, () => {
      const built = item.build();
      const list = problems(built).filter((c) => c.severity !== "advice");
      const err = checkSketch(built.code);
      if (list.length) return `Catalogue circuit not clean: ${list.map((c) => c.text).join(" | ")}`;
      return err ? `Catalogue sketch does not compile: ${err}` : null;
    }));
  }
  // Variant/value behaviour across representative parts
  const valueCases: Array<[string, () => CaseResult]> = [
    ["Solar panel at zero light drives nothing", () => {
      const p = proj([board(), comp("sol", "solar_panel", { value: 0 }), comp("m", "dc_motor")],
        [["sol", "+", "m", "+"], ["m", "-", "sol", "-"]]);
      return eq(solveActuators(p, {}, new Set()).get("m")?.on, false, "motor on");
    }],
    ["Solar panel in bright light drives a motor", () => {
      const p = proj([board(), comp("sol", "solar_panel", { value: 1023 }), comp("m", "dc_motor")],
        [["sol", "+", "m", "+"], ["m", "-", "sol", "-"]]);
      return eq(solveActuators(p, {}, new Set()).get("m")?.on, true, "motor on");
    }],
    ["Active buzzer beeps on plain DC", () => {
      const p = proj([board(), comp("bz", "buzzer", { variant: "active" })],
        [["ard", "D8", "bz", "+"], ["bz", "-", "ard", "GND"]]);
      return eq(solveBuzzers(p, { D8: 255 }, new Set(), new Map()).get("bz")?.on, true, "buzzer on");
    }],
    ["Common-cathode RGB follows PWM channels", () => {
      const p = proj([board(), comp("rgb", "rgb_led")],
        [["ard", "D9", "rgb", "R"], ["ard", "D10", "rgb", "G"], ["ard", "D11", "rgb", "B"], ["rgb", "GND", "ard", "GND"]]);
      const st = solveRgb(p, { D9: 255, D10: 0, D11: 128 }, new Set()).get("rgb");
      return st && st.r === 255 && st.g === 0 && st.b === 128 ? null : JSON.stringify(st);
    }],
    ["Common-cathode RGB with GND missing is dark", () => {
      const p = proj([board(), comp("rgb", "rgb_led")],
        [["ard", "D9", "rgb", "R"], ["ard", "D10", "rgb", "G"], ["ard", "D11", "rgb", "B"]]);
      const st = solveRgb(p, { D9: 255, D10: 255, D11: 255 }, new Set()).get("rgb");
      return st && st.r === 0 && st.g === 0 && st.b === 0 ? null : JSON.stringify(st);
    }],
  ];
  for (const [name, run] of valueCases) cases.push(mk(cat, name, run));
  // Slider extremes for representative sensors: powered reads clamp, never NaN
  for (const t of ["ldr", "soil_moisture", "pir_sensor", "temp_humidity", "rain_sensor",
    "sound_sensor", "water_level", "flame_smoke", "touch_sensor", "ir_sensor"] as CompType[]) {
    cases.push(mk(cat, `${COMP_META[t].name} extreme slider stays in ADC range`, () => {
      const pins = pinDefs(t);
      const signal = pins.includes("OUT") ? "OUT" : pins[1] ?? "OUT";
      const p = proj([board(), comp("c", t, { value: 99999 })],
        [["ard", "5V", "c", "VCC"], ["c", "GND", "ard", "GND"], ["c", signal, "ard", "A0"]]);
      const v = analogReadValue(p, "A0", new Set());
      return Number.isFinite(v) && v >= 0 && v <= 1023 ? null : `analog=${v}`;
    }));
  }
  return pick(cases, 44);
}

// ---------------------------------------------------------------------------
// Suite assembly + runner
// ---------------------------------------------------------------------------
export function buildMistakeLabCases(): MistakeCase[] {
  return [
    ...unwiredCases(),        // 193
    ...powerCases(),          // 150
    ...signalCases(),         // 120
    ...shortCases(),          // 55
    ...serialTruthCases(),    // 100
    ...codeCases(),           // 85
    ...lessonCases(),         // 108
    ...mutationCases(),       // 90
    ...quickConnectCases(),   // 55
    ...variantCases(),        // 44
  ];                          // = 1000
}

export async function runMistakeLab(
  onProgress?: (done: number, total: number) => void,
): Promise<MistakeLabReport> {
  const cases = buildMistakeLabCases();
  const started = Date.now();
  const failures: MistakeFailure[] = [];
  const byCategory = new Map<string, MistakeCategoryResult>();
  for (const c of cases) {
    const entry = byCategory.get(c.category) ?? { name: c.category, total: 0, passed: 0 };
    entry.total++;
    byCategory.set(c.category, entry);
  }
  let done = 0;
  for (const c of cases) {
    let detail: CaseResult;
    try {
      detail = await c.run();
    } catch (e) {
      detail = `Crashed: ${e instanceof Error ? e.message : String(e)}`;
    }
    if (detail === null) {
      const entry = byCategory.get(c.category);
      if (entry) entry.passed++;
    } else {
      failures.push({ category: c.category, name: c.name, detail });
    }
    done++;
    if (done % 25 === 0 || done === cases.length) {
      onProgress?.(done, cases.length);
      // Yield so the bench UI stays responsive while the lab runs.
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  return {
    total: cases.length,
    passed: cases.length - failures.length,
    failed: failures.length,
    durationMs: Date.now() - started,
    categories: [...byCategory.values()],
    failures,
  };
}
