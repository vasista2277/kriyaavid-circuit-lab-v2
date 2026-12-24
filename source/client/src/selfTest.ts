// 206-part self-test harness (?selftest=206, hidden, unlinked from student
// navigation). For every part type in the live registry it drives the
// public bench store only: place -> unwired Run (must hard-block with
// named warnings, UNKNOWN/OFF) -> wire generically by pin roles ->
// live Run with a safe-default sketch -> disconnect mid-run (warning +
// UNKNOWN + Serial STALE, no fake data) -> edit-after-run (still STALE)
// -> reconnect (never resumes by itself) -> re-Run fresh.
// The harness never prints Serial itself and uses no simulator back door:
// Serial lines come only from the sketch running on the real netlist.
// Unknown pin role = BLOCKED with a named reason, never guessed.

import {
BOARD_LAYOUTS, BOARD_TYPES, COMP_DEFAULTS, COMP_META, ULTRASONIC_TYPES,
logicalBoardPin, nativeBoardPin, pinDefs,
quickConnectSuggestions, uid,
type Comp, type CompType, type Project,
} from "./circuit";

export type SelfTestStatus = "pass" | "fail" | "blocked";
export interface SelfTestResult {
  type: CompType;
  name: string;
  status: SelfTestStatus;
  reason: string;
  steps: string[];
}
export interface SelfTestReport {
  total: number;
  pass: number;
  fail: number;
  blocked: number;
  skipped: 0;
  running: boolean;
  startedAt: string;
  finishedAt: string | null;
  consoleErrors: number;
  results: SelfTestResult[];
}

declare global {
  interface Window {
    __KRIYAAVID_SELFTEST__?: SelfTestReport;
  }
}

export function selfTestRequested(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const v = new URLSearchParams(window.location.search).get("selftest");
    return v === "206";
  } catch {
    return false;
  }
}

/** Safe-default props, same defaults the palette placement uses. */
export function defaultProps(type: CompType): Comp["props"] {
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
  return props;
}

let seq = 0;
function mkComp(type: CompType, x: number, z: number, label?: string): Comp {
  seq += 1;
  return {
    id: `selftest-${type}-${seq}`, type, x, z,
    props: { ...defaultProps(type), ...(label ? { label } : {}) },
  };
}

export interface WiredBuild {
  project: Project;
  dutId: string;
  boardId: string;
  /** Wire whose removal disconnects the part under test mid-run. */
  disconnectWireId: string | null;
  blockedReason: string | null;
  notes: string[];
}

const OUTPUT_PINS = new Set([
  "OUT", "AO", "DO", "TX", "TXD", "ECHO", "DATA", "CLK", "DT", "SW", "X", "Y",
  "INT", "IRQ", "STATE", "BUSY", "OUTPUT", "LO+", "LO-", "SO", "MISO", "RO",
  "DOUT", "Q0", "Y1", "IO", "VOUT", "Vo", "SDO", "WIPER", "S", "PPS", "AUX",
  "TOUCH", "ALR", "ALRT", "QH", "QH_N", "OUT1", "OUT2", "CO", "SDI", "SIOD", "SIOC",
  "T_DO", "T_IRQ", "INT1", "INT2", "32K", "SQW", "Q7S", "DRDY", "GPIO1", "DAC_R", "DAC_L", "SPK_1", "SPK_2", "IO1", "IO2", "ADKEY1", "ADKEY2", "USB+", "USB-",
]);
const INPUT_PINS = new Set([
  "SIG", "DIN", "IN", "IN1", "IN2", "IN3", "IN4", "AIN1", "AIN2", "BIN1", "BIN2",
  "TRIG", "RX", "RXD", "STEP", "DIR", "CE", "CSN", "CS", "DC", "RST", "LOAD",
  "DI", "SI", "MOSI", "SCK", "CLK", "DIN", "DATA", "S0", "S1", "S2", "S3",
  "CH_PD", "DE", "RE", "THRESH", "R", "G", "B", "SH/LD", "SER", "CLK_INH",
  "CLK_EN", "IN1+", "IN1-", "IN2+", "IN2-", "M0", "M1", "SET", "ADDR", "ADR",
  "PS0", "PS1", "GAIN", "AR", "CDS", "BRK", "LED", "T_CLK", "T_CS", "T_DIN",
  "VSYNC", "HREF", "PCLK", "XCLK", "PWDN", "RESET", "DC", "XDA", "XCL", "CSB",
  "CTRL", "DIS", "BLK", "MS1", "MS2", "MS3", "SLP", "AD0", "MR", "XSHUT", "GPIO0", "GPIO2", "WP", "SDO",
]);

/**
 * Build a minimal safe wired circuit for one part type, generically by
 * pin roles: power to the correct rail (3V3 never to 5V), I2C to A4/A5,
 * UART crossed, motors through a driver module, relay contacts to a
 * model LED load, passives current-limited in series with an LED.
 * Quick-connect suggestions (the public one-click wiring logic) are
 * applied first; a role table covers pins quick-connect does not offer.
 * A pin with no known role blocks the part — it is never guessed.
 */
export function buildWiredProject(type: CompType): WiredBuild {
  seq = 0;
  const notes: string[] = [];
  const comps: Comp[] = [];
  const wires: Project["wires"] = [];
  const addWire = (from: Comp, fromPinIn: string, to: Comp, toPinIn: string) => {
    const fromPin = BOARD_LAYOUTS[from.type] ? nativeBoardPin(from.type, fromPinIn) : fromPinIn;
    const toPin = BOARD_LAYOUTS[to.type] ? nativeBoardPin(to.type, toPinIn) : toPinIn;
    if (wires.some((w) =>
      (w.from.comp === from.id && w.from.pin === fromPin && w.to.comp === to.id && w.to.pin === toPin) ||
      (w.to.comp === from.id && w.to.pin === fromPin && w.from.comp === to.id && w.from.pin === toPin))) return;
    wires.push({
      id: uid("wire"),
      from: { comp: from.id, pin: fromPin },
      to: { comp: to.id, pin: toPin },
      color: "#2d7bff",
    });
  };
  const wiredPins = (id: string) => {
    const set = new Set<string>();
    for (const w of wires) {
      if (w.from.comp === id) set.add(w.from.pin);
      if (w.to.comp === id) set.add(w.to.pin);
    }
    return set;
  };

  const isBoard = BOARD_TYPES.has(type);
  const board = isBoard
    ? mkComp(type, -2.75, -1.15, COMP_META[type].name)
    : mkComp("arduino_uno", -2.75, -1.15, "Controller Board");
  const breadboard = mkComp("breadboard", -0.65, 1.75, "Breadboard");
  comps.push(board, breadboard);
  addWire(board, "GND", breadboard, "-1");
  addWire(board, "5V", breadboard, "+1");

  const dut = isBoard ? board : type === "breadboard" ? breadboard : mkComp(type, 2.9, -1.3);
  if (!isBoard && type !== "breadboard") comps.push(dut);
  if (type === "breadboard") {
    // The breadboard under test is the bench breadboard itself; its rails
    // are wired to the board and a model LED plugs into the + rail.
    notes.push("breadboard rails wired to board 5V/GND");
  }

  const helper = (t: CompType, x: number, z: number, label?: string): Comp => {
    const c = mkComp(t, x, z, label);
    comps.push(c);
    return c;
  };
  /** Model LED load: pin -> 220Ω -> LED anode, cathode -> GND. */
  const ledLoad = (from: Comp, fromPin: string, x = 4.3, z = 0.9) => {
    const res = helper("resistor", x - 1.1, z);
    res.props = { resistance: 220 };
    const led = helper("led", x, z, "Model load LED");
    addWire(from, fromPin, res, "A");
    addWire(res, "B", led, "anode");
    addWire(led, "cathode", board, "GND");
    return led;
  };

  /** Sink LED load: 5V -> 220Ω -> LED anode, cathode -> source pin.
   *  For outputs that sink current (op-amp OUT, ESP GPIO, ESC OUT+). */
  const ledSinkLoad = (from: Comp, fromPin: string, x = 4.4, z = 0.9) => {
    // Model buzzer load: source -> 220Ω -> buzzer +, buzzer - -> GND.
    const res = helper("resistor", x - 1.1, z);
    res.props = { resistance: 220 };
    const buzzer = helper("buzzer", x, z, "Model load buzzer");
    addWire(from, fromPin, res, "A");
    addWire(res, "B", buzzer, "+");
    addWire(buzzer, "-", board, "GND");
    return buzzer;
  };

  // ---- category wiring that quick-connect alone cannot express ----------
  if (type === "breadboard") {
    ledLoad(breadboard, "+2", 4.4, -0.8);
  } else if (isBoard) {
    const pwmPin = `D${BOARD_LAYOUTS[type]?.pwm[0] ?? 9}`;
    ledLoad(board, pwmPin, 3.2, -1.1);
    notes.push(`board under test drives a model LED load from ${pwmPin} (${nativeBoardPin(type, pwmPin)})`);
  } else if (type === "dc_motor" || type === "dc_gear_motor") {
    const drv = helper("mosfet_module_irf520", 1.2, 0.6, "Motor driver (model)");
    addWire(drv, "OUT+", dut, "+");
    addWire(dut, "-", board, "GND");
    notes.push("motor driven through MOSFET driver module, never direct from a pin");
  } else if (type === "stepper_nema17") {
    const drv = helper("motor_driver_a4988", 1.1, 0.7, "Stepper driver (model)");
    addWire(drv, "1A", dut, "A+");
    addWire(drv, "1B", dut, "A-");
    addWire(drv, "2A", dut, "B+");
    addWire(drv, "2B", dut, "B-");
    notes.push("NEMA17 coils wired through A4988 driver");
  } else if (type === "brushless_motor") {
    const esc = helper("esc_30a", 1.1, 0.7, "ESC (model)");
    addWire(esc, "U", dut, "U");
    addWire(esc, "V", dut, "V");
    addWire(esc, "W", dut, "W");
    notes.push("brushless motor phases U/V/W driven through ESC model");
  } else if (type === "relay" || type === "relay_2channel" || type === "relay_4channel") {
    const channels = type === "relay" ? [""] : type === "relay_2channel" ? ["1", "2"] : ["1", "2", "3", "4"];
    channels.forEach((ch, i) => {
      addWire(board, "5V", dut, `COM${ch}`);
      ledLoad(dut, `NO${ch}`, 4.4, -0.4 + i * 0.85);
    });
    notes.push("relay contacts switch a model LED load (COM=5V, NO->220Ω->LED)");
  } else if (
    type === "battery" || type === "aa_battery_pack" || type === "nine_volt_battery" ||
    type === "lipo_battery_37v" || type === "solar_panel" || type === "usb_c_power_module"
  ) {
    ledLoad(dut, "+", 4.4, -0.6);
    // LED cathode returns to the source -, not board GND: rewire last wire.
    const ledWire = wires[wires.length - 1];
    if (ledWire) ledWire.to = { comp: dut.id, pin: "-" };
    notes.push("power source feeds a current-limited model LED load");
  } else if (
    ["ntc_thermistor", "flex_sensor", "force_sensor_fsr", "photodiode_sensor"].includes(type)
  ) {
    const pins = pinDefs(type);
    addWire(board, "5V", dut, pins[0] ?? "A");
    const pull = helper("resistor", 4.3, -0.4);
    pull.props = { resistance: 10000 };
    addWire(dut, pins[1] ?? "B", board, "A0");
    addWire(dut, pins[1] ?? "B", pull, "A");
    addWire(pull, "B", board, "GND");
    notes.push("resistive sensor as a voltage divider into A0 with 10kΩ to GND");
  } else if (
    ["capacitor", "capacitor_ceramic_104", "capacitor_electrolytic_100uf"].includes(type)
  ) {
    const pins = pinDefs(type);
    const res = helper("resistor", 1.3, -1.3);
    res.props = { resistance: 220 };
    const led = helper("led", 4.4, -1.3, "Model load LED");
    addWire(board, "D9", res, "A");
    addWire(res, "B", led, "anode");
    addWire(led, "cathode", board, "GND");
    addWire(led, "anode", dut, pins[0] ?? "A");
    addWire(dut, pins[1] ?? "B", board, "GND");
    notes.push("capacitor across the model LED load (smoothing), current-limited");
  } else if (
    ["resistor", "diode_1n4007", "diode_1n4148", "diode_zener_5v1", "fuse_glass",
     "inductor_10uh"].includes(type)
  ) {
    const pins = pinDefs(type);
    const inPin = pins[0] ?? "A";
    const outPin = pins[1] ?? "B";
    if (type !== "resistor") {
      const res = helper("resistor", 1.3, -1.3);
      res.props = { resistance: 220 };
      addWire(board, "D9", res, "A");
      addWire(res, "B", dut, inPin);
    } else {
      addWire(board, "D9", dut, inPin);
    }
    const led = helper("led", 4.4, -1.3, "Model load LED");
    addWire(dut, outPin, led, "anode");
    addWire(led, "cathode", board, "GND");
    notes.push("passive in series, current-limited, driving a model LED");
  } else if (type === "transistor_2n2222" || type === "transistor_bc547" || type === "transistor_tip120") {
    const res = helper("resistor", 1.2, -0.4);
    res.props = { resistance: 1000 };
    addWire(board, "D9", res, "A");
    addWire(res, "B", dut, "B");
    const ledRes = helper("resistor", 3.1, -2.1);
    ledRes.props = { resistance: 220 };
    const led = helper("led", 4.4, -2.1, "Model load LED");
    addWire(board, "5V", ledRes, "A");
    addWire(ledRes, "B", led, "anode");
    addWire(led, "cathode", dut, "C");
    addWire(dut, "E", board, "GND");
    notes.push("transistor switches a model LED, base current-limited");
  } else if (type === "mosfet_irf540n" || type === "mosfet_2n7000") {
    const res = helper("resistor", 1.2, -0.4);
    res.props = { resistance: 220 };
    addWire(board, "D9", res, "A");
    addWire(res, "B", dut, "G");
    const pull = helper("resistor", 1.2, 0.5);
    pull.props = { resistance: 10000 };
    addWire(dut, "G", pull, "A");
    addWire(pull, "B", board, "GND");
    const ledRes = helper("resistor", 3.1, -2.1);
    ledRes.props = { resistance: 220 };
    const led = helper("led", 4.4, -2.1, "Model load LED");
    addWire(board, "5V", ledRes, "A");
    addWire(ledRes, "B", led, "anode");
    addWire(led, "cathode", dut, "D");
    addWire(dut, "S", board, "GND");
    notes.push("MOSFET switches a model LED, gate driven + pull-down");
  } else if (type === "optocoupler_pc817") {
    const res = helper("resistor", 1.2, -0.6);
    res.props = { resistance: 220 };
    addWire(board, "D9", res, "A");
    addWire(res, "B", dut, "A");
    addWire(dut, "K", board, "GND");
    const pull = helper("resistor", 3.2, -2.0);
    pull.props = { resistance: 10000 };
    addWire(board, "5V", pull, "A");
    addWire(pull, "B", dut, "C");
    addWire(dut, "E", board, "GND");
    addWire(dut, "C", board, "D2");
    notes.push("optocoupler LED current-limited, output pulled up to D2");
  } else if (type === "voltage_regulator_7805" || type === "regulator_ams1117_33") {
    addWire(board, "5V", dut, "IN");
    addWire(dut, "GND", board, "GND");
    const load = helper("ldr", 4.4, -1.2, "Model load sensor");
    addWire(dut, "OUT", load, "VCC");
    addWire(load, "GND", board, "GND");
    addWire(load, "AO", board, "A0");
    notes.push("regulator output powers a model sensor load");
  } else if (type === "buck_lm2596" || type === "boost_mt3608") {
    addWire(board, "5V", dut, "IN+");
    addWire(dut, "IN-", board, "GND");
    ledLoad(dut, "OUT+", 4.5, -1.0);
    const ledWire = wires[wires.length - 1];
    if (ledWire) ledWire.to = { comp: dut.id, pin: "OUT-" };
    notes.push("converter output feeds a current-limited model LED load");
  } else if (type === "esp8266_wifi") {
    addWire(board, "3.3V", dut, "3V3");
    addWire(dut, "GND", board, "GND");
    addWire(dut, "TX", board, "D2");
    addWire(board, "D3", dut, "RX");
    addWire(dut, "D1", board, "D4"); // ESP GPIO model output read back on D4
    const btn = helper("pushbutton", 4.4, -0.2, "Model button");
    addWire(dut, "D2", btn, "A");
    addWire(btn, "B", board, "GND");
    const pot = helper("potentiometer", 4.4, 0.9, "Model analog source");
    addWire(board, "3.3V", pot, "A");
    addWire(pot, "B", board, "GND");
    addWire(pot, "WIPER", dut, "A0");
    notes.push("ESP8266 model: 3V3 only, UART crossed, D1 model LED, D2 button, A0 pot (virtual, no real network)");
  } else if (type === "opamp_lm358") {
    addWire(board, "5V", dut, "VCC");
    addWire(dut, "GND", board, "GND");
    const pot = helper("potentiometer", 1.2, -1.8, "Model input source");
    addWire(board, "5V", pot, "A");
    addWire(pot, "B", board, "GND");
    addWire(pot, "WIPER", dut, "IN1+");
    const r1 = helper("resistor", 3.0, -2.2);
    r1.props = { resistance: 10000 };
    const r2 = helper("resistor", 3.0, -1.2);
    r2.props = { resistance: 10000 };
    addWire(board, "5V", r1, "A");
    addWire(r1, "B", dut, "IN1-");
    addWire(dut, "IN1-", r2, "A");
    addWire(r2, "B", board, "GND");
    addWire(dut, "OUT1", board, "A0"); // comparator output read on A0
    notes.push("op-amp comparator: pot to IN+, 10k/10k divider reference to IN-, OUT to model LED");
  } else if (type === "esc_30a") {
    const motor = helper("brushless_motor", 4.6, -0.6, "Model brushless load");
    addWire(dut, "U", motor, "U");
    addWire(dut, "V", motor, "V");
    addWire(dut, "W", motor, "W");
    notes.push("ESC phases U/V/W drive a model brushless load");
  } else if (type === "tp4056_charger") {
    addWire(board, "5V", dut, "IN+");
    addWire(dut, "IN-", board, "GND");
    const cell = helper("lipo_battery_37v", 4.4, -2.0, "Model cell");
    addWire(dut, "BAT+", cell, "+");
    addWire(cell, "-", dut, "BAT-");
    ledLoad(dut, "OUT+", 4.5, -0.4);
    const ledWire = wires[wires.length - 1];
    if (ledWire) ledWire.to = { comp: dut.id, pin: "OUT-" };
    notes.push("charger IN from board, BAT to model cell, OUT to model LED load");
  }

  const project: Project = {
    name: `Selftest ${COMP_META[type].name}`,
    components: comps,
    wires,
    code: "",
    explanation: [],
  };

  // ---- quick-connect loop (public one-click wiring logic) -----------------
  for (let round = 0; round < 48; round++) {
    let applied = false;
    for (const comp of [...project.components]) {
      if (comp.id === board.id || comp.id === breadboard.id) continue;
      const suggestions = quickConnectSuggestions(project, comp.id);
      const seenPins = new Set<string>();
      for (const sug of suggestions) {
        if (seenPins.has(sug.fromPin)) continue;
        seenPins.add(sug.fromPin);
        if (wiredPins(comp.id).has(sug.fromPin)) continue;
        const target = project.components.find((c) => c.id === sug.toComp);
        if (!target) continue;
        if (sug.viaResistor) {
          const res = mkComp("resistor", comp.x - 1.35, comp.z);
          res.props = { resistance: 220 };
          project.components.push(res);
          addWire(target, sug.toPin, res, "A");
          addWire(res, "B", comp, sug.fromPin);
        } else {
          addWire(comp, sug.fromPin, target, sug.toPin);
        }
        applied = true;
        break; // one wire per round per part keeps suggestions fresh
      }
      if (applied) break;
    }
    if (!applied) break;
  }

  // ---- role-table fallback for pins quick-connect does not offer ----------
  const digitalPool = ["D2", "D4", "D7", "D8", "D12", "D3", "D5", "D6", "D9", "D10", "D11", "D13"];
  const analogPool = ["A0", "A1", "A2", "A3"];
  let di = 0;
  let ai = 0;
  const boardUsed = () => wiredPins(board.id);
  const nextDigital = (): string => {
    const used = boardUsed();
    while (di < digitalPool.length && used.has(digitalPool[di] ?? "")) di++;
    return digitalPool[Math.min(di++, digitalPool.length - 1)] ?? "D2";
  };
  const nextAnalog = (): string => {
    const used = boardUsed();
    while (ai < analogPool.length && used.has(analogPool[ai] ?? "")) ai++;
    return analogPool[Math.min(ai++, analogPool.length - 1)] ?? "A0";
  };

  let blockedReason: string | null = null;
  for (const comp of [...project.components]) {
    if (comp.id === board.id || comp.id === breadboard.id) continue;
    for (const pin of pinDefs(comp.type)) {
      if (wiredPins(comp.id).has(pin)) continue;
      // Optional-by-design pins: relay NC, driver spare outputs are wired
      // by category rules above when they are the part under test; helper
      // spare pins are left and Checks judges them honestly.
      if (/^NC\d?$/.test(pin)) continue;
      // Regulator outputs / unconnected pads / bus terminals: present
      // and labelled, never wired by the harness.
      if (["3Vo", "3VO", "1V8", "RD", "IRD", "NET", "IP+", "IP-", "V-LED", "LED-GND", "VL", "V+", "BAT+", "BAT-", "VIN-", "VIN+"].includes(pin)) continue;
      if (/^3V3_\d$/.test(pin)) continue;
      if (["SD0","SD1","SD2","SD3","CMD","CLK","RSV","RSV2"].includes(pin) && comp.type === "esp8266_wifi") continue;
      if (comp.type === "tcs34725_color" && pin === "3V3") continue;
      if (comp.type === "microwave_rcwl0516" && pin === "3V3") continue;
      if (comp.type === "fingerprint_sensor" && pin === "3V3") continue;
      // Duplicate GND hole is optional: one ground wire is the truth.
      if (/^GND\d$/.test(pin)) continue;
      // PCA9685 spare channels are optional outputs; CH0 gets the
      // model servo below, CH1-CH15 need no load to prove the part.
      if (/^CH(?:[1-9]|1[0-5])$/.test(pin)) continue;
      const role = (target: string) => addWire(comp, pin, board, target);
      if (pin === "VCC" || pin === "+5V" || pin === "5V" || pin === "VIN" || pin === "VDD" || pin === "VS") role("5V");
      else if (pin === "3V3") role("3.3V");
      else if (pin === "GND" || pin === "-" || pin === "S-GND") role("GND");
      else if (comp.type === "seven_segment" && (pin === "COM" || pin === "COM2")) role("GND");
      else if (/^K(?:[1-9]|10)$/.test(pin)) role("GND");
      else if ((/^[a-g]$/.test(pin) || pin === "dp") && comp.type === "seven_segment") role(nextDigital());
      else if (/^A(?:[1-9]|10)$/.test(pin) && comp.type === "led_bar_graph") role(nextDigital());
      else if (/^[1-6][ABY]$/.test(pin) || /^Q[0-9]$/.test(pin) || /^[A-H]$/.test(pin) && comp.type === "ic_74hc165") role(nextDigital());
      else if (/^D[0-7]$/.test(pin) && comp.type === "camera_module") role(nextDigital());
      else if (/^A[0-3]$/.test(pin) && (comp.type === "eeprom_at24c32" || comp.type === "ads1115_adc")) role(nextDigital());
      else if (/^D[0-8]$/.test(pin) && comp.type === "esp8266_wifi") role(nextDigital());
      else if (/^(?:9|1[0-6])$/.test(pin) && comp.type === "dip_switch") role("GND");
      else if (pin === "SDA") role("A4");
      else if (pin === "SCL") role("A5");
      else if (pin === "TX" || pin === "TXD") role(nextDigital());
      else if (pin === "RX" || pin === "RXD") role(nextDigital());
      else if (pin === "TRIG") role("D7");
      else if (pin === "ECHO") role("D8");
      else if (pin === "STBY" || pin === "CH_PD") role("5V");
      else if (pin === "OE" || pin === "EN") role("GND");
      else if (pin === "ENA" || pin === "ENB" || pin === "PWMA" || pin === "PWMB") role(nextDigital());
      else if (OUTPUT_PINS.has(pin) || INPUT_PINS.has(pin)) role(nextDigital());
      else if (/^(IN|AIN|BIN)\d$/.test(pin) || /^R\d$/.test(pin) || /^C\d$/.test(pin) ||
               /^S\d$/.test(pin) || /^[1-8]$/.test(pin)) role(nextDigital());
      else if (pin === "COM" || /^COM\d$/.test(pin)) role("5V");
      else if (pin === "NO" || /^NO\d$/.test(pin)) {
        ledLoad(comp, pin, 4.5, 0.2);
      } else if (/^OUT[13]$/.test(pin) || /^[AB]O1$/.test(pin)) {
        // H-bridge output pair drives a model DC motor.
        const pair = pin === "OUT1" ? "OUT2" : pin === "OUT3" ? "OUT4" : `${pin[0]}O2`;
        const motor = helper("dc_motor", 4.6, 0.4, "Model motor load");
        addWire(comp, pin, motor, "+");
        addWire(comp, pair, motor, "-");
        notes.push("driver output pair drives a model DC motor");
      } else if (/^OUT[24]$/.test(pin) || /^[AB]O2$/.test(pin)) {
        // Pair already wired by the OUT1/OUT3/AO1/BO1 branch; if not,
        // sink LED load so the pin is never left floating.
        if (!wiredPins(comp.id).has(pin)) ledSinkLoad(comp, pin, 4.5, 0.9);
      } else if (pin === "1A") {
        const stepper = helper("stepper_nema17", 4.6, 0.2, "Model stepper load");
        addWire(comp, "1A", stepper, "A+");
        addWire(comp, "1B", stepper, "A-");
        addWire(comp, "2A", stepper, "B+");
        addWire(comp, "2B", stepper, "B-");
        notes.push("stepper driver coils wired to a model NEMA17");
      } else if (pin === "OUT+") {
        ledSinkLoad(comp, pin, 4.5, 0.2);
      } else if (pin === "OUT-") role("GND");
      else if (pin === "CH0") {
        const servo = helper("servo", 4.5, -0.6 + Number(pin.slice(2)) * 0.7, "Model servo load");
        addWire(comp, pin, servo, "SIG");
        addWire(servo, "VCC", board, "5V");
        addWire(servo, "GND", board, "GND");
      } else if (pin === "anode") {
        const res = helper("resistor", comp.x - 1.35, comp.z);
        res.props = { resistance: 220 };
        addWire(board, nextDigital(), res, "A");
        addWire(res, "B", comp, pin);
      } else if (pin === "cathode") role("GND");
      else if (pin === "+" ) {
        const res = helper("resistor", comp.x - 1.35, comp.z);
        res.props = { resistance: 220 };
        addWire(board, nextDigital(), res, "A");
        addWire(res, "B", comp, pin);
      } else if (pin === "A" || pin === "B") {
        // Two-terminal input (switch/button): A to a digital input, B to GND.
        role(pin === "A" ? nextDigital() : "GND");
      } else if (pin === "1" || pin === "2" || pin === "3" || pin === "4") {
        role(pin === "1" ? "GND" : nextDigital());
      } else if (comp.id === dut.id && !blockedReason) {
        blockedReason = `pin ${pin} of ${COMP_META[type].name} has no known safe role — not guessed`;
      }
      void nextAnalog;
    }
  }

  project.code = safeSketch(project, board, dut);
  const dutWires = project.wires.filter((w) => w.from.comp === dut.id || w.to.comp === dut.id);
  const disconnect = dutWires.find((w) =>
    [w.from.pin, w.to.pin].some((p) => p === "VCC" || p === "3V3" || p === "GND" || p === "+" || p === "SIG" || p === "OUT"))
    ?? dutWires[0]
    ?? null;
  return {
    project,
    dutId: dut.id,
    boardId: board.id,
    disconnectWireId: disconnect?.id ?? null,
    blockedReason,
    notes,
  };
}

/** Safe-default sketch from the actual board wiring: reads input pins,
 *  drives output pins LOW (safe), prints one truthful line, then waits.
 *  Serial values are computed by the simulator from the real netlist. */
export function safeSketch(project: Project, board: Comp, dut: Comp): string {
  if (board.type === "raspberry_pi_4" || board.type === "raspberry_pi_5") {
    const name = COMP_META[dut.type].name.replace(/"/g, "");
    return [
      `# Selftest safe-default Python — ${name} (simulated Linux/gpiozero)`,
      "from gpiozero import LED",
      "import time",
      "led = LED(12)",
      "led.on()",
      `print("SELFTEST READY ${name} GPIO12 LED on")`,
      "while True:",
      `    print("SELFTEST ${name} wired, GPIO12 HIGH")`,
      "    time.sleep(30)",
      "",
    ].join("\n");
  }
  const reads: { pin: number; analog: boolean; label: string; pullup?: boolean }[] = [];
  const writes: number[] = [];
  const seen = new Set<string>();
  for (const w of project.wires) {
    const ends = [w.from, w.to];
    const boardEnd = ends.find((e) => e.comp === board.id);
    const otherEnd = ends.find((e) => e.comp !== board.id);
    if (!boardEnd || !otherEnd) continue;
    const other = project.components.find((c) => c.id === otherEnd.comp);
    if (!other || other.type === "breadboard") continue;
    const bp = logicalBoardPin(board.type, boardEnd.pin);
    if (bp === "5V" || bp === "3.3V" || bp === "GND" || bp === "A4" || bp === "A5") continue;
    if (seen.has(bp)) continue;
    seen.add(bp);
    const isAnalog = bp.startsWith("A");
    const num = isAnalog ? 14 + Number(bp.slice(1)) : Number(bp.slice(1));
    if (!Number.isFinite(num)) continue;
    if (OUTPUT_PINS.has(otherEnd.pin) || otherEnd.pin === "A" || otherEnd.pin === "COM") {
      reads.push({
        pin: num, analog: isAnalog, label: `${otherEnd.pin} on ${bp}`,
        pullup: otherEnd.pin === "A" || otherEnd.pin === "SW" || otherEnd.pin === "COM",
      });
    } else if (INPUT_PINS.has(otherEnd.pin) || otherEnd.pin === "B" || otherEnd.pin === "+") {
      if (!isAnalog) writes.push(num);
    } else if (isAnalog) {
      reads.push({ pin: num, analog: true, label: `${otherEnd.pin} on ${bp}` });
    }
  }
  const name = COMP_META[dut.type].name.replace(/"/g, "");
  const setupLines = [
    "  Serial.begin(9600);",
    ...writes.map((p) => `  pinMode(${p}, OUTPUT);`),
    ...reads.filter((r) => !r.analog).map((r) => `  pinMode(${r.pin}, ${r.pullup ? "INPUT_PULLUP" : "INPUT"});`),
    ...writes.map((p) => `  digitalWrite(${p}, LOW);`),
    `  Serial.println("SELFTEST READY ${name}");`,
  ];
  const loopLines = reads.length
    ? reads.map((r) => r.analog
      ? `  Serial.print("${r.label}="); Serial.println(analogRead(${r.pin - 14}));`
      : `  Serial.print("${r.label}="); Serial.println(digitalRead(${r.pin}));`)
    : [`  Serial.println("SELFTEST ${name} wired, outputs safe LOW");`];
  return [
    `// Selftest safe-default sketch — ${name} (KRIYAAVID Circuit Lab)`,
    "void setup() {",
    ...setupLines,
    "}",
    "void loop() {",
    ...loopLines,
    "  delay(30000);",
    "}",
    "",
  ].join("\n");
}

/** Unwired placement: board + breadboard (rails wired) + part, no wires
 *  to the part. Run must hard-block with named warnings. */
export function buildUnwiredProject(type: CompType): WiredBuild {
  seq = 100000;
  const isBoard = BOARD_TYPES.has(type);
  const board = isBoard
    ? mkComp(type, -2.75, -1.15, COMP_META[type].name)
    : mkComp("arduino_uno", -2.75, -1.15, "Controller Board");
  const breadboard = mkComp("breadboard", -0.65, 1.75, "Breadboard");
  const comps = [board, breadboard];
  const wires: Project["wires"] = [];
  if (!isBoard && type !== "breadboard") {
    wires.push(
      { id: uid("wire"), from: { comp: board.id, pin: "GND" }, to: { comp: breadboard.id, pin: "-1" }, color: "#111111" },
      { id: uid("wire"), from: { comp: board.id, pin: "5V" }, to: { comp: breadboard.id, pin: "+1" }, color: "#e63946" },
    );
  }
  const dut = isBoard ? board : type === "breadboard" ? breadboard : mkComp(type, 2.9, -1.3);
  if (!isBoard && type !== "breadboard") comps.push(dut);
  const project: Project = {
    name: `Selftest unwired ${COMP_META[type].name}`,
    components: comps,
    wires,
    code: (type === "raspberry_pi_4" || type === "raspberry_pi_5") ? [
      `# Selftest unwired — ${COMP_META[type].name} (simulated Linux/Python)`,
      "from gpiozero import LED",
      "import time",
      "led = LED(12)",
      `print("SELFTEST READY ${COMP_META[type].name}")`,
      "while True:",
      "    time.sleep(30)",
      "",
    ].join("\n") : [
      `// Selftest unwired — ${COMP_META[type].name}`,
      "void setup() {",
      "  Serial.begin(9600);",
      `  Serial.println("SELFTEST READY ${COMP_META[type].name.replace(/"/g, "")}");`,
      "}",
      "void loop() { delay(30000); }",
      "",
    ].join("\n"),
    explanation: [],
  };
  return {
    project, dutId: dut.id, boardId: board.id,
    disconnectWireId: null, blockedReason: null,
    notes: ["placed unwired"],
  };
}
