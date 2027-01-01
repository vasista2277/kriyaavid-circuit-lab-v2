// 100 NEW ready projects for the KRIYAAVID Circuit Lab Project
// Library (catalogue: 71 lessons + 30 classic + 100 new + 100 more
// + 7 examples + 10 Pi = 318). Original clean-room code from the
// 50-lane specs in ~/workspace/kriyaavid/space-100-projects/.
// Every project loads pre-wired + matching sketch.ino, runs with
// truthful Serial/output, and is simulated safely: GPS / RFID /
// Bluetooth / GSM / camera are simulated-only (no real network,
// accounts, cards, location or student data). LED projects always
// include a 220Ω series resistor; pumps/motors use driver/relay
// rules with safe OFF defaults and cutoffs. Std 3–12 · Bengaluru,
// Karnataka, India · kriyaavid@gmail.com · contact for price.

import { Builder, COMP_META, OLED_DECLS, OLED_SETUP, pinDefs, sensorReadCode, uartReadCode, type Comp, type CompType, type Project } from "./circuit";
import { withBenchParts, type Project30 } from "./projects30";

export type Project100 = Project30;

interface Bench { b: Builder; ard: Comp; bb: Comp; rail: number }
function bench(): Bench {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  return { b, ard: arduino, bb: breadboard, rail: 3 };
}
function rail(t: Bench): number { t.rail = t.rail >= 14 ? 3 : t.rail + 1; return t.rail; }
function power(t: Bench, c: Comp): void {
  if (c.type === "camera_module") t.b.wire(t.ard, "3.3V", c, "3V3", "#e63946");
  else if (["bme280_env","bmp280","mpu6050","rfid_rc522","nrf24l01_radio","wifi_esp01","apds9960_gesture"].includes(c.type)) t.b.wire(t.ard, "3.3V", c, "VCC", "#e63946"); // 3.3V-only chips
  else t.b.wire(t.bb, `+${rail(t)}`, c, "VCC", "#e63946");
  t.b.wire(c, "GND", t.bb, `-${rail(t)}`, "#111111");
}
function sensor(t: Bench, type: CompType, label: string, x: number, z: number,
  value: number, unit: string, vmin: number, vmax: number, pin = "A0", signal = "OUT"): Comp {
  const c = t.b.add(type, x, z, { label, value, unit, vmin, vmax });
  power(t, c);
  const pins = pinDefs(type);
  // Protocol truth: DHT DATA digital one-wire, TTP229 SCL+SDO serial,
  // I2C parts on SDA/SCL only (IRQ/INT digital status, never analog).
  if (type === "temp_humidity" || type === "dht11") {
    t.b.wire(c, "DATA", t.ard, pin.startsWith("D") ? pin : "D4", "#ffd60a");
  } else if (type === "keypad") {
    t.b.wire(t.ard, "D12", c, "SCL", "#9b5de5");
    t.b.wire(c, "SDO", t.ard, "D11", "#ffd60a");
  } else if (pins.includes("SDA") && pins.includes("SCL")) {
    t.b.wire(t.ard, "A4", c, "SDA", "#2d7bff");
    t.b.wire(t.ard, "A5", c, "SCL", "#9b5de5");
    if (pins.includes("IRQ")) t.b.wire(c, "IRQ", t.ard, "D12", "#8d99ae");
    if (pins.includes("INT")) t.b.wire(c, "INT", t.ard, "D12", "#8d99ae");
  } else {
    t.b.wire(c, signal, t.ard, pin, "#ffd60a");
  }
  // Companion required pins (MQ DO, HX711 SCK) must not float.
  for (const extra of ["SCK"]) {
    if (extra !== signal && pinDefs(type).includes(extra)) {
      t.b.wire(c, extra, t.ard, "D12", "#8d99ae");
    }
  }
  return c;
}
function i2cPart(t: Bench, type: CompType, label: string, x: number, z: number,
  value?: number, unit?: string, vmin?: number, vmax?: number): Comp {
  // Displays carry no slider value/unit (a display is an output, not a
  // sensor — a fake OLED slider was an output-truth fault).
  const isDisplay = COMP_META[type].kind === "display";
  const c = t.b.add(type, x, z, isDisplay ? { label } : { label, value, unit, vmin, vmax });
  power(t, c);
  t.b.wire(t.ard, "A4", c, "SDA", "#2d7bff");
  t.b.wire(t.ard, "A5", c, "SCL", "#9b5de5");
  if (pinDefs(type).includes("INT")) t.b.wire(c, "INT", t.ard, "D12", "#8d99ae");
  return c;
}
function led(t: Bench, pin: string, color: string, x: number, z: number, label: string): Comp {
  return t.b.ledCircuit(t.ard, t.bb, pin, x, z, color, rail(t), label);
}
function buzzer(t: Bench, pin = "D8", x = 4.15, z = 1.6): Comp {
  const c = t.b.add("buzzer", x, z, { label: "Buzzer" });
  t.b.wire(t.ard, pin, c, "+", "#2ec46b");
  t.b.wire(c, "-", t.bb, `-${rail(t)}`, "#111111");
  return c;
}
function servo(t: Bench, pin: string, x: number, z: number, label: string): Comp {
  const c = t.b.add("servo", x, z, { label, angle: 0 });
  t.b.wire(t.ard, pin, c, "SIG", "#ffd60a");
  power(t, c);
  return c;
}
function plusLoad(t: Bench, type: CompType, label: string, pin: string, x: number, z: number): Comp {
  const c = t.b.add(type, x, z, { label });
  // Arena v4 direct-GPIO fix: pin drives MOSFET SIG only; OUT+/OUT-
  // carry the motor/pump/fan current from the 5V rail.
  const drv = t.b.add("mosfet_module_irf520", x - 1.5, z, { label: "MOSFET Driver" });
  // Load current from a separate battery pack, never the board rail.
  const bat = t.b.add("battery", x - 1.5, z + 1.15, { label: "Load Battery Pack (separate)" });
  t.b.wire(t.ard, pin, drv, "SIG", "#ffd60a");
  t.b.wire(t.bb, `+${rail(t)}`, drv, "VCC", "#e63946");
  t.b.wire(bat, "+", drv, "VIN+", "#e63946");
  t.b.wire(drv, "GND", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(drv, "VIN-", bat, "-", "#111111");
  t.b.wire(bat, "-", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(drv, "OUT+", c, "+", "#f4a261");
  t.b.wire(c, "-", drv, "OUT-", "#111111");
  return c;
}
function button(t: Bench, pin: string, x: number, z: number, label: string): Comp {
  const c = t.b.add("pushbutton", x, z, { label });
  t.b.wire(t.ard, pin, c, "A", "#2d7bff");
  t.b.wire(c, "B", t.bb, `-${rail(t)}`, "#111111");
  return c;
}
function pot(t: Bench, pin: string, x: number, z: number, label: string, value = 720): Comp {
  const c = t.b.add("potentiometer", x, z, { label, value });
  power(t, c);
  t.b.wire(c, "OUT", t.ard, pin, "#ffd60a");
  return c;
}
function ultrasonic(t: Bench, x = 3.0, z = -2.0, distance = 18): Comp {
  const c = t.b.add("ultrasonic_hcsr04", x, z, { label: "Ultrasonic Sensor", distance });
  power(t, c);
  t.b.wire(t.ard, "D7", c, "TRIG", "#ffd60a");
  t.b.wire(c, "ECHO", t.ard, "D6", "#2ec46b");
  return c;
}
const ULTRA_READ = `  digitalWrite(7, LOW); delayMicroseconds(2);
  digitalWrite(7, HIGH); delayMicroseconds(10);
  digitalWrite(7, LOW);
  long duration = pulseIn(6, HIGH, 30000);
  bool known = duration > 0;
  int distance = known ? duration * 0.034 / 2 : -1;`;
function drivers(t: Bench): void {
  const drv = t.b.add("motor_driver", 2.55, 0.55, { label: "Motor Driver" });
  t.b.wire(t.ard, "D9", drv, "IN1", "#ffd60a");
  t.b.wire(t.ard, "D4", drv, "IN2", "#f4a261");
  t.b.wire(t.ard, "D10", drv, "IN3", "#2ec46b");
  t.b.wire(t.ard, "D8", drv, "IN4", "#2d7bff");
  // Motor supply from a separate battery pack; grounds common.
  const bat = t.b.add("battery", 2.55, 1.95, { label: "Motor Battery Pack (separate)" });
  t.b.wire(bat, "+", drv, "VCC", "#e63946");
  t.b.wire(drv, "GND", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(bat, "-", t.bb, `-${rail(t)}`, "#111111");
  const left = t.b.add("dc_motor", 4.15, 0.75, { label: "Left Motor" });
  t.b.wire(drv, "OUT1", left, "+", "#f4a261");
  t.b.wire(left, "-", drv, "OUT2", "#111111");
  const right = t.b.add("dc_motor", 4.15, 1.95, { label: "Right Motor" });
  t.b.wire(drv, "OUT3", right, "+", "#f4a261");
  t.b.wire(right, "-", drv, "OUT4", "#111111");
}
function relayLedLoad(t: Bench, label: string, shunt?: Comp): void {
  const relay = t.b.add("relay", 3.05, 0.75, { label: "Relay Module", variant: "5V coil" });
  t.b.wire(t.ard, "D8", relay, "SIG", "#ffd60a");
  power(t, relay);
  if (shunt) {
    // INA219 truth: the shunt sits IN SERIES with the load —
    // 5V rail -> VIN+, VIN- -> relay COM -> NO -> lamp -> GND.
    t.b.wire(t.bb, `+${rail(t)}`, shunt, "VIN+", "#e63946");
    t.b.wire(shunt, "VIN-", relay, "COM", "#f4a261");
  } else {
    t.b.wire(t.bb, `+${rail(t)}`, relay, "COM", "#e63946");
  }
  const lamp = t.b.add("led", 4.4, 1.35, { color: "white", label });
  const res = t.b.add("resistor", 3.45, 1.35, { resistance: 220 });
  t.b.wire(relay, "NO", res, "A", "#f4a261");
  t.b.wire(res, "B", lamp, "anode", "#f4a261");
  t.b.wire(lamp, "cathode", t.bb, `-${rail(t)}`, "#111111");
}
function rgbLed(t: Bench, label: string): Comp {
  const rgb = t.b.add("rgb_led", 4.15, -0.6, { label });
  const chans: Array<[string, string, number]> = [["D3", "R", -1.9], ["D5", "G", -0.6], ["D6", "B", 0.7]];
  for (const [pin, chan, z] of chans) {
    const res = t.b.add("resistor", 2.8, z, { resistance: 220 });
    t.b.wire(t.ard, pin, res, "A", "#ffd60a");
    t.b.wire(res, "B", rgb, chan, "#f4a261");
  }
  t.b.wire(rgb, "GND", t.bb, `-${rail(t)}`, "#111111");
  return rgb;
}
function uartModule(t: Bench, type: CompType, label: string, value: number, unit: string): Comp {
  const c = t.b.add(type, 2.9, -2.0, { label, value, unit, vmin: 0, vmax: 100 });
  if (type === "gsm_module") {
    // SIM800L virtual/offline, own ~4V supply, never board 5V (Arena v4).
    const bat = t.b.add("lipo_battery_37v", 2.9, -0.95, { label: "GSM 4V Supply (sim)" });
    t.b.wire(bat, "+", c, "VCC", "#e63946");
    t.b.wire(c, "GND", bat, "-", "#111111");
    t.b.wire(c, "GND", t.bb, `-${rail(t)}`, "#111111");
  } else power(t, c);
  // Real silk names: HC-05/HM-10 modules say TXD/RXD, GPS/GSM say TX/RX.
  const tx = type === "hc05_bluetooth" || type === "bluetooth_hm10" ? "TXD" : "TX";
  const rx = type === "hc05_bluetooth" || type === "bluetooth_hm10" ? "RXD" : "RX";
  // UART truth: module TX -> D10 (SoftwareSerial RX), D11 -> module RX.
  t.b.wire(c, tx, t.ard, "D10", "#2d7bff");
  if (type === "hc05_bluetooth") {
    // HC-05 RX logic is 3.3V: 1k/2k divider from board TX (D11).
    const d1 = t.b.add("resistor", 3.75, -1.45, { resistance: 1000, label: "RX Divider 1k" });
    const d2 = t.b.add("resistor", 4.6, -1.45, { resistance: 2000, label: "RX Divider 2k" });
    t.b.wire(t.ard, "D11", d1, "A", "#9b5de5");
    t.b.wire(d1, "B", c, rx, "#9b5de5");
    t.b.wire(c, rx, d2, "A", "#8d99ae");
    t.b.wire(d2, "B", t.bb, `-${rail(t)}`, "#111111");
  } else {
    t.b.wire(t.ard, "D11", c, rx, "#9b5de5");
  }
  if (type === "lora_module") {
    t.b.wire(c, "M0", t.bb, `-${rail(t)}`, "#111111");
    t.b.wire(c, "M1", t.bb, `-${rail(t)}`, "#111111");
    t.b.wire(c, "AUX", t.ard, "D12", "#8d99ae");
  }
  if (type === "hc05_bluetooth") {
    t.b.wire(c, "EN", t.bb, `-${rail(t)}`, "#111111");
    t.b.wire(c, "STATE", t.ard, "D2", "#2ec46b");
  }
  return c;
}
function finish(t: Bench, title: string, code: string, how: string[]): Project {
  return t.b.finish(title, code, [
    ...how,
    "Press ▶ Run, move the sliders / tap the buttons under the bench while it runs, then edit sketch.ino and Run again.",
  ]);
}
const head = (title: string, band: string) =>
  `// ${title} — KRIYAAVID (${band.replace("–", "-")}) · simulated safely, no real network/data\n`;

// ------------------------------------------------------------ spec shape
type Kind =
  | "analogAlert" | "analogDisplay" | "analogServo" | "analogPwm" | "digitalAlert"
  | "button" | "ultrasonic" | "dual" | "i2c" | "uart" | "rfid" | "motor"
  | "relay" | "rgb" | "custom";

interface Spec {
  title: string;
  band: string;
  goal: string;
  challenge: string;
  kind: Kind;
  /** primary part type + label */
  part?: CompType;
  partLabel?: string;
  signal?: string;
  /** slider start (0..1023) — chosen so Run visibly triggers */
  value?: number;
  unit?: string;
  lo?: number;
  hi?: number;
  threshold?: number;
  /** true: alert when value >= threshold; false: when below */
  above?: boolean;
  onMsg?: string;
  offMsg?: string;
  readName?: string;
  ledColor?: string;
  withBuzzer?: boolean;
  withDisplay?: boolean;
  part2?: CompType;
  part2Label?: string;
  value2?: number;
  mode?: string;
  custom?: (t: Bench, s: Spec) => Project;
  partsList?: string[];
  wiringList?: string[];
}

function partsOf(s: Spec): string[] {
  if (s.partsList) return s.partsList;
  const base = ["Controller Board", "Breadboard"];
  const name = (t?: CompType) => (t ? COMP_META[t].name : "");
  switch (s.kind) {
    case "analogAlert": case "digitalAlert":
      return [...base, name(s.part), "LED", "220Ω Resistor", ...(s.withBuzzer ? ["Buzzer"] : [])];
    case "analogDisplay": case "i2c":
      return [...base, name(s.part), "OLED", "LED", "220Ω Resistor"];
    case "analogServo":
      return [...base, name(s.part), "Servo SG90", "LED", "220Ω Resistor"];
    case "analogPwm":
      return [...base, name(s.part), s.mode === "fan" ? "Fan" : "LED + 220Ω Resistor"];
    case "button":
      return [...base, "Pushbutton", "LED", "220Ω Resistor", "Buzzer"];
    case "ultrasonic":
      return [...base, "Ultrasonic HC-SR04", "Servo SG90", "LED", "220Ω Resistor", "Buzzer"];
    case "dual":
      return [...base, name(s.part), name(s.part2), "Servo SG90", "OLED"];
    case "uart":
      return [...base, name(s.part), "LED", "220Ω Resistor", "Buzzer", "OLED"];
    case "rfid":
      return [...base, "RFID RC522 (sim)", "LED", "220Ω Resistor", "Buzzer"];
    case "motor":
      return [...base, name(s.part), "Motor Driver", "2× DC Motor"];
    case "relay":
      return [...base, name(s.part), "Relay Module", "LED Lamp", "220Ω Resistor"];
    case "rgb":
      return [...base, "RGB LED", "3× 220Ω Resistors", name(s.part) || "Potentiometer"];
    default:
      return [...base, ...(s.part ? [name(s.part)] : []), "LED", "220Ω Resistor"];
  }
}

function wiringOf(s: Spec): string[] {
  if (s.wiringList) return s.wiringList;
  const p = s.partLabel ?? "Sensor";
  switch (s.kind) {
    case "analogAlert": case "analogDisplay": case "analogServo": case "analogPwm": case "relay": {
      // Protocol truth (mirrors sensor()): I2C parts on A4/A5, DHT DATA
      // on D4, TTP229 keypad SCL/SDO — never a blanket "OUT → A0".
      const pins = s.part ? pinDefs(s.part) : [];
      const sensorLine = s.part === "temp_humidity" || s.part === "dht11"
        ? `${p} VCC → 5V rail, GND → GND rail, DATA → D4 (one-wire digital).`
        : s.part === "keypad"
          ? `${p} VCC → 5V rail, GND → GND rail, SCL ← D12, SDO → D11.`
          : pins.includes("SDA") && pins.includes("SCL")
            ? `${p} VCC → 5V rail, GND → GND rail, SDA → A4, SCL → A5 (I2C)${pins.includes("INT") || pins.includes("IRQ") ? ", INT/IRQ → D12" : ""}.`
            : `${p} VCC → 5V rail, GND → GND rail, ${s.signal ?? "OUT"} → A0.`;
      return [sensorLine,
        s.kind === "relay" ? "Relay SIG → D8, COM → 5V, NO → 220Ω → LED lamp → GND."
          : s.kind === "analogServo" ? "Servo SIG → D9, VCC/GND rails. Alert LED D8 through 220Ω."
          : s.kind === "analogDisplay" ? "OLED SDA → A4, SCL → A5. Alert LED D9 through 220Ω."
          : s.mode === "fan" ? "D9 → MOSFET Driver SIG only; fan +/− on driver OUT+/OUT− from the separate battery pack (pin never feeds the fan)."
          : "Output LED on D9 through 220Ω, cathode → GND rail."];
    }
    case "digitalAlert":
      return [s.part === "sound_sensor"
        ? `${p} VCC → 5V, GND → GND, OUT → A2 (analog audio envelope).`
        : `${p} VCC → 5V, GND → GND, OUT → D2 (digital${s.part === "ir_receiver" ? ", idle HIGH, pulses LOW" : ""}).`,
        "LED D9 through 220Ω; buzzer + → D8, − → GND."];
    case "button":
      return ["Button: D2 → leg A, leg B → GND (INPUT_PULLUP).", "LED D9 through 220Ω; buzzer + → D8, − → GND."];
    case "ultrasonic":
      return ["HC-SR04 VCC/GND rails, TRIG → D7, ECHO → D6.", "Servo SIG → D9. Warning LED D8 through 220Ω. Buzzer D11."];
    case "dual":
      return [`${p} OUT → A0, ${s.part2Label ?? "second sensor"} OUT → A1, VCC/GND rails.`,
        "Servo SIG → D9. OLED SDA → A4, SCL → A5."];
    case "i2c":
      return [`${p} + OLED share I2C: SDA → A4, SCL → A5, VCC/GND rails.`, "Alert LED D9 through 220Ω."];
    case "uart":
      return [`${p} VCC/GND rails, TX → D10, RX ← D11 (SoftwareSerial, simulated link only).`,
        "LED D9 through 220Ω, buzzer D8, OLED SDA A4 / SCL A5."];
    case "rfid":
      return ["RFID 3V3 → 3.3V (never 5V), GND → GND, SDA → D10, RST → D9, IRQ → D2.",
        "MISO → D12, MOSI → D11, SCK → D13. LED D8 through 220Ω, buzzer D7."];
    case "motor":
      return [s.mode === "line"
          ? "Left line sensor OUT → D2, right line sensor DO → D3 (digital), VCC/GND rails."
          : `${p} OUT → A0, VCC/GND rails.`,
        "Driver IN1 ← D9 PWM, IN2 ← D4 LOW, IN3 ← D10 PWM, IN4 ← D8 LOW; motor supply from the separate battery pack, motors on OUT1/OUT2 + OUT3/OUT4 (never direct from a pin or board rail)."];
    case "rgb":
      return ["D3 → 220Ω → R, D5 → 220Ω → G, D6 → 220Ω → B (PWM). RGB GND → GND rail.",
        `${p} OUT → A0, VCC/GND rails.`];
    default:
      return [`${p} wired as labelled on the bench; common GND rail.`,
        "Every LED in series with 220Ω; motors/pumps only through a driver/relay."];
  }
}

// ------------------------------------------------------------ builders
function buildSpec(s: Spec): Project {
  const t = bench();
  const lo = s.lo ?? 0;
  const hi = s.hi ?? 100;
  const unit = s.unit ?? "%";
  const thr = s.threshold ?? Math.round((lo + hi) / 2);
  const above = s.above ?? true;
  const readName = s.readName ?? "Value";
  const onMsg = s.onMsg ?? "ALERT";
  const offMsg = s.offMsg ?? "normal";
  const cond = above ? `value >= ${thr}` : `value < ${thr}`;
  const label = s.partLabel ?? "Sensor";
  // Default visible truth: Run starts in the NORMAL state (no alarm
  // screaming at switch-on); the student slides across the threshold
  // to trigger. Servo/PWM/RGB start mid-travel so motion is visible.
  const normalRaw = (() => {
    const q = above ? lo + (thr - lo) * 0.35 : hi - (hi - thr) * 0.35;
    return Math.max(0, Math.min(1023, Math.round(((q - lo) / Math.max(1, hi - lo)) * 1023)));
  })();
  const read = s.part ? sensorReadCode(s.part, "A0", lo, hi) : { decls: "", setup: "", expr: "0" };
  const decls = read.decls ? `${read.decls}\n` : "";
  const setupExtra = read.setup ? `${read.setup}\n  ` : "";

  switch (s.kind) {
    case "analogAlert": {
      sensor(t, s.part!, label, 2.95, -2.0, normalRaw, unit, lo, hi, "A0", s.signal ?? "OUT");
      led(t, "D9", s.ledColor ?? "red", 4.15, 0.35, "Alert LED");
      if (s.withBuzzer) buzzer(t, "D8", 4.15, 1.55);
      return finish(t, s.title, `${head(s.title, s.band)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - normal now, slide the ${label} ${above ? "up" : "down"} past ${thr} ${unit} to trigger"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool alert = known && (${cond});
  digitalWrite(9, alert ? HIGH : LOW);
  ${s.withBuzzer ? "if (alert) { tone(8, 988); } else { noTone(8); }\n  " : ""}if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - check sensor wiring/power");
    else { Serial.print("${readName}: "); Serial.print(value); Serial.print(" ${unit} - "); Serial.println(alert ? "${onMsg}" : "${offMsg}"); }
  }
  delay(450);
}
`, [`Starts normal; threshold is ${thr} ${unit} in sketch.ino — slide across it to trigger, back to clear.`]);
    }
    case "analogDisplay": {
      sensor(t, s.part!, label, 2.95, -2.0, normalRaw, unit, lo, hi, "A0", s.signal ?? "OUT");
      i2cPart(t, "oled_ssd1306", "OLED Display", 4.05, -0.55);
      led(t, "D9", s.ledColor ?? "amber", 4.15, 1.05, "Alert LED");
      return finish(t, s.title, `${head(s.title, s.band)}${decls}${OLED_DECLS}
int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} ready - normal now, slide the ${label} ${above ? "up" : "down"} past ${thr} ${unit}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool alert = known && (${cond});
  digitalWrite(9, alert ? HIGH : LOW);
  display.clearDisplay();
  display.setCursor(0, 0);
  if (!known) { display.println("${readName}: UNKNOWN"); display.println("check wiring"); }
  else {
    display.print("${readName}: "); display.print(value); display.println(" ${unit}");
    display.println(alert ? "${onMsg}" : "${offMsg}");
  }
  display.display();
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - check sensor wiring/power");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit} - "); Serial.println(alert ? "${onMsg}" : "${offMsg}"); }
  }
  delay(500);
}
`, ["OLED and Serial show the same computed value — never a frozen or invented reading. Starts normal; slide across the threshold to trigger."]);
    }
    case "analogServo": {
      sensor(t, s.part!, label, 2.95, -2.0, 560, unit, lo, hi, "A0", s.signal ?? "OUT");
      servo(t, "D9", 4.15, -0.7, "Servo");
      led(t, "D8", s.ledColor ?? "green", 4.15, 0.95, "Status LED");
      return finish(t, s.title, `${head(s.title, s.band)}${decls}#include <Servo.h>
Servo arm;
int lastValue = -9999;
void setup() { arm.attach(9); pinMode(8, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - slide the ${label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  int angle = known ? map(constrain(value, ${lo}, ${hi}), ${lo}, ${hi}, 10, 170) : 10;
  arm.write(angle);
  bool alert = known && (${cond});
  digitalWrite(8, alert ? HIGH : LOW);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - servo held safe");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit}  Servo "); Serial.print(angle); Serial.println(alert ? " deg - ${onMsg}" : " deg - ${offMsg}"); }
  }
  delay(400);
}
`, ["Servo angle is clamped to 10–170° so it never stalls against its end stops."]);
    }
    case "analogPwm": {
      const startRaw = s.mode === "theremin" ? 100 : 560;
      if (s.part === "potentiometer") pot(t, "A0", 2.95, -2.0, label, startRaw);
      else sensor(t, s.part!, label, 2.95, -2.0, startRaw, unit, lo, hi, "A0", s.signal ?? "OUT");
      if (s.mode === "fan") plusLoad(t, "fan", "Fan", "D9", 4.15, 0.2);
      else led(t, "D9", s.ledColor ?? "white", 4.15, 0.2, "Lamp LED");
      if (s.withBuzzer) buzzer(t, "D8", 4.15, 1.55);
      const toneLine = s.mode === "theremin"
        ? `  int freq = map(constrain(value, ${lo}, ${hi}), ${lo}, ${hi}, 220, 1180);\n  if (known && value > ${lo + Math.round((hi - lo) * 0.15)}) { tone(8, freq); } else { noTone(8); }\n`
        : "";
      return finish(t, s.title, `${head(s.title, s.band)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - slide the ${label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  int pwm = known ? map(constrain(value, ${lo}, ${hi}), ${lo}, ${hi}, 0, 255) : 0;
  analogWrite(9, pwm);
${toneLine}  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - output OFF");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit}  PWM "); Serial.println(pwm); }
  }
  delay(350);
}
`, ["PWM switches the output very fast; more ON-time = brighter/faster."]);
    }
    case "digitalAlert": {
      sensor(t, s.part!, label, 2.95, -2.0, 120, unit, 0, 100, s.part === "sound_sensor" ? "A2" : "D2", s.signal ?? "OUT");
      led(t, "D9", s.ledColor ?? "red", 4.15, 0.35, "Alert LED");
      buzzer(t, "D8", 4.15, 1.55);
      const activeLow = s.part === "ir_sensor" || s.part === "hall_sensor" || s.part === "ir_receiver";
      if (s.part === "sound_sensor") {
        // MAX9814 OUT is biased analog audio, not a digital level:
        // read the envelope on A0 and count clap edges with a
        // refractory gap, so one clap counts once.
        return finish(t, s.title, `${head(s.title, s.band)}int claps = 0;
bool wasLoud = false;
long lastClap = 0;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - quiet now, slide Sound up for a clap, back down, repeat"); }
void loop() {
  int level = map(analogRead(A2), 0, 1023, 0, 100);
  bool loud = level >= 65;
  digitalWrite(9, loud ? HIGH : LOW);
  if (loud && !wasLoud && millis() - lastClap > 350) {
    claps++; lastClap = millis();
    tone(8, 1046); delay(120); noTone(8);
    Serial.print("${onMsg} count="); Serial.println(claps);
  }
  if (!loud && wasLoud) Serial.println("${offMsg}");
  wasLoud = loud;
  delay(60);
}
`, ["Sound sensor OUT is analog audio (biased), read on A2 as an envelope; each loud edge counts one clap."]);
      }
      return finish(t, s.title, `${head(s.title, s.band)}bool wasActive = false;
void setup() { pinMode(2, INPUT); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - quiet now, slide the ${label} up to trigger"); }
void loop() {
  bool active = digitalRead(2) == ${activeLow ? "LOW" : "HIGH"};
  digitalWrite(9, active ? HIGH : LOW);
  if (active) { tone(8, 880); } else { noTone(8); }
  if (active != wasActive) { wasActive = active; Serial.println(active ? "${onMsg}" : "${offMsg}"); }
  delay(120);
}
`, [activeLow ? "This sensor OUT is active-LOW: LOW = triggered, HIGH = clear. Starts quiet; slide up to trigger." : "Digital OUT: HIGH = triggered. Starts quiet; slide up to trigger, down to clear."]);
    }
    case "button": {
      button(t, "D2", 2.95, -1.8, "Button");
      led(t, "D9", s.ledColor ?? "green", 4.15, -0.5, "LED");
      buzzer(t, "D8", 4.15, 1.1);
      const mode = s.mode ?? "counter";
      const bodies: Record<string, string> = {
        counter: `int count = 0;
bool wasPressed = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - tap the button under the bench"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    count++;
    digitalWrite(9, HIGH); tone(8, 1046); delay(160); noTone(8); digitalWrite(9, LOW);
    Serial.print("${readName}: "); Serial.println(count);
    if (count % 10 == 0) { Serial.println("${onMsg}"); }
  }
  wasPressed = pressed;
  delay(60);
}`,
        reaction: `void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - wait for the LED, then tap fast!"); }
void loop() {
  digitalWrite(9, LOW);
  Serial.println("WAIT for green...");
  delay(random(1200, 3200));
  if (digitalRead(2) == LOW) { Serial.println("TOO SOON - foul, try again"); delay(900); return; }
  digitalWrite(9, HIGH); tone(8, 1318); delay(120); noTone(8);
  long start = millis();
  Serial.println("GO! Tap the button!");
  while (digitalRead(2) == HIGH && millis() - start < 4000) { delay(5); }
  long reaction = millis() - start;
  digitalWrite(9, LOW);
  if (reaction >= 4000) { Serial.println("No tap - round timed out, no fake score"); }
  else { Serial.print("Reaction: "); Serial.print(reaction); Serial.println(reaction < 350 ? " ms - FAST!" : " ms - good, try again"); }
  delay(1200);
}`,
        dice: `int rolls = 0;
int tally[7] = {0, 0, 0, 0, 0, 0, 0};
void rollOnce() {
  for (int i = 0; i < 6; i++) { digitalWrite(9, i % 2); tone(8, 660 + i * 90); delay(90); }
  noTone(8);
  int face = random(1, 7);
  rolls++; tally[face] = tally[face] + 1;
  digitalWrite(9, HIGH);
  Serial.print("ROLL="); Serial.print(face); Serial.print("  total rolls="); Serial.print(rolls);
  Serial.print("  tally 1..6:");
  for (int f = 1; f <= 6; f++) { Serial.print(" "); Serial.print(tally[f]); }
  Serial.println("");
  delay(500); digitalWrite(9, LOW);
}
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - demo roll, then tap to roll"); rollOnce(); }
void loop() {
  if (digitalRead(2) == LOW) { rollOnce(); while (digitalRead(2) == LOW) { delay(20); } }
  else { delay(80); }
}`,
        morse: `void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - short tap = dot, long hold = dash"); }
void loop() {
  if (digitalRead(2) == LOW) {
    long start = millis();
    digitalWrite(9, HIGH); tone(8, 880);
    while (digitalRead(2) == LOW && millis() - start < 3000) { delay(5); }
    long held = millis() - start;
    digitalWrite(9, LOW); noTone(8);
    Serial.print(held < 300 ? "Dot .  (" : "Dash -  (");
    Serial.print(held); Serial.println(" ms)");
    delay(250);
  } else { delay(50); }
}`,
        simon: `int seq[6] = {0, 1, 0, 1, 1, 0};
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - watch the pattern, then tap it back"); }
void loop() {
  Serial.println("Watch: ");
  for (int i = 0; i < 6; i++) {
    digitalWrite(9, HIGH); tone(8, seq[i] ? 1046 : 659);
    Serial.print(seq[i] ? "HIGH " : "low ");
    delay(420); digitalWrite(9, LOW); noTone(8); delay(220);
  }
  Serial.println("");
  Serial.println("Your turn - tap the button 6 times (short=low, long=HIGH)");
  for (int i = 0; i < 6; i++) {
    while (digitalRead(2) == HIGH) { delay(20); }
    long start = millis(); digitalWrite(9, HIGH);
    while (digitalRead(2) == LOW && millis() - start < 2500) { delay(5); }
    digitalWrite(9, LOW);
    int got = (millis() - start) >= 350 ? 1 : 0;
    Serial.println(got == seq[i] ? "correct" : "wrong - watch again next round");
    delay(300);
  }
  Serial.println("Round complete");
  delay(1500);
}`,
        timer: `void countdown() {
  Serial.println("${onMsg}");
  for (int sec = 20; sec > 0; sec -= 5) {
    digitalWrite(9, HIGH); tone(8, 784); delay(180); noTone(8); digitalWrite(9, LOW);
    Serial.print(sec); Serial.println(" seconds - keep scrubbing!");
    delay(820);
  }
  tone(8, 1046); delay(350); tone(8, 1318); delay(450); noTone(8);
  Serial.println("${offMsg}");
}
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready"); countdown(); }
void loop() {
  if (digitalRead(2) == LOW) { countdown(); while (digitalRead(2) == LOW) { delay(20); } }
  else { delay(100); }
}`,
        notes: `int noteIndex = 0;
int notes[4] = {262, 294, 330, 349};
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - tap to play the next stair note"); }
void loop() {
  if (digitalRead(2) == LOW) {
    int freq = notes[noteIndex % 4];
    digitalWrite(9, HIGH); tone(8, freq);
    Serial.print("NOTE step "); Serial.print(noteIndex % 4 + 1); Serial.print("  FREQ="); Serial.print(freq); Serial.println("Hz");
    delay(320); noTone(8); digitalWrite(9, LOW);
    noteIndex++;
    while (digitalRead(2) == LOW) { delay(20); }
  } else { delay(60); }
}`,
        traffic: `void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - model only, not a real crossing signal"); }
void loop() {
  digitalWrite(9, LOW);
  Serial.println("STATE=GREEN - traffic go (tap button to request crossing)");
  bool requested = false;
  for (int i = 0; i < 30; i++) { if (digitalRead(2) == LOW) { requested = true; } delay(100); }
  if (!requested) { return; }
  Serial.println("STATE=YELLOW - slowing down");
  for (int i = 0; i < 4; i++) { digitalWrite(9, i % 2); tone(8, 659); delay(220); noTone(8); delay(120); }
  digitalWrite(9, HIGH);
  Serial.println("STATE=RED - cross now");
  for (int i = 0; i < 3; i++) { tone(8, 880); delay(200); noTone(8); delay(500); }
  delay(1200);
  Serial.println("STATE=GREEN again");
}`,
        flag: `bool wasPressed = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - press and hold the button"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  digitalWrite(9, pressed ? HIGH : LOW);
  if (pressed != wasPressed) { wasPressed = pressed; Serial.println(pressed ? "${onMsg}" : "${offMsg}"); }
  delay(80);
}`,
      };
      return finish(t, s.title, `${head(s.title, s.band)}${bodies[mode] ?? bodies.counter}
`, ["Tap the button under the bench (tap again to release). LED is current-limited by 220Ω."]);
    }
    case "ultrasonic": {
      ultrasonic(t, 2.9, -2.05, 90);
      servo(t, "D9", 4.15, -0.55, "Servo");
      led(t, "D8", s.ledColor ?? "red", 3.0, 1.0, "Warning LED");
      buzzer(t, "D11", 4.15, 1.55);
      const near = s.threshold ?? 30;
      return finish(t, s.title, `${head(s.title, s.band)}#include <Servo.h>
Servo arm;
int lastDistance = -9999;
void setup() { arm.attach(9); arm.write(0); pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(8, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - path clear now, slide distance below ${near} cm to trigger"); }
void loop() {
${ULTRA_READ}
  if (!known) {
    arm.write(0); digitalWrite(8, HIGH); noTone(11);
    if (lastDistance != -1) { lastDistance = -1; Serial.println("Distance UNKNOWN - hold safe (never assume clear or FREE)"); }
    delay(300);
  } else if (distance < ${near}) {
    arm.write(90); digitalWrite(8, HIGH); tone(11, 988);
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance "); Serial.print(distance); Serial.println(" cm - ${onMsg}"); }
    delay(250);
  } else {
    arm.write(0); digitalWrite(8, LOW); noTone(11);
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance "); Serial.print(distance); Serial.println(" cm - ${offMsg}"); }
    delay(300);
  }
}
`, ["Starts clear at 90 cm; slide the distance slider closer to trigger. pulseIn 0 = UNKNOWN: holds safe, never reports FREE/clear."]);
    }
    case "dual": {
      sensor(t, s.part!, label, 2.8, -2.1, 620, unit, lo, hi, "A0", s.signal ?? "OUT");
      sensor(t, s.part2!, s.part2Label ?? "Second Sensor", 2.8, -0.85, 380, unit, lo, hi, "A1", "OUT");
      servo(t, "D9", 4.2, -1.15, "Servo");
      i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, 0.55);
      const read2 = sensorReadCode(s.part2!, "A1", lo, hi);
      return finish(t, s.title, `${head(s.title, s.band)}${decls}${OLED_DECLS}
#include <Servo.h>
Servo arm;
int angle = 90;
int lastErr = -9999;
void setup() { arm.attach(9); arm.write(90); ${setupExtra}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} ready - slide both sensors"); }
void loop() {
  int left = ${read.expr};
  int right = ${read2.expr};
  bool known = left > -900 && right > -900;
  int err = known ? left - right : 0;
  if (known && err > 6 && angle < 160) { angle += 3; }
  if (known && err < -6 && angle > 20) { angle -= 3; }
  arm.write(angle);
  display.clearDisplay();
  display.setCursor(0, 0);
  if (!known) { display.println("${readName}: UNKNOWN"); }
  else {
    display.print("L "); display.print(left); display.print("  R "); display.println(right);
    display.print("Servo "); display.print(angle); display.println(" deg");
  }
  display.display();
  if (err != lastErr) {
    lastErr = err;
    if (!known) Serial.println("${readName}: UNKNOWN - servo held");
    else { Serial.print("${readName} L="); Serial.print(left); Serial.print(" R="); Serial.print(right); Serial.print(" ERR="); Serial.print(err); Serial.print(" ANGLE="); Serial.println(angle); }
  }
  delay(400);
}
`, ["Deadband ±6 stops hunting when both sides match; servo clamped 20–160°."]);
    }
    case "i2c": {
      i2cPart(t, s.part!, label, 2.85, -2.05, normalRaw, unit, lo, hi);
      i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.7);
      led(t, "D9", s.ledColor ?? "amber", 4.15, 0.85, "Alert LED");
      return finish(t, s.title, `${head(s.title, s.band)}${decls}${OLED_DECLS}
int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} ready - I2C bus SDA=A4 SCL=A5, normal now"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool alert = known && (${cond});
  digitalWrite(9, alert ? HIGH : LOW);
  display.clearDisplay();
  display.setCursor(0, 0);
  if (!known) { display.println("${readName}: UNKNOWN"); display.println("bus not answering"); }
  else {
    display.print("${readName}: "); display.print(value); display.println(" ${unit}");
    display.println(alert ? "${onMsg}" : "${offMsg}");
  }
  display.display();
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - I2C bus not answering, check SDA/SCL/power");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit} - "); Serial.println(alert ? "${onMsg}" : "${offMsg}"); }
  }
  delay(550);
}
`, ["Two I2C devices share SDA/SCL and read through the sensor library — never analogRead on SDA. Disconnect SDA/SCL and the reading is UNKNOWN."]);
    }
    case "uart": {
      uartModule(t, s.part!, label, normalRaw, unit);
      i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
      led(t, "D9", s.ledColor ?? "green", 4.15, 0.55, "Status LED");
      buzzer(t, "D8", 4.15, 1.7);
      const uart = uartReadCode(lo, hi);
      return finish(t, s.title, `${head(s.title, s.band)}${uart.decls}
${OLED_DECLS}
int lastValue = -9999;
bool wasAlert = false;
void setup() { pinMode(9, OUTPUT); ${uart.setup}
  ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - SIMULATED link only, no real network/account/data. Normal now, slide the ${label}"); }
void loop() {
  int value = ${uart.expr};
  bool known = value > -900;
  bool alert = known && (${cond});
  digitalWrite(9, alert ? HIGH : LOW);
  if (alert && !wasAlert) { tone(8, 1174); delay(140); noTone(8); }
  wasAlert = alert;
  display.clearDisplay();
  display.setCursor(0, 0);
  if (!known) { display.println("${readName}: UNKNOWN"); display.println("no packet"); }
  else {
    display.print("${readName}: "); display.print(value); display.println(" ${unit}");
    display.println(alert ? "${onMsg}" : "${offMsg}");
  }
  display.display();
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - no packet on the simulated UART link");
    else { Serial.print("${readName} (simulated) "); Serial.print(value); Serial.print(" ${unit} - "); Serial.println(alert ? "${onMsg}" : "${offMsg}"); }
  }
  delay(650);
}
`, ["Simulated module on SoftwareSerial D10/D11: the slider sends one packet byte per loop inside the Space only. Nothing is transmitted or stored."]);
    }
    case "rfid": {
      const rfid = t.b.add("rfid_rc522", 3.0, -1.75, { label: "RFID Reader (sim)", value: 120, unit: "% card", vmin: 0, vmax: 100 });
      t.b.wire(t.ard, "3.3V", rfid, "3V3", "#e63946");
      t.b.wire(rfid, "GND", t.bb, `-${rail(t)}`, "#111111");
      t.b.wire(t.ard, "D10", rfid, "SDA", "#ffd60a");
      t.b.wire(t.ard, "D9", rfid, "RST", "#f4a261");
      t.b.wire(rfid, "IRQ", t.ard, "D2", "#2d7bff");
      t.b.wire(rfid, "MISO", t.ard, "D12", "#2ec46b");
      t.b.wire(t.ard, "D11", rfid, "MOSI", "#9b5de5");
      t.b.wire(t.ard, "D13", rfid, "SCK", "#111111");
      led(t, "D8", "green", 4.2, 0.35, "Accepted LED");
      buzzer(t, "D7", 4.2, 1.55);
      return finish(t, s.title, `${head(s.title, s.band)}int accepted = 0;
bool wasCard = false;
void setup() { pinMode(2, INPUT); pinMode(8, OUTPUT); pinMode(10, OUTPUT); pinMode(9, OUTPUT); pinMode(11, OUTPUT); pinMode(13, OUTPUT); pinMode(12, INPUT); Serial.begin(9600); Serial.println("${s.title} - SIMULATED card, waiting now, slide it near the reader"); }
void loop() {
  bool card = digitalRead(2) == HIGH;
  digitalWrite(8, card ? HIGH : LOW);
  if (card && !wasCard) {
    accepted++;
    tone(7, 1320); delay(150); noTone(7);
    Serial.print("${onMsg} count="); Serial.println(accepted);
  } else if (!card && wasCard) {
    Serial.println("${offMsg}");
  }
  wasCard = card;
  delay(700);
}
`, ["Simulated RFID: fictional taps only, RC522 on 3.3V never 5V, no real card/student data."]);
    }
    case "motor": {
      if (s.mode === "line") {
        sensor(t, "ir_sensor", "Left Line Sensor", 2.7, -2.1, 820, "% line", 0, 100, "D2");
        sensor(t, "tcrt5000_line", "Right Line Sensor", 2.7, -0.95, 820, "% line", 0, 100, "D3", "DO");
      } else {
        sensor(t, s.part!, label, 2.8, -2.0, normalRaw, unit, lo, hi, "A0", s.signal ?? "OUT");
      }
      drivers(t);
      const body = s.mode === "line"
        ? `bool wasLost = false;
void setup() { pinMode(2, INPUT); pinMode(3, INPUT); pinMode(9, OUTPUT); pinMode(4, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - on the line now, slide a line sensor down to steer"); }
void loop() {
  bool leftLine = digitalRead(2) == LOW;
  bool rightLine = digitalRead(3) == HIGH;
  digitalWrite(4, LOW); digitalWrite(8, LOW);
  int pwmL = 0; int pwmR = 0;
  if (leftLine && !rightLine) { pwmL = 90; pwmR = 200; }
  else if (!leftLine && rightLine) { pwmL = 200; pwmR = 90; }
  else if (leftLine && rightLine) { pwmL = 150; pwmR = 150; }
  analogWrite(9, pwmL); analogWrite(10, pwmR);
  bool lost = pwmL == 0 && pwmR == 0;
  if (lost != wasLost) {
    wasLost = lost;
    Serial.print("L="); Serial.print(leftLine ? 1 : 0); Serial.print(" R="); Serial.print(rightLine ? 1 : 0);
    Serial.print(" PWM_L="); Serial.print(pwmL); Serial.print(" PWM_R="); Serial.print(pwmR);
    Serial.println(lost ? " STATE=LOST-STOP (never drive blind)" : " STATE=TRACK");
  }
  delay(250);
}`
        : `${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(4, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} - motors STOP now, slide the ${label} to drive"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  digitalWrite(4, LOW); digitalWrite(8, LOW);
  int pwm = known && (${cond}) ? map(constrain(value, ${lo}, ${hi}), ${lo}, ${hi}, 60, 230) : 0;
  analogWrite(9, pwm); analogWrite(10, pwm);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - motors STOP");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit}  Motor PWM "); Serial.print(pwm); Serial.println(pwm > 0 ? " - ${onMsg}" : " - STOP (${offMsg})"); }
  }
  delay(450);
}`;
      return finish(t, s.title, `${head(s.title, s.band)}${body}
`, ["Motors run only through the H-bridge driver from the separate battery pack (OUT1–OUT4), never direct from a board pin or board rail. IR line OUT is LOW on the line; TCRT DO is HIGH over black."]);
    }
    case "relay": {
      sensor(t, s.part!, label, 2.85, -2.0, normalRaw, unit, lo, hi, "A0", s.signal ?? "OUT");
      relayLedLoad(t, "Relay Lamp");
      return finish(t, s.title, `${head(s.title, s.band)}${decls}int lastValue = -9999;
void setup() { pinMode(8, OUTPUT); digitalWrite(8, LOW); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} - relay OFF now, slide the ${label} to switch it"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool on = known && (${cond});
  digitalWrite(8, on ? HIGH : LOW);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - relay OFF (safe)");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit} - relay "); Serial.println(on ? "ON (${onMsg})" : "OFF (${offMsg})"); }
  }
  delay(500);
}
`, ["Relay contacts switch the low-voltage LED lamp only — never mains in this lab. Starts OFF; slide across the threshold."]);
    }
    case "rgb": {
      if (s.part === "potentiometer" || !s.part) pot(t, "A0", 2.7, 1.35, label, 560);
      else sensor(t, s.part, label, 2.7, 1.35, 560, unit, lo, hi, "A0", s.signal ?? "OUT");
      rgbLed(t, "RGB LED");
      return finish(t, s.title, `${head(s.title, s.band)}${decls}int lastValue = -9999;
void setup() { ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - slide the ${label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  int r = known ? map(constrain(value, ${lo}, ${hi}), ${lo}, ${hi}, 30, 255) : 0;
  int g = known ? map(constrain(value, ${lo}, ${hi}), ${lo}, ${hi}, 220, 40) : 0;
  int b = known ? 140 : 0;
  analogWrite(3, r); analogWrite(5, g); analogWrite(6, b);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${readName}: UNKNOWN - RGB off");
    else { Serial.print("${readName} "); Serial.print(value); Serial.print(" ${unit}  R="); Serial.print(r); Serial.print(" G="); Serial.print(g); Serial.print(" B="); Serial.println(b); }
  }
  delay(400);
}
`, ["Each RGB channel is current-limited by its own 220Ω resistor."]);
    }
    default: {
      if (s.custom) return s.custom(t, s);
      sensor(t, s.part ?? "ldr", label, 2.95, -2.0, normalRaw, unit, lo, hi);
      led(t, "D9", "green", 4.15, 0.2, "LED");
      return finish(t, s.title, `${head(s.title, s.band)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - normal now, slide the ${label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool alert = known && (${cond});
  digitalWrite(9, alert ? HIGH : LOW);
  if (value != lastValue) { lastValue = value; Serial.println(known ? value : -999); }
  delay(500);
}
`, []);
    }
  }
}

// ------------------------------------------------- advanced custom builds
// Each keeps the same safety/truth rules: safe OFF/STOP defaults,
// UNKNOWN on missing echo/input, simulated-only comms, 220Ω LEDs,
// driver/relay for motors/pumps, pump 10s cutoff + 60s cooldown.

function customIrrigation(t: Bench, s: Spec): Project {
  sensor(t, "soil_moisture", "Soil Moisture", 2.8, -2.1, 620, "% moisture", 0, 100, "A0");
  sensor(t, "rain_sensor", "Rain Sensor", 2.8, -0.9, 120, "% rain", 0, 100, "A1");
  plusLoad(t, "water_pump", "Water Pump", "D9", 4.15, -0.5);
  led(t, "D8", "blue", 4.15, 1.05, "Pump LED");
  return finish(t, s.title, `${head(s.title, s.band)}long pumpStart = 0;
long lastStop = -60000;
bool pumping = false;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); digitalWrite(9, LOW); Serial.begin(9600); Serial.println("${s.title} - pump OFF (safe default), 10s max, 60s cooldown"); }
void loop() {
  int soil = map(1023 - analogRead(A0), 0, 1023, 0, 100);
  int rain = map(1023 - analogRead(A1), 0, 1023, 0, 100);
  bool dry = soil < 35;
  bool raining = rain > 55;
  long now = millis();
  if (pumping && (now - pumpStart >= 10000 || !dry || raining)) {
    pumping = false; lastStop = now;
    Serial.println("Pump OFF - cutoff reached / soil moist / rain veto. Cooldown 60s");
  }
  if (!pumping && dry && !raining && now - lastStop >= 60000) {
    pumping = true; pumpStart = now;
    Serial.println("Pump ON - dry soil, no rain (max 10 seconds)");
  }
  digitalWrite(9, pumping ? HIGH : LOW);
  digitalWrite(8, pumping ? HIGH : LOW);
  static int lastSoil = -1;
  if (soil != lastSoil) {
    lastSoil = soil;
    Serial.print("Soil "); Serial.print(soil); Serial.print("%  Rain "); Serial.print(rain);
    Serial.println(pumping ? "%  PUMP=ON" : "%  PUMP=OFF - slide soil down (dry) to water");
  }
  delay(600);
}
`, ["Rain veto + 10s cutoff + 60s cooldown: the pump can never run away. Real pump needs a driver/relay + separate supply."]);
}

function customPidTemp(t: Bench, s: Spec): Project {
  sensor(t, "tmp36_temp", "Temperature", 2.8, -2.1, 430, "°C", 0, 50, "A0");
  pot(t, "A1", 2.8, -0.85, "Setpoint Knob", 640);
  led(t, "D9", "red", 4.15, -0.4, "Heater LED (simulated)");
  i2cPart(t, "lcd", "LCD 16x2", 4.05, 0.85);
  return finish(t, s.title, `${head(s.title, s.band)}#include <Wire.h>
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
float integral = 0;
int lastOut = -1;
float lastErr = 0;
void setup() { pinMode(9, OUTPUT); analogWrite(9, 0); lcd.init(); lcd.backlight(); Serial.begin(9600); Serial.println("${s.title} - LED stands in for heater, no real heating element"); }
void loop() {
  float pv = map(analogRead(A0), 0, 1023, 0, 50);
  float sp = map(analogRead(A1), 0, 1023, 25, 40);
  float err = sp - pv;
  integral = constrain(integral + err, -60, 60);
  float deriv = err - lastErr;
  lastErr = err;
  int out = constrain((int)(err * 14 + integral * 1.2 + deriv * 4), 0, 255);
  if (pv <= 0 || pv >= 50) { out = 0; Serial.println("FAULT - sensor out of range, heater OFF"); }
  analogWrite(9, out);
  lcd.clear(); lcd.setCursor(0, 0); lcd.print("PV "); lcd.print(pv); lcd.print(" SP "); lcd.print(sp);
  lcd.setCursor(0, 1); lcd.print("OUT "); lcd.print(out);
  if (out != lastOut) {
    lastOut = out;
    Serial.print("PV="); Serial.print(pv); Serial.print("C SP="); Serial.print(sp);
    Serial.print("C ERR="); Serial.print(err); Serial.print(" OUT="); Serial.println(out);
  }
  delay(550);
}
`, ["PID with anti-windup clamp; fault = output 0. Edit Kp (14) to see response change."]);
}

function customKalman(t: Bench, s: Spec): Project {
  ultrasonic(t, 2.9, -2.05, 42);
  pot(t, "A0", 2.8, -0.7, "Noise Knob (Q)", 512);
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.8);
  led(t, "D8", "amber", 4.15, 0.85, "Stale LED");
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
float est = 42;
float pVar = 25;
int misses = 0;
void setup() { pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - slide distance, turn noise knob"); }
void loop() {
${ULTRA_READ}
  float q = map(analogRead(A0), 0, 1023, 1, 40) / 10.0;
  // Near the HC-SR04 range limit (>=195 cm on the slider) echoes are
  // unreliable, so the reading is treated as a miss: slide distance
  // to the far end to see STALE. NO_ECHO alone was unreachable with
  // the slider in range, so the Stale LED could never light.
  if (!known || distance >= 195) {
    misses++;
    digitalWrite(8, HIGH);
    display.clearDisplay(); display.setCursor(0, 0);
    display.println(misses >= 3 ? "STALE" : "NO ECHO");
    display.print("EST "); display.print(est); display.println(" cm");
    if (misses == 1 || misses == 3) {
      Serial.print(known ? "RAW=NEAR_LIMIT EST=" : "RAW=NO_ECHO EST="); Serial.print(est);
      Serial.println(misses >= 3 ? "cm STATE=STALE (never 0cm/FREE)" : "cm STATE=NO_ECHO");
    }
    delay(500);
    return;
  }
  misses = 0;
  digitalWrite(8, LOW);
  pVar = pVar + q;
  float gain = pVar / (pVar + 9);
  est = est + gain * (distance - est);
  pVar = (1 - gain) * pVar;
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("RAW "); display.print(distance); display.println(" cm");
  display.print("EST "); display.print(est); display.println(" cm");
  static int lastRaw = -1;
  if (distance != lastRaw) {
    lastRaw = distance;
    Serial.print("RAW="); Serial.print(distance); Serial.print("cm EST="); Serial.print(est);
    Serial.print("cm P="); Serial.print(pVar); Serial.println(" STATE=OK");
  }
  delay(500);
}
`, ["1D Kalman filter: estimate is smoother than raw and tracks steps; no-echo is labelled, never faked."]);
}

function customMppt(t: Bench, s: Spec): Project {
  pot(t, "A0", 2.8, -2.0, "Panel Voc (sim)", 700);
  pot(t, "A1", 2.8, -0.8, "Panel Isc / Sun (sim)", 560);
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "amber", 4.15, 0.8, "Load LED");
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
int duty = 50;
int dirStep = 2;
float lastPower = 0;
void setup() { pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - concept model: Voc/Isc are panel parameters, operating point is derived"); }
void loop() {
  float voc = map(analogRead(A0), 0, 1023, 0, 24);
  float isc = map(analogRead(A1), 0, 1023, 0, 50) / 10.0;
  float volts = voc * duty / 100.0;
  float amps = isc * (1.0 - duty / 140.0);
  float power = volts * amps;
  if (power < lastPower) { dirStep = -dirStep; }
  lastPower = power;
  duty = constrain(duty + dirStep, 10, 90);
  analogWrite(9, map(duty, 0, 100, 0, 255));
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("P "); display.print(power); display.println(" W (sim)");
  display.print("Duty "); display.print(duty); display.println("%");
  Serial.print("V="); Serial.print(volts); Serial.print(" I="); Serial.print(amps);
  Serial.print(" P="); Serial.print(power); Serial.print("W DUTY="); Serial.print(duty);
  Serial.println(dirStep > 0 ? "% DIR=UP" : "% DIR=DOWN");
  delay(600);
}
`, ["Perturb-and-observe: keep stepping while power rises, reverse when it falls."]);
}

function customKeyword(t: Bench, s: Spec): Project {
  sensor(t, "sound_sensor", "Sound Sensor", 2.85, -2.0, 180, "% sound", 0, 100, "A0");
  button(t, "D2", 2.85, -0.7, "Calibrate Button");
  led(t, "D9", "green", 4.15, -0.9, "Pattern A LED");
  led(t, "D10", "blue", 4.15, 0.35, "Pattern B LED");
  led(t, "D11", "amber", 4.15, 1.55, "Unsure LED");
  return finish(t, s.title, `${head(s.title, s.band)}int noiseFloor = 18;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - feature-threshold concept, NOT trained ML, no audio stored"); }
void loop() {
  int energy = map(analogRead(A0), 0, 1023, 0, 100);
  static bool wasCal = false;
  bool cal = digitalRead(2) == LOW;
  if (cal && !wasCal) { noiseFloor = energy; Serial.print("Calibrated noise floor="); Serial.println(noiseFloor); }
  wasCal = cal;
  int scoreA = energy > 68 ? energy : 0;
  int scoreB = (energy > 42 && energy <= 68) ? energy : 0;
  bool unsure = energy <= noiseFloor + 8;
  digitalWrite(9, scoreA > 0 && !unsure ? HIGH : LOW);
  digitalWrite(10, scoreB > 0 && !unsure ? HIGH : LOW);
  digitalWrite(11, unsure ? HIGH : LOW);
  static int lastEnergy = -1;
  if (energy != lastEnergy) {
    lastEnergy = energy;
    Serial.print("ENERGY="); Serial.print(energy); Serial.print(" SCORE_A="); Serial.print(scoreA);
    Serial.print(" SCORE_B="); Serial.print(scoreB);
    Serial.println(unsure ? " RESULT=UNSURE (never forced guess)" : scoreA > 0 ? " RESULT=A" : " RESULT=B");
  }
  delay(550);
}
`, ["Honest scope: energy thresholds only. Silence/low energy = UNSURE, never a forced label."]);
}

function customElevator(t: Bench, s: Spec): Project {
  button(t, "D2", 2.7, -2.1, "Call Button");
  sensor(t, "ir_sensor", "Door Sensor", 2.7, -0.9, 820, "% closed", 0, 100, "D3");
  servo(t, "D9", 4.2, -1.0, "Lift Servo (model)");
  led(t, "D10", "green", 4.15, 0.45, "Door LED");
  led(t, "D11", "red", 4.15, 1.6, "Fault LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Servo.h>
Servo lift;
int floorNow = 0;
int target = 0;
bool wasCall = false;
bool wasDoorOpen = false;
int lastFloor = -1;
void setup() { lift.attach(9); lift.write(10); pinMode(2, INPUT_PULLUP); pinMode(3, INPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - cardboard model, interlock logic is the lesson"); }
void loop() {
  bool doorClosed = digitalRead(3) == LOW;
  bool call = digitalRead(2) == LOW;
  if (call && !wasCall) { target = target == 0 ? 2 : 0; Serial.print("Request queued: floor "); Serial.println(target); }
  wasCall = call;
  if (!doorClosed) {
    digitalWrite(11, HIGH); digitalWrite(10, HIGH);
    if (!wasDoorOpen) { wasDoorOpen = true; Serial.println("DOOR=OPEN STATE=STOP - lift will not move (interlock)"); }
    delay(600);
    return;
  }
  digitalWrite(11, LOW); digitalWrite(10, LOW);
  wasDoorOpen = false;
  if (floorNow < target) { floorNow++; }
  else if (floorNow > target) { floorNow--; }
  lift.write(10 + floorNow * 75);
  if (floorNow != lastFloor) {
    lastFloor = floorNow;
    Serial.print("FLOOR="); Serial.print(floorNow); Serial.print(" TARGET="); Serial.print(target);
    Serial.println(floorNow == target ? " STATE=ARRIVED - press Call for the other floor" : " DOOR=CLOSED STATE=MOVE");
  }
  if (floorNow == target) { digitalWrite(10, HIGH); }
  delay(700);
}
`, ["Move only with door closed; any door-open state stops the model lift. Never a real lift controller."]);
}

function customRadar(t: Bench, s: Spec): Project {
  ultrasonic(t, 2.9, -2.05, 55);
  servo(t, "D9", 4.15, -0.7, "Scanner Servo");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, 0.7);
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
#include <Servo.h>
Servo scanner;
int angle = 15;
int stepDir = 15;
void setup() { scanner.attach(9); pinMode(7, OUTPUT); pinMode(6, INPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - slide distance while it sweeps"); }
void loop() {
  scanner.write(angle);
  delay(220);
${ULTRA_READ}
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Angle "); display.print(angle); display.println(" deg");
  if (!known) {
    display.println("Dist UNKNOWN");
    Serial.print("ANGLE="); Serial.print(angle); Serial.println(" DIST=UNKNOWN (no fake echo)");
  } else {
    display.print("Dist "); display.print(distance); display.println(" cm");
    Serial.print("ANGLE="); Serial.print(angle); Serial.print(" DIST="); Serial.print(distance);
    Serial.println(distance < 35 ? "cm CONTACT" : "cm clear sector");
  }
  angle += stepDir;
  if (angle >= 165 || angle <= 15) { stepDir = -stepDir; }
  delay(250);
}
`, ["Polar sweep: angle + distance pairs; UNKNOWN sectors are labelled, not filled in."]);
}

function customPlotter(t: Bench, s: Spec): Project {
  pot(t, "A0", 2.8, -2.0, "Command Selector", 640);
  const xSt = t.b.add("stepper_motor", 4.15, -1.15, { label: "X Stepper 28BYJ-48" });
  const stepBat = t.b.add("battery", 2.8, 0.9, { label: "Stepper Battery Pack (separate)" });
  t.b.wire(stepBat, "+", xSt, "VCC", "#e63946");
  t.b.wire(xSt, "GND", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(stepBat, "-", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(t.ard, "D4", xSt, "IN1", "#ffd60a");
  t.b.wire(t.ard, "D5", xSt, "IN2", "#f4a261");
  t.b.wire(t.ard, "D6", xSt, "IN3", "#2ec46b");
  t.b.wire(t.ard, "D7", xSt, "IN4", "#2d7bff");
  const ySt = t.b.add("stepper_motor", 4.15, 0.25, { label: "Y Stepper 28BYJ-48" });
  t.b.wire(stepBat, "+", ySt, "VCC", "#e63946");
  t.b.wire(ySt, "GND", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(t.ard, "D8", ySt, "IN1", "#ffd60a");
  t.b.wire(t.ard, "D9", ySt, "IN2", "#f4a261");
  t.b.wire(t.ard, "D10", ySt, "IN3", "#2ec46b");
  t.b.wire(t.ard, "D12", ySt, "IN4", "#2d7bff");
  led(t, "D11", "green", 4.15, 1.55, "Pen LED");
  return finish(t, s.title, `${head(s.title, s.band)}int xSteps = 0;
int ySteps = 0;
void setup() { pinMode(4, OUTPUT); pinMode(5, OUTPUT); pinMode(6, OUTPUT); pinMode(7, OUTPUT); pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(12, OUTPUT); pinMode(11, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - G-code subset, slide command selector"); }
void loop() {
  int cmd = map(analogRead(A0), 0, 1023, 0, 3);
  int xTarget = cmd * 128;
  int yTarget = 384 - cmd * 128;
  if (xSteps < xTarget) { xSteps = min(xTarget, xSteps + 16); }
  if (xSteps > xTarget) { xSteps = max(xTarget, xSteps - 16); }
  if (ySteps < yTarget) { ySteps = min(yTarget, ySteps + 16); }
  if (ySteps > yTarget) { ySteps = max(yTarget, ySteps - 16); }
  int xp = (xSteps / 16) % 4;
  int yp = (ySteps / 16) % 4;
  digitalWrite(4, xp == 0 ? HIGH : LOW); digitalWrite(5, xp == 1 ? HIGH : LOW);
  digitalWrite(6, xp == 2 ? HIGH : LOW); digitalWrite(7, xp == 3 ? HIGH : LOW);
  digitalWrite(8, yp == 0 ? HIGH : LOW); digitalWrite(9, yp == 1 ? HIGH : LOW);
  digitalWrite(10, yp == 2 ? HIGH : LOW); digitalWrite(12, yp == 3 ? HIGH : LOW);
  digitalWrite(11, cmd == 3 ? LOW : HIGH);
  static int lastX = -1;
  if (xSteps != lastX) {
    lastX = xSteps;
    Serial.print(cmd == 3 ? "M5 pen up" : "G1 linear move");
    Serial.print("  X="); Serial.print(xSteps); Serial.print(" steps Y="); Serial.print(ySteps); Serial.println(" steps");
  }
  delay(500);
}
`, ["G1 = move with pen down, M5 = pen up. Two real 28BYJ-48 steppers drive the XY axes, coil phases in sequence."]);
}

function customArmIk(t: Bench, s: Spec): Project {
  pot(t, "A0", 2.8, -2.1, "Target X", 700);
  pot(t, "A1", 2.8, -0.9, "Target Y", 520);
  servo(t, "D9", 4.2, -1.25, "Base Servo");
  servo(t, "D10", 4.2, -0.05, "Shoulder Servo");
  servo(t, "D11", 4.2, 1.15, "Elbow Servo");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Wire.h>
#include <Adafruit_APDS9960.h>
Adafruit_APDS9960 apds;
#include <Servo.h>
Servo base;
Servo shoulder;
Servo elbow;
void setup() { base.attach(9); shoulder.attach(10); elbow.attach(11); Serial.begin(9600); Serial.println("${s.title} - lightweight model arm, angles clamped"); }
void loop() {
  float x = map(analogRead(A0), 0, 1023, 4, 16);
  float y = map(analogRead(A1), 0, 1023, 2, 14);
  float reach = sqrt(x * x + y * y);
  int baseA = constrain((int)(atan2(y, x) * 57.3), 15, 165);
  int shoulderA = constrain((int)(95 - reach * 2.2), 25, 150);
  int elbowA = constrain((int)(35 + reach * 4.5), 20, 160);
  base.write(baseA); shoulder.write(shoulderA); elbow.write(elbowA);
  static int lastBase = -1;
  if (baseA != lastBase) {
    lastBase = baseA;
    Serial.print("Target X="); Serial.print(x); Serial.print(" Y="); Serial.print(y);
  Serial.print(" REACH="); Serial.print(reach);
  Serial.print(" BASE="); Serial.print(baseA); Serial.print(" SHOULDER="); Serial.print(shoulderA);
    Serial.print(" ELBOW="); Serial.println(elbowA);
  }
  delay(550);
}
`, ["Inverse-kinematics idea: target point in, joint angles out — always clamped to safe travel."]);
}

function customImuFilter(t: Bench, s: Spec): Project {
  i2cPart(t, "mpu6050", "MPU6050 IMU", 2.85, -2.05, 512, "° tilt", -45, 45);
  servo(t, "D9", 4.15, -0.7, "Balance Servo");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, 0.7);
  return finish(t, s.title, `${head(s.title, s.band)}#include <Wire.h>
#include <MPU6050_light.h>
MPU6050 mpu(Wire);
${OLED_DECLS}
#include <Servo.h>
Servo balance;
float filtered = 0;
void setup() { balance.attach(9); Wire.begin(); mpu.begin(); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - complementary filter model, slide tilt"); }
void loop() {
  float raw = mpu.getAngleX();
  filtered = 0.82 * filtered + 0.18 * raw;
  int angle = constrain((int)(90 + filtered), 20, 160);
  balance.write(angle);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Raw "); display.print(raw); display.println(" deg");
  display.print("Filt "); display.print(filtered); display.println(" deg");
  static int lastAngle = -1;
  if (angle != lastAngle) {
    lastAngle = angle;
    Serial.print("RAW="); Serial.print(raw); Serial.print("deg FILTERED="); Serial.print(filtered);
    Serial.print("deg SERVO="); Serial.println(angle);
  }
  delay(450);
}
`, ["Complementary filter: mostly trust the smooth estimate, nudge toward each new reading."]);
}

function customEnergy(t: Bench, s: Spec): Project {
  const ina = i2cPart(t, "ina219_current", "INA219 Monitor", 2.85, -2.05, 400, "mA", 0, 3000);
  relayLedLoad(t, "Load Lamp (low-voltage)", ina);
  button(t, "D2", 2.85, -0.7, "Override Button");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Wire.h>
#include <Adafruit_INA219.h>
Adafruit_INA219 ina219;
float energyWh = 0;
bool manualOn = true;
bool wasOverride = false;
int lastWatts10 = -1;
void setup() { pinMode(8, OUTPUT); digitalWrite(8, LOW); pinMode(2, INPUT_PULLUP); Wire.begin(); ina219.begin(); Serial.begin(9600); Serial.println("${s.title} - relay switches low-voltage load only, tap Override to toggle"); }
void loop() {
  float amps = ina219.getCurrent_mA() / 1000.0;
  float watts = ina219.getBusVoltage_V() * amps;
  energyWh += watts * 0.6 / 3600.0;
  bool over = watts > 11;
  bool overridePressed = digitalRead(2) == LOW;
  if (overridePressed && !wasOverride) { manualOn = !manualOn; Serial.println(manualOn ? "Manual override: load ON" : "Manual override: load OFF"); }
  wasOverride = overridePressed;
  bool loadOn = manualOn && !over;
  digitalWrite(8, loadOn ? HIGH : LOW);
  int watts10 = (int)(watts * 10);
  if (watts10 != lastWatts10) {
    lastWatts10 = watts10;
    Serial.print("V=5.0 I="); Serial.print(amps); Serial.print("A P="); Serial.print(watts);
    Serial.print("W ENERGY="); Serial.print(energyWh); Serial.print("Wh ");
    Serial.println(over ? "OVER BUDGET - LOAD SHED, relay OFF" : loadOn ? "LOAD ON" : "LOAD OFF (manual)");
  }
  delay(600);
}
`, ["Warn/shed over budget; override is manual and visible in Serial."]);
}

function customLogger(t: Bench, s: Spec): Project {
  sensor(t, s.part ?? "temp_humidity", s.partLabel ?? "Environment Sensor", 2.8, -2.1, s.value ?? 660, s.unit ?? "°C", s.lo ?? 0, s.hi ?? 50, "A0", s.signal ?? "OUT");
  i2cPart(t, "rtc_ds3231", "RTC Clock", 2.8, -0.85);
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "green", 4.15, 0.8, "Log LED");
  const read = sensorReadCode(s.part ?? "temp_humidity", "A0", s.lo ?? 0, s.hi ?? 50);
  return finish(t, s.title, `${head(s.title, s.band)}${read.decls ? read.decls + "\n" : ""}${OLED_DECLS}
int sample = 0;
int minV = 999; int maxV = -999; long sumV = 0;
void setup() { pinMode(9, OUTPUT); ${read.setup ? read.setup + "\n  " : ""}${OLED_SETUP}
  Serial.begin(9600); Serial.println("sample,value_${(s.unit ?? "unit").replace(/[^A-Za-z]/g, "")},state"); }
void loop() {
  int value = ${read.expr};
  sample++; sumV += value;
  if (value < minV) { minV = value; }
  if (value > maxV) { maxV = value; }
  digitalWrite(9, sample % 2);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("${s.readName ?? "Value"} "); display.print(value); display.println(" ${s.unit ?? ""}");
  display.print("Avg "); display.println((int)(sumV / sample));
  Serial.print(sample); Serial.print(","); Serial.print(value); Serial.print(",");
  Serial.print("min="); Serial.print(minV); Serial.print(" max="); Serial.print(maxV);
  Serial.print(" avg="); Serial.println((int)(sumV / sample));
  delay(650);
}
`, ["CSV-style Serial log with running min/max/average. Copy Serial into a spreadsheet to graph it."]);
}

function customCapstone(t: Bench, s: Spec): Project {
  sensor(t, "mq2_gas", "Gas Sensor (sim)", 2.7, -2.15, 300, "% gas", 0, 100, "A0", "AO");
  sensor(t, "flame_smoke", "Flame Sensor (sim)", 2.7, -1.0, 240, "% flame", 0, 100, "A1");
  sensor(t, "pir_sensor", "PIR Motion", 2.7, 0.15, 120, "% motion", 0, 100, "D2");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -1.15);
  relayLedLoad(t, "Safety Lamp");
  buzzer(t, "D11", 4.2, 1.75);
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
int lastGas = -1;
void setup() { pinMode(2, INPUT); pinMode(8, OUTPUT); digitalWrite(8, LOW); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - educational model, NOT a certified safety system. Quiet now"); }
void loop() {
  int gas = map(analogRead(A0), 0, 1023, 0, 100);
  int flame = map(1023 - analogRead(A1), 0, 1023, 0, 100);
  bool motion = digitalRead(2) == HIGH;
  bool alarm = gas > 65 || flame > 60;
  digitalWrite(8, alarm || motion ? HIGH : LOW);
  if (alarm) { tone(11, 1244); } else { noTone(11); }
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Gas "); display.print(gas); display.print(" Flame "); display.println(flame);
  display.println(alarm ? "ALARM - ventilate, tell teacher" : motion ? "Motion - lamp ON" : "Lab quiet");
  if (gas != lastGas) {
    lastGas = gas;
    Serial.print("GAS="); Serial.print(gas); Serial.print(" FLAME="); Serial.print(flame);
    Serial.println(alarm ? " STATE=ALARM" : motion ? " STATE=MOTION-LAMP" : " STATE=QUIET");
  }
  delay(600);
}
`, ["Integrated sensing with alarm priority. Slide gas/flame up to trigger; it is a model, never real protection."]);
}

function customTrafficAdaptive(t: Bench, s: Spec): Project {
  sensor(t, "ir_sensor", "Lane A Sensor", 2.7, -2.1, 820, "% cars", 0, 100, "D2");
  sensor(t, "ir_sensor", "Lane B Sensor", 2.7, -0.9, 200, "% cars", 0, 100, "D3");
  const tl = t.b.add("traffic_light_module", 4.0, -0.8, { label: "Traffic Light" });
  t.b.wire(t.ard, "D8", tl, "R", "#e63946");
  t.b.wire(t.ard, "D9", tl, "Y", "#ffd60a");
  t.b.wire(t.ard, "D10", tl, "G", "#2ec46b");
  t.b.wire(tl, "GND", t.bb, `-${rail(t)}`, "#111111");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, 0.85);
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
void setup() { pinMode(2, INPUT); pinMode(3, INPUT); pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(10, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - model signal, green time follows lane presence"); }
void loop() {
  bool laneA = digitalRead(2) == LOW;
  bool laneB = digitalRead(3) == LOW;
  int greenSec = laneA ? 8 : 4;
  digitalWrite(10, HIGH); digitalWrite(9, LOW); digitalWrite(8, LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("LaneA "); display.print(laneA ? "cars" : "empty"); display.print(" LaneB "); display.println(laneB ? "cars" : "empty");
  display.print("Green "); display.print(greenSec); display.println("s");
  Serial.print("LANE A="); Serial.print(laneA ? "cars" : "empty"); Serial.print(" B="); Serial.print(laneB ? "cars" : "empty");
  Serial.print(" GREEN_A="); Serial.print(greenSec); Serial.println("s STATE=GREEN");
  delay(greenSec * 350);
  digitalWrite(10, LOW); digitalWrite(9, HIGH);
  Serial.println("STATE=YELLOW");
  delay(800);
  digitalWrite(9, LOW); digitalWrite(8, HIGH);
  Serial.println("STATE=RED - other lane goes");
  delay(laneB ? 2200 : 1200);
}
`, ["Busier lane earns longer green (bounded 3–9s). Exactly one lamp at a time."]);
}

function customSolarDual(t: Bench, s: Spec): Project {
  sensor(t, "ldr", "East LDR", 2.7, -2.15, 780, "% light", 0, 100, "A0");
  sensor(t, "ldr", "West LDR", 2.7, -1.0, 420, "% light", 0, 100, "A1");
  const panel = t.b.add("solar_panel", 2.85, 0.35, { label: "Solar Panel (model)", value: 700, unit: "% sun", vmin: 0, vmax: 100 });
  const div1 = t.b.add("resistor", 3.3, 0.35, { resistance: 10000, label: "Panel Divider 10k" });
  const div2 = t.b.add("resistor", 4.2, 0.35, { resistance: 10000, label: "Panel Divider 10k" });
  t.b.wire(panel, "+", div1, "A", "#e63946");
  t.b.wire(div1, "B", t.ard, "A2", "#ffd60a");
  t.b.wire(t.ard, "A2", div2, "A", "#8d99ae");
  t.b.wire(div2, "B", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(panel, "-", t.bb, `-${rail(t)}`, "#111111");
  servo(t, "D9", 4.2, -1.1, "Tilt Servo");
  servo(t, "D10", 4.2, 0.25, "Pan Servo");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, 1.35);
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
#include <Servo.h>
Servo tilt;
Servo pan;
int panAngle = 90;
void setup() { tilt.attach(9); pan.attach(10); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - model panel via 10k/10k divider, compare tracked vs fixed"); }
void loop() {
  int east = map(analogRead(A0), 0, 1023, 0, 100);
  int west = map(analogRead(A1), 0, 1023, 0, 100);
  int sun = constrain(map(analogRead(A2), 0, 512, 0, 100), 0, 100);
  int err = east - west;
  if (err > 8 && panAngle < 160) { panAngle += 4; }
  if (err < -8 && panAngle > 20) { panAngle -= 4; }
  pan.write(panAngle);
  tilt.write(constrain(45 + sun / 3, 30, 120));
  int fixedPower = sun * 6 / 10;
  int trackedPower = sun - abs(err) / 4;
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Tracked "); display.print(trackedPower); display.println("%");
  display.print("Fixed "); display.print(fixedPower); display.println("%");
  static int lastPan = -1;
  if (panAngle != lastPan) {
    lastPan = panAngle;
    Serial.print("EAST="); Serial.print(east); Serial.print(" WEST="); Serial.print(west);
  Serial.print(" PAN="); Serial.print(panAngle);
    Serial.print(" TRACKED="); Serial.print(trackedPower); Serial.print("% FIXED="); Serial.print(fixedPower); Serial.println("% (model)");
  }
  delay(550);
}
`, ["Tracked vs fixed is a stated model comparison, not a measured efficiency claim."]);
}

function customGestureArm(t: Bench, s: Spec): Project {
  i2cPart(t, "apds9960_gesture", "Gesture Sensor", 2.85, -2.05, 512, "% gesture", 0, 100);
  button(t, "D2", 2.85, -0.75, "Grip Button");
  servo(t, "D9", 4.2, -1.2, "Base Servo");
  servo(t, "D10", 4.2, 0.1, "Shoulder Servo");
  led(t, "D11", "green", 4.15, 1.45, "Grip LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Servo.h>
Servo base;
Servo shoulder;
bool grip = false;
bool wasPressed = false;
void setup() { base.attach(9); shoulder.attach(10); pinMode(2, INPUT_PULLUP); pinMode(11, OUTPUT); Wire.begin(); apds.begin(); apds.enableGesture(true); Serial.begin(9600); Serial.println("${s.title} - simulated gesture, foam arm only"); }
void loop() {
  int gesture = apds.readGesture();
  int baseA = constrain(map(gesture, 0, 4, 25, 155), 25, 155);
  int shoulderA = constrain(map(gesture, 0, 4, 140, 40), 40, 140);
  base.write(baseA); shoulder.write(shoulderA);
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) { grip = !grip; }
  wasPressed = pressed;
  digitalWrite(11, grip ? HIGH : LOW);
  static int lastGesture = -1;
  if (gesture != lastGesture) {
    lastGesture = gesture;
    Serial.print("GESTURE="); Serial.print(gesture); Serial.print(" BASE="); Serial.print(baseA);
    Serial.print(" SHOULDER="); Serial.print(shoulderA);
    Serial.println(grip ? " GRIP=CLOSED" : " GRIP=OPEN");
  }
  delay(500);
}
`, ["Clamped + simulated gesture input; button toggles grip state."]);
}

function customDataQuality(t: Bench, s: Spec): Project {
  i2cPart(t, "bme280_env", "BME280", 2.8, -2.1, 532, "°C", 0, 50);
  sensor(t, "dht11", "DHT11", 2.8, -0.85, 532, "°C", 0, 50, "D4", "DATA");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "amber", 4.15, 0.8, "Mismatch LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Wire.h>
#include <Adafruit_BME280.h>
Adafruit_BME280 bme;
#include <DHT.h>
DHT dht(4, DHT11);
${OLED_DECLS}
int lastDelta = -1;
void setup() { pinMode(9, OUTPUT); Wire.begin(); bme.begin(0x76); dht.begin(); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - educational sensing, not a forecast"); }
void loop() {
  int tBme = (int)bme.readTemperature();
  int tDht = isnan(dht.readTemperature()) ? -999 : (int)dht.readTemperature();
  int delta = abs(tBme - tDht);
  bool mismatch = delta > 2;
  digitalWrite(9, mismatch ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("BME "); display.print(tBme); display.print(" DHT "); display.println(tDht);
  display.println(mismatch ? "QUALITY=MISMATCH" : "QUALITY=OK");
  if (delta != lastDelta) {
    lastDelta = delta;
    Serial.print("T_BME="); Serial.print(tBme); Serial.print("C T_DHT="); Serial.print(tDht);
    Serial.print("C DELTA="); Serial.print(delta);
    Serial.println(mismatch ? " QUALITY=MISMATCH (both values shown)" : " QUALITY=OK");
  }
  delay(650);
}
`, ["Cross-check two sensors; mismatch flags both values, neither is hidden."]);
}

function customColourSorter(t: Bench, s: Spec): Project {
  const c = t.b.add("tcs3200", 2.85, -1.9, { label: "Colour Sensor", value: s.value ?? 760, unit: "% colour", vmin: 0, vmax: 100 });
  power(t, c);
  t.b.wire(t.ard, "D4", c, "S0", "#ffd60a");
  t.b.wire(t.ard, "D5", c, "S1", "#f4a261");
  t.b.wire(t.ard, "D6", c, "S2", "#2ec46b");
  t.b.wire(t.ard, "D7", c, "S3", "#2d7bff");
  t.b.wire(c, "OUT", t.ard, "D8", "#9b5de5");
  servo(t, "D9", 4.2, -0.7, "Sorter Servo");
  led(t, "D12", "green", 4.15, 0.85, "Sorted LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Servo.h>
Servo gate;
void setup() { gate.attach(9); pinMode(4, OUTPUT); pinMode(5, OUTPUT); pinMode(6, OUTPUT); pinMode(7, OUTPUT); pinMode(8, INPUT); pinMode(12, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - TCS3200 OUT is a frequency on D8, slide colour value"); }
void loop() {
  long period = pulseIn(8, HIGH, 30000);
  static int lastColour = -99;
  if (period == 0) {
    gate.write(90); digitalWrite(12, LOW);
    if (lastColour != -1) { lastColour = -1; Serial.println("COLOUR=UNKNOWN - check TCS3200 OUT/power, gate held centre"); }
    delay(600); return;
  }
  int colour = map(constrain(period, 20, 200), 200, 20, 0, 100);
  int bin = colour < 33 ? 0 : colour < 68 ? 1 : 2;
  int angle = bin == 0 ? 30 : bin == 1 ? 90 : 150;
  gate.write(angle);
  digitalWrite(12, HIGH);
  if (colour != lastColour) {
    lastColour = colour;
    Serial.print("COLOUR="); Serial.print(colour); Serial.print(" BIN=");
  Serial.print(bin == 0 ? "RED" : bin == 1 ? "GREEN" : "BLUE");
    Serial.print(" GATE="); Serial.println(angle);
  }
  delay(600);
}
`, ["Three bins by measured band; gate angle follows the classification."]);
}

function customEncoderMenu(t: Bench, s: Spec): Project {
  const enc = t.b.add("rotary_encoder", 2.9, -1.9, { label: "Rotary Encoder", value: 700, unit: "% turn", vmin: 0, vmax: 100 });
  power(t, enc);
  t.b.wire(enc, "CLK", t.ard, "D2", "#ffd60a");
  t.b.wire(enc, "DT", t.ard, "D3", "#2ec46b");
  t.b.wire(enc, "SW", t.ard, "D4", "#2d7bff");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.8);
  led(t, "D9", "green", 4.15, 0.85, "Select LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Encoder.h>
Encoder knob(2, 3);
${OLED_DECLS}
int lastItem = -1;
void setup() { pinMode(2, INPUT); pinMode(3, INPUT); pinMode(4, INPUT_PULLUP); pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - slide encoder value, tap its button"); }
void loop() {
  int turn = map(constrain(knob.read(), 0, 1023), 0, 1023, 0, 100);
  int item = constrain(turn / 25, 0, 3);
  bool selected = digitalRead(4) == LOW;
  digitalWrite(9, selected ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Menu item "); display.println(item + 1);
  display.println(item == 0 ? "1 Light" : item == 1 ? "2 Fan" : item == 2 ? "3 Buzzer" : "4 Servo");
  if (item != lastItem || selected) {
    lastItem = item;
    Serial.print("TURN="); Serial.print(turn); Serial.print(" ITEM="); Serial.print(item + 1);
    Serial.println(selected ? " SELECTED" : " (tap encoder button to select)");
  }
  delay(500);
}
`, ["Encoder position picks the menu item; its push-button selects."]);
}

function customPinLockout(t: Bench, s: Spec): Project {
  sensor(t, "keypad", "Keypad (key slider)", 2.85, -2.0, 0, "key", 0, 9, "D11");
  servo(t, "D9", 4.15, -0.7, "Lock Servo");
  buzzer(t, "D8", 4.15, 0.75);
  led(t, "D10", "red", 4.15, 1.8, "Lockout LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Servo.h>
Servo lock;
// TTP229 keypad: SCL clock D12 + SDO data D11 (2-wire serial model)
TTP229 keypad(12, 11);
int step = 0;
int wrong = 0;
int lastKey = 0;
long lockoutUntil = 0;
void setup() { lock.attach(9); lock.write(0); pinMode(10, OUTPUT); pinMode(12, OUTPUT); pinMode(11, INPUT); Serial.begin(9600); Serial.println("${s.title} - LOCKED. PIN is 5 then 3: slide key to 5, then to 3"); }
void loop() {
  int key = keypad.getKey() - '0';
  if (millis() < lockoutUntil) {
    lock.write(0); digitalWrite(10, HIGH);
    delay(300);
    return;
  }
  digitalWrite(10, LOW);
  if (key != lastKey && key != 0) {
    if ((step == 0 && key == 5) || (step == 1 && key == 3)) {
      step++;
      tone(8, 880); delay(100); noTone(8);
      if (step >= 2) {
        wrong = 0; lock.write(90);
        Serial.println("PIN 5-3 correct - UNLOCKED");
      } else {
        Serial.println("First PIN key correct - now slide to 3");
      }
    } else {
      step = 0; wrong++; lock.write(0);
      tone(8, 392); delay(160); noTone(8);
      Serial.print("Wrong PIN key "); Serial.print(key); Serial.print(" - failed attempt "); Serial.println(wrong);
      if (wrong >= 3) { lockoutUntil = millis() + 8000; wrong = 0; Serial.println("3 wrong attempts - LOCKOUT 8 seconds"); }
    }
  }
  lastKey = key;
  delay(150);
}
`, ["Locked at start. Slide the key slider to 5, then 3 to unlock; wrong keys count toward an 8s lockout."]);
}

function customStepperAngle(t: Bench, s: Spec): Project {
  pot(t, "A0", 2.8, -2.0, "Target Angle Knob", 700);
  const st = t.b.add("stepper_motor", 3.9, -0.7, { label: "Stepper 28BYJ-48" });
  const stepBat = t.b.add("battery", 2.8, -0.7, { label: "Stepper Battery Pack (separate)" });
  t.b.wire(stepBat, "+", st, "VCC", "#e63946");
  t.b.wire(st, "GND", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(stepBat, "-", t.bb, `-${rail(t)}`, "#111111");
  t.b.wire(t.ard, "D8", st, "IN1", "#ffd60a");
  t.b.wire(t.ard, "D9", st, "IN2", "#f4a261");
  t.b.wire(t.ard, "D10", st, "IN3", "#2ec46b");
  t.b.wire(t.ard, "D11", st, "IN4", "#2d7bff");
  led(t, "D12", "green", 4.15, 1.05, "At-Target LED");
  return finish(t, s.title, `${head(s.title, s.band)}int current = 0;
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT); pinMode(12, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - turn the target knob"); }
void loop() {
  int target = map(analogRead(A0), 0, 1023, 0, 360);
  if (current < target) { current = min(target, current + 12); }
  if (current > target) { current = max(target, current - 12); }
  int phase = (current / 12) % 4;
  digitalWrite(8, phase == 0 ? HIGH : LOW);
  digitalWrite(9, phase == 1 ? HIGH : LOW);
  digitalWrite(10, phase == 2 ? HIGH : LOW);
  digitalWrite(11, phase == 3 ? HIGH : LOW);
  digitalWrite(12, current == target ? HIGH : LOW);
  static int lastCurrent = -1;
  if (current != lastCurrent) {
    lastCurrent = current;
    Serial.print("TARGET="); Serial.print(target); Serial.print("deg CURRENT="); Serial.print(current);
    Serial.println(current == target ? "deg AT TARGET" : "deg moving");
  }
  delay(450);
}
`, ["Coil phases step in sequence toward the target; LED marks arrival."]);
}

function customQueue(t: Bench, s: Spec): Project {
  button(t, "D2", 2.85, -1.9, "Token Button");
  const disp = t.b.add("seven_seg_4digit", 3.9, -0.8, { label: "Token Display" });
  power(t, disp);
  t.b.wire(t.ard, "D8", disp, "CLK", "#ffd60a");
  t.b.wire(t.ard, "D9", disp, "DIO", "#2ec46b");
  buzzer(t, "D10", 4.15, 0.9);
  led(t, "D11", "green", 4.15, 1.9, "Now Serving LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <TM1637Display.h>
TM1637Display tm1637(8, 9);
int token = 0;
int lastShown = -1;
int serving = 0;
bool wasPressed = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(11, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - tap for a token (TM1637 CLK=D8 DIO=D9)"); }
void loop() {
  // Edge-detect: one press = one token, even if the button stays
  // held/latched. Level-triggered code issued tokens forever and
  // serving never advanced, so the Now Serving LED never lit.
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    token++;
    tone(10, 1046); delay(180); noTone(10);
    Serial.print("TOKEN issued: "); Serial.print(token);
    Serial.print("  Now serving: "); Serial.println(serving);
  }
  wasPressed = pressed;
  if (!pressed && serving < token) {
    serving++;
    digitalWrite(11, HIGH);
    tm1637.clearDisplay();
    tm1637.print("NOW "); tm1637.println(serving);
    tm1637.print("TOKEN "); tm1637.println(token);
    Serial.print("Now serving token "); Serial.println(serving);
    delay(900); digitalWrite(11, LOW);
  } else if (!pressed) {
    if (lastShown != token * 100 + serving) {
      lastShown = token * 100 + serving;
      tm1637.clearDisplay();
      tm1637.print("NOW "); tm1637.println(serving);
      tm1637.print("TOKEN "); tm1637.println(token);
      Serial.print("Queue empty - last token "); Serial.println(token);
    }
    delay(300);
  } else {
    delay(120);
  }
}
`, ["Tokens issue in order; serving never jumps ahead of issued tokens."]);
}

function customHysteresisFan(t: Bench, s: Spec): Project {
  sensor(t, "tmp36_temp", "Temperature", 2.85, -2.0, 512, "°C", 0, 50, "A0");
  plusLoad(t, "fan", "Fan", "D9", 4.15, -0.5);
  led(t, "D8", "blue", 4.15, 1.0, "Fan LED");
  return finish(t, s.title, `${head(s.title, s.band)}bool fanOn = false;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); analogWrite(9, 0); Serial.begin(9600); Serial.println("${s.title} - ON above 32C, OFF below 28C (hysteresis)"); }
void loop() {
  int temp = map(analogRead(A0), 0, 1023, 0, 50);
  if (!fanOn && temp >= 32) { fanOn = true; }
  if (fanOn && temp <= 28) { fanOn = false; }
  analogWrite(9, fanOn ? 200 : 0);
  digitalWrite(8, fanOn ? HIGH : LOW);
  static int lastTemp = -1;
  if (temp != lastTemp) {
    lastTemp = temp;
    Serial.print("Temp "); Serial.print(temp); Serial.print("C  Fan ");
    Serial.println(fanOn ? "ON" : "OFF - slide temperature above 32C");
  }
  delay(500);
}
`, ["Two thresholds stop rapid on/off chattering near one setpoint."]);
}

function customHeatIndex(t: Bench, s: Spec): Project {
  const dhtPart = sensor(t, "dht11", "DHT11", 2.8, -2.1, 614, "°C", 0, 50, "D4", "DATA");
  dhtPart.props.value2 = 562;
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "amber", 4.15, 0.8, "Comfort LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <DHT.h>
DHT dht(4, DHT11);
${OLED_DECLS}
int lastFeels = -1;
void setup() { pinMode(9, OUTPUT); dht.begin(); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - educational estimate, one DHT11 reads temp + humidity"); }
void loop() {
  float temp = dht.readTemperature();
  float humidity = dht.readHumidity();
  if (isnan(temp) || isnan(humidity)) { digitalWrite(9, LOW); Serial.println("DHT UNKNOWN - check DATA D4 wiring/power"); delay(600); return; }
  float dew = temp - (100 - humidity) / 5.0;
  float feels = temp + humidity / 12.0;
  bool uncomfortable = feels >= 38;
  digitalWrite(9, uncomfortable ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("T "); display.print(temp); display.print("C H "); display.print(humidity); display.println("%");
  display.print("Feels "); display.print(feels); display.println("C");
  if ((int)feels != lastFeels) {
    lastFeels = (int)feels;
    Serial.print("TEMP="); Serial.print(temp); Serial.print("C HUM="); Serial.print(humidity);
    Serial.print("% DEW="); Serial.print(dew); Serial.print("C FEELS="); Serial.print(feels);
    Serial.println(uncomfortable ? "C UNCOMFORTABLE - shade + water" : "C comfortable");
  }
  delay(600);
}
`, ["Dew point + feels-like are stated classroom approximations, not medical advice."]);
}

function customTankMedian(t: Bench, s: Spec): Project {
  sensor(t, "water_level", "Tank Level", 2.85, -2.0, 560, "% level", 0, 100, "A0");
  plusLoad(t, "water_pump", "Fill Pump (model)", "D9", 4.15, -0.6);
  buzzer(t, "D8", 4.15, 0.85);
  led(t, "D10", "red", 4.15, 1.95, "Overflow LED");
  return finish(t, s.title, `${head(s.title, s.band)}int samples[5] = {0, 0, 0, 0, 0};
int idx = 0;
bool primed = false; // first reading fills the window: overflow must alarm at once, not after 5 samples
void setup() { pinMode(9, OUTPUT); pinMode(10, OUTPUT); digitalWrite(9, LOW); Serial.begin(9600); Serial.println("${s.title} - pump OFF at start, overflow interlock at 90%"); }
void loop() {
  int raw = map(1023 - analogRead(A0), 0, 1023, 0, 100);
  if (!primed) { for (int i = 0; i < 5; i++) { samples[i] = raw; } primed = true; }
  samples[idx % 5] = raw; idx++;
  int sorted[5];
  for (int i = 0; i < 5; i++) { sorted[i] = samples[i]; }
  for (int i = 0; i < 5; i++) { for (int j = i + 1; j < 5; j++) { if (sorted[j] < sorted[i]) { int tmp = sorted[i]; sorted[i] = sorted[j]; sorted[j] = tmp; } } }
  int median = sorted[2];
  bool overflow = median >= 90;
  bool fill = median < 40 && !overflow;
  digitalWrite(9, fill ? HIGH : LOW);
  digitalWrite(10, overflow ? HIGH : LOW);
  if (overflow) { tone(8, 1174); } else { noTone(8); }
  static int lastMedian = -1;
  if (median != lastMedian) {
    lastMedian = median;
    Serial.print("RAW="); Serial.print(raw); Serial.print("% MEDIAN="); Serial.print(median);
    Serial.println(overflow ? "% OVERFLOW INTERLOCK - pump locked OFF" : fill ? "% FILLING" : "% level OK, pump OFF");
  }
  delay(550);
}
`, ["Median-of-5 rejects splash spikes; overflow interlock always wins over filling."]);
}

function customPanTilt(t: Bench, s: Spec): Project {
  const joy = t.b.add("joystick", 2.85, -1.85, { label: "Joystick", value: 512, value2: 512, unit: "% X", vmin: 0, vmax: 100 });
  power(t, joy);
  t.b.wire(joy, "X", t.ard, "A0", "#ffd60a");
  t.b.wire(joy, "Y", t.ard, "A1", "#2ec46b");
  t.b.wire(joy, "SW", t.ard, "D2", "#2d7bff");
  servo(t, "D9", 4.2, -1.1, "Pan Servo");
  servo(t, "D10", 4.2, 0.35, "Tilt Servo");
  led(t, "D11", "green", 4.15, 1.6, "Centre LED");
  return finish(t, s.title, `${head(s.title, s.band)}#include <Servo.h>
Servo pan;
Servo tilt;
int panSmooth = 90; int tiltSmooth = 90;
void setup() { pan.attach(9); tilt.attach(10); pinMode(2, INPUT_PULLUP); pinMode(11, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - slide joystick X/Y"); }
void loop() {
  int x = analogRead(A0);
  int y = analogRead(A1);
  int panTarget = abs(x - 512) < 70 ? 90 : map(x, 0, 1023, 20, 160);
  int tiltTarget = abs(y - 512) < 70 ? 90 : map(y, 0, 1023, 160, 20);
  panSmooth = (panSmooth * 3 + panTarget) / 4;
  tiltSmooth = (tiltSmooth * 3 + tiltTarget) / 4;
  pan.write(constrain(panSmooth, 20, 160));
  tilt.write(constrain(tiltSmooth, 20, 160));
  bool centred = abs(x - 512) < 70 && abs(y - 512) < 70;
  static bool wasSw = false;
  bool sw = digitalRead(2) == LOW;
  if (sw && !wasSw) { panSmooth = 90; tiltSmooth = 90; Serial.println("Joystick button: recentred pan/tilt"); }
  wasSw = sw;
  digitalWrite(11, centred ? HIGH : LOW);
  static int lastPan = -1;
  if (panSmooth != lastPan) {
    lastPan = panSmooth;
    Serial.print("X="); Serial.print(x); Serial.print(" Y="); Serial.print(y);
    Serial.print(" PAN="); Serial.print(panSmooth); Serial.print(" TILT="); Serial.print(tiltSmooth);
    Serial.println(centred ? " DEADBAND-CENTRE" : " tracking");
  }
  delay(450);
}
`, ["Deadband stops centre jitter; smoothing averages each move."]);
}

function customMotorClosed(t: Bench, s: Spec): Project {
  pot(t, "A0", 2.75, -2.15, "Target Speed Knob", 720);
  pot(t, "A1", 2.75, -0.95, "Load Disturbance Knob", 200);
  drivers(t);
  return finish(t, s.title, `${head(s.title, s.band)}int pwm = 0;
int actual = 0;
int lastPwm = -1;
void setup() { pinMode(9, OUTPUT); pinMode(4, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); analogWrite(9, 0); analogWrite(10, 0); Serial.begin(9600); Serial.println("${s.title} - motors OFF, slide target + feedback"); }
void loop() {
  int target = map(analogRead(A0), 0, 1023, 0, 100);
  int load = map(analogRead(A1), 0, 1023, 0, 45);
  int steady = constrain(pwm * 100 / 235 - load, 0, 100);
  actual = actual + (steady - actual) / 3;
  int err = target - actual;
  pwm = constrain(pwm + err / 3, 0, 235);
  digitalWrite(4, LOW); digitalWrite(8, LOW);
  analogWrite(9, pwm); analogWrite(10, pwm);
  if (pwm != lastPwm) {
    lastPwm = pwm;
    Serial.print("TARGET="); Serial.print(target); Serial.print("% ACTUAL="); Serial.print(actual);
    Serial.print("% ERR="); Serial.print(err); Serial.print(" PWM="); Serial.println(pwm);
  }
  delay(500);
}
`, ["Feedback loop: PWM rises while actual < target, eases off as they match. Motors only via driver."]);
}

function customDoubleClap(t: Bench, s: Spec): Project {
  sensor(t, "sound_sensor", "Sound Sensor", 2.85, -2.0, 300, "% sound", 0, 100, "A0");
  led(t, "D9", "amber", 4.15, -0.6, "Lamp LED");
  buzzer(t, "D8", 4.15, 0.9);
  return finish(t, s.title, `${head(s.title, s.band)}bool lamp = false;
long firstClap = 0;
bool wasLoud = false;
void setup() { pinMode(9, OUTPUT); digitalWrite(9, LOW); Serial.begin(9600); Serial.println("${s.title} - slide sound up-down-up quickly (two claps)"); }
void loop() {
  int level = map(analogRead(A0), 0, 1023, 0, 100);
  bool loud = level > 70;
  if (loud && !wasLoud) {
    long now = millis();
    if (firstClap > 0 && now - firstClap < 1400) {
      lamp = !lamp; firstClap = 0;
      tone(8, 1046); delay(140); noTone(8);
      Serial.println(lamp ? "DOUBLE CLAP - lamp ON" : "DOUBLE CLAP - lamp OFF");
    } else {
      firstClap = now;
      Serial.println("First clap heard - waiting for second");
    }
  }
  if (firstClap > 0 && millis() - firstClap >= 1400) { firstClap = 0; Serial.println("Single clap ignored (pattern timeout)"); }
  wasLoud = loud;
  digitalWrite(9, lamp ? HIGH : LOW);
  delay(320);
}
`, ["Pattern timing rejects single noises; only two claps inside 1.4s toggle."]);
}

function customGasGraded(t: Bench, s: Spec): Project {
  sensor(t, "mq2_gas", "Gas Sensor (sim)", 2.8, -2.1, 200, "% gas", 0, 100, "A0", "AO");
  button(t, "D2", 2.8, -0.85, "Calibrate Button");
  led(t, "D9", "green", 4.15, -1.2, "Safe LED");
  led(t, "D10", "amber", 4.15, -0.05, "Warn LED");
  led(t, "D11", "red", 4.15, 1.1, "Alarm LED");
  buzzer(t, "D8", 4.15, 2.05);
  return finish(t, s.title, `${head(s.title, s.band)}int baseline = 20;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - simulated gas, educational only"); }
void loop() {
  int gas = map(analogRead(A0), 0, 1023, 0, 100);
  static bool wasCal = false;
  bool cal = digitalRead(2) == LOW;
  if (cal && !wasCal) { baseline = gas; Serial.print("Baseline calibrated at "); Serial.println(baseline); }
  wasCal = cal;
  int aboveBase = gas - baseline;
  int band = aboveBase < 15 ? 0 : aboveBase < 40 ? 1 : 2;
  digitalWrite(9, band == 0 ? HIGH : LOW);
  digitalWrite(10, band == 1 ? HIGH : LOW);
  digitalWrite(11, band == 2 ? HIGH : LOW);
  if (band == 2) { tone(8, 1244); } else { noTone(8); }
  static int lastGas = -1;
  if (gas != lastGas) {
    lastGas = gas;
    Serial.print("GAS="); Serial.print(gas); Serial.print(" BASELINE="); Serial.print(baseline);
    Serial.println(band == 0 ? " BAND=SAFE" : band == 1 ? " BAND=WARN - ventilate" : " BAND=ALARM - leave + tell teacher");
  }
  delay(600);
}
`, ["Graded bands relative to a calibrated baseline. Simulated sensor — never real gas protection."]);
}

function customParkingCounter(t: Bench, s: Spec): Project {
  sensor(t, "ir_sensor", "Entry Sensor A", 2.7, -2.1, 120, "% car", 0, 100, "D2");
  sensor(t, "ir_sensor", "Entry Sensor B", 2.7, -0.9, 120, "% car", 0, 100, "D3");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "green", 4.15, 0.8, "Slots LED");
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
int slots = 8;
int lastFree = -1;
int lastState = 0;
void setup() { pinMode(2, INPUT); pinMode(3, INPUT); pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - A then B = entry, B then A = exit. Slide A up, then B up"); }
void loop() {
  bool a = digitalRead(2) == LOW;
  bool b = digitalRead(3) == LOW;
  int state = (a ? 2 : 0) + (b ? 1 : 0);
  if (lastState == 2 && state == 3 && slots > 0) { slots--; Serial.println("ENTRY detected - slot taken"); }
  if (lastState == 1 && state == 3 && slots < 8) { slots++; Serial.println("EXIT detected - slot freed"); }
  lastState = state;
  digitalWrite(9, slots > 0 ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Free slots "); display.println(slots);
  display.println(slots > 0 ? "WELCOME" : "FULL");
  if (slots != lastFree) {
    lastFree = slots;
    Serial.print("A="); Serial.print(a); Serial.print(" B="); Serial.print(b);
    Serial.print(" FREE="); Serial.println(slots);
  }
  delay(600);
}
`, ["Direction from sensor order; count clamped 0–8, never negative."]);
}

function customReactionStats(t: Bench, s: Spec): Project {
  button(t, "D2", 2.85, -1.9, "Reaction Button");
  led(t, "D9", "green", 4.15, -0.6, "GO LED");
  buzzer(t, "D8", 4.15, 0.9);
  return finish(t, s.title, `${head(s.title, s.band)}long best = 9999;
long total = 0;
int rounds = 0;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} - tap fast when LED lights"); }
void loop() {
  digitalWrite(9, LOW);
  Serial.println("WAIT...");
  delay(random(1100, 2800));
  digitalWrite(9, HIGH); tone(8, 1318); delay(110); noTone(8);
  long start = millis();
  Serial.println("GO!");
  while (digitalRead(2) == HIGH && millis() - start < 3500) { delay(5); }
  long reaction = millis() - start;
  digitalWrite(9, LOW);
  if (reaction >= 3500) {
    Serial.println("Timeout - round not counted, no fake score");
  } else {
    rounds++; total += reaction;
    if (reaction < best) { best = reaction; }
    Serial.print("Reaction "); Serial.print(reaction); Serial.print("ms  BEST="); Serial.print(best);
    Serial.print("ms  AVG="); Serial.print(total / rounds); Serial.print("ms  ROUNDS="); Serial.println(rounds);
  }
  delay(1100);
}
`, ["Best/average over real taps only; timeouts are excluded, never invented."]);
}

function customGpsGeofence(t: Bench, s: Spec): Project {
  uartModule(t, "gps_module", "GPS Module (sim)", 760, "% fix");
  pot(t, "A2", 2.8, -0.65, "Distance From School Knob", 250);
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -1.0);
  led(t, "D9", "green", 4.15, 0.55, "Inside LED");
  buzzer(t, "D8", 4.15, 1.75);
  const uart = uartReadCode(0, 100);
  return finish(t, s.title, `${head(s.title, s.band)}${uart.decls}
${OLED_DECLS}
int lastMetres = -1;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${uart.setup}
  ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - SIMULATED position, no real location tracked. Inside fence now"); }
void loop() {
  int fix = ${uart.expr};
  int metres = map(analogRead(A2), 0, 1023, 0, 600);
  if (fix < 30) {
    digitalWrite(9, LOW); noTone(8);
    display.clearDisplay(); display.setCursor(0, 0); display.println("GPS NO FIX"); display.println("Position UNKNOWN");
    static bool wasNoFix = false;
    if (!wasNoFix) { wasNoFix = true; Serial.println("FIX=NO_FIX POSITION=UNKNOWN (never guess inside/outside)"); }
    delay(700);
    return;
  }
  bool inside = metres <= 200;
  digitalWrite(9, inside ? HIGH : LOW);
  if (!inside) { tone(8, 988); } else { noTone(8); } // steady alarm while outside: status and sound agree
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Dist "); display.print(metres); display.println(" m (sim)");
  display.println(inside ? "INSIDE fence" : "OUTSIDE fence");
  if (metres != lastMetres) {
    lastMetres = metres;
    Serial.print("FIX="); Serial.print(fix); Serial.print("% DIST="); Serial.print(metres);
    Serial.println(inside ? "m INSIDE geofence (simulated)" : "m OUTSIDE geofence (simulated)");
  }
  delay(700);
}
`, ["No-fix = UNKNOWN. Fictional distances only; nothing leaves the Space."]);
}

function customWaterQuality(t: Bench, s: Spec): Project {
  sensor(t, "soil_moisture", "Water Probe (simulated)", 2.8, -2.1, 720, "% reading", 0, 100, "A0");
  button(t, "D2", 2.8, -0.85, "Calibrate Button");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "blue", 4.15, 0.8, "In-Range LED");
  return finish(t, s.title, `${head(s.title, s.band)}${OLED_DECLS}
int calOffset = 0;
int lastCorrected = -1;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - simulated probe, classroom model only"); }
void loop() {
  int raw = map(analogRead(A0), 0, 1023, 0, 100);
  static bool wasCal = false;
  bool cal = digitalRead(2) == LOW;
  if (cal && !wasCal) { calOffset = 50 - raw; Serial.print("Calibrated in reference sample, offset="); Serial.println(calOffset); }
  wasCal = cal;
  int corrected = constrain(raw + calOffset, 0, 100);
  bool inRange = corrected >= 35 && corrected <= 70;
  digitalWrite(9, inRange ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Raw "); display.print(raw); display.print(" Corr "); display.println(corrected);
  display.println(inRange ? "IN RANGE" : "OUT OF RANGE");
  if (corrected != lastCorrected) {
    lastCorrected = corrected;
    Serial.print("RAW="); Serial.print(raw); Serial.print(" CORRECTED="); Serial.print(corrected);
    Serial.println(inRange ? " IN RANGE (model)" : " OUT OF RANGE - retest (model)");
  }
  delay(600);
}
`, ["Calibration offset from a reference sample; raw and corrected both shown."]);
}


function customBridgeLoad(t: Bench, s: Spec): Project {
  sensor(t, "load_cell_hx711", "Bridge Load Cell", 2.85, -2.0, 400, "% load", 0, 100, "D11", "DT");
  i2cPart(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
  led(t, "D9", "amber", 4.15, 0.8, "Overload LED");
  buzzer(t, "D8", 4.15, 1.9);
  return finish(t, s.title, `${head(s.title, s.band)}#include "HX711.h"
HX711 scale(11, 12);
${OLED_DECLS}
int lastLoad = -1;
void setup() { pinMode(9, OUTPUT); pinMode(11, INPUT); pinMode(12, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} - model bridge, safe now, slide the load up"); }
void loop() {
  int load = map(constrain(scale.read(), 0, 1023), 0, 1023, 0, 100);
  bool overload = load >= 85;
  bool caution = load >= 65 && !overload;
  digitalWrite(9, overload || caution ? HIGH : LOW);
  if (overload) { tone(8, 1244); } else { noTone(8); }
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Load "); display.print(load); display.println("%");
  display.println(overload ? "OVERLOAD - clear bridge" : caution ? "CAUTION - heavy" : "SAFE");
  if (load != lastLoad) {
    lastLoad = load;
    Serial.print("LOAD="); Serial.print(load);
    Serial.println(overload ? "% OVERLOAD - clear the bridge" : caution ? "% CAUTION" : "% SAFE");
  }
  delay(550);
}
`, ["Overload band warns before the model limit; real bridges need certified engineering."]);
}

// ------------------------------------------------------------ the 100 specs
const S = (s: Spec): Spec => s;
const SPECS: Spec[] = [
  // ---- Std 3–5 (20)
  S({ title: "Firefly Jar", band: "Std 3–5", kind: "analogPwm", part: "ldr", partLabel: "Light Sensor", value: 850, unit: "% glow", lo: 0, hi: 100, readName: "Glow", ledColor: "amber",
    goal: "A jar of fireflies that glows brighter as you slide the light sensor.", challenge: "Make the jar pulse by editing delay() — faster, then slower." }),
  S({ title: "Morse Code Torch", band: "Std 3–5", kind: "button", mode: "morse", ledColor: "amber",
    goal: "Tap short for dot, hold long for dash — send SOS with the torch LED.", challenge: "Send your initials in Morse and read the dot/dash log." }),
  S({ title: "Shadow Puppet Sensor", band: "Std 3–5", kind: "analogAlert", part: "ldr", partLabel: "Light Sensor", value: 180, unit: "% light", lo: 0, hi: 100, threshold: 35, above: false, readName: "Light", onMsg: "SHADOW - puppet on stage!", offMsg: "bright - no shadow", ledColor: "blue",
    goal: "Cover the light sensor (slide down) and the puppet LED lights up.", challenge: "Change the shadow threshold so a thin shadow still triggers it." }),
  S({ title: "Light Theremin", band: "Std 3–5", kind: "analogPwm", mode: "theremin", part: "ldr", partLabel: "Light Sensor", value: 760, unit: "% light", lo: 0, hi: 100, readName: "Light", withBuzzer: true, ledColor: "white",
    goal: "Wave over the light sensor: pitch and brightness follow your hand.", challenge: "Map the note range to a lower, spookier theremin." }),
  S({ title: "Tilt Treasure Alarm", band: "Std 3–5", kind: "analogAlert", part: "imu", partLabel: "Tilt Sensor", value: 840, unit: "% tilt", lo: 0, hi: 100, threshold: 60, readName: "Tilt", onMsg: "TREASURE MOVED - alarm!", offMsg: "treasure safe", withBuzzer: true,
    goal: "Tilt the treasure box and the alarm sounds.", challenge: "Make it less sensitive so small bumps stay quiet." }),
  S({ title: "Door-Open Chime", band: "Std 3–5", kind: "analogAlert", part: "hall_sensor", partLabel: "Door Magnet Sensor", value: 820, unit: "% open", lo: 0, hi: 100, threshold: 55, readName: "Door", onMsg: "DING - door opened", offMsg: "door closed", withBuzzer: true, ledColor: "green",
    goal: "A friendly chime when the classroom door opens.", challenge: "Add a second chime note for door closing." }),
  S({ title: "Clap Counter", band: "Std 3–5", kind: "digitalAlert", part: "sound_sensor", partLabel: "Sound Sensor", value: 840, unit: "% sound", readName: "Sound", onMsg: "CLAP heard!", offMsg: "quiet", ledColor: "amber",
    goal: "Every loud clap lights the LED and logs a line you can count.", challenge: "Count 10 claps in Serial without missing one." }),
  S({ title: "Step-Counter Mat", band: "Std 3–5", kind: "analogAlert", part: "vibration_sensor_sw420", partLabel: "Step Sensor", signal: "DO", value: 820, unit: "% step", lo: 0, hi: 100, threshold: 55, readName: "Step", onMsg: "STEP!", offMsg: "still", ledColor: "green",
    goal: "Jump on the mat — each strong step flashes the LED.", challenge: "Raise the threshold so tiptoes do not count." }),
  S({ title: "Desk Distance Ruler", band: "Std 3–5", kind: "ultrasonic", value: 24, threshold: 30, onMsg: "in ruler zone", offMsg: "too far - move closer", ledColor: "blue",
    goal: "Measure desk objects: servo points when they enter the ruler zone.", challenge: "Change the zone to 15 cm and re-measure." }),
  S({ title: "Hot–Cold Treasure Hunt", band: "Std 3–5", kind: "analogAlert", part: "tmp36_temp", partLabel: "Temperature Sensor", value: 860, unit: "°C", lo: 0, hi: 50, threshold: 32, readName: "Warmth", onMsg: "HOT - treasure near!", offMsg: "cold - keep looking", ledColor: "red",
    goal: "Warmer means closer: hunt the hidden treasure.", challenge: "Add a WARM middle band between cold and hot." }),
  S({ title: "Reaction Timer Game", band: "Std 3–5", kind: "button", mode: "reaction", ledColor: "green",
    goal: "Wait for green, tap fast, beat your own milliseconds.", challenge: "Get under 300 ms three times in a row." }),
  S({ title: "LED Dice Roller", band: "Std 3–5", kind: "button", mode: "dice", ledColor: "white",
    goal: "Tap to roll a fair 1–6 dice with a tally of every face.", challenge: "Roll 30 times — is every face near 5?" }),
  S({ title: "Simon Says Mini", band: "Std 3–5", kind: "button", mode: "simon", ledColor: "blue",
    goal: "Watch the low/HIGH pattern, then tap it back.", challenge: "Lengthen the pattern to 8 steps in the sketch." }),
  S({ title: "Colour Mixing Cup", band: "Std 3–5", kind: "rgb", part: "potentiometer", partLabel: "Colour Knob", value: 700, unit: "% mix", lo: 0, hi: 100, readName: "Mix",
    goal: "Turn the knob and watch red/green/blue mix in the cup LED.", challenge: "Find the knob spot that makes orange." }),
  S({ title: "Servo Flag Waver", band: "Std 3–5", kind: "analogServo", part: "potentiometer", partLabel: "Wave Knob", value: 760, unit: "% wave", lo: 0, hi: 100, threshold: 60, readName: "Wave", onMsg: "flag high", offMsg: "flag low", ledColor: "amber",
    goal: "Turn the knob and the servo waves the flag.", challenge: "Make the flag wave on its own with a for-loop." }),
  S({ title: "Fan Speed Dial", band: "Std 3–5", kind: "analogPwm", mode: "fan", part: "potentiometer", partLabel: "Speed Dial", value: 780, unit: "% speed", lo: 0, hi: 100, readName: "Speed",
    goal: "A dial that spins the fan from breeze to blast with PWM.", challenge: "Cap the top speed at 180 PWM for a quiet mode." }),
  S({ title: "Cup Water-Level Guard", band: "Std 3–5", kind: "analogAlert", part: "water_level", partLabel: "Cup Level Sensor", value: 850, unit: "% full", lo: 0, hi: 100, threshold: 70, readName: "Cup", onMsg: "CUP FULL - stop pouring!", offMsg: "room for more", withBuzzer: true, ledColor: "blue",
    goal: "Buzz before the cup overflows.", challenge: "Warn earlier, at 60%, for fizzy drinks." }),
  S({ title: "Night-Sky Twinkle Board", band: "Std 3–5", kind: "rgb", part: "ldr", partLabel: "Light Sensor", value: 700, unit: "% sky", lo: 0, hi: 100, readName: "Sky",
    goal: "Slide the light sensor and the star LED changes colour.", challenge: "Make deep-night blue at the lowest light." }),
  S({ title: "Obstacle Stop Sign", band: "Std 3–5", kind: "ultrasonic", value: 16, threshold: 30, onMsg: "STOP - obstacle!", offMsg: "path clear", ledColor: "red",
    goal: "A stop sign that warns before a toy robot bumps the wall.", challenge: "Stop earlier for faster robots (45 cm)." }),
  S({ title: "Plant-Friend Face", band: "Std 3–5", kind: "analogDisplay", part: "soil_moisture", partLabel: "Soil Sensor", value: 240, unit: "% moisture", lo: 0, hi: 100, threshold: 35, above: false, readName: "Soil", onMsg: "THIRSTY - water me", offMsg: "happy plant", ledColor: "green",
    goal: "Your plant shows thirsty or happy on the OLED face.", challenge: "Add a TOO WET face above 85%." }),

  // ---- Std 6–8 (20)
  S({ title: "Library Quiet Meter", band: "Std 6–8", kind: "analogDisplay", part: "sound_sensor", partLabel: "Sound Sensor", value: 820, unit: "% noise", lo: 0, hi: 100, threshold: 65, readName: "Noise", onMsg: "TOO LOUD for library", offMsg: "library quiet", ledColor: "amber",
    goal: "Keep the library calm: OLED noise meter with a loud warning.", challenge: "Set a stricter exam-week threshold." }),
  S({ title: "Handwash 20-Second Coach", band: "Std 6–8", kind: "button", mode: "timer", onMsg: "Scrub started - 20 seconds", offMsg: "Done - rinse and dry!", ledColor: "blue",
    goal: "Tap once and scrub until the coach says done.", challenge: "Count down every second instead of every five." }),
  S({ title: "Pencil-Box Tilt Alarm", band: "Std 6–8", kind: "analogAlert", part: "imu", partLabel: "Tilt Sensor", value: 840, unit: "% tilt", lo: 0, hi: 100, threshold: 60, readName: "Tilt", onMsg: "BOX TILTED - alarm!", offMsg: "box flat", withBuzzer: true,
    goal: "Guard your pencil box: tilt sets off LED + buzzer.", challenge: "Require tilt for 2 seconds before alarming." }),
  S({ title: "Reaction-Time Duel", band: "Std 6–8", kind: "button", mode: "reaction", ledColor: "blue",
    goal: "Two players alternate rounds; lowest milliseconds wins.", challenge: "Track each player's best in two variables." }),
  S({ title: "Dual-LDR Sun Tracker", band: "Std 6–8", kind: "dual", part: "ldr", partLabel: "East LDR", part2: "ldr", part2Label: "West LDR", value: 760, value2: 380, unit: "% light", lo: 0, hi: 100, readName: "Light",
    goal: "Two light sensors steer the servo toward the brighter side.", challenge: "Widen the deadband and observe hunting stop." }),
  S({ title: "Water-Tank Level Ladder", band: "Std 6–8", kind: "analogDisplay", part: "water_level", partLabel: "Tank Level Sensor", value: 780, unit: "% level", lo: 0, hi: 100, threshold: 80, readName: "Tank", onMsg: "TANK HIGH", offMsg: "level normal", ledColor: "blue",
    goal: "Tank percentage on OLED with a high-level warning.", challenge: "Show litres for a 500 L tank." }),
  S({ title: "Morse Listener: Sound to Letters", band: "Std 6–8", kind: "button", mode: "morse", ledColor: "amber",
    goal: "Decode dot/dash timing into letters, one tap at a time.", challenge: "Recognise S (···) and O (–––) in code." }),
  S({ title: "Smart Locker PIN Gate", band: "Std 6–8", kind: "custom", custom: customPinLockout,
    partsList: ["Controller Board", "Breadboard", "Keypad", "Servo SG90", "Buzzer", "Red LED", "220Ω Resistor"],
    wiringList: ["Keypad VCC/GND rails, SCL ← D12, SDO → D11 (TTP229 2-wire serial; key slider).", "Servo SIG → D9, buzzer + → D8, lockout LED D10 through 220Ω."],
    goal: "Correct key opens the locker servo; wrong keys buzz.", challenge: "Change the PIN to a two-key sequence." }),
  S({ title: "Fridge-Door Left-Open Alert", band: "Std 6–8", kind: "analogAlert", part: "hall_sensor", partLabel: "Door Magnet Sensor", value: 830, unit: "% open", lo: 0, hi: 100, threshold: 55, readName: "Door", onMsg: "FRIDGE OPEN - close it!", offMsg: "fridge shut", withBuzzer: true, ledColor: "amber",
    goal: "Save food and electricity: alert when the fridge stays open.", challenge: "Only alert after 30 seconds open." }),
  S({ title: "Bicycle Wheel Speedometer", band: "Std 6–8", kind: "analogDisplay", part: "hall_sensor", partLabel: "Wheel Magnet Sensor", value: 760, unit: "km/h", lo: 0, hi: 40, threshold: 25, readName: "Speed", onMsg: "FAST - slow down", offMsg: "safe speed", ledColor: "green",
    goal: "Wheel magnet pulses become a speedometer reading.", challenge: "Convert km/h to m/s in Serial." }),
  S({ title: "Posture Distance Coach", band: "Std 6–8", kind: "ultrasonic", value: 22, threshold: 35, onMsg: "TOO CLOSE - sit back", offMsg: "good posture distance", ledColor: "amber",
    goal: "Nudge students who lean too close to the screen.", challenge: "Coach a 50 cm reading distance instead." }),
  S({ title: "Compost Temperature Logger", band: "Std 6–8", kind: "custom", custom: customLogger, part: "tmp36_temp", partLabel: "Compost Probe", value: 700, unit: "°C", lo: 0, hi: 60, readName: "Compost",
    partsList: ["Controller Board", "Breadboard", "TMP36 Temperature", "RTC DS3231", "OLED", "Green LED", "220Ω Resistor"],
    wiringList: ["Probe VCC/GND rails, OUT → A0.", "RTC + OLED share I2C SDA → A4, SCL → A5. Log LED D9 through 220Ω."],
    goal: "Log compost heat over time with min/max/average.", challenge: "Flag the healthy 45–60°C compost band." }),
  S({ title: "Gesture-Controlled Desk Fan", band: "Std 6–8", kind: "analogPwm", mode: "fan", part: "ir_sensor", partLabel: "Gesture Sensor (IR)", value: 780, unit: "% gesture", lo: 0, hi: 100, readName: "Gesture",
    goal: "Bring your hand closer: fan speed follows the gesture.", challenge: "Add a wave-off gesture that stops the fan." }),
  S({ title: "Colour Gate: Sense & Swing", band: "Std 6–8", kind: "custom", custom: customColourSorter, value: 760,
    partsList: ["Controller Board", "Breadboard", "TCS3200 Colour Sensor", "Servo SG90", "Green LED", "220Ω Resistor"],
    wiringList: ["TCS3200 VCC/GND rails, S0→D4 S1→D5 S2→D6 S3→D7, OUT → D8 (frequency, pulseIn).", "Sorter servo SIG → D9. Sorted LED D12 through 220Ω."],
    goal: "Sort coloured blocks into three bins with a servo gate.", challenge: "Count how many blocks land in each bin." }),
  S({ title: "Shake-Table Earthquake Detector", band: "Std 6–8", kind: "analogAlert", part: "vibration_sensor_sw420", partLabel: "Shake Sensor", signal: "DO", value: 850, unit: "% shake", lo: 0, hi: 100, threshold: 60, readName: "Shake", onMsg: "SHAKING - drop, cover, hold!", offMsg: "ground still", withBuzzer: true,
    goal: "A classroom shake-table alarm for earthquake drills.", challenge: "Grade light vs strong shaking with two bands." }),
  S({ title: "RFID Library Book Gate", band: "Std 6–8", kind: "rfid", value: 800, onMsg: "BOOK GATE - issued (simulated)", offMsg: "waiting for book tag (simulated)",
    goal: "Simulated book tags pass the library gate with a beep.", challenge: "Count issued vs returned books separately." }),
  S({ title: "Tipping-Bucket Rain Gauge", band: "Std 6–8", kind: "analogAlert", part: "rain_sensor", partLabel: "Rain Sensor", value: 840, unit: "% rain", lo: 0, hi: 100, threshold: 60, readName: "Rain", onMsg: "TIP! bucket full", offMsg: "bucket filling", ledColor: "blue",
    goal: "Each bucket tip flashes and logs a rainfall event.", challenge: "Convert tips to millimetres of rain." }),
  S({ title: "Bluetooth Classroom Light Controller (HC-05 Classic)", band: "Std 6–8", kind: "uart", part: "hc05_bluetooth", partLabel: "HC-05 Bluetooth (sim)", value: 800, unit: "% command", lo: 0, hi: 100, threshold: 50, readName: "Command", onMsg: "LIGHT ON (simulated)", offMsg: "light off (simulated)", ledColor: "white",
    goal: "Simulated phone commands switch the classroom light.", challenge: "Add a dim command band between off and on." }),
  S({ title: "Plant Leaf Wetness Watch", band: "Std 6–8", kind: "analogDisplay", part: "rain_sensor", partLabel: "Leaf Wetness Sensor", value: 800, unit: "% wet", lo: 0, hi: 100, threshold: 65, readName: "Leaf", onMsg: "LEAF WET - fungus risk", offMsg: "leaf dry", ledColor: "green",
    goal: "Warn when leaves stay wet too long.", challenge: "Log total wet minutes per day." }),
  S({ title: "Smart Queue Token Display", band: "Std 6–8", kind: "custom", custom: customQueue,
    partsList: ["Controller Board", "Breadboard", "Pushbutton", "7-Segment 4-Digit TM1637", "Buzzer", "Green LED", "220Ω Resistor"],
    wiringList: ["Button D2 → leg A, leg B → GND (INPUT_PULLUP).", "Display CLK → D8, DIO → D9, VCC/GND rails. Buzzer D10, LED D11 through 220Ω."],
    goal: "Issue queue tokens in order and call the next number.", challenge: "Add a priority token that jumps one place." }),

  // ---- Std 9–10 (20)
  S({ title: "Hysteresis Climate Fan", band: "Std 9–10", kind: "custom", custom: customHysteresisFan,
    partsList: ["Controller Board", "Breadboard", "TMP36 Temperature", "Fan", "Blue LED", "220Ω Resistor"],
    wiringList: ["TMP36 VCC/GND rails, OUT → A0.", "D9 → MOSFET Driver SIG only; fan +/− on driver OUT+/OUT− from the separate battery pack. Fan LED D8 through 220Ω."],
    goal: "Fan on above 32°C, off below 28°C — no chattering.", challenge: "Tighten the band to 2°C and watch switching rate." }),
  S({ title: "Heat-Index & Dew-Point Comfort Meter", band: "Std 9–10", kind: "custom", custom: customHeatIndex,
    partsList: ["Controller Board", "Breadboard", "DHT11", "Potentiometer", "OLED", "Amber LED", "220Ω Resistor"],
    wiringList: ["DHT11 VCC/GND rails, DATA → D4 (one-wire digital; humidity is the second channel).", "OLED SDA → A4, SCL → A5. Comfort LED D9 through 220Ω."],
    goal: "Compute feels-like temperature and dew point live.", challenge: "Add a heat-caution band for sports period." }),
  S({ title: "Barometric Pressure Trend & Storm Warning", band: "Std 9–10", kind: "i2c", part: "bmp280", partLabel: "BMP280 Pressure", value: 300, unit: "hPa", lo: 950, hi: 1050, threshold: 990, above: false, readName: "Pressure", onMsg: "STORM WARNING - low pressure", offMsg: "pressure steady", ledColor: "amber",
    goal: "Falling pressure warns of storms before rain arrives.", challenge: "Track pressure change per sample (trend)." }),
  S({ title: "Digital Spirit Level with Servo Pointer", band: "Std 9–10", kind: "custom", custom: customImuFilter,
    partsList: ["Controller Board", "Breadboard", "MPU6050 IMU", "Servo SG90", "OLED"],
    wiringList: ["MPU6050 + OLED share I2C SDA → A4, SCL → A5; INT → D12.", "Pointer servo SIG → D9, VCC/GND rails."],
    goal: "A filtered tilt reading drives a servo pointer to level.", challenge: "Light an LED only within ±2° of level." }),
  S({ title: "Step Counter with False-Step Rejection", band: "Std 9–10", kind: "analogAlert", part: "vibration_sensor_sw420", partLabel: "Step Sensor", signal: "DO", value: 880, unit: "% step", lo: 0, hi: 100, threshold: 70, readName: "Step", onMsg: "STEP accepted", offMsg: "weak shake rejected", ledColor: "green",
    goal: "Only strong, real steps count; weak shakes are rejected.", challenge: "Require a quiet gap between counted steps." }),
  S({ title: "Water-Tank Level % Median Filter & Overflow Interlock", band: "Std 9–10", kind: "custom", custom: customTankMedian,
    partsList: ["Controller Board", "Breadboard", "Water Level Sensor", "Water Pump (model)", "Buzzer", "Red LED", "220Ω Resistor"],
    wiringList: ["Level sensor VCC/GND rails, OUT → A0.", "D9 → MOSFET Driver SIG; driver OUT+ → Pump +, OUT− → Pump − (pin never feeds the pump). Buzzer D8, overflow LED D10 through 220Ω."],
    goal: "Median-filtered level with an overflow interlock that locks the pump off.", challenge: "Compare median vs average during splash spikes." }),
  S({ title: "Rotary-Encoder Menu System", band: "Std 9–10", kind: "custom", custom: customEncoderMenu,
    partsList: ["Controller Board", "Breadboard", "Rotary Encoder KY-040", "OLED", "Green LED", "220Ω Resistor"],
    wiringList: ["Encoder VCC/GND rails, CLK → D2, DT → D3, SW → D4.", "OLED SDA → A4, SCL → A5. Select LED D9 through 220Ω."],
    goal: "Turn to browse a menu, push to select.", challenge: "Make selection actually switch the LED pattern." }),
  S({ title: "Keypad PIN Lock with Lockout", band: "Std 9–10", kind: "custom", custom: customPinLockout,
    partsList: ["Controller Board", "Breadboard", "Keypad", "Servo SG90", "Buzzer", "Red LED", "220Ω Resistor"],
    wiringList: ["Keypad VCC/GND rails, SCL ← D12, SDO → D11 (TTP229 2-wire serial; key slider).", "Lock servo SIG → D9, buzzer + → D8, lockout LED D10 through 220Ω."],
    goal: "Three wrong keys trigger an 8-second lockout.", challenge: "Double the lockout after each failed set." }),
  S({ title: "IR Remote Appliance Controller", band: "Std 9–10", kind: "digitalAlert", part: "ir_receiver", partLabel: "IR Receiver", value: 840, unit: "% signal", readName: "IR", onMsg: "REMOTE command - appliance ON", offMsg: "no remote signal", ledColor: "white",
    goal: "A TV-remote style IR command switches the appliance LED.", challenge: "Decode two different commands (on/off)." }),
  S({ title: "Joystick Pan–Tilt Deadband & Smoothing", band: "Std 9–10", kind: "custom", custom: customPanTilt,
    partsList: ["Controller Board", "Breadboard", "Joystick", "2× Servo SG90", "Green LED", "220Ω Resistor"],
    wiringList: ["Joystick VCC/GND rails, X → A0, Y → A1, SW → D2.", "Pan servo D9, tilt servo D10. Centre LED D11 through 220Ω."],
    goal: "Smooth pan–tilt camera mount with centre deadband.", challenge: "Tune smoothing until motion feels buttery." }),
  S({ title: "Stepper Turntable Go-to-Angle", band: "Std 9–10", kind: "custom", custom: customStepperAngle,
    partsList: ["Controller Board", "Breadboard", "Potentiometer", "Stepper 28BYJ-48", "Green LED", "220Ω Resistor"],
    wiringList: ["Target knob OUT → A0, VCC/GND rails.", "Stepper IN1→D8 IN2→D9 IN3→D10 IN4→D11, VCC/GND rails. At-target LED D12 through 220Ω."],
    goal: "Turntable steps coil-by-coil to any target angle.", challenge: "Take the shortest path across 0°/360°." }),
  S({ title: "Closed-Loop DC Motor Speed Control", band: "Std 9–10", kind: "custom", custom: customMotorClosed,
    partsList: ["Controller Board", "Breadboard", "Potentiometer", "Hall Sensor", "Motor Driver", "2× DC Motor"],
    wiringList: ["Target knob OUT → A0. Hall sensor OUT → A1, VCC/GND rails.", "Driver IN1 ← D9 PWM, IN2 ← D4, IN3 ← D10 PWM, IN4 ← D8; motors OUT1/OUT2 + OUT3/OUT4."],
    goal: "Feedback control holds motor speed at the target.", challenge: "Add integral action to remove steady error." }),
  S({ title: "Colour Sorter Pro: Calibrated TCS3200", band: "Std 9–10", kind: "custom", custom: customColourSorter, value: 300,
    partsList: ["Controller Board", "Breadboard", "TCS3200 Colour Sensor", "Servo SG90", "Green LED", "220Ω Resistor"],
    wiringList: ["TCS3200 VCC/GND rails, S0→D4 S1→D5 S2→D6 S3→D7, OUT → D8 (frequency, pulseIn).", "Gate servo SIG → D9. Sorted LED D12 through 220Ω."],
    goal: "Calibrate colour bands and sort with measured thresholds.", challenge: "Reject unknown colours into a fourth bin." }),
  S({ title: "Double-Clap Pattern Detector", band: "Std 9–10", kind: "custom", custom: customDoubleClap,
    partsList: ["Controller Board", "Breadboard", "Sound Sensor", "Amber LED", "220Ω Resistor", "Buzzer"],
    wiringList: ["Sound sensor VCC/GND rails, OUT → A0.", "Lamp LED D9 through 220Ω. Buzzer + → D8, − → GND."],
    goal: "Two claps toggle the lamp; single noises are ignored.", challenge: "Require a triple clap instead." }),
  S({ title: "Gas-Leak Graded Alarm with Baseline Calibration", band: "Std 9–10", kind: "custom", custom: customGasGraded,
    partsList: ["Controller Board", "Breadboard", "MQ-2 Gas Sensor (sim)", "Pushbutton", "3× LED", "3× 220Ω Resistors", "Buzzer"],
    wiringList: ["MQ-2 VCC/GND rails, AO → A0 (analog graded reading). Calibrate button D2 → GND.", "Safe/warn/alarm LEDs D9/D10/D11 through 220Ω each. Buzzer D8."],
    goal: "Safe/warn/alarm bands relative to a calibrated baseline.", challenge: "Auto-calibrate baseline during warm-up." }),
  S({ title: "Smart Irrigation Decision Matrix (Rain Veto)", band: "Std 9–10", kind: "custom", custom: customIrrigation,
    partsList: ["Controller Board", "Breadboard", "Soil Moisture Sensor", "Rain Sensor", "Water Pump (model)", "Blue LED", "220Ω Resistor"],
    wiringList: ["Soil OUT → A0, rain OUT → A1, VCC/GND rails.", "D9 → MOSFET Driver SIG; driver OUT+ → Pump +, OUT− → Pump − (pin never feeds the pump). Pump LED D8 through 220Ω."],
    goal: "Water only when dry AND not raining, with cutoff + cooldown.", challenge: "Add a tank-empty veto input." }),
  S({ title: "Parking Slot Counter Direction-Aware", band: "Std 9–10", kind: "custom", custom: customParkingCounter,
    partsList: ["Controller Board", "Breadboard", "2× IR Sensor", "OLED", "Green LED", "220Ω Resistor"],
    wiringList: ["Entry sensor A OUT → D2, sensor B OUT → D3 (digital), VCC/GND rails.", "OLED SDA → A4, SCL → A5. Slots LED D9 through 220Ω."],
    goal: "Sensor order tells entry from exit; free slots stay truthful.", challenge: "Handle a car reversing out mid-entry." }),
  S({ title: "Reaction Timer Statistics", band: "Std 9–10", kind: "custom", custom: customReactionStats,
    partsList: ["Controller Board", "Breadboard", "Pushbutton", "Green LED", "220Ω Resistor", "Buzzer"],
    wiringList: ["Button D2 → leg A, leg B → GND (INPUT_PULLUP).", "GO LED D9 through 220Ω. Buzzer + → D8, − → GND."],
    goal: "Best and average reaction over real rounds only.", challenge: "Add median and drop the slowest round." }),
  S({ title: "Morse Decoder: Timing & Error Recovery", band: "Std 9–10", kind: "button", mode: "morse", ledColor: "blue",
    goal: "Measure dot/dash durations and decode timing precisely.", challenge: "Auto-set the dot/dash threshold from your speed." }),
  S({ title: "Environmental Data Logger CSV", band: "Std 9–10", kind: "custom", custom: customLogger, part: "temp_humidity", partLabel: "Environment Sensor", value: 660, unit: "°C", lo: 0, hi: 50, readName: "Environment",
    partsList: ["Controller Board", "Breadboard", "Temp + Humidity Sensor", "RTC DS3231", "OLED", "Green LED", "220Ω Resistor"],
    wiringList: ["Environment sensor VCC/GND rails, DATA → D4 (one-wire digital).", "RTC + OLED share I2C SDA → A4, SCL → A5. Log LED D9 through 220Ω."],
    goal: "CSV-style Serial log ready to paste into a spreadsheet.", challenge: "Add a timestamp column from millis()." }),

  // ---- Std 11–12 (20)
  S({ title: "PID Line Follower with Wheel Encoders (Sim)", band: "Std 11–12", kind: "motor", mode: "line", value: 820, value2: 240,
    goal: "Differential steering from two line sensors; lost line = STOP.", challenge: "Tune steering gains until corners are smooth." }),
  S({ title: "Simulated GPS Geofence Tracker", band: "Std 11–12", kind: "custom", custom: customGpsGeofence,
    partsList: ["Controller Board", "Breadboard", "GPS Module (sim)", "Potentiometer", "OLED", "Green LED", "220Ω Resistor", "Buzzer"],
    wiringList: ["GPS VCC/GND rails, TX → D10, RX ← D11 (SoftwareSerial, simulated link only). Distance knob OUT → A2.", "OLED SDA → A4, SCL → A5. Inside LED D9 through 220Ω, buzzer D8."],
    goal: "Inside/outside a school geofence — fictional position only.", challenge: "Add a 20 m warning ring before the fence." }),
  S({ title: "RFID Attendance Register: CSV + Duplicate-Scan Guard", band: "Std 11–12", kind: "rfid", value: 800, onMsg: "ACCESS logged (simulated)", offMsg: "waiting for card (simulated)",
    goal: "Simulated lab access taps with an audit count.", challenge: "Log denied taps separately from accepted." }),
  S({ title: "Simulated BLE Beacon Proximity Scanner (HM-10)", band: "Std 11–12", kind: "uart", part: "bluetooth_hm10", partLabel: "HM-10 BLE (sim)", value: 780, unit: "% signal", lo: 0, hi: 100, threshold: 55, readName: "Beacon", onMsg: "BEACON NEAR (simulated)", offMsg: "beacon far (simulated)", ledColor: "blue",
    goal: "Signal strength becomes near/far proximity zones.", challenge: "Smooth the signal before zoning." }),
  S({ title: "Simulated GSM SMS Alert Console", band: "Std 11–12", kind: "uart", part: "gsm_module", partLabel: "GSM Module (sim)", value: 840, unit: "% alert", lo: 0, hi: 100, threshold: 60, readName: "Alert", onMsg: "SMS queued (simulated, not sent)", offMsg: "console idle (simulated)", ledColor: "amber",
    goal: "AT-command style alert console — nothing is ever sent.", challenge: "Queue a second alert type with priority." }),
  S({ title: "Simulated Camera Colour-Blob Tracker", band: "Std 11–12", kind: "i2c", part: "camera_module", partLabel: "Camera Module (sim)", value: 720, unit: "% blob", lo: 0, hi: 100, threshold: 50, readName: "Blob", onMsg: "BLOB tracked (simulated)", offMsg: "no blob (simulated)", ledColor: "green",
    goal: "Track a coloured blob centroid in a simulated frame.", challenge: "Report blob x/y instead of one value." }),
  S({ title: "Offline Weather Station RTC + SD Logger", band: "Std 11–12", kind: "custom", custom: customLogger, part: "ds18b20", partLabel: "DS18B20 Probe", signal: "DATA", value: 620, unit: "°C", lo: 0, hi: 50, readName: "Weather",
    partsList: ["Controller Board", "Breadboard", "DS18B20 Probe", "RTC DS3231", "OLED", "Green LED", "220Ω Resistor"],
    wiringList: ["Probe VCC/GND rails, DATA → A0.", "RTC + OLED share I2C SDA → A4, SCL → A5. Log LED D9 through 220Ω."],
    goal: "Offline logging with clock, display and CSV export.", challenge: "Log only when temperature changes by 1°C." }),
  S({ title: "Smart Energy Monitor with Load Shedding", band: "Std 11–12", kind: "custom", custom: customEnergy,
    partsList: ["Controller Board", "Breadboard", "INA219 Current Monitor", "Relay Module", "LED Lamp", "220Ω Resistor", "Pushbutton"],
    wiringList: ["INA219 I2C SDA → A4, SCL → A5, VCC/GND rails. Shunt in series: 5V → VIN+, VIN- → relay COM.", "Relay SIG → D8, NO → 220Ω → LED lamp → GND. Override button D2 → GND."],
    goal: "Measure power/energy and shed load over budget.", challenge: "Shed in two stages instead of all at once." }),
  S({ title: "Water Quality Lab Calibration", band: "Std 11–12", kind: "custom", custom: customWaterQuality,
    partsList: ["Controller Board", "Breadboard", "Water Probe (simulated)", "Pushbutton", "OLED", "Blue LED", "220Ω Resistor"],
    wiringList: ["Probe VCC/GND rails, OUT → A0. Calibrate button D2 → GND.", "OLED SDA → A4, SCL → A5. In-range LED D9 through 220Ω."],
    goal: "Calibrate a simulated probe against a reference sample.", challenge: "Two-point calibration (low + high buffers)." }),
  S({ title: "PPG Heart-Rate Signal Processing (Educational)", band: "Std 11–12", kind: "i2c", part: "max30102_spo2", partLabel: "MAX30102 Pulse Sensor", value: 760, unit: "bpm", lo: 40, hi: 140, threshold: 100, readName: "Pulse", onMsg: "HIGH pulse - rest (educational)", offMsg: "pulse in range (educational)", ledColor: "red",
    goal: "Educational pulse signal processing — never a medical device.", challenge: "Smooth bpm with a moving average." }),
  S({ title: "3-DOF Robotic Arm Inverse Kinematics", band: "Std 11–12", kind: "custom", custom: customArmIk,
    partsList: ["Controller Board", "Breadboard", "2× Potentiometer", "3× Servo SG90"],
    wiringList: ["Target X knob OUT → A0, target Y knob OUT → A1, VCC/GND rails.", "Base servo D9, shoulder D10, elbow D11, VCC/GND rails."],
    goal: "Target point in, clamped joint angles out.", challenge: "Reject unreachable targets with a warning." }),
  S({ title: "IMU Tilt & Complementary Filter", band: "Std 11–12", kind: "custom", custom: customImuFilter,
    partsList: ["Controller Board", "Breadboard", "MPU6050 IMU", "Servo SG90", "OLED"],
    wiringList: ["MPU6050 + OLED share I2C SDA → A4, SCL → A5; INT → D12.", "Balance servo SIG → D9, VCC/GND rails."],
    goal: "Fuse noisy tilt into a stable balance angle.", challenge: "Compare filter weights 0.9 vs 0.6." }),
  S({ title: "Ultrasonic Radar Scanner & Polar Map", band: "Std 11–12", kind: "custom", custom: customRadar,
    partsList: ["Controller Board", "Breadboard", "Ultrasonic HC-SR04", "Servo SG90", "OLED"],
    wiringList: ["HC-SR04 VCC/GND rails, TRIG → D7, ECHO → D6.", "Scanner servo SIG → D9. OLED SDA → A4, SCL → A5."],
    goal: "Sweep angle + distance pairs into a polar map.", challenge: "Mark the nearest contact angle each sweep." }),
  S({ title: "Closed-Loop Drip Irrigation", band: "Std 11–12", kind: "custom", custom: customIrrigation,
    partsList: ["Controller Board", "Breadboard", "Soil Moisture Sensor", "Rain Sensor", "Water Pump (model)", "Blue LED", "220Ω Resistor"],
    wiringList: ["Soil OUT → A0, rain OUT → A1, VCC/GND rails.", "D9 → MOSFET Driver SIG; driver OUT+ → Pump +, OUT− → Pump − (pin never feeds the pump). Pump LED D8 through 220Ω."],
    goal: "Drip only until moist, rain veto, 10s cutoff, 60s cooldown.", challenge: "Shorten bursts for seedlings (5s max)." }),
  S({ title: "Air-Quality Monitor & Classroom AQI Estimate", band: "Std 11–12", kind: "i2c", part: "sgp30_air", partLabel: "SGP30 Air Sensor", value: 780, unit: "AQI", lo: 0, hi: 300, threshold: 150, readName: "AQI", onMsg: "POOR AIR - ventilate classroom", offMsg: "air acceptable", ledColor: "amber",
    goal: "Classroom AQI estimate with a ventilation warning.", challenge: "Add good/moderate/poor colour bands." }),
  S({ title: "Adaptive Traffic Signal Density Sensing", band: "Std 11–12", kind: "custom", custom: customTrafficAdaptive,
    partsList: ["Controller Board", "Breadboard", "2× IR Sensor", "Traffic Light Module", "OLED"],
    wiringList: ["Lane A OUT → D2, lane B OUT → D3 (digital), VCC/GND rails.", "Traffic R→D8 Y→D9 G→D10 GND→GND. OLED SDA → A4, SCL → A5."],
    goal: "Green time adapts to lane density, bounded and safe.", challenge: "Give the emptier lane a minimum green." }),
  S({ title: "Model Elevator Encoder Limits & Queue", band: "Std 11–12", kind: "custom", custom: customElevator,
    partsList: ["Controller Board", "Breadboard", "Pushbutton", "IR Sensor", "Servo SG90", "2× LED", "2× 220Ω Resistors"],
    wiringList: ["Call button D2 → GND. Door sensor OUT → D3, VCC/GND rails.", "Lift servo D9. Door LED D10, fault LED D11, each through 220Ω."],
    goal: "Floor queue with door interlock and travel limits.", challenge: "Serve requests in direction order (SCAN)." }),
  S({ title: "Dual-Axis Solar Tracker Power Comparison", band: "Std 11–12", kind: "custom", custom: customSolarDual,
    partsList: ["Controller Board", "Breadboard", "2× LDR", "Solar Panel (model)", "2× Servo SG90", "OLED"],
    wiringList: ["East LDR OUT → A0, west LDR OUT → A1, panel + → A2, panel − → GND.", "Tilt servo D9, pan servo D10. OLED SDA → A4, SCL → A5."],
    goal: "Tracked vs fixed panel power, stated as a model.", challenge: "Park flat at night to save servo energy." }),
  S({ title: "XY Stepper Plotter G-Code Parser", band: "Std 11–12", kind: "custom", custom: customPlotter,
    partsList: ["Controller Board", "Breadboard", "Potentiometer", "2× Stepper 28BYJ-48", "Green LED", "220Ω Resistor"],
    wiringList: ["Command selector OUT → A0, VCC/GND rails.", "X stepper IN1-IN4 → D4-D7, Y stepper IN1-IN4 → D8/D9/D10/D12, VCC/GND rails. Pen LED D11 through 220Ω."],
    goal: "Parse G1/M5 style commands into XY motion.", challenge: "Draw a square from four G1 commands." }),
  S({ title: "Capstone Smart School Lab Safety System", band: "Std 11–12", kind: "custom", custom: customCapstone,
    partsList: ["Controller Board", "Breadboard", "MQ-2 Gas Sensor (sim)", "Flame Sensor (sim)", "PIR Motion", "OLED", "Relay Module", "LED Lamp", "220Ω Resistor", "Buzzer"],
    wiringList: ["Gas AO → A0. Flame AO → A1. PIR OUT → D2. VCC/GND rails.", "OLED SDA → A4, SCL → A5. Relay SIG → D8, COM → 5V, NO → 220Ω → lamp → GND. Buzzer D11."],
    goal: "Integrated gas/flame/motion model with alarm priority.", challenge: "Add a sensor-fault state that fails safe." }),

  // ---- Mixed bands (20)
  S({ title: "Traffic-Light Crossing Helper", band: "Std 3–5", kind: "button", mode: "traffic", ledColor: "red",
    goal: "Press to request crossing: green, yellow, red, walk.", challenge: "Add a countdown beep during red." }),
  S({ title: "Colour-Mixing Torch: RGB Light Lab", band: "Std 3–5", kind: "rgb", part: "ldr", partLabel: "Light Sensor", value: 640, unit: "% light", lo: 0, hi: 100, readName: "Light",
    goal: "Torch colour follows room light through RGB mixing.", challenge: "Make warm white at full brightness." }),
  S({ title: "Rainbow Piano Steps", band: "Std 3–5", kind: "button", mode: "notes", ledColor: "white",
    goal: "Tap the step pad: each note lights a new rainbow colour.", challenge: "Play Do-Re-Mi-Fa without missing a step." }),
  S({ title: "Musical Stair Notes", band: "Std 3–5", kind: "button", mode: "notes", ledColor: "amber",
    goal: "Each tap climbs one musical stair note.", challenge: "Play a full octave (8 notes)." }),
  S({ title: "Classroom CO₂ Reminder", band: "Std 6–8", kind: "analogDisplay", part: "mq135_air", partLabel: "Air Quality Sensor (sim)", signal: "AO", value: 820, unit: "% stale air", lo: 0, hi: 100, threshold: 65, readName: "Air", onMsg: "STALE AIR - open a window (simulated estimate)", offMsg: "air fresh (simulated estimate)", ledColor: "amber",
    goal: "Simulated stale-air estimate reminds the class to ventilate. Not a real CO₂ measurement.", challenge: "Log how many reminders happen in one period." }),
  S({ title: "Water-Drip Counter", band: "Std 6–8", kind: "analogAlert", part: "break_beam_sensor", partLabel: "Drip Beam Sensor", value: 840, unit: "% drip", lo: 0, hi: 100, threshold: 60, readName: "Drip", onMsg: "DRIP counted - check for leaks", offMsg: "no drip", withBuzzer: true, ledColor: "blue",
    goal: "Each drip breaking the beam flashes, beeps and logs.", challenge: "Alarm only when drips come faster than 10 per minute." }),
  S({ title: "Is the Dice Fair? 600-Roll Test", band: "Std 9–10", kind: "button", mode: "dice", ledColor: "amber",
    goal: "Test dice fairness with a running tally per face.", challenge: "Compute expected count and deviation." }),
  S({ title: "Skipping-Rope Counter", band: "Std 6–8", kind: "analogDisplay", part: "hall_sensor", partLabel: "Rope Magnet Sensor", value: 760, unit: "rpm", lo: 0, hi: 160, threshold: 90, readName: "Rope", onMsg: "FAST skipping!", offMsg: "steady pace", ledColor: "green",
    goal: "Rope turns become RPM on the OLED (calories are an estimate only).", challenge: "Count total turns in a 1-minute round." }),
  S({ title: "Tilt-and-Balance Level", band: "Std 6–8", kind: "analogServo", part: "imu", partLabel: "Tilt Sensor", value: 700, unit: "% tilt", lo: 0, hi: 100, threshold: 60, readName: "Tilt", onMsg: "off balance", offMsg: "balanced", ledColor: "green",
    goal: "Servo pointer mirrors tilt so you can level a shelf.", challenge: "Centre the pointer exactly at 50% tilt." }),
  S({ title: "Morse Trainer: Send–Check–Score", band: "Std 3–5", kind: "button", mode: "morse", ledColor: "green",
    goal: "Practise dot/dash timing with instant feedback.", challenge: "Spell HELLO without a mistake." }),
  S({ title: "Greenhouse Climate Logger", band: "Std 9–10", kind: "custom", custom: customLogger, part: "dht11", partLabel: "DHT11", signal: "DATA", value: 640, unit: "°C", lo: 0, hi: 50, readName: "Greenhouse",
    partsList: ["Controller Board", "Breadboard", "DHT11", "RTC DS3231", "OLED", "Green LED", "220Ω Resistor"],
    wiringList: ["DHT11 VCC/GND rails, DATA → D4 (one-wire digital).", "RTC + OLED share I2C SDA → A4, SCL → A5. Log LED D9 through 220Ω."],
    goal: "Logging-only greenhouse climate record (no pump/fan).", challenge: "Flag frost risk below 5°C." }),
  S({ title: "Line-Follower Tuning Lab: Kp/Ki/Kd Playground", band: "Std 9–10", kind: "motor", mode: "line", value: 240, value2: 820,
    goal: "Tune left/right PWM until the robot tracks straight.", challenge: "Record best gains for sharp vs gentle curves." }),
  S({ title: "PID Temperature Controller (Simulated Heater)", band: "Std 11–12", kind: "custom", custom: customPidTemp,
    partsList: ["Controller Board", "Breadboard", "TMP36 Temperature", "Potentiometer", "Red LED", "220Ω Resistor", "LCD 16x2"],
    wiringList: ["TMP36 OUT → A0. Setpoint knob OUT → A1. VCC/GND rails.", "Heater LED D9 through 220Ω. LCD SDA → A4, SCL → A5."],
    goal: "PID control of a simulated heater with anti-windup.", challenge: "Compare P-only vs full PID overshoot." }),
  S({ title: "Attendance by PIN + Photo-Log Concept", band: "Std 9–10", kind: "custom", custom: customPinLockout,
    partsList: ["Controller Board", "Breadboard", "Keypad", "Servo SG90", "Buzzer", "Red LED", "220Ω Resistor"],
    wiringList: ["Keypad VCC/GND rails, SCL ← D12, SDO → D11 (TTP229 2-wire serial; key slider).", "Gate servo SIG → D9, buzzer + → D8, lockout LED D10 through 220Ω."],
    goal: "PIN attendance with a simulated photo-log timestamp. No real camera, network or student data.", challenge: "Log late arrivals after a cut-off key." }),
  S({ title: "Weather Data Doctor: Find Bad Readings", band: "Std 11–12", kind: "custom", custom: customDataQuality,
    partsList: ["Controller Board", "Breadboard", "BME280", "DHT11", "OLED", "Amber LED", "220Ω Resistor"],
    wiringList: ["BME280 (3.3V only) + OLED share I2C SDA → A4, SCL → A5. DHT11 DATA → D4, VCC/GND rails.", "Mismatch LED D9 through 220Ω."],
    goal: "Cross-check two sensors; flag mismatch, hide nothing.", challenge: "Vote with a third sensor." }),
  S({ title: "Bridge Load Monitor", band: "Std 9–10", kind: "custom", custom: customBridgeLoad,
    partsList: ["Controller Board", "Breadboard", "Load Cell + HX711", "OLED", "Amber LED", "220Ω Resistor", "Buzzer"],
    wiringList: ["Load cell + HX711 VCC/GND rails, DT → D11, SCK → D12.", "OLED SDA → A4, SCL → A5. Overload LED D9 through 220Ω, buzzer D8."],
    goal: "Model bridge load with overload warning before failure.", challenge: "Add a safety margin band at 80% load." }),
  S({ title: "Kalman-Filter Distance Estimator", band: "Std 11–12", kind: "custom", custom: customKalman,
    partsList: ["Controller Board", "Breadboard", "Ultrasonic HC-SR04", "Potentiometer", "OLED", "Amber LED", "220Ω Resistor"],
    wiringList: ["HC-SR04 VCC/GND rails, TRIG → D7, ECHO → D6. Noise knob OUT → A0.", "OLED SDA → A4, SCL → A5. Stale LED D8 through 220Ω."],
    goal: "1D Kalman estimate vs raw ultrasonic, honestly labelled.", challenge: "Tune Q until steps track without jitter." }),
  S({ title: "Solar MPPT Concept Simulator", band: "Std 11–12", kind: "custom", custom: customMppt,
    partsList: ["Controller Board", "Breadboard", "2× Potentiometer", "OLED", "Amber LED", "220Ω Resistor"],
    wiringList: ["Voltage knob OUT → A0, current knob OUT → A1, VCC/GND rails.", "OLED SDA → A4, SCL → A5. Load LED D9 through 220Ω."],
    goal: "Perturb-and-observe maximum power tracking, simulated.", challenge: "Shrink step size near the peak." }),
  S({ title: "Gesture-Controlled Servo Arm", band: "Std 11–12", kind: "custom", custom: customGestureArm,
    partsList: ["Controller Board", "Breadboard", "APDS-9960 Gesture Sensor", "Pushbutton", "2× Servo SG90", "Green LED", "220Ω Resistor"],
    wiringList: ["Gesture sensor + I2C SDA → A4, SCL → A5, INT → D12. Grip button D2 → GND.", "Base servo D9, shoulder D10. Grip LED D11 through 220Ω."],
    goal: "Simulated gestures pose a clamped foam arm.", challenge: "Map four gesture zones to four poses." }),
  S({ title: "Edge-AI Keyword Spotter Concept", band: "Std 11–12", kind: "custom", custom: customKeyword,
    partsList: ["Controller Board", "Breadboard", "Sound Sensor", "Pushbutton", "3× LED", "3× 220Ω Resistors"],
    wiringList: ["Sound sensor VCC/GND rails, OUT → A0. Calibrate button D2 → GND.", "Pattern/unsure LEDs D9/D10/D11 through 220Ω each."],
    goal: "Energy-threshold keyword concept; UNSURE, never forced.", challenge: "Add a second feature (duration) to scoring." }),
];

function expectedOf(s: Spec): string {
  if (s.onMsg && s.offMsg) return `Run → Serial shows ${s.readName ?? "the reading"} live; output switches between "${s.onMsg}" and "${s.offMsg}" as you move the slider/button.`;
  if (s.kind === "button") return "Run → tap the button under the bench; LED/buzzer respond and Serial logs every tap.";
  if (s.kind === "custom") return "Run → Serial/OLED show the computed result live as you move the sliders/buttons; outputs follow the sketch logic.";
  return "Run → Serial shows live values from the wired parts; move the sliders/buttons to change the output.";
}

export const PROJECTS100: Project100[] = withBenchParts(SPECS.map((s) => ({
  expected: expectedOf(s),
  title: s.title,
  band: s.band,
  goal: s.goal,
  parts: partsOf(s),
  wiring: wiringOf(s),
  challenge: s.challenge,
  build: () => buildSpec(s),
})));
