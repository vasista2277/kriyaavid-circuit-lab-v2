// KRIYAAVID Circuit Lab — 250 No-Microcontroller Projects (boss
// 2026-12-23: "add 250 projects without microcontrollers or
// computers"). Every project is a real battery/solar circuit: power
// source + switch/button/sensor + output, wired on the breadboard.
// There is NO controller board and NO code to write or edit — press
// Run to power the circuit, then use the switch/button/slider under
// the bench and watch the output change. The netlist solvers decide
// what is ON (LED/buzzer/motor/RGB, transistor + relay logic, sensor
// DO/OUT polarity truth), so a wrong wire really stays OFF.
// 25 circuit families × 10 school/home scenarios = 250 projects.
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.
// Low-voltage only, teacher-supervised. Original clean-room code.

import { Builder, supplyVolts, type Comp, type CompType, type Project } from "./circuit";
import { exactPartName } from "./partCatalog";
import type { Project30 } from "./projects30";

export type NoCodeProject = Project30 & { family: string };

interface Ctx {
  b: Builder;
  bb: Comp;
  src: Comp;
  rail: number;
  title: string;
  i: number; // scenario index 0..9
  color: string;
  band: string;
}

const COLORS = ["red", "amber", "green", "blue", "white", "yellow", "orange", "pink", "cyan", "purple"];
const BANDS = ["Std 3–5", "Std 6–8", "Std 9–10", "Std 11–12"];
const BATTERIES: Array<{ type: CompType; label: string; variant: string }> = [
  { type: "battery", label: "Battery Pack 5V", variant: "5V" },
  { type: "aa_battery_pack", label: "AA Battery Pack 6V", variant: "4×AA · 6V" },
  { type: "lipo_battery_37v", label: "LiPo Battery 3.7V (sim)", variant: "500mAh" },
];

function bench(title: string, i: number, source: "battery" | "solar" | "nine" = "battery"): Ctx {
  const b = new Builder();
  const bb = b.add("breadboard", -0.65, 1.75, { label: "Breadboard" });
  let src: Comp;
  if (source === "solar") {
    src = b.add("solar_panel", -2.75, -1.15, { label: "Solar Panel", value: 780, unit: "% sun", vmin: 0, vmax: 100 });
  } else if (source === "nine") {
    src = b.add("nine_volt_battery", -2.75, -1.15, { label: "9V Battery" });
  } else {
    const bat = BATTERIES[i % BATTERIES.length] ?? BATTERIES[0]!;
    src = b.add(bat.type, -2.75, -1.15, { label: bat.label, variant: bat.variant });
  }
  // 9V regulator project: + goes only to the regulator IN, never the
  // breadboard + rail (that rail must stay a safe low-voltage rail).
  if (source !== "nine") b.wire(src, "+", bb, "+1", "#e63946");
  b.wire(src, "-", bb, "-1", "#111111");
  return { b, bb, src, rail: 2, title, i, color: COLORS[i % COLORS.length] ?? "red", band: BANDS[i % 4] ?? "Std 3–5" };
}
/**
 * Rated-load supply truth (2026-12-24 shared fix, extending Lane 2's
 * relay/PIR/sensor forcing): the rotating 5V/6V/3.7V supplies may
 * only feed voltage-tolerant loads (LED + matched resistor, TT/gear
 * motor 3–6V, pump inside 3–5V, seven-segment/diode/fuse/DIP/
 * divider sensors, speaker/vibration with no rated-volts variant).
 * A load whose exact variant names 5V (Buzzer · active 5V, Fan 5V,
 * Solenoid 5V, Electromagnet 5V, Relay 5V coil, traffic module)
 * must be fed by the exact Battery Pack 5V — never 6V AA, never
 * starved 3.7V LiPo. Pump 3–5V must not see 6V; RGB blue channel
 * starves at 3.7V (6V is resistor-limited, safe); NE555 needs
 * 4.5V+ (6V is inside its 4.5–16V range). Solar (exact 5V panel)
 * and the 9V→7805 regulator project are correct by design.
 */
const FIVE_VOLT_LOADS = new Set<CompType>([
  "buzzer", "fan", "solenoid", "electromagnet", "relay", "traffic_light_module",
]);
function forceExact5VForRatedLoads(t: Ctx): void {
  if (!["battery", "aa_battery_pack", "lipo_battery_37v"].includes(t.src.type)) return;
  const v = supplyVolts(t.src);
  if (v === 5) return;
  const types = new Set(t.b.components.map((c) => c.type));
  const needs5V =
    [...types].some((type) => FIVE_VOLT_LOADS.has(type)) ||
    (types.has("water_pump") && v > 5) ||
    (types.has("rgb_led") && v < 4.5) ||
    (types.has("timer_ne555") && v < 4.5);
  if (needs5V) {
    t.src.type = "battery";
    t.src.props = { label: "Battery Pack 5V", variant: "5V" };
  }
}
function rp(t: Ctx): string { t.rail = t.rail >= 14 ? 2 : t.rail + 1; return `+${t.rail}`; }
function rm(t: Ctx): string { t.rail = t.rail >= 14 ? 2 : t.rail + 1; return `-${t.rail}`; }

/** LED + resistor fed from a source pin, cathode to − rail. */
function ledFrom(t: Ctx, from: Comp, pin: string, x: number, z: number, label: string, color = t.color): Comp {
  const led = t.b.add("led", x, z, { color, label });
  const res = t.b.add("resistor", x - 1.3, z, { resistance: [220, 330, 470][t.i % 3], label: "LED Resistor" });
  t.b.wire(from, pin, res, "A", "#f4a261");
  t.b.wire(res, "B", led, "anode", "#f4a261");
  t.b.wire(led, "cathode", t.bb, rm(t), "#111111");
  return led;
}
function ledFromRail(t: Ctx, x: number, z: number, label: string, color = t.color): Comp {
  return ledFrom(t, t.bb, rp(t), x, z, label, color);
}
/** Two-wire load (+/−) fed from a source pin, − to − rail. */
function loadFrom(t: Ctx, type: CompType, from: Comp, pin: string, x: number, z: number, label: string): Comp {
  const c = t.b.add(type, x, z, { label });
  t.b.wire(from, pin, c, "+", "#f4a261");
  t.b.wire(c, "-", t.bb, rm(t), "#111111");
  return c;
}
/** Series control: + rail → control A, control B feeds the load. */
function seriesControl(t: Ctx, type: CompType, x: number, z: number, label: string): Comp {
  const c = t.b.add(type, x, z, { label });
  t.b.wire(t.bb, rp(t), c, "A", "#e63946");
  return c;
}
function sensorPower(t: Ctx, type: CompType, x: number, z: number, label: string, value: number, unit: string): Comp {
  const c = t.b.add(type, x, z, { label, value, unit, vmin: 0, vmax: 100 });
  if (type === "flame_smoke" || type === "water_level" || type === "knock_sensor") {
    t.b.wire(t.bb, rp(t), c, "+", "#e63946");
    t.b.wire(c, type === "flame_smoke" ? "GND" : "-", t.bb, rm(t), "#111111");
  } else {
    t.b.wire(t.bb, rp(t), c, "VCC", "#e63946");
    t.b.wire(c, "GND", t.bb, rm(t), "#111111");
  }
  return c;
}
/** Transistor low-side switch: load + to rail, load − to collector,
 *  emitter to − rail, base through 1k from the drive pin. */
function transistorLoad(t: Ctx, drive: Comp, drivePin: string, loadType: CompType, label: string, x = 4.15, z = -0.7): Comp {
  const tr = t.b.add(t.i % 2 ? "transistor_bc547" : "transistor_2n2222", 2.85, 0.75, { label: "Transistor Switch" });
  const baseRes = t.b.add("resistor", 2.85, -0.15, { resistance: 1000, label: "Base Resistor 1k" });
  t.b.wire(drive, drivePin, baseRes, "A", "#ffd60a");
  t.b.wire(baseRes, "B", tr, "B", "#ffd60a");
  t.b.wire(tr, "E", t.bb, rm(t), "#111111");
  if (loadType === "led") {
    const led = t.b.add("led", x, z, { color: t.color, label });
    const res = t.b.add("resistor", x - 1.3, z - 0.85, { resistance: 220, label: "LED Resistor" });
    t.b.wire(t.bb, rp(t), res, "A", "#e63946");
    t.b.wire(res, "B", led, "anode", "#f4a261");
    t.b.wire(led, "cathode", tr, "C", "#111111");
    return led;
  }
  const load = t.b.add(loadType, x, z, { label });
  t.b.wire(t.bb, rp(t), load, "+", "#e63946");
  t.b.wire(load, "-", tr, "C", "#111111");
  return load;
}
/** Relay: SIG from drive, COM from + rail, NO load + NC indicator LED. */
function relayLoad(t: Ctx, drive: Comp, drivePin: string, loadType: CompType, label: string, ncLabel: string): Comp {
  const relay = t.b.add("relay", 2.85, 0.55, { label: "Relay Module", variant: "5V coil" });
  t.b.wire(drive, drivePin, relay, "SIG", "#ffd60a");
  t.b.wire(t.bb, rp(t), relay, "VCC", "#e63946");
  t.b.wire(relay, "GND", t.bb, rm(t), "#111111");
  t.b.wire(t.bb, rp(t), relay, "COM", "#e63946");
  const load = loadType === "led"
    ? ledFrom(t, relay, "NO", 4.15, -1.15, label)
    : loadFrom(t, loadType, relay, "NO", 4.15, -1.15, label);
  ledFrom(t, relay, "NC", 4.15, 0.85, ncLabel, "green");
  return load;
}

/** Active-low sensor relay: normal = NO indicator, alarm = NC load.
 *  Sensor OUT/DO is HIGH in the normal state (relay energised, NO
 *  closed) and falls LOW when triggered (relay drops, NC closes). */
function relayAlarm(t: Ctx, drive: Comp, drivePin: string, loadType: CompType, label: string, normalLabel: string): Comp {
  const relay = t.b.add("relay", 2.85, 0.55, { label: "Relay Module", variant: "5V coil" });
  t.b.wire(drive, drivePin, relay, "SIG", "#ffd60a");
  t.b.wire(t.bb, rp(t), relay, "VCC", "#e63946");
  t.b.wire(relay, "GND", t.bb, rm(t), "#111111");
  t.b.wire(t.bb, rp(t), relay, "COM", "#e63946");
  ledFrom(t, relay, "NO", 4.15, -1.15, normalLabel, "green");
  return loadType === "led"
    ? ledFrom(t, relay, "NC", 4.15, 0.85, label)
    : loadFrom(t, loadType, relay, "NC", 4.15, 0.85, label);
}

function finish(t: Ctx, expected: string, wiring: string[]): Project {
  const code = [
    `// ${t.title} — NO MICROCONTROLLER, NO CODE`,
    "// Battery/solar power + a real switch, button or sensor + output.",
    "// Press Run to power the circuit, then use the controls under",
    "// the bench. There is no sketch to write or edit in this project.",
    ...wiring.map((w) => `// Wire: ${w}`),
    "",
  ].join("\n");
  return t.b.finish(t.title, code, [
    expected,
    "No microcontroller and no computer code: the battery, switch/sensor and wires do all the work. Low-voltage only, teacher-supervised — never mains.",
  ]);
}

interface Family {
  id: string;
  name: string;
  minBand: number; // index into BANDS
  control: string; // exact control named in expected/Mentor
  expected: (s: Scenario) => string;
  wiring: string[];
  challenge: string;
  scenarios: Scenario[];
  build: (t: Ctx, s: Scenario) => void;
  source?: "battery" | "solar" | "nine";
}
interface Scenario { title: string; use: string; out?: string; ctl?: string }

const S = (title: string, use: string, out?: string, ctl?: string): Scenario => ({ title, use, out, ctl });

const FAMILIES: Family[] = [
  {
    id: "switch-led", name: "Slide Switch + LED", minBand: 0,
    control: "flip the slide switch ON/OFF under the bench",
    expected: (s) => `Run → ${s.out ?? "LED"} OFF with switch OFF. Flip the switch ON → LED lights. OFF again → dark.`,
    wiring: ["Battery + → breadboard + rail, battery − → − rail.", "Switch A → + rail, switch B → the exact LED resistor from Get these parts (220Ω, 330Ω or 470Ω as listed for this project) → LED anode (+).", "LED cathode (−) → − rail."],
    challenge: "Swap the LED colour, then predict: does a bigger resistor make it brighter or dimmer? Test it.",
    scenarios: [
      S("Battery Torch Light", "Build a torch that stays on until you switch it off.", "Torch LED", "Torch Switch"),
      S("Reading Lamp Switch", "A bedside reading lamp with a real on/off switch.", "Reading LED", "Lamp Switch"),
      S("Night-Light Switch", "Switch a gentle night light on for the corridor.", "Night LED", "Night Switch"),
      S("Study Desk Light", "A desk light for homework that you control by hand.", "Desk LED", "Desk Switch"),
      S("Tent Lantern Switch", "A camping lantern: switch on, light on — no code needed.", "Lantern LED", "Lantern Switch"),
      S("Cupboard Light Switch", "Light inside a dark cupboard, switched by hand.", "Cupboard LED", "Cupboard Switch"),
      S("Diwali Diya LED Switch", "An electric diya for the classroom display.", "Diya LED", "Diya Switch"),
      S("Signal Lamp Switch", "A railway-style signal lamp switched by the guard.", "Signal LED", "Signal Switch"),
      S("Aquarium Light Switch", "Switch the fish-tank light on in the morning.", "Tank LED", "Tank Switch"),
      S("Emergency Light Switch", "Keep an emergency light ready: one flip and it glows.", "Emergency LED", "Emergency Switch"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, "switch", 2.7, -1.4, s.ctl ?? "Power Switch");
      ledFrom(t, sw, "B", 4.15, -0.5, s.out ?? "LED");
    },
  },
  {
    id: "button-led", name: "Pushbutton + LED", minBand: 0,
    control: "hold the pushbutton under the bench, then release it",
    expected: (s) => `Run → ${s.out ?? "LED"} dark. Hold the button → LED lights only while you hold. Release → dark again.`,
    wiring: ["Battery + → + rail, battery − → − rail.", "Button A → + rail, button B → the exact LED resistor from Get these parts (220Ω, 330Ω or 470Ω as listed for this project) → LED anode.", "LED cathode → − rail. Momentary: no latch, no code."],
    challenge: "Tap fast, tap slow: make a Morse-code SOS with the button (short-short-short, long-long-long).",
    scenarios: [
      S("Morse Code Key Light", "Send light signals with a telegraph-style key.", "Signal LED", "Morse Key"),
      S("Quiz Answer Light", "Hold your button to show your team answered first.", "Quiz LED", "Quiz Button"),
      S("Torch Push Light", "A squeeze torch that lights only while pressed.", "Torch LED", "Squeeze Button"),
      S("Doorbell Light Flash", "Flash a light at the door when a visitor presses.", "Door LED", "Visitor Button"),
      S("Game Show Buzzer Light", "Game-show light: hold to claim your turn.", "Game LED", "Game Button"),
      S("Lift Call Light", "Press to call the lift — light shows your call.", "Lift LED", "Call Button"),
      S("Bus Stop Request Light", "Passenger presses, driver sees the light.", "Request LED", "Request Button"),
      S("Classroom Attention Light", "Teacher presses for a silent attention signal.", "Attention LED", "Teacher Button"),
      S("Camera Flash Button", "Hold for a photo flash, release to stop.", "Flash LED", "Flash Button"),
      S("Secret Code Light Button", "Flash a secret light code to your friend.", "Code LED", "Code Button"),
    ],
    build: (t, s) => {
      const btn = seriesControl(t, t.i % 3 === 2 ? "arcade_button" : "pushbutton", 2.7, -1.4, s.ctl ?? "Button");
      ledFrom(t, btn, "B", 4.15, -0.5, s.out ?? "LED");
    },
  },
  {
    id: "button-buzzer", name: "Pushbutton + Buzzer", minBand: 0,
    control: "hold the pushbutton under the bench, then release it",
    expected: () => "Run → silent. Hold the button → buzzer sounds. Release → silent again.",
    wiring: ["Battery + → + rail, battery − → − rail.", "Button A → + rail, button B → buzzer +.", "Buzzer − → − rail."],
    challenge: "Make two different beep patterns for two different visitors. Which pattern is easier to recognise?",
    scenarios: [
      S("Battery Doorbell Buzzer", "A doorbell with only a battery, button and buzzer.", "Doorbell Buzzer", "Doorbell Button"),
      S("Quiz Buzzer Sound", "Quiz teams buzz in — sound only while held.", "Quiz Buzzer", "Quiz Button"),
      S("Bicycle Bell Buzzer", "An electric cycle bell you hold to ring.", "Bell Buzzer", "Bell Button"),
      S("Kitchen Timer Beeper", "Press to beep when the timer finishes.", "Timer Buzzer", "Timer Button"),
      S("Bus Conductor Bell", "Conductor presses, driver hears the bell.", "Conductor Buzzer", "Conductor Button"),
      S("Help Call Buzzer", "A call buzzer for someone who needs help.", "Call Buzzer", "Call Button"),
      S("Game Wrong-Answer Buzzer", "Wrong answer? Hold the buzzer button.", "Game Buzzer", "Wrong Button"),
      S("Morse Sound Key", "Send Morse code by sound with one button.", "Morse Buzzer", "Morse Key"),
      S("Shop Counter Bell", "Customers ring for service at the counter.", "Counter Buzzer", "Counter Button"),
      S("Alarm Test Buzzer", "Test the alarm buzzer with a short press.", "Alarm Buzzer", "Test Button"),
    ],
    build: (t, s) => {
      const btn = seriesControl(t, "pushbutton", 2.7, -1.4, s.ctl ?? "Button");
      loadFrom(t, "buzzer", btn, "B", 4.15, -0.5, s.out ?? "Buzzer");
    },
  },
  {
    id: "switch-alarm", name: "Switch + Buzzer/LED Alarm", minBand: 0,
    control: "flip the alarm switch ON/OFF under the bench",
    expected: (s) => `Run → quiet. Flip the switch ON → ${s.out ?? "alarm"} stays ON until you flip it OFF.`,
    wiring: ["Battery + → + rail, battery − → − rail.", "Switch A → + rail, switch B → buzzer + and LED resistor.", "Buzzer − and LED cathode → − rail (parallel alarm)."],
    challenge: "Add a second LED in parallel. Does the buzzer get quieter? Why?",
    scenarios: [
      S("Gate Alarm Switch", "Arm the gate alarm with one switch.", "Gate Alarm", "Arm Switch"),
      S("Cycle Alarm Switch", "A bicycle alarm that sounds until switched off.", "Cycle Alarm", "Alarm Switch"),
      S("Bag Alarm Switch", "Protect your school bag with a buzzing alarm.", "Bag Alarm", "Bag Switch"),
      S("Window Alarm Switch", "Arm the window alarm before sleeping.", "Window Alarm", "Window Switch"),
      S("Toy Siren Switch", "A toy police siren with light and sound.", "Toy Siren", "Siren Switch"),
      S("Fire Drill Alarm Switch", "Teacher flips the drill alarm for the class.", "Drill Alarm", "Drill Switch"),
      S("Fridge Door Alarm Switch", "Warn when the fridge door is left open.", "Fridge Alarm", "Fridge Switch"),
      S("Exam Silence Alarm", "A silent-period alarm light for the exam hall.", "Exam Alarm", "Exam Switch"),
      S("Garden Intruder Alarm", "Arm the garden alarm at night.", "Garden Alarm", "Garden Switch"),
      S("Lab Safety Alarm Switch", "Science-lab safety alarm, switched by the teacher.", "Lab Alarm", "Lab Switch"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, "switch", 2.7, -1.4, s.ctl ?? "Alarm Switch");
      loadFrom(t, "buzzer", sw, "B", 4.15, -1.3, s.out ?? "Buzzer");
      ledFrom(t, sw, "B", 4.15, 0.35, "Alarm LED", "red");
    },
  },
  {
    id: "switch-motor", name: "Switch + Motor/Fan/Pump", minBand: 0,
    control: "flip the power switch ON/OFF under the bench",
    expected: (s) => `Run → ${s.out ?? "motor"} stopped. Flip the switch ON → it runs. OFF → it stops.`,
    wiring: ["Battery + → + rail, battery − → − rail.", "Switch A → + rail, switch B → motor/fan/pump +.", "Motor − → − rail. Motors take battery power directly — never a board pin."],
    challenge: "Swap battery + and − on the motor. Which way does it spin now? Predict first.",
    scenarios: [
      S("Battery Mini Fan", "A hand fan powered straight from the battery.", "Fan", "Fan Switch"),
      S("Toy Car Motor Switch", "Start and stop a toy car motor.", "Car Motor", "Car Switch"),
      S("Water Pump Switch", "Pump water for the school garden model.", "Water Pump", "Pump Switch"),
      S("Mixer Motor Model", "A kitchen mixer model with a power switch.", "Mixer Motor", "Mixer Switch"),
      S("Washing Machine Motor Model", "Spin the drum model with one switch.", "Drum Motor", "Drum Switch"),
      S("Table Fan Switch", "Table fan on/off, the way real fans work.", "Table Fan", "Fan Switch"),
      S("Boat Propeller Switch", "Start the toy boat propeller.", "Boat Motor", "Boat Switch"),
      S("Drill Motor Model", "A drill model that runs while switched on.", "Drill Motor", "Drill Switch"),
      S("Fountain Pump Switch", "Garden fountain pump with a switch.", "Fountain Pump", "Fountain Switch"),
      S("Robot Wheel Motor Switch", "Drive one robot wheel from the battery.", "Wheel Motor", "Wheel Switch"),
    ],
    build: (t, s) => {
      const types: CompType[] = ["fan", "dc_motor", "water_pump", "dc_gear_motor", "dc_motor", "fan", "dc_motor", "dc_gear_motor", "water_pump", "dc_gear_motor"];
      const sw = seriesControl(t, "switch", 2.7, -1.4, s.ctl ?? "Power Switch");
      loadFrom(t, types[t.i] ?? "dc_motor", sw, "B", 4.15, -0.5, s.out ?? "Motor");
    },
  },
  {
    id: "and-switches", name: "Two Switches in Series (AND)", minBand: 1,
    control: "flip BOTH switches ON under the bench (one alone does nothing)",
    expected: (s) => `Run → ${s.out ?? "LED"} OFF. One switch ON alone → still OFF. BOTH ON → LED lights. That is AND logic with wires.`,
    wiring: ["Battery + → switch 1 A, switch 1 B → switch 2 A (series).", "Switch 2 B → the exact LED resistor from Get these parts (220Ω, 330Ω or 470Ω as listed for this project) → LED anode, cathode → − rail.", "Current must pass both switches — AND gate made of switches."],
    challenge: "How many switch combinations are there for 2 switches? In how many does the LED light?",
    scenarios: [
      S("Two-Key Safe Light", "A safe that opens only when two keys turn together.", "Safe LED", "Key Switch"),
      S("Machine Safety Two-Hand Light", "Factory machine: both hands on switches, then it runs.", "Machine LED", "Hand Switch"),
      S("Rocket Launch Two-Switch", "Two officers flip switches together to launch.", "Launch LED", "Launch Switch"),
      S("Bank Vault Two-Key Light", "Vault light needs the manager AND the cashier.", "Vault LED", "Vault Switch"),
      S("Train Signal Two-Switch", "Signal clears only when both guards agree.", "Signal LED", "Guard Switch"),
      S("Lab Power Two-Switch Safety", "Lab bench power needs teacher + student switches.", "Lab LED", "Lab Switch"),
      S("Water Tank Pump AND Light", "Pump light only when level AND power switches are on.", "Pump LED", "Level Switch"),
      S("Door + Window Closed Light", "Green light only when door AND window are shut.", "Closed LED", "Door Switch"),
      S("Seat Belt + Door Warning Off", "Warning clears only with belt on AND door shut.", "Safe LED", "Belt Switch"),
      S("Exam Hall Two-Teacher Light", "Exam starts when both teachers flip their switches.", "Exam LED", "Teacher Switch"),
    ],
    build: (t, s) => {
      const a = seriesControl(t, "switch", 2.55, -1.7, `${s.ctl ?? "Switch"} 1`);
      const b = t.b.add("switch", 2.55, -0.45, { label: `${s.ctl ?? "Switch"} 2` });
      t.b.wire(a, "B", b, "A", "#ffd60a");
      ledFrom(t, b, "B", 4.15, -0.9, s.out ?? "LED");
    },
  },
  {
    id: "or-switches", name: "Two Switches in Parallel (OR)", minBand: 1,
    control: "flip EITHER switch ON under the bench",
    expected: (s) => `Run → ${s.out ?? "LED"} OFF. Either switch ON alone → LED lights. That is OR logic with wires.`,
    wiring: ["Battery + → both switch A pins (parallel).", "Both switch B pins → 220Ω → LED anode, cathode → − rail.", "Current through either switch lights the LED — OR gate."],
    challenge: "Staircase lights work like this. Draw how a third switch would join.",
    scenarios: [
      S("Staircase Two-Way Light", "Light the stairs from the top OR the bottom switch.", "Stair LED", "Stair Switch"),
      S("Two-Door Bell Light", "Front door OR back door button lights the hall.", "Hall LED", "Door Switch"),
      S("Bedroom Two-Switch Lamp", "Lamp switch by the door OR by the bed.", "Lamp LED", "Lamp Switch"),
      S("Classroom Fan Two Switches", "Teacher OR monitor can start the fan light.", "Fan LED", "Fan Switch"),
      S("Garden Light Two Gates", "Garden light from either gate switch.", "Garden LED", "Gate Switch"),
      S("Hospital Call Light OR", "Patient OR nurse switch lights the call lamp.", "Call LED", "Call Switch"),
      S("Library Reading Light OR", "Two reading tables share one light switch each.", "Reading LED", "Table Switch"),
      S("Parking Light Two Switches", "Parking light from the gate OR the office.", "Parking LED", "Parking Switch"),
      S("Kitchen Light Two Doors", "Kitchen light from either door.", "Kitchen LED", "Kitchen Switch"),
      S("Stage Light Two Controls", "Stage light from the wings OR the control room.", "Stage LED", "Stage Switch"),
    ],
    build: (t, s) => {
      const a = seriesControl(t, "switch", 2.55, -1.7, `${s.ctl ?? "Switch"} 1`);
      const b = seriesControl(t, "switch", 2.55, -0.45, `${s.ctl ?? "Switch"} 2`);
      const led = t.b.add("led", 4.15, -0.9, { color: t.color, label: s.out ?? "LED" });
      const res = t.b.add("resistor", 2.85, -0.9, { resistance: 220, label: "LED Resistor" });
      t.b.wire(a, "B", res, "A", "#ffd60a");
      t.b.wire(b, "B", res, "A", "#ffd60a");
      t.b.wire(res, "B", led, "anode", "#f4a261");
      t.b.wire(led, "cathode", t.bb, rm(t), "#111111");
    },
  },
  {
    id: "spdt-choose", name: "SPDT Toggle Chooses Output", minBand: 1,
    control: "flip the toggle switch under the bench to choose the other output",
    expected: (s) => `Run → one ${s.out ?? "LED"} is ON (NC side). Flip the toggle → the other LED lights instead. Never both, never none.`,
    wiring: ["Battery + → toggle COM.", "Toggle NC → resistor → LED 1, toggle NO → resistor → LED 2.", "Both cathodes → − rail. SPDT = one input, two choices."],
    challenge: "Use this to choose fan direction later. What happens if both LEDs share one resistor?",
    scenarios: [
      S("Red-Green Signal Chooser", "Choose red stop or green go with one toggle.", "Signal LED", "Signal Toggle"),
      S("Day-Night Lamp Chooser", "White day lamp or warm night lamp — you choose.", "Lamp LED", "Lamp Toggle"),
      S("Fan-Heater Chooser Model", "Summer fan light or winter heater light.", "Mode LED", "Mode Toggle"),
      S("Left-Right Indicator Chooser", "Cycle indicator: left blink side or right side.", "Indicator LED", "Indicator Toggle"),
      S("Study-Play Mode Light", "Study mode lamp or play mode lamp.", "Mode LED", "Mode Toggle"),
      S("Hot-Cold Water Light", "Blue cold tap light or red hot tap light.", "Tap LED", "Tap Toggle"),
      S("Open-Closed Shop Sign", "Flip the shop sign between OPEN and CLOSED lights.", "Sign LED", "Sign Toggle"),
      S("Up-Down Lift Light", "Lift going up or down — choose the arrow light.", "Lift LED", "Lift Toggle"),
      S("Charge-Discharge Indicator", "Charging light or discharging light.", "Charge LED", "Charge Toggle"),
      S("Home-Away Alarm Mode", "Alarm mode: home guard or away guard light.", "Alarm LED", "Alarm Toggle"),
    ],
    build: (t, s) => {
      const sw = t.b.add("toggle_switch", 2.7, -1.2, { label: s.ctl ?? "Toggle Switch" });
      t.b.wire(t.bb, rp(t), sw, "COM", "#e63946");
      ledFrom(t, sw, "NC", 4.15, -1.6, `${s.out ?? "LED"} A`, "red");
      ledFrom(t, sw, "NO", 4.15, 0.1, `${s.out ?? "LED"} B`, "green");
    },
  },
  {
    id: "reed-magnet", name: "Reed Switch + Magnet", minBand: 0,
    control: "flip the reed switch ON under the bench (that is the magnet arriving)",
    expected: (s) => `Run → ${s.out ?? "LED"} OFF (no magnet). Reed switch ON = magnet near → LED lights.`,
    wiring: ["Battery + → reed switch A, reed B → the exact LED resistor from Get these parts (220Ω, 330Ω or 470Ω as listed for this project) → LED anode.", "LED cathode → − rail.", "A real reed switch closes when a magnet comes near — no code."],
    challenge: "Where do real reed switches hide? Fridge doors, cycle speedometers, window alarms — find one.",
    scenarios: [
      S("Fridge Door Magnet Light", "Magnet on the fridge door switches the light.", "Fridge LED", "Door Magnet"),
      S("Window Open Magnet Alarm Light", "Window magnet moves away — alarm light changes.", "Window LED", "Window Magnet"),
      S("Cycle Speed Magnet Light", "Wheel magnet passes the reed switch each turn.", "Speed LED", "Wheel Magnet"),
      S("Treasure Box Magnet Light", "Open the treasure box lid, magnet lights the gems.", "Treasure LED", "Lid Magnet"),
      S("Door Closed Magnet Indicator", "Green light when the door magnet is in place.", "Door LED", "Door Magnet"),
      S("Toy Train Magnet Signal", "Train magnet triggers the crossing light.", "Crossing LED", "Train Magnet"),
      S("Cupboard Door Magnet Light", "Cupboard opens, magnet switch lights inside.", "Cupboard LED", "Cupboard Magnet"),
      S("Washing Machine Door Magnet", "Door magnet tells the machine it is shut.", "Machine LED", "Door Magnet"),
      S("Secret Drawer Magnet Light", "A hidden magnet switches the drawer light.", "Drawer LED", "Drawer Magnet"),
      S("Gate Closed Magnet Light", "Gate magnet shows the gate is safely shut.", "Gate LED", "Gate Magnet"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, "reed_switch", 2.7, -1.4, s.ctl ?? "Reed Switch (magnet)");
      ledFrom(t, sw, "B", 4.15, -0.5, s.out ?? "LED");
    },
  },
  {
    id: "tilt-switch", name: "Tilt Switch Alarm", minBand: 0,
    control: "flip the tilt switch ON under the bench (that is tilting the device)",
    expected: (s) => `Run → quiet and level. Tilt switch ON → ${s.out ?? "buzzer"} sounds/lights. Level again → stops.`,
    wiring: ["Battery + → tilt switch A, tilt B → buzzer + and LED resistor.", "Buzzer − / LED cathode → − rail.", "A ball inside the tilt switch rolls and closes the contact."],
    challenge: "Tilt switches guard ATMs and bikes. What angle should trigger yours?",
    scenarios: [
      S("Bicycle Theft Tilt Alarm", "Someone lifts your cycle — tilt alarm sounds.", "Cycle Buzzer", "Cycle Tilt"),
      S("ATM Tilt Alarm Model", "Tilt the ATM model and the alarm rings.", "ATM Buzzer", "ATM Tilt"),
      S("Parcel Tilt Warning Light", "This side up! Light warns if the parcel tilts.", "Parcel LED", "Parcel Tilt"),
      S("Toy Car Roll-Over Alarm", "Car flips over — buzzer complains.", "Car Buzzer", "Car Tilt"),
      S("Ladder Safety Tilt Light", "Ladder leaning too far lights a warning.", "Ladder LED", "Ladder Tilt"),
      S("Boat Capsize Tilt Alarm", "Boat tilts too much — alarm for the crew.", "Boat Buzzer", "Boat Tilt"),
      S("Bag Snatch Tilt Alarm", "Bag is grabbed and tilted — alarm sounds.", "Bag Buzzer", "Bag Tilt"),
      S("Water Tank Tilt Light", "Tank stand tilting lights a warning.", "Tank LED", "Tank Tilt"),
      S("Robot Fall Tilt Buzzer", "Robot falls over and beeps for help.", "Robot Buzzer", "Robot Tilt"),
      S("Earthquake Tilt Detector Light", "Ground shaking tilts the switch and lights up.", "Quake LED", "Quake Tilt"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, "tilt_switch", 2.7, -1.4, s.ctl ?? "Tilt Switch");
      // Label truth: buzzer + LED both alert; the scenario name
      // belongs to the part it names (…LED = the LED, …Buzzer = buzzer).
      const out = s.out ?? "Tilt Buzzer";
      loadFrom(t, "buzzer", sw, "B", 4.15, -1.3, out.endsWith("LED") ? out.replace(/LED$/, "Buzzer") : out);
      ledFrom(t, sw, "B", 4.15, 0.35, out.endsWith("LED") ? out : "Tilt LED", "red");
    },
  },
  {
    id: "limit-switch", name: "Limit / Microswitch", minBand: 1,
    control: "flip the limit switch ON under the bench (that is the moving part reaching the end)",
    expected: (s) => `Run → ${s.out ?? "LED"} OFF, moving part has not arrived. Limit switch ON → end reached, ${s.out ?? "output"} ON. On microswitch versions the amber Not Yet LED is ON until pressed, then goes OFF.`,
    wiring: ["Battery + → limit switch A, limit B → output (microswitch: COM → + rail, NO → output, NC → amber Not Yet LED).", "Output − / cathode → − rail.", "Real machines stop motors exactly like this — a switch at the end of travel."],
    challenge: "Where would you place limit switches on a lift? Top, bottom, or both?",
    scenarios: [
      S("Lift Top Limit Light", "Lift reaches the top floor and lights the indicator.", "Top LED", "Top Limit"),
      S("Garage Door Limit Buzzer", "Garage door fully open — buzzer chirps.", "Garage Buzzer", "Door Limit"),
      S("Printer Paper Limit Light", "Paper tray empty presses the limit switch.", "Paper LED", "Paper Limit"),
      S("Robot Arm End Limit", "Arm reaches its end stop and lights up.", "Arm LED", "Arm Limit"),
      S("Water Tank Full Float Limit", "Float rises and hits the full limit switch.", "Full LED", "Full Limit"),
      S("Conveyor End Limit Buzzer", "Box reaches the end of the conveyor belt.", "Conveyor Buzzer", "Belt Limit"),
      S("Gate Fully Open Limit", "Gate swings fully open and signals.", "Gate LED", "Gate Limit"),
      S("Drawer Closed Limit Light", "Drawer pushed shut presses the switch.", "Drawer LED", "Drawer Limit"),
      S("Crane Hook Top Limit", "Crane hook at the top — stop lifting!", "Crane LED", "Hook Limit"),
      S("3D Printer Home Limit", "Print head homes to the limit switch.", "Home LED", "Home Limit"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, t.i % 2 ? "microswitch" : "limit_switch", 2.7, -1.4, s.ctl ?? "Limit Switch");
      // microswitch is SPDT (COM/NO/NC): rewire series path through COM->NO
      if (sw.type === "microswitch") {
        t.b.wires = t.b.wires.filter((w) => !(w.to.comp === sw.id && w.to.pin === "A"));
        t.b.wire(t.bb, rp(t), sw, "COM", "#e63946");
        // Output type follows the scenario name (…Buzzer / …LED).
        if ((s.out ?? "").endsWith("Buzzer")) loadFrom(t, "buzzer", sw, "NO", 4.15, -0.5, s.out ?? "Buzzer");
        else ledFrom(t, sw, "NO", 4.15, -0.5, s.out ?? "LED");
        ledFrom(t, sw, "NC", 4.15, 0.85, "Not Yet LED", "amber");
      } else if ((s.out ?? "").endsWith("Buzzer")) {
        loadFrom(t, "buzzer", sw, "B", 4.15, -0.5, s.out ?? "Buzzer");
      } else {
        ledFrom(t, sw, "B", 4.15, -0.5, s.out ?? "LED");
      }
    },
  },
  {
    id: "float-switch", name: "Float Switch + Pump/LED", minBand: 1,
    control: "flip the float switch ON under the bench (that is the water level rising)",
    expected: (s) => `Run → ${s.out ?? "pump"} OFF, tank not full. Float ON (water high) → output ON.`,
    wiring: ["Battery + → float switch A, float B → pump/buzzer/LED + (the output named in Get these parts).", "Pump/buzzer − / LED cathode → − rail.", "A floating ball lifts the switch as water rises."],
    challenge: "Should a full tank start or stop the pump? Wire it the other way with a relay NC contact.",
    scenarios: [
      S("Overhead Tank Full Light", "Tank full? Float switch lights the indicator.", "Full LED", "Tank Float"),
      S("Sump Pump Float Switch", "Sump water rises, float starts the pump.", "Sump Pump", "Sump Float"),
      S("Aquarium Level Light", "Fish tank level high — light warns.", "Tank LED", "Tank Float"),
      S("Washing Machine Fill Float", "Drum filled to level — float signals stop.", "Fill LED", "Drum Float"),
      S("Rainwater Harvest Tank Light", "Harvest tank full after rain.", "Harvest LED", "Harvest Float"),
      S("Toilet Flush Tank Float", "Flush tank refilled — float rises.", "Flush LED", "Flush Float"),
      S("Garden Pond Pump Float", "Pond level low/high float controls the pump light.", "Pond Pump", "Pond Float"),
      S("Water Cooler Level Light", "Cooler bottle level indicator float.", "Cooler LED", "Cooler Float"),
      S("Swimming Pool Level Buzzer", "Pool level too high — buzzer warns.", "Pool Buzzer", "Pool Float"),
      S("Farm Irrigation Tank Float", "Irrigation tank float starts the pump.", "Farm Pump", "Farm Float"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, "float_switch", 2.7, -1.4, s.ctl ?? "Float Switch");
      // Output type follows the scenario name (…Pump / …Buzzer / …LED).
      const out = s.out ?? "Full LED";
      if (out.endsWith("Pump")) {
        const pump = loadFrom(t, "water_pump", sw, "B", 4.15, -0.5, out);
        // AA pack scenarios (i%3===1) supply 6V: demand the 6V pump
        // variant, never the 3–5V form above its named range.
        if (t.i % 3 === 1) pump.props.variant = "6V";
      } else if (out.endsWith("Buzzer")) loadFrom(t, "buzzer", sw, "B", 4.15, -0.5, out);
      else ledFrom(t, sw, "B", 4.15, -0.5, out);
    },
  },
  {
    id: "door-magnetic", name: "Magnetic Door Sensor Alarm", minBand: 0,
    control: "flip the door sensor ON under the bench (that is the door opening)",
    expected: (s) => `Run → door shut, quiet. Sensor ON (door opens) → ${s.out ?? "buzzer"} alerts: buzzer sounds and the red Door LED lights together.`,
    wiring: ["Battery + → door sensor A, sensor B → buzzer + / LED.", "Buzzer − / cathode → − rail.", "Real door sensors are a magnet + reed switch pair."],
    challenge: "Hide the sensor so a visitor cannot see it. Where is the best hiding place?",
    scenarios: [
      S("Front Door Open Buzzer", "Front door opens — buzzer greets the visitor.", "Door Buzzer", "Front Door Sensor"),
      S("Classroom Door Alert Light", "Classroom door opens — light alerts the teacher.", "Door LED", "Class Door Sensor"),
      S("Fridge Door Open Alarm", "Fridge left open — alarm reminds you.", "Fridge Buzzer", "Fridge Sensor"),
      S("Safe Door Alarm", "Safe door opened — alarm sounds at once.", "Safe Buzzer", "Safe Sensor"),
      S("Shop Door Entry Bell", "Customer enters — entry bell rings.", "Entry Buzzer", "Shop Door Sensor"),
      S("Gate Open Warning Light", "Gate opened — warning light for the guard.", "Gate LED", "Gate Sensor"),
      S("Cupboard Door Alarm", "Medicine cupboard opened — alarm for safety.", "Cupboard Buzzer", "Cupboard Sensor"),
      S("Window Open Alert", "Window opened at night — alert light.", "Window LED", "Window Sensor"),
      S("Lab Door Entry Light", "Science lab door entry light.", "Lab LED", "Lab Door Sensor"),
      S("Hostel Door Buzzer", "Hostel room door buzzer for visitors.", "Hostel Buzzer", "Hostel Sensor"),
    ],
    build: (t, s) => {
      const sw = seriesControl(t, "magnetic_door_sensor", 2.7, -1.4, s.ctl ?? "Door Sensor");
      // Label truth: buzzer + LED both alert; the scenario name
      // belongs to the part it names (…LED = the LED, …Buzzer = buzzer).
      const out = s.out ?? "Door Buzzer";
      loadFrom(t, "buzzer", sw, "B", 4.15, -1.3, out.endsWith("LED") ? out.replace(/LED$/, "Buzzer") : out);
      ledFrom(t, sw, "B", 4.15, 0.35, out.endsWith("LED") ? out : "Door LED", "red");
    },
  },
  {
    id: "solar-led", name: "Solar Panel + LED", minBand: 0, source: "solar",
    control: "slide the Solar Panel sunlight slider under the bench (0% = night)",
    expected: (s) => `Run → ${s.out ?? "LED"} glows in sunlight. Slide sunlight to 0% → LED goes dark. No battery, no code.`,
    wiring: ["Solar + → + rail, solar − → − rail.", "+ rail → the exact LED resistor from Get these parts (220Ω, 330Ω or 470Ω as listed for this project) → LED anode, cathode → − rail.", "Sunlight slider = how much sun hits the panel."],
    challenge: "At what sunlight % does the LED just start to glow? Note it down.",
    scenarios: [
      S("Solar Garden Light", "Garden light powered only by the sun.", "Garden LED"),
      S("Solar Study Lamp", "Study lamp that runs on sunshine.", "Study LED"),
      S("Solar Diya Light", "A solar diya for the festival display.", "Diya LED"),
      S("Solar Street Light Model", "Street light model powered by a panel.", "Street LED"),
      S("Solar Torch", "Torch with a solar panel on top.", "Torch LED"),
      S("Solar Name Board Light", "School name board lit by solar power.", "Board LED"),
      S("Solar Cycle Light", "Cycle light charged by the sun.", "Cycle LED"),
      S("Solar Tent Light", "Tent light for camping, solar powered.", "Tent LED"),
      S("Solar Temple Lamp", "Temple lamp glowing from sunlight.", "Temple LED"),
      S("Solar Emergency Beacon", "Emergency beacon that needs no battery.", "Beacon LED"),
    ],
    build: (t, s) => {
      // Exact 5V panel (pickable variant) feeds the LED circuit —
      // never the 6V default against 5V-class parts.
      t.src.props = { ...t.src.props, label: "Solar Panel 5V 1W", variant: "5V 1W" };
      ledFromRail(t, 4.15, -0.5, s.out ?? "LED");
    },
  },
  {
    id: "solar-motor", name: "Solar Panel + Motor/Fan", minBand: 0, source: "solar",
    control: "slide the Solar Panel sunlight slider under the bench, and flip the switch",
    expected: (s) => `Run → flip the switch ON, then slide sunlight: ${s.out ?? "motor"} speed follows the sun. Sun 0% or switch OFF → stopped.`,
    wiring: ["Solar + → + rail, solar − → − rail.", "Switch A → + rail, switch B → motor +.", "Motor − → − rail. Speed follows sunlight."],
    challenge: "Cover half the panel in real life — what happens to speed? Test with the slider at 50%.",
    scenarios: [
      S("Solar Car Motor", "Toy car that drives on sunshine.", "Car Motor", "Car Switch"),
      S("Solar Fan", "Fan that spins faster in bright sun.", "Solar Fan", "Fan Switch"),
      S("Solar Water Pump", "Pump water for plants with solar power.", "Solar Pump", "Pump Switch"),
      S("Solar Boat Motor", "Boat propeller driven by the sun.", "Boat Motor", "Boat Switch"),
      S("Solar Windmill Model", "Windmill model turned by solar motor.", "Windmill Motor", "Windmill Switch"),
      S("Solar Fountain Pump", "Fountain that dances in sunlight.", "Fountain Pump", "Fountain Switch"),
      S("Solar Helicopter Rotor", "Toy helicopter rotor on solar power.", "Rotor Motor", "Rotor Switch"),
      S("Solar Train Motor", "Train model running on sunshine.", "Train Motor", "Train Switch"),
      S("Solar Mixer Model", "Mixer model powered by a panel.", "Mixer Motor", "Mixer Switch"),
      S("Solar Robot Wheel", "Robot wheel driven by solar energy.", "Wheel Motor", "Wheel Switch"),
    ],
    build: (t, s) => {
      // Exact 5V panel: fan is 5V, pump is 3–5V — a 6V panel would
      // over-feed both. 5V 1W is a pickable palette variant.
      t.src.props = { ...t.src.props, label: "Solar Panel 5V 1W", variant: "5V 1W" };
      const types: CompType[] = ["dc_motor", "fan", "water_pump", "dc_motor", "dc_gear_motor", "water_pump", "dc_motor", "dc_gear_motor", "dc_motor", "dc_gear_motor"];
      const sw = seriesControl(t, "switch", 2.7, -1.4, s.ctl ?? "Power Switch");
      loadFrom(t, types[t.i] ?? "dc_motor", sw, "B", 4.15, -0.5, s.out ?? "Motor");
    },
  },
  {
    id: "pot-dimmer", name: "Potentiometer Dimmer", minBand: 1,
    control: "turn the dimmer knob slider under the bench",
    expected: (s) => `Run → turn the knob: ${s.out ?? "LED"} brightness follows the knob, dim to bright.`,
    wiring: ["Battery + → pot A, pot B → − rail.", "Pot WIPER → the exact LED resistor from Get these parts (220Ω, 330Ω or 470Ω as listed for this project) → LED anode, cathode → − rail.", "The wiper picks a voltage between battery + and −."],
    challenge: "Mark knob positions for 25%, 50%, 75% brightness. Is brightness linear with the knob?",
    scenarios: [
      S("LED Dimmer Lamp", "Dim the lamp for movie time.", "Lamp LED", "Dimmer Knob"),
      S("Stage Light Dimmer", "Stage light fades up for the school play.", "Stage LED", "Stage Knob"),
      S("Reading Light Dimmer", "Reading light, soft or bright as you like.", "Reading LED", "Reading Knob"),
      S("Night Lamp Dimmer", "Night lamp dimmer for sleep time.", "Night LED", "Night Knob"),
      S("Aquarium Light Dimmer", "Gentle light for the fish tank.", "Tank LED", "Tank Knob"),
      S("Photo Light Dimmer", "Photography light with a dimmer knob.", "Photo LED", "Photo Knob"),
      S("Diwali Light Dimmer", "Festival lights dimmed to a warm glow.", "Festival LED", "Festival Knob"),
      S("Study Lamp Brightness Knob", "Study lamp brightness you control.", "Study LED", "Study Knob"),
      S("Projector Lamp Dimmer Model", "Projector lamp brightness model.", "Projector LED", "Projector Knob"),
      S("Garden Light Dimmer", "Garden light dimmer for the evening.", "Garden LED", "Garden Knob"),
    ],
    build: (t, s) => {
      const pot = t.b.add("potentiometer", 2.7, -1.2, { label: s.ctl ?? "Dimmer Knob", value: 650 });
      t.b.wire(t.bb, rp(t), pot, "A", "#e63946");
      t.b.wire(pot, "B", t.bb, rm(t), "#111111");
      ledFrom(t, pot, "WIPER", 4.15, -0.5, s.out ?? "LED");
    },
  },
  {
    id: "pot-speed", name: "Potentiometer Speed Control", minBand: 1,
    control: "turn the speed knob slider under the bench",
    expected: (s) => `Run → turn the knob: ${s.out ?? "motor"} speed follows the knob, slow to fast. Knob at 0 → stopped.`,
    wiring: ["Battery + → pot A, pot B → − rail.", "Pot WIPER → motor +, motor − → − rail.", "Wiper voltage sets motor speed — no code, no PWM."],
    challenge: "Real fan regulators waste heat in the knob. Why is PWM better? Ask your teacher.",
    scenarios: [
      S("Fan Speed Knob", "Fan speed control like a real regulator.", "Fan", "Speed Knob"),
      S("Toy Car Speed Knob", "Control toy car speed with a knob.", "Car Motor", "Speed Knob"),
      S("Pump Flow Knob", "Pump flow from a trickle to full.", "Pump", "Flow Knob"),
      S("Mixer Speed Knob", "Mixer speed 1 to 10 with one knob.", "Mixer Motor", "Mixer Knob"),
      S("Train Speed Controller", "Model train throttle knob.", "Train Motor", "Throttle Knob"),
      S("Robot Wheel Speed Knob", "Robot wheel speed control.", "Wheel Motor", "Speed Knob"),
      S("Boat Motor Throttle", "Boat throttle from slow to fast.", "Boat Motor", "Throttle Knob"),
      S("Drill Speed Knob Model", "Drill speed model with a knob.", "Drill Motor", "Drill Knob"),
      S("Fountain Height Knob", "Fountain height follows pump speed.", "Fountain Pump", "Height Knob"),
      S("Windmill Speed Knob", "Windmill turning speed control.", "Windmill Motor", "Speed Knob"),
    ],
    build: (t, s) => {
      const types: CompType[] = ["fan", "dc_motor", "water_pump", "dc_motor", "dc_gear_motor", "dc_gear_motor", "dc_motor", "dc_gear_motor", "water_pump", "dc_gear_motor"];
      const pot = t.b.add("potentiometer", 2.7, -1.2, { label: s.ctl ?? "Speed Knob", value: 650 });
      t.b.wire(t.bb, rp(t), pot, "A", "#e63946");
      t.b.wire(pot, "B", t.bb, rm(t), "#111111");
      loadFrom(t, types[t.i] ?? "dc_motor", pot, "WIPER", 4.15, -0.5, s.out ?? "Motor");
    },
  },
  {
    id: "transistor-button", name: "Transistor Switch (small button, big load)", minBand: 2,
    control: "hold the small button under the bench — the transistor switches the big load",
    expected: (s) => `Run → ${s.out ?? "load"} OFF. Hold the small button → transistor turns ON → load runs. Release → OFF.`,
    wiring: ["Battery + → load +, load − → transistor collector C.", "Transistor emitter E → − rail.", "Button → 1k base resistor → base B. Small current controls big current."],
    challenge: "Why can't the small button drive the motor directly for long? What does the transistor protect?",
    scenarios: [
      S("Transistor Motor Switch", "A tiny button switches a hungry motor.", "Motor", "Control Button"),
      S("Transistor Fan Switch", "Button + transistor = fan control.", "Fan", "Control Button"),
      S("Transistor Pump Switch", "Small button, big pump, transistor between.", "Pump", "Control Button"),
      S("Transistor Buzzer Amplifier", "Weak button signal, loud buzzer output.", "Buzzer", "Control Button"),
      S("Transistor Lamp Switch", "Transistor switches the lamp load.", "Lamp LED", "Control Button"),
      S("Transistor Electromagnet Crane", "Button energises the crane magnet via transistor.", "Electromagnet", "Crane Button"),
      S("Transistor Vibration Alert", "Button triggers a vibration motor alert.", "Vibration Motor", "Alert Button"),
      S("Transistor Solenoid Lock", "Button pulls the solenoid lock open.", "Solenoid", "Unlock Button"),
      S("Transistor Speaker Beeper", "Transistor drives the speaker beeper.", "Speaker", "Beep Button"),
      S("Transistor Gear Motor Drive", "Gear motor switched by a transistor.", "Gear Motor", "Drive Button"),
    ],
    build: (t, s) => {
      const types: CompType[] = ["dc_motor", "fan", "water_pump", "buzzer", "led", "electromagnet", "vibration_motor", "solenoid", "speaker", "dc_gear_motor"];
      const btn = seriesControl(t, "pushbutton", 2.7, -1.7, s.ctl ?? "Control Button");
      transistorLoad(t, btn, "B", types[t.i] ?? "dc_motor", s.out ?? "Load");
    },
  },
  {
    id: "relay-button", name: "Relay Switch (click!)", minBand: 2,
    control: "hold the button under the bench — listen for the relay click in your mind",
    expected: (s) => `Run → green NC LED ON, ${s.out ?? "load"} OFF. Hold button → relay clicks, load ON, green LED OFF.`,
    wiring: ["Button → relay SIG, relay VCC → + rail, GND → − rail.", "Relay COM → + rail, NO → load, NC → green indicator LED.", "A relay is an electrically-operated switch — isolation, no code."],
    challenge: "Relays switch mains in real life (teacher only!). Why is isolation safer than a transistor there?",
    scenarios: [
      S("Relay Lamp Switch", "Button clicks a relay to switch the lamp.", "Lamp LED", "Lamp Button"),
      S("Relay Motor Starter", "Relay starts the motor like factory machines.", "Motor", "Start Button"),
      S("Relay Pump Controller", "Relay controls the garden pump.", "Pump", "Pump Button"),
      S("Relay Fan Controller", "Fan switched through relay contacts.", "Fan", "Fan Button"),
      S("Relay Buzzer Alarm", "Relay alarm with NC safe indicator.", "Buzzer", "Alarm Button"),
      S("Relay Electromagnet Crane", "Crane magnet through relay contacts.", "Electromagnet", "Crane Button"),
      S("Relay Solenoid Door Lock", "Relay unlocks the solenoid door.", "Solenoid", "Unlock Button"),
      S("Relay Heater Model Switch", "Heater model switched by relay (LED load).", "Heater LED", "Heater Button"),
      S("Relay Gear Motor Drive", "Gear motor through relay contacts.", "Gear Motor", "Drive Button"),
      S("Relay Vibration Alert", "Vibration alert switched by relay.", "Vibration Motor", "Alert Button"),
    ],
    build: (t, s) => {
      // 5V relay coil + 5V loads: exact Battery Pack 5V always —
      // never the 3.7V LiPo / 6V AA rotation (coil may not pull in
      // at 3.7V; 6V over-feeds the 5V coil).
      t.src.type = "battery"; t.src.props = { label: "Battery Pack 5V", variant: "5V" };
      const types: CompType[] = ["led", "dc_motor", "water_pump", "fan", "buzzer", "electromagnet", "solenoid", "led", "dc_gear_motor", "vibration_motor"];
      const btn = seriesControl(t, "pushbutton", 2.7, -1.7, s.ctl ?? "Button");
      relayLoad(t, btn, "B", types[t.i] ?? "led", s.out ?? "Load", "Safe NC LED");
    },
  },
  {
    id: "ldr-night", name: "LDR Automatic Night Light", minBand: 1,
    control: "slide the LDR light slider under the bench down to night, up to day",
    expected: (s) => `Run in daylight → ${s.out ?? "lamp"} OFF, green day LED ON. Slide light down (night) → lamp ON automatically.`,
    wiring: ["LDR module VCC → + rail, GND → − rail, DO → relay SIG.", "Relay COM → + rail, NO → day LED, NC → night lamp.", "DO is HIGH in light, LOW in dark — relay NC inverts it. No code."],
    challenge: "Real street lights use exactly this. What happens on a cloudy day?",
    scenarios: [
      S("Automatic Street Light (No Code)", "Street light that switches itself at dusk.", "Street Lamp"),
      S("Automatic Garden Night Light", "Garden light wakes up at night.", "Garden Lamp"),
      S("Automatic Corridor Night Light", "Corridor lamp for safe walking at night.", "Corridor Lamp"),
      S("Automatic Porch Light", "Porch light on at dusk, off at dawn.", "Porch Lamp"),
      S("Automatic Staircase Night Light", "Stairs lit automatically after dark.", "Stair Lamp"),
      S("Automatic Temple Evening Lamp", "Evening lamp that lights itself.", "Temple Lamp"),
      S("Automatic Parking Night Light", "Parking area light for the night.", "Parking Lamp"),
      S("Automatic Balcony Night Light", "Balcony lamp switches with darkness.", "Balcony Lamp"),
      S("Automatic Hostel Corridor Light", "Hostel corridor night light.", "Hostel Lamp"),
      S("Automatic Farm Yard Light", "Farm yard light for night safety.", "Farm Lamp"),
    ],
    build: (t, s) => {
      // LDR module + 5V relay coil are 5V-class: exact 5V pack,
      // never 3.7V LiPo (coil) or 6V AA (module VCC).
      t.src.type = "battery"; t.src.props = { label: "Battery Pack 5V", variant: "5V" };
      const ldr = sensorPower(t, "ldr", 2.7, -1.7, "LDR Light Sensor", 800, "% light");
      // DO HIGH in light drives relay: NO = day LED, NC = night lamp.
      const relay = t.b.add("relay", 2.85, 0.55, { label: "Relay Module", variant: "5V coil" });
      t.b.wire(ldr, "DO", relay, "SIG", "#ffd60a");
      t.b.wire(t.bb, rp(t), relay, "VCC", "#e63946");
      t.b.wire(relay, "GND", t.bb, rm(t), "#111111");
      t.b.wire(t.bb, rp(t), relay, "COM", "#e63946");
      ledFrom(t, relay, "NO", 4.15, -1.15, "Day LED", "green");
      ledFrom(t, relay, "NC", 4.15, 0.85, s.out ?? "Night Lamp", "amber");
    },
  },
  {
    id: "pir-motion", name: "PIR Motion Light/Alarm", minBand: 1,
    control: "slide the PIR motion slider under the bench up (someone walks past)",
    expected: (s) => `Run → quiet, nobody there. Slide motion up → ${s.out ?? "light"} ON. Slide back down → OFF.`,
    wiring: ["PIR VCC → + rail, GND → − rail, OUT → 1k → transistor base.", "Load + → + rail, load − → collector, emitter → − rail.", "PIR OUT goes HIGH when it sees body heat move."],
    challenge: "PIR sensors ignore still people. Why do classroom lights sometimes switch off during silent reading?",
    scenarios: [
      S("Motion Sensor Corridor Light", "Corridor light follows people automatically.", "Corridor LED"),
      S("Motion Alarm Buzzer", "Intruder motion sets off the buzzer.", "Alarm Buzzer"),
      S("Motion Garden Light", "Garden light wakes when someone enters.", "Garden LED"),
      S("Motion Staircase Light", "Stairs light up as you climb.", "Stair LED"),
      S("Motion Parking Light", "Parking light for arriving cars and people.", "Parking LED"),
      S("Motion Classroom Light", "Classroom light on when students enter.", "Class LED"),
      S("Motion Washroom Light", "Washroom light without touching a switch.", "Washroom LED"),
      S("Motion Shop Entry Buzzer", "Shopkeeper hears customers enter.", "Entry Buzzer"),
      S("Motion Hostel Corridor Light", "Hostel corridor motion light.", "Hostel LED"),
      S("Motion Farm Shed Alarm", "Shed motion alarm for the farm.", "Shed Buzzer"),
    ],
    build: (t, s) => {
      // HC-SR501 spec is 4.5–20V (its exact spec says so): exact
      // 5V pack, never the 3.7V LiPo rotation.
      t.src.type = "battery"; t.src.props = { label: "Battery Pack 5V", variant: "5V" };
      const pir = sensorPower(t, "pir_sensor", 2.7, -1.7, "PIR Motion Sensor", 80, "% motion");
      // Label truth: …Buzzer scenarios get a buzzer, …LED an LED.
      transistorLoad(t, pir, "OUT", (s.out ?? "").endsWith("Buzzer") ? "buzzer" : "led", s.out ?? "Motion LED");
    },
  },
  {
    id: "ir-near", name: "IR Obstacle / Hand Sensor", minBand: 1,
    control: "slide the IR near slider under the bench up (hand comes near)",
    expected: (s) => `Run → clear, green LED ON. Slide near up → ${s.out ?? "alarm"} ON, green OFF. FC-51 OUT is LOW when near.`,
    wiring: ["IR VCC → + rail, GND → − rail, OUT → relay SIG.", "Relay COM → + rail, NO → clear LED, NC → alarm load.", "FC-51 OUT: HIGH = clear, LOW = obstacle near. Relay inverts."],
    challenge: "Cover the IR sensor with your hand in real life — same effect as the slider. Why?",
    scenarios: [
      S("Hand-Wave Tap Light", "Wave your hand, light responds — touchless.", "Tap LED"),
      S("Obstacle Warning Buzzer", "Robot obstacle warning without a brain.", "Warning Buzzer"),
      S("Automatic Dustbin Light", "Hand near the bin lights the lid lamp.", "Bin LED"),
      S("Parking Reverse Buzzer", "Wall near behind the car — buzzer warns.", "Reverse Buzzer"),
      S("Door Entry IR Bell", "Visitor breaks the IR beam — bell rings.", "Entry Buzzer"),
      S("Conveyor Item Counter Light", "Each item passing flashes the counter light.", "Counter LED"),
      S("Hand Sanitizer Trigger Light", "Hand under the dispenser lights up.", "Dispenser LED"),
      S("Lift Door Obstacle Buzzer", "Something in the lift door — buzzer warns.", "Door Buzzer"),
      S("Water Tap Hand Sensor Light", "Touchless tap indicator light.", "Tap LED"),
      S("Shelf Guard IR Alarm", "Hand reaching for the shelf triggers alarm.", "Shelf Buzzer"),
    ],
    build: (t, s) => {
      // FC-51 module + 5V relay coil are 5V-class: exact 5V pack,
      // never 3.7V LiPo (coil) or 6V AA (module VCC).
      t.src.type = "battery"; t.src.props = { label: "Battery Pack 5V", variant: "5V" };
      const ir = sensorPower(t, "ir_sensor", 2.7, -1.7, "IR Near Sensor", 80, "% near");
      // Label truth: …Buzzer scenarios get a buzzer, …LED an LED.
      relayAlarm(t, ir, "OUT", (s.out ?? "").endsWith("Buzzer") ? "buzzer" : "led", s.out ?? "Alarm", "Clear LED");
    },
  },
  {
    id: "sensor-switch", name: "Sensor Switch (soil/rain/flame/touch…)", minBand: 2,
    control: "slide the sensor slider under the bench across its threshold",
    expected: (s) => s.title.startsWith("Soil")
      ? "Run → soil moist, green Moist OK LED ON. Slide soil moisture DOWN (dry) → Watering LED ON. FC-28 DO is HIGH dry, LOW wet."
      : /Water Level|Clap|Touch/.test(s.title)
        ? `Run → normal, ${s.out ?? "output"} OFF. Slide the sensor up → transistor switches ${s.out ?? "output"} ON. Slide back down → OFF.`
        : `Run → normal, green Normal LED ON, alarm OFF. Slide the sensor up → ${s.out ?? "output"} reacts and the green LED goes OFF. Polarity is real-part truth.`,
    wiring: ["Sensor VCC/+ → + rail, GND/− → − rail.", "Sensor DO/OUT/S → relay SIG or transistor base (1k).", "Active-low sensors (soil/rain/flame/hall) use relay NC inversion."],
    challenge: "Which of these sensors would you trust with real water/fire? What must a teacher check first?",
    scenarios: [
      S("Soil Dry Pump Light (No Code)", "Dry soil lights the watering reminder.", "Watering LED"),
      S("Rain Alert Buzzer (No Code)", "Rain on the sensor plate buzzes indoors.", "Rain Buzzer"),
      S("Flame Alert Buzzer (Simulated)", "Simulated flame sensor alarm — never real fire.", "Flame Buzzer"),
      S("Water Level Full Light (No Code)", "Water touching the probe lights FULL.", "Full LED"),
      S("Magnet Hall Sensor Light", "Magnet near the hall sensor lights up.", "Magnet LED"),
      S("Gas Alert Buzzer (Simulated)", "Simulated gas sensor alarm buzzer.", "Gas Buzzer"),
      S("Clap Sound Light (No Code)", "Loud clap lights the lamp via transistor.", "Clap LED"),
      S("Vibration Theft Buzzer", "Shake the cycle — vibration alarm sounds.", "Theft Buzzer"),
      S("Touch Pad Lamp (No Code)", "Touch the pad, lamp lights. No button!", "Touch LED"),
      S("Break-Beam Door Alarm", "Break the invisible beam — alarm rings.", "Beam Buzzer"),
    ],
    build: (t, s) => {
      // Sensor modules + 5V relay coil are 5V-class (A3144 needs
      // 4.5V+): exact 5V pack, never 3.7V LiPo / 6V AA rotation.
      t.src.type = "battery"; t.src.props = { label: "Battery Pack 5V", variant: "5V" };
      const kinds: Array<{ type: CompType; label: string; unit: string; pin: string; mode: "relay" | "transistor"; load: CompType }> = [
        { type: "soil_moisture", label: "Soil Moisture FC-28", unit: "% wet", pin: "DO", mode: "relay", load: "led" },
        { type: "rain_sensor", label: "Rain Sensor FC-37", unit: "% wet", pin: "DO", mode: "relay", load: "buzzer" },
        { type: "flame_smoke", label: "Flame Sensor KY-026 (sim)", unit: "% flame", pin: "DO", mode: "relay", load: "buzzer" },
        { type: "water_level", label: "Water Level HW-038", unit: "% full", pin: "S", mode: "transistor", load: "led" },
        { type: "hall_sensor", label: "Hall Sensor A3144", unit: "% magnet", pin: "OUT", mode: "relay", load: "led" },
        { type: "mq2_gas", label: "MQ-2 Gas Sensor (sim)", unit: "% gas", pin: "DO", mode: "relay", load: "buzzer" },
        { type: "sound_ky038", label: "Sound Sensor KY-038", unit: "% loud", pin: "AO", mode: "transistor", load: "led" },
        { type: "vibration_sensor_sw420", label: "Vibration SW-420", unit: "% shake", pin: "DO", mode: "relay", load: "buzzer" },
        { type: "ttp223_touch", label: "TTP223 Touch Pad", unit: "% touch", pin: "IO", mode: "transistor", load: "led" },
        { type: "break_beam_sensor", label: "IR Break-Beam Receiver", unit: "% blocked", pin: "OUT", mode: "relay", load: "buzzer" },
      ];
      const k = kinds[t.i] ?? kinds[0]!;
      // Soil: normal = moist (slider 620), dry = slide DOWN. FC-28 DO
      // is HIGH dry / LOW wet, so watering LED sits on relay NO.
      const sensor = sensorPower(t, k.type, 2.7, -1.7, k.label, t.i === 0 ? 620 : 80, k.unit);
      if (t.i === 0) relayLoad(t, sensor, k.pin, k.load, s.out ?? "Output", "Moist OK LED");
      else if (k.mode === "relay") relayAlarm(t, sensor, k.pin, k.load, s.out ?? "Output", "Normal LED");
      else transistorLoad(t, sensor, k.pin, k.load, s.out ?? "Output");
    },
  },
  {
    id: "rgb-mixer", name: "RGB Colour Mixer Switches", minBand: 1,
    control: "flip the Red, Green and Blue switches under the bench in combinations",
    expected: () => "Run → flip R/G/B switches: 7 colours from 3 switches (R+G=yellow, R+B=magenta, G+B=cyan, all=white).",
    wiring: ["Battery + → each colour switch A.", "Switch B → 220Ω → RGB R/G/B pin.", "RGB common GND → − rail. Colour mixing with switches only."],
    challenge: "List all 8 switch combinations and their colours. Which one is OFF?",
    scenarios: [
      S("RGB Colour Mixer Lamp", "Mix red, green, blue light with switches.", "RGB Lamp"),
      S("Festival RGB Light Mixer", "Festival colours from three switches.", "RGB Lamp"),
      S("Stage RGB Colour Mixer", "Stage colour mixing, the simple way.", "RGB Lamp"),
      S("Aquarium RGB Light Mixer", "Fish tank colour moods by switch.", "RGB Lamp"),
      S("Diwali RGB Diya Mixer", "Colour-changing diya with switches.", "RGB Diya"),
      S("Classroom Colour Theory Mixer", "Light colour theory you can touch.", "RGB Lamp"),
      S("Garden RGB Light Mixer", "Garden colours for the evening.", "RGB Lamp"),
      S("Party RGB Light Mixer", "Party light colours on demand.", "RGB Lamp"),
      S("Sign Board RGB Mixer", "Shop sign colours by switch.", "RGB Sign"),
      S("Night Lamp RGB Mixer", "Night lamp in your favourite colour.", "RGB Lamp"),
    ],
    build: (t, s) => {
      const rgb = t.b.add("rgb_led", 4.15, -0.6, { label: s.out ?? "RGB LED" });
      t.b.wire(rgb, "GND", t.bb, rm(t), "#111111");
      const chans: Array<[string, string, number]> = [["R", "Red Switch", -1.9], ["G", "Green Switch", -0.85], ["B", "Blue Switch", 0.2]];
      for (const [pin, label, z] of chans) {
        const sw = seriesControl(t, "switch", 2.45, z, label);
        const res = t.b.add("resistor", 3.35, z + 0.55, { resistance: 220, label: `${pin} Resistor` });
        t.b.wire(sw, "B", res, "A", "#ffd60a");
        t.b.wire(res, "B", rgb, pin, "#f4a261");
      }
    },
  },
  {
    id: "special-parts", name: "Special Parts (diode/fuse/regulator/555/display…)", minBand: 2,
    control: "use the switch/button/slider named on the bench under the bench",
    expected: (s) => s.title.startsWith("555")
      ? "Run → flip the Power Switch ON: the NE555 blinks the LED by itself, no code. Slide the 555 Hz slider to change blink speed. Switch OFF → dark."
      : `Run → ${s.use}`,
    wiring: ["Battery + → + rail, battery − → − rail (9V for the regulator project).", "Special part in series/parallel exactly as the card preview lists. 555 project: switch → VCC, GND → − rail, RESET → + rail, OUT → 220Ω → LED → − rail.", "Output returns to − rail. No board, no code."],
    challenge: "Explain this part's one job in one sentence to your partner.",
    scenarios: [
      S("Diode Direction Tester Light", "LED lights only when the diode faces the right way.", "Tester LED", "Test Switch"),
      S("Fuse Protection Light", "Fuse in series protects the LED circuit.", "Protected LED", "Power Switch"),
      S("7805 Regulator LED Supply", "9V battery regulated down to 5V for the LED.", "Regulated LED", "Power Switch"),
      S("DIP Switch Code Light", "LED starts ON (DIP switch 1 closed). Slide the DIP mask to an even number — switch 1 opens, LED OFF. Odd mask — ON again.", "Code LED"),
      S("Flex Bend Sensor Light", "Bend the flex sensor slider — transistor lights up.", "Bend LED"),
      S("Force Press Sensor Light", "Press harder (slider) — light switches on.", "Press LED"),
      S("Temperature Thermistor Light", "Hotter (slider) — thermistor circuit lights up.", "Heat LED"),
      S("555 Timer Blinker Light (No Code)", "The NE555 timer chip blinks the LED by itself — the classic no-microcontroller flasher.", "Blinker LED", "Power Switch"),
      S("Seven-Segment Digit Switches", "Flip segment switches to draw digits 0–9.", "Digit Display"),
      S("Traffic Light Three Switches", "Red, amber, green — you are the traffic controller.", "Traffic Light"),
    ],
    build: (t, s) => {
      switch (t.i) {
        case 0: {
          const sw = seriesControl(t, "switch", 2.45, -1.6, s.ctl ?? "Test Switch");
          const diode = t.b.add("diode_1n4007", 3.3, -1.6, { label: "Diode 1N4007" });
          t.b.wire(sw, "B", diode, "anode", "#ffd60a");
          ledFrom(t, diode, "cathode", 4.3, -0.6, s.out ?? "LED");
          break;
        }
        case 1: {
          const sw = seriesControl(t, "switch", 2.45, -1.6, s.ctl ?? "Power Switch");
          const fuse = t.b.add("fuse_glass", 3.3, -1.6, { label: "Glass Fuse 1A" });
          t.b.wire(sw, "B", fuse, "A", "#ffd60a");
          ledFrom(t, fuse, "B", 4.3, -0.6, s.out ?? "LED");
          break;
        }
        case 2: {
          const reg = t.b.add("voltage_regulator_7805", 2.85, -1.2, { label: "Regulator LM7805" });
          const sw = t.b.add("switch", 1.55, -1.2, { label: s.ctl ?? "Power Switch" });
          t.b.wire(t.src, "+", sw, "A", "#e63946");
          t.b.wire(sw, "B", reg, "IN", "#e63946");
          t.b.wire(reg, "GND", t.bb, rm(t), "#111111");
          ledFrom(t, reg, "OUT", 4.15, -0.5, s.out ?? "LED");
          break;
        }
        case 3: {
          // Mask 5 (value 341/1023×15) = switches 1+3 closed, so
          // the LED is ON at Run; even mask opens switch 1 → OFF.
          // (value 0 = mask 0 left the LED dead at every slider end.)
          const dip = t.b.add("dip_switch", 2.7, -1.2, { label: "DIP Switch (slide mask)", value: 341, unit: "mask", vmin: 0, vmax: 15 });
          t.b.wire(t.bb, rp(t), dip, "1", "#e63946");
          ledFrom(t, dip, "16", 4.15, -0.5, s.out ?? "LED");
          break;
        }
        case 4: case 5: case 6: {
          const kinds: Array<[CompType, string, string]> = [
            ["flex_sensor", "Flex Bend Sensor", "% bend"],
            ["force_sensor_fsr", "FSR Force Sensor", "% press"],
            ["ntc_thermistor", "NTC Thermistor 10k", "% hot"],
          ];
          const [type, label, unit] = kinds[t.i - 4] ?? kinds[0]!;
          const sensor = t.b.add(type, 2.7, -1.7, { label, value: 80, unit, vmin: 0, vmax: 100 });
          t.b.wire(t.bb, rp(t), sensor, "A", "#e63946");
          transistorLoad(t, sensor, "B", "led", s.out ?? "LED");
          break;
        }
        case 7: {
          // NE555 astable blinker: the classic no-microcontroller
          // flasher. Power switch feeds VCC; RESET tied HIGH (never
          // floating on a real bench); OUT drives the LED through
          // 220Ω. Hz slider stands in for the timing resistors +
          // capacitor (labelled on the part).
          const sw = seriesControl(t, "switch", 2.45, -1.9, s.ctl ?? "Power Switch");
          const timer = t.b.add("timer_ne555", 2.95, -0.55, { label: "NE555 Timer (Hz slider)", value: 2, unit: "Hz", vmin: 1, vmax: 1000 });
          t.b.wire(sw, "B", timer, "VCC", "#e63946");
          t.b.wire(timer, "GND", t.bb, rm(t), "#111111");
          t.b.wire(t.bb, rp(t), timer, "RESET", "#e63946");
          // Real astable topology: TRIG tied to THRESH, timing
          // capacitor to GND, R1 VCC→DIS, R2 DIS→THRESH. The Hz
          // slider stands in for the R/C values that set frequency.
          t.b.wire(timer, "TRIG", timer, "THRESH", "#ffd60a");
          const cap = t.b.add("capacitor", 2.95, 0.85, { label: "Timing Capacitor" });
          t.b.wire(timer, "TRIG", cap, "A", "#ffd60a");
          t.b.wire(cap, "B", t.bb, rm(t), "#111111");
          const r1 = t.b.add("resistor", 1.85, -0.55, { resistance: 10000, label: "Timing Resistor R1 10k" });
          t.b.wire(timer, "VCC", r1, "A", "#e63946");
          t.b.wire(r1, "B", timer, "DIS", "#ffd60a");
          const r2 = t.b.add("resistor", 1.85, 0.35, { resistance: 47000, label: "Timing Resistor R2 47k" });
          t.b.wire(timer, "DIS", r2, "A", "#ffd60a");
          t.b.wire(r2, "B", timer, "THRESH", "#ffd60a");
          ledFrom(t, timer, "OUT", 4.3, -0.55, s.out ?? "Blinker LED");
          break;
        }
        case 8: {
          const seg = t.b.add("seven_segment", 4.15, -0.6, { label: s.out ?? "7-Segment Digit" });
          t.b.wire(seg, "COM", t.bb, rm(t), "#111111");
          const pins: Array<[string, number]> = [["a", -2.1], ["b", -1.45], ["c", -0.8], ["d", -0.15], ["e", 0.5], ["f", 1.15], ["g", 1.8]];
          for (const [pin, z] of pins) {
            const sw = seriesControl(t, "switch", 2.3, z, `Segment ${pin.toUpperCase()} Switch`);
            const res = t.b.add("resistor", 3.25, z, { resistance: 220, label: `Segment ${pin} Resistor` });
            t.b.wire(sw, "B", res, "A", "#ffd60a");
            t.b.wire(res, "B", seg, pin, "#f4a261");
          }
          break;
        }
        default: {
          const traffic = t.b.add("traffic_light_module", 4.15, -0.6, { label: s.out ?? "Traffic Light" });
          t.b.wire(traffic, "GND", t.bb, rm(t), "#111111");
          const chans: Array<[string, string, number]> = [["R", "Red Switch", -1.7], ["Y", "Amber Switch", -0.7], ["G", "Green Switch", 0.3]];
          for (const [pin, label, z] of chans) {
            const sw = seriesControl(t, "switch", 2.55, z, label);
            t.b.wire(sw, "B", traffic, pin, "#ffd60a");
          }
        }
      }
    },
  },
];

export const NOCODE_FAMILIES = FAMILIES.map((f) => ({ id: f.id, name: f.name, count: f.scenarios.length }));

export const NOCODE250: NoCodeProject[] = FAMILIES.flatMap((fam, fi) =>
  fam.scenarios.map((scen, i): NoCodeProject => {
    const band = BANDS[Math.max(fam.minBand, (fi + i) % 4)] ?? "Std 6–8";
    const build = (): Project => {
      const t = bench(scen.title, i, fam.id === "special-parts" && i === 2 ? "nine" : fam.source ?? "battery");
      t.band = band;
      fam.build(t, scen);
      forceExact5VForRatedLoads(t);
      return finish(t, fam.expected(scen), fam.wiring);
    };
    const probe = build();
    // Stored parts = exact take-this-part names (boss exact-variant
    // first), parity-checked against the bench in lessonsQa.
    const parts = [...new Set(probe.components.map((c) => exactPartName(c)))];
    return {
      title: scen.title,
      band,
      goal: `${scen.use} No microcontroller, no computer, no code — battery/solar power, a real ${fam.name.toLowerCase()} circuit, and your hands.`,
      parts,
      wiring: fam.wiring,
      challenge: fam.challenge,
      expected: fam.expected(scen),
      family: fam.name,
      build,
    };
  }),
);
