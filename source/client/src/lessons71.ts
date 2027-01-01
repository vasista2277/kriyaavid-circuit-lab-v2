// All 71 Catalogue71 lessons as loadable, pre-wired bench projects.
// Original KRIYAAVID code. Every lesson loads a real wired circuit +
// matching sketch; complex/virtual systems are honestly labelled
// "simulated model" (virtual sensors/modules, no real network/accounts).
// HOLD-redesign lessons (#10/#17/#38/#45/#58/#61) are simulation-only
// safe redesigns. Std 3-12.

import { Builder, LCD_DECLS, LCD_SETUP, OLED_DECLS, OLED_SETUP, compLabel, migrateProjectPins, pinDefs, sensorReadCode, uartReadCode, type Comp, type CompType, type Project } from "./circuit";
import { CATALOGUE71, type CatalogueLesson } from "./catalogue";
import { exactPartName } from "./partCatalog";

export interface Lesson71 {
  meta: CatalogueLesson;
  model: "wired" | "simulated";
  goal: string;
  predict: string;
  reflect: string;
  assessment: Array<{ question: string; answer: string }>;
  build: () => Project;
}

// 2026-12-23 fix-all: Lesson 12 (direct solar drive, real wired
// panel → switch → motor) is wired-ready; Lesson 41 stays simulated
// but is now a real thin-lens optics model, not "not simulated".
const SIMULATED = new Set([3, 10, 17, 31, 38, 41, 45, 46, 49, 51, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 64, 65, 66, 67, 68, 69, 70, 71]);

interface Bench { b: Builder; ard: Comp; bb: Comp }
function bench(board: CompType = "arduino_uno"): Bench {
  const b = new Builder();
  if (board === "arduino_uno") {
    const { arduino, breadboard } = b.base();
    return { b, ard: arduino, bb: breadboard };
  }
  const ard = b.add(board, -2.75, -1.15, { label: "ESP32 Board (virtual)" });
  const bb = b.add("breadboard", -0.65, 1.75, { label: "Breadboard" });
  // ESP32 VIN is a power INPUT, never a supply output for modules or
  // motors (output-truth audit): the + rail comes from a separate 5V
  // pack, grounds common with the board.
  const pack = b.add("battery", -2.75, 1.75, { label: "5V Supply Pack (separate)" });
  b.wire(pack, "+", bb, "+1", "#e63946");
  b.wire(pack, "-", bb, "-1", "#111111");
  b.wire(ard, "GND", bb, "-2", "#111111");
  return { b, ard, bb };
}
let rail = 3;
function nextRail(): number { rail = rail >= 14 ? 3 : rail + 1; return rail; }

function sensor(t: Bench, type: CompType, label: string, x: number, z: number,
  value: number, unit: string, vmin: number, vmax: number, pin = "A0"): Comp {
  const c = t.b.add(type, x, z, { label, value, unit, vmin, vmax });
  if (type === "photodiode_sensor") {
    t.b.wire(t.bb, `+${nextRail()}`, c, "A", "#e63946");
    t.b.wire(c, "B", t.ard, pin, "#ffd60a");
    return c;
  }
  const pins = pinDefs(type);
  const esp = t.ard.type === "esp32";
  // Protocol truth: DHT DATA is digital one-wire (never analog), TTP229
  // keypad is SCL clock + SDO data (never analog/I2C), MPR121/BNO055
  // talk I2C on the board's real SDA/SCL (ESP32 GPIO21/22, never
  // input-only GPIO36/39) with IRQ/INT as digital status only.
  if (type === "temp_humidity" || type === "dht11") {
    t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
    t.b.wire(c, "DATA", t.ard, pin.startsWith("D") ? pin : "D4", "#ffd60a");
    t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
    return c;
  }
  if (type === "keypad") {
    t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
    t.b.wire(t.ard, "D12", c, "SCL", "#9b5de5");
    t.b.wire(c, "SDO", t.ard, "D11", "#ffd60a");
    t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
    return c;
  }
  if (pins.includes("SDA") && pins.includes("SCL")) {
    t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
    t.b.wire(t.ard, esp ? "GPIO21" : "A4", c, "SDA", "#2d7bff");
    t.b.wire(t.ard, esp ? "GPIO22" : "A5", c, "SCL", "#9b5de5");
    if (pins.includes("IRQ")) t.b.wire(c, "IRQ", t.ard, "D12", "#8d99ae");
    if (pins.includes("INT")) t.b.wire(c, "INT", t.ard, esp ? "GPIO27" : "D12", "#8d99ae");
    t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
    return c;
  }
  t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
  // Signal silk differs per part: AO (soil/rain/flame/LDR), OUT, S.
  const sig = pins.includes("AO") ? "AO" : pins.includes("OUT") ? "OUT" : pins.includes("S") ? "S" : "OUT";
  t.b.wire(c, sig, t.ard, pin, "#ffd60a");
  t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
  return c;
}
function module_(t: Bench, type: CompType, label: string, x: number, z: number, value = 700, pin = "D10"): Comp {
  const c = t.b.add(type, x, z, { label, value, unit: "% signal", vmin: 0, vmax: 100 });
  if (type === "gsm_module") {
    // SIM800L truth: virtual/offline only, VCC 3.4-4.4V at up to 2A
    // bursts — never the board 5V rail. Own ~4V supply, common GND.
    const bat = t.b.add("lipo_battery_37v", x, z + 1.05, { label: "GSM 4V Supply (sim)" });
    t.b.wire(bat, "+", c, "VCC", "#e63946");
    t.b.wire(c, "GND", bat, "-", "#111111");
  } else {
    t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
  }
  // UART truth: module TX -> board RX input (D10), board TX output
  // (D11) -> module RX. Never an analog pin, never ESP32 strapping
  // GPIO5/GPIO15 or input-only GPIO34. ESP32 D10/D11 = GPIO17/14.
  const rxPin = pin.startsWith("D") ? pin : "D10";
  const txPin = rxPin === "D12" ? "D13" : "D11";
  t.b.wire(c, "TX", t.ard, rxPin, "#2d7bff");
  if (type === "bluetooth_module" || type === "hc05_bluetooth") {
    // HC-05/HC-06 RX logic is 3.3V: 1k/2k divider from board TX.
    const d1 = t.b.add("resistor", x + 0.85, z + 0.55, { resistance: 1000, label: "RX Divider 1k" });
    const d2 = t.b.add("resistor", x + 1.7, z + 0.55, { resistance: 2000, label: "RX Divider 2k" });
    t.b.wire(t.ard, txPin, d1, "A", "#9b5de5");
    t.b.wire(d1, "B", c, "RX", "#9b5de5");
    t.b.wire(c, "RX", d2, "A", "#8d99ae");
    t.b.wire(d2, "B", t.bb, `-${nextRail()}`, "#111111");
  } else {
    t.b.wire(t.ard, txPin, c, "RX", "#9b5de5");
  }
  if (type === "lora_module") {
    // E32 transparent UART mode: M0=M1=LOW (GND), AUX = ready output.
    t.b.wire(c, "M0", t.bb, `-${nextRail()}`, "#111111");
    t.b.wire(c, "M1", t.bb, `-${nextRail()}`, "#111111");
    t.b.wire(c, "AUX", t.ard, "D12", "#8d99ae");
  }
  t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
  return c;
}
function oled(t: Bench, x = 4.05, z = -0.55, type: CompType = "oled_ssd1306", label = "OLED Display"): Comp {
  const c = t.b.add(type, x, z, { label });
  // OV7670 camera is 3.3V only: feed 3V3 from board 3.3V, never 5V rail.
  if (type === "camera_module") t.b.wire(t.ard, "3.3V", c, "3V3", "#e63946");
  else t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
  t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
  // Real I2C pins per board: Uno A4/A5, ESP32 GPIO21/GPIO22 (never
  // input-only GPIO36/39).
  const esp = t.ard.type === "esp32";
  t.b.wire(t.ard, esp ? "GPIO22" : "A5", c, "SCL", "#9b5de5");
  t.b.wire(t.ard, esp ? "GPIO21" : "A4", c, "SDA", "#2d7bff");
  return c;
}
function led(t: Bench, pin: string, color: string, x: number, z: number, label: string): Comp {
  return t.b.ledCircuit(t.ard, t.bb, pin, x, z, color, nextRail(), label);
}
function buzzer(t: Bench, pin = "D8", x = 4.15, z = 1.35, label = "Buzzer"): Comp {
  const c = t.b.add("buzzer", x, z, { label });
  t.b.wire(t.ard, pin, c, "+", "#2ec46b");
  t.b.wire(c, "-", t.bb, `-${nextRail()}`, "#111111");
  return c;
}
const HEAVY_ACTUATOR = new Set<CompType>(["fan", "water_pump", "dc_motor", "dc_gear_motor", "solenoid", "electromagnet", "vibration_motor", "air_pump", "peristaltic_pump", "peltier_module"]);
function actuator(t: Bench, type: CompType, label: string, pin: string, x: number, z: number): Comp {
  const c = t.b.add(type, x, z, { label });
  if (HEAVY_ACTUATOR.has(type)) {
    // Arena v4 direct-GPIO fix: a board pin (~20mA) never feeds a
    // motor/pump/fan. Pin -> MOSFET driver SIG (logic only); the
    // driver OUT+/OUT- carry the load current from the 5V rail.
    const drv = t.b.add("mosfet_module_irf520", x - 1.5, z, { label: "MOSFET Driver" });
    // Load current comes from a separate battery pack, never the
    // board rail/VIN: pin = logic only, grounds common.
    const bat = t.b.add("battery", x - 1.5, z + 1.15, { label: "Load Battery Pack (separate)" });
    t.b.wire(t.ard, pin, drv, "SIG", "#ffd60a");
    t.b.wire(t.bb, `+${nextRail()}`, drv, "VCC", "#e63946");
    t.b.wire(bat, "+", drv, "VIN+", "#e63946");
    t.b.wire(drv, "GND", t.bb, `-${nextRail()}`, "#111111");
    t.b.wire(drv, "VIN-", bat, "-", "#111111");
    t.b.wire(bat, "-", t.bb, `-${nextRail()}`, "#111111");
    t.b.wire(drv, "OUT+", c, "+", "#f4a261");
    t.b.wire(c, "-", drv, "OUT-", "#111111");
    return c;
  }
  const drive = type === "relay" || type === "seven_segment" ? "SIG" : "+";
  const gnd = type === "relay" || type === "seven_segment" ? "GND" : "-";
  t.b.wire(t.ard, pin, c, drive, "#f4a261");
  t.b.wire(c, gnd, t.bb, `-${nextRail()}`, "#111111");
  if (type === "relay") {
    t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
    // COM is the load supply: caller wires it (rail for LED loads,
    // separate battery for pumps) so supplies never parallel.
  }
  return c;
}
/** LED + 220Ω powered through a relay contact: COM takes +5V (wired in
 *  actuator()), NO feeds the LED — the relay really switches the load,
 *  so NO is never left floating (1000-mistake lab). */
function relayLed(t: Bench, relay: Comp, color: string, x: number, z: number, label: string): Comp {
  t.b.wire(t.bb, `+${nextRail()}`, relay, "COM", "#e63946");
  const ledC = t.b.add("led", x, z, { color, label });
  const res = t.b.add("resistor", x - 1.35, z, { resistance: 220 });
  t.b.wire(relay, "NO", res, "A", "#f4a261");
  t.b.wire(res, "B", ledC, "anode", "#f4a261");
  t.b.wire(ledC, "cathode", t.bb, `-${nextRail()}`, "#111111");
  return ledC;
}
function servo(t: Bench, pin: string, x: number, z: number, label: string): Comp {
  const c = t.b.add("servo", x, z, { label, angle: 0 });
  t.b.wire(t.ard, pin, c, "SIG", "#ffd60a");
  t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
  t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
  return c;
}
function button(t: Bench, pin: string, x: number, z: number, label: string): Comp {
  const c = t.b.add("pushbutton", x, z, { label });
  t.b.wire(t.ard, pin, c, "A", "#2d7bff");
  t.b.wire(c, "B", t.bb, `-${nextRail()}`, "#111111");
  return c;
}
function ultrasonic(t: Bench, x = 3.0, z = -2.0, distance = 15, trig = "D7", echo = "D6"): Comp {
  const c = t.b.add("ultrasonic_hcsr04", x, z, { label: "Ultrasonic Sensor", distance });
  t.b.wire(t.bb, `+${nextRail()}`, c, "VCC", "#e63946");
  t.b.wire(t.ard, trig, c, "TRIG", "#ffd60a");
  if (t.ard.type === "esp32" || t.ard.type === "esp32_s3_board") {
    // HC-SR04 ECHO is 5V; ESP32 pins are 3.3V-only (Arena v4):
    // 1k + 2k divider, ECHO -> 1k -> pin -> 2k -> GND (~3.3V).
    const r1 = t.b.add("resistor", x + 0.35, z + 0.95, { resistance: 1000, label: "ECHO Divider 1k" });
    const r2 = t.b.add("resistor", x + 1.25, z + 0.95, { resistance: 2000, label: "ECHO Divider 2k" });
    t.b.wire(c, "ECHO", r1, "A", "#2ec46b");
    t.b.wire(r1, "B", t.ard, echo, "#2ec46b");
    t.b.wire(t.ard, echo, r2, "A", "#8d99ae");
    t.b.wire(r2, "B", t.bb, `-${nextRail()}`, "#111111");
  } else {
    t.b.wire(c, "ECHO", t.ard, echo, "#2ec46b");
  }
  t.b.wire(c, "GND", t.bb, `-${nextRail()}`, "#111111");
  return c;
}
function driverAndMotors(t: Bench): void {
  // Real H-bridge wiring: board PWM logic -> IN1/IN3 (speed), IN2/IN4
  // held LOW (forward), driver OUT1-OUT4 carry the motor current.
  // Motors never hang straight off board pins.
  const drv = t.b.add("motor_driver", 2.55, 0.55, { label: "Motor Driver" });
  t.b.wire(t.ard, "D9", drv, "IN1", "#ffd60a");
  t.b.wire(drv, "IN2", t.bb, `-${nextRail()}`, "#111111");
  t.b.wire(t.ard, "D10", drv, "IN3", "#2ec46b");
  t.b.wire(drv, "IN4", t.bb, `-${nextRail()}`, "#111111");
  // Motor supply from a separate battery pack (board pin = logic
  // only); driver GND joins board GND so signals have a reference.
  const bat = t.b.add("battery", 2.55, 1.95, { label: "Motor Battery Pack (separate)" });
  t.b.wire(bat, "+", drv, "VCC", "#e63946");
  t.b.wire(drv, "GND", t.bb, `-${nextRail()}`, "#111111");
  t.b.wire(bat, "-", t.bb, `-${nextRail()}`, "#111111");
  const left = t.b.add("dc_motor", 4.15, 0.75, { label: "Left Motor + Wheel" });
  t.b.wire(drv, "OUT1", left, "+", "#f4a261");
  t.b.wire(left, "-", drv, "OUT2", "#111111");
  const right = t.b.add("dc_motor", 4.15, 1.95, { label: "Right Motor + Wheel" });
  t.b.wire(drv, "OUT3", right, "+", "#f4a261");
  t.b.wire(right, "-", drv, "OUT4", "#111111");
}
const ULTRA_READ = `  digitalWrite(7, LOW);
  delayMicroseconds(2);
  digitalWrite(7, HIGH);
  delayMicroseconds(10);
  digitalWrite(7, LOW);
  long duration = pulseIn(6, HIGH, 30000);
  bool known = duration > 0;
  int distance = known ? duration * 0.034 / 2 : -1;`;

function finish(t: Bench, meta: CatalogueLesson, code: string, how: string[]): Project {
  rail = 3;
  // ESP32 ADC truth (browser-318 Lessons 64/68/71): the ESP32 ADC is
  // 12-bit (0-4095) while these sketches map 0-1023 like an Uno, so
  // readings inflated ~4x (Temp 160C, Hum 219%, pump never ran).
  // Declare 10-bit reads in setup, exactly as on real hardware.
  if (t.ard.type === "esp32" && /\banalogRead\s*\(/.test(code) && !code.includes("analogReadResolution")) {
    code = code.replace("void setup() {",
      "void setup() { analogReadResolution(10); // ESP32 ADC is 12-bit; read 10-bit counts (0-1023) like the map() below expects\n");
  }
  const sim = SIMULATED.has(meta.no);
  return t.b.finish(`#${meta.no} ${meta.title}`, code, [
    ...(sim ? ["Simulated model: virtual parts/sliders stand in for hardware that is unsafe, networked or not on the bench. Nothing here connects to a real network, account or device."] : []),
    ...how,
    "Move the sliders / tap the buttons under the bench (tap again to release) while it runs, then edit sketch.ino and Run again.",
  ]);
}

// ---- generic sensor-threshold lesson -------------------------------------
interface SensorSpec {
  type: CompType; label: string; unit: string; min: number; max: number;
  threshold: number; below: boolean; initial: number;
  onMsg: string; offMsg: string; board?: CompType; extraModule?: [CompType, string];
}
function sensorLesson(meta: CatalogueLesson, s: SensorSpec): Project {
  const t = bench(s.board);
  const n = meta.no;
  // Default visible truth: normal state first; slide to trigger.
  // Each lesson keeps its catalogue outputs (no identical template):
  // 8 LED+buzzer+silence button, 9 lamp latch, 10 LED+buzzer,
  // 11 speaker bark, 16 OLED+LED+buzzer, 17 LED+buzzer beam,
  // 25 OLED+LED+buzzer, 30 DHT temp+hum OLED, 34 PIR LED+buzzer,
  // 39 OLED+LED turbidity.
  const hasOled = [16, 25, 30, 39].includes(n);
  const hasBuzzer = [8, 10, 16, 17, 25, 30, 34].includes(n);
  const part = sensor(t, s.type, s.label, 2.95, -2.0, s.initial, s.unit, s.min, s.max,
    n === 34 || n === 11 ? "D2" : "A0");
  if (n === 30) part.props.value2 = 562;
  if (n === 8) button(t, "D2", 2.95, -0.55, "Silence Button");
  if (s.extraModule) module_(t, s.extraModule[0], s.extraModule[1], 2.95, -0.55);
  if (hasOled) oled(t, 4.05, -0.55);
  led(t, "D9", n === 9 ? "white" : "red", 4.15, 0.75, n === 9 ? "Lamp LED" : "Alert LED");
  if (hasBuzzer) buzzer(t, "D8", 4.15, 1.95);
  if (n === 11) {
    const spk = t.b.add("speaker", 4.15, 1.95, { label: "Speaker Module" });
    t.b.wire(t.ard, "D8", spk, "+", "#2ec46b");
    t.b.wire(spk, "-", t.bb, `-${nextRail()}`, "#111111");
  }
  const read = sensorReadCode(s.type, "A0", s.min, s.max);
  const cmp = s.below ? "<" : ">";
  const trigger = n === 34 ? "value > 50" : n === 11 ? "value > 50" : `value ${cmp} ${s.threshold}`;
  const readExpr = n === 34 || n === 11
    ? "(digitalRead(2) == " + (n === 11 ? "LOW" : "HIGH") + " ? 90 : 10)"
    : read.expr;
  const decls = `${read.decls ? read.decls + "\n" : ""}${hasOled ? OLED_DECLS + "\n" : ""}`;
  const setupExtra = `${read.setup ? read.setup + "\n  " : ""}${hasOled ? OLED_SETUP + "\n  " : ""}`;
  const oledShort = ({ 16: "Soil", 25: "Rain", 30: "Temp", 39: "Clear" } as Record<number, string>)[n] ?? "Sensor";
  const slideHint = s.below
    ? `slide the ${s.label} down below ${s.threshold} ${s.unit}`
    : `slide the ${s.label} up above ${s.threshold} ${s.unit}`;
  const code = `// #${meta.no} ${meta.title} — KRIYAAVID Circuit Lab (Std 3-12)
${decls}int lastValue = -9999;
bool wasActive = false;
${n === 9 ? "bool lampOn = false;\n" : ""}${n === 8 ? "bool silenced = false;\nbool wasSilence = false;\n" : ""}void setup() {
  pinMode(9, OUTPUT);
  ${hasBuzzer || n === 11 ? "pinMode(8, OUTPUT);" : ""}
  ${n === 34 || n === 11 || n === 8 ? "pinMode(2, " + (n === 8 ? "INPUT_PULLUP" : "INPUT") + ");" : ""}
  ${setupExtra}Serial.begin(9600);
  Serial.println("${meta.title} - normal now, ${slideHint}");
}
void loop() {
  int value = ${readExpr};
  bool known = value > -900;
  bool active = known && (${trigger});
  ${n === 30 ? `float humF = dht.readHumidity();
  int hum = isnan(humF) ? -1 : (int)humF;` : ""}
  ${n === 9 ? `if (active && !wasActive) { lampOn = !lampOn; Serial.println(lampOn ? "CLAP! Lamp ON" : "CLAP! Lamp OFF"); }
  digitalWrite(9, lampOn ? HIGH : LOW);` : n === 11 ? `digitalWrite(9, active ? HIGH : LOW);
  if (active && !wasActive) {
    Serial.println("WOOF WOOF! Visitor at the door");
    tone(8, 392); delay(180); noTone(8); delay(120);
    tone(8, 330); delay(220); noTone(8);
  }` : n === 8 ? `bool silence = digitalRead(2) == LOW;
  if (silence && !wasSilence && active) { silenced = true; Serial.println("Alarm silenced by button - LED stays on"); }
  if (!active) silenced = false;
  wasSilence = silence;
  digitalWrite(9, active ? HIGH : LOW);
  if (active && !silenced) { tone(8, 880); } else { noTone(8); }` : `digitalWrite(9, active ? HIGH : LOW);
  ${hasBuzzer ? "if (active) { tone(8, 880); } else { noTone(8); }" : ""}`}
  ${hasOled ? `display.clearDisplay(); display.setCursor(0, 0);
  if (!known) { display.println("${oledShort}: UNKNOWN"); }
  else {
    display.print("${oledShort}: "); display.print(value); display.println(" ${s.unit}");
    ${n === 30 ? `display.print("Hum: "); display.print(hum); display.println(" %");` : ""}
    display.println(active ? "${s.onMsg}" : "${s.offMsg}");
  }
  display.display();` : ""}
  if (value != lastValue || active != wasActive) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - check wiring/power");
    else {
      Serial.print("${s.label}: "); Serial.print(value); Serial.print(" ${s.unit}");
      ${n === 30 ? `Serial.print("  Humidity "); Serial.print(hum); Serial.print("%");` : ""}
      Serial.println(active ? " - ${s.onMsg}" : " - ${s.offMsg}");
    }
  }
  wasActive = active;
  delay(350);
}
`;
  return finish(t, meta, code, [
    `Normal at Run. ${slideHint[0]?.toUpperCase()}${slideHint.slice(1)} to trigger; slide back to clear.`,
    n === 17 ? "Safe beam model: an LDR receiver stands in for the beam — no laser diode is used or needed. Beam blocked = alarm." :
    n === 10 ? "MQ-2 gas/smoke model (simulated): slide smoke up for the alarm. Never test with real smoke." :
    n === 30 ? "One DHT22 on DATA D4 reports temperature + humidity (two sliders, one part)." :
    `${s.label} reading drives the wired output exactly as the sketch says; Serial shows the same value.`,
  ]);
}

// ---- custom builders ------------------------------------------------------
function custom(meta: CatalogueLesson): Project | null {
  const n = meta.no;
  let t: Bench;
  switch (n) {
    case 1: {
      t = bench();
      // Real breadboard teaching: jumper D9 -> row 5, resistor bridges
      // row 5 -> row 8 (same-side banks a-e are joined inside), LED
      // anode in row 8, cathode in row 11 right bank + jumper to - rail.
      // Centre gap: row 8 left (a-e) does NOT connect to right (f-j).
      const res = t.b.add("resistor", 3.0, -1.2, { resistance: 220, label: "220Ω Resistor" });
      const ledC = t.b.add("led", 4.15, -0.2, { color: "red", label: "Red LED" });
      t.b.wire(t.ard, "D9", t.bb, "5a", "#ffd60a");
      t.b.wire(res, "A", t.bb, "5e", "#f4a261");
      t.b.wire(res, "B", t.bb, "8e", "#f4a261");
      t.b.wire(ledC, "anode", t.bb, "8c", "#e63946");
      t.b.wire(ledC, "cathode", t.bb, "11f", "#111111");
      t.b.wire(t.bb, "11j", t.bb, "-12", "#111111");
      const code = `// #1 Introduction to Breadboards — KRIYAAVID (Std 3-12)
// Jumper: D9 -> row 5. Resistor: row 5 -> row 8. LED anode row 8,
// cathode row 11, jumper row 11 -> - rail (GND). Holes a-e in one
// row are joined inside; the centre gap separates a-e from f-j.
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Breadboard rows: 5 -> resistor -> 8 -> LED -> 11 -> GND rail"); }
void loop() {
  digitalWrite(9, HIGH); Serial.println("LED ON - current flows D9, row5, resistor, row8, LED, row11, GND"); delay(700);
  digitalWrite(9, LOW); Serial.println("LED OFF - D9 LOW (0V), circuit still wired, no current flows"); delay(700);
}
`;
      return finish(t, meta, code, ["Breadboard rows do the joining: row 5 (a-e) connects D9 to the resistor, row 8 connects resistor to LED anode, row 11 + jumper returns cathode to the − rail. The centre gap keeps left (a-e) and right (f-j) banks apart."]);
    }
    case 2: case 6: {
      t = bench();
      if (n === 2) { led(t, "D9", "red", 4.15, -1.6, "Left Eye LED"); led(t, "D10", "amber", 4.15, -0.2, "Right Eye LED"); }
      else { led(t, "D9", "red", 4.15, -0.95, "Red LED"); button(t, "D2", 4.15, 0.95, "Code Button"); }
      const code = n === 2
        ? `// #2 Two-Colour Glowing Eyes — KRIYAAVID (Std 3-12)
void setup() { pinMode(9, OUTPUT); pinMode(10, OUTPUT); Serial.begin(9600); Serial.println("Eyes glowing - left, right, both"); }
void loop() {
  digitalWrite(9, HIGH); digitalWrite(10, LOW); Serial.println("Left eye ON"); delay(450);
  digitalWrite(9, LOW); digitalWrite(10, HIGH); Serial.println("Right eye ON"); delay(450);
  digitalWrite(9, HIGH); digitalWrite(10, HIGH); Serial.println("Both eyes ON"); delay(700);
  digitalWrite(9, LOW); digitalWrite(10, LOW); delay(350);
}
`
        : `// #6 Secret Blinking-Code Light — press once for SOS
void setup() { pinMode(9, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Press button once: SOS code"); }
void blink(int ms) { digitalWrite(9, HIGH); delay(ms); digitalWrite(9, LOW); delay(220); }
void loop() {
  if (digitalRead(2) == LOW) {
    Serial.println("Sending S O S");
    blink(200); blink(200); blink(200); delay(440); // letter gap = 3 units total
    blink(600); blink(600); blink(600); delay(440);
    blink(200); blink(200); blink(200); delay(1100); // word gap
    Serial.println("SOS done - release and press again");
    while (digitalRead(2) == LOW) { delay(60); }
  }
  delay(80);
}
`;
      return finish(t, meta, code, [n === 2 ? "Two separate LEDs (catalogue RGB LED is the alternative part): each eye has its own pin + 220Ω resistor." : "One press sends SOS once; release before pressing again."]);
    }
    case 3: {
      t = bench();
      button(t, "D2", 2.95, -2.0, "Crane Button");
      actuator(t, "electromagnet", "Copper Coil + Iron Core (model)", "D8", 4.15, -0.9);
      servo(t, "D9", 4.15, 0.75, "Crane Swing Servo");
      led(t, "D10", "green", 4.15, 1.95, "Paperclips Lifted LED");
      const code = `// #3 Electromagnetic Crane — simulated model (coil+core, paperclips = LED)
#include <Servo.h>
Servo crane;
bool wasPressed = false;
void setup() { crane.attach(9); crane.write(80); pinMode(8, OUTPUT); pinMode(10, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Magnet OFF - hold Crane Button to lift"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    digitalWrite(8, HIGH); digitalWrite(10, HIGH);
    Serial.println("Electromagnet ON - paperclips lifted (simulated), crane swings");
    crane.write(120); delay(700); crane.write(40);
  }
  if (!pressed && wasPressed) {
    digitalWrite(8, LOW); digitalWrite(10, LOW); crane.write(80);
    Serial.println("Magnet OFF - load dropped");
  }
  wasPressed = pressed;
  delay(80);
}
`;
      return finish(t, meta, code, ["Hold the crane button: coil energises from its separate load battery through a MOSFET driver, servo swings, LED shows paperclips lifted. Release to drop. Real coil/core/paperclips are labelled model parts."]);
    }
    case 4: case 5: case 7: case 20: {
      t = bench();
      if (n === 20) sensor(t, "touch_sensor", "Touch Pad MPR121", 2.95, -2.0, 30, "% touch", 0, 100);
      else button(t, "D2", 2.95, -2.0, n === 5 ? "Doorbell Button" : n === 7 ? "Fan Button" : "Torch Switch Button");
      if (n === 5) buzzer(t, "D8", 4.15, -0.9, "Doorbell Buzzer");
      if (n === 7) actuator(t, "fan", "Mini Fan", "D9", 4.15, -0.7);
      led(t, n === 7 ? "D10" : "D9", n === 4 ? "white" : "green", 4.15, n === 5 || n === 7 ? 0.85 : -0.7, n === 4 ? "Torch LED" : "Indicator LED");
      const code = n === 5
        ? `// #5 Buzzer / Doorbell Circuit — one press, one ding-dong
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Press the doorbell once"); }
void loop() {
  if (digitalRead(2) == LOW) {
    digitalWrite(9, HIGH); tone(8, 659); Serial.println("Ding!"); delay(350);
    tone(8, 523); Serial.println("Dong!"); delay(450); noTone(8); digitalWrite(9, LOW);
    Serial.println("Doorbell ready - release and press again");
    while (digitalRead(2) == LOW) { delay(60); }
  }
  delay(80);
}
`
        : n === 7
        ? `// #7 Spinning Mini Fan — each press steps the speed once
int speed = 0;
bool wasPressed = false;
void setup() { pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Fan OFF - press Fan Button for speed 85"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    speed = speed + 85; if (speed > 255) speed = 0;
    analogWrite(9, speed); analogWrite(10, speed);
    Serial.print("Fan PWM speed: "); Serial.println(speed);
  }
  wasPressed = pressed;
  delay(80);
}
`
        : n === 20
        ? `// #20 Touch-Sensor LED — MPR121 I2C touch pads (slider = pads touched)
#include <Wire.h>
#include "Adafruit_MPR121.h"
Adafruit_MPR121 touch;
int lastPads = -1;
void setup() { pinMode(9, OUTPUT); Wire.begin(); touch.begin(0x5A); Serial.begin(9600); Serial.println("No touch, LED off - slide Touch Pad up"); }
void loop() {
  int pads = 0;
  int bits = touch.touched();
  for (int i = 0; i < 12; i++) { if (bits & (1 << i)) pads++; }
  analogWrite(9, map(pads, 0, 12, 0, 255));
  if (pads != lastPads) { lastPads = pads; Serial.print("Touch pads: "); Serial.print(pads); Serial.println("/12"); }
  delay(250);
}
`
        : `// #4 Simple Torch Circuit — hold the button, torch lights
bool wasPressed = false;
void setup() { pinMode(9, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Torch OFF - hold the Torch Switch Button"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  digitalWrite(9, pressed ? HIGH : LOW);
  if (pressed != wasPressed) { wasPressed = pressed; Serial.println(pressed ? "Torch ON" : "Torch OFF - hold the button"); }
  delay(80);
}
`;
      return finish(t, meta, code, ["Input on D2 (INPUT_PULLUP) or A0 drives the output pin — tap/slide the bench control while running."]);
    }
    case 12: case 31: {
      t = bench();
      const src = t.b.add("solar_panel", 2.7, -2.0, { label: n === 12 ? "Solar Panel" : "Wind Turbine (sim)", value: 750, unit: n === 12 ? "% sun" : "% wind", vmin: 0, vmax: 100 });
      const sw = t.b.add("switch", 2.7, -0.6, { label: "Power Switch" });
      const motor = t.b.add("dc_motor", 4.15, -0.9, { label: n === 12 ? "Car Motor + Wheels" : "Vehicle Motor + Wheels" });
      t.b.wire(src, "+", sw, "A", "#e63946");
      t.b.wire(sw, "B", motor, "+", "#f4a261");
      t.b.wire(motor, "-", src, "-", "#111111");
      t.b.wire(src, "-", t.bb, `-${nextRail()}`, "#111111");
      const divTop = t.b.add("resistor", 2.7, 0.55, { resistance: 10000, label: "Divider 10k" });
      const divBot = t.b.add("resistor", 2.7, 1.35, { resistance: 10000, label: "Divider 10k" });
      t.b.wire(src, "+", divTop, "A", "#e63946");
      t.b.wire(divTop, "B", t.ard, "A0", "#ffd60a");
      t.b.wire(divTop, "B", divBot, "A", "#ffd60a");
      t.b.wire(divBot, "B", t.bb, `-${nextRail()}`, "#111111");
      led(t, "D9", "green", 4.15, 0.85, "Power LED");
      oled(t, 4.05, 2.0);
      const code = `// #${n} ${meta.title} — ${n === 12 ? "wired direct solar drive" : "simulated model"}
// Source + -> switch -> motor, source - common GND, divider -> A0.
${OLED_DECLS}
int lastPct = -1;
${n === 31 ? "float bufferSoc = 40; // battery buffer fills in wind, drains in calm\n" : ""}void setup() { pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Flip Power Switch ON, then slide ${n === 12 ? "sunlight" : "wind"}"); }
void loop() {
  int pct = map(constrain(analogRead(A0) * 2, 0, 1023), 0, 1023, 0, 100);
  analogWrite(9, map(pct, 0, 100, 0, 255));
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Energy: "); display.print(pct); display.println("%");
  ${n === 31 ? `bufferSoc = bufferSoc + (pct - 35) * 0.02; if (bufferSoc > 100) bufferSoc = 100; if (bufferSoc < 0) bufferSoc = 0;
  display.print("Buffer: "); display.print((int)bufferSoc); display.println("%");` : `display.println("Switch ON = runs");`}
  display.display();
  if (pct != lastPct) { lastPct = pct; Serial.print("Available energy: "); Serial.print(pct); Serial.println("% - motor runs only if Power Switch is ON"); }
  delay(450);
}
`;
      return finish(t, meta, code, [n === 12
        ? "Direct solar drive: solar panel → switch → motor is a real wired path. Tap the Power Switch ON, slide sunlight to change motor speed. Switch OFF or sunlight 0% = motor stopped — correct, not broken. A0 reports available energy."
        : "Wind vehicle with battery buffer: wind above ~35% charges the buffer (SOC rises on the OLED), calm weather drains it while the motor keeps running from the buffer. Tap the Power Switch ON and slide the wind slider."]);
    }
    case 13: case 18: case 21: case 28: case 43: {
      t = bench();
      if (n === 18) ultrasonic(t, 3.0, -2.0, 90);
      else sensor(t, "ir_sensor", "IR Hand Sensor", 2.95, -2.0, 120, "% near", 0, 100, "D2");
      if (n === 43) {
        sensor(t, "soil_moisture", "Moisture Probe", 2.95, -0.55, 300, "% wet", 0, 100, "A1");
        sensor(t, "hall_sensor", "Metal Sensor (hall model)", 2.95, 0.75, 120, "% metal", 0, 100, "D3");
      }
      servo(t, "D9", 4.15, -0.9, n === 18 ? "Dustbin Lid Servo" : n === 43 ? "Sorter Servo" : "Dispenser Servo");
      if (n === 13 || n === 21) actuator(t, "water_pump", "Water Pump + Reservoir", "D8", 4.15, 0.85);
      led(t, "D10", "green", 4.15, 1.95, "Ready LED");
      if (n === 43) oled(t, 4.05, 0.85);
      const sense = n === 18
        ? `${ULTRA_READ}\n  bool near = known && distance < 25;`
        : `  bool near = digitalRead(2) == LOW;`;
      const code = `// #${n} ${meta.title} — KRIYAAVID (Std 3-12)
#include <Servo.h>
Servo arm;
${n === 43 ? OLED_DECLS + "\n" : ""}bool wasNear = false;
${n === 21 ? "int tankMl = 300; // one 30 ml dose per hand, tank empties\n" : ""}${n === 28 ? "int sanitizerMl = 200; long cooldownUntil = 0; // one dose, then 5 s lockout\n" : ""}
void setup() { arm.attach(9); arm.write(0); ${n === 18 ? "pinMode(7, OUTPUT); pinMode(6, INPUT); " : "pinMode(2, INPUT); "}${n === 43 ? "pinMode(3, INPUT); " + OLED_SETUP + "\n  " : ""}${n === 13 || n === 21 ? "pinMode(8, OUTPUT); " : ""}pinMode(10, OUTPUT); Serial.begin(9600); Serial.println("${meta.title} ready - ${n === 18 ? "slide distance below 25 cm" : "slide IR Hand Sensor up"}"); }
void loop() {
${sense}
  ${n === 13 ? `// TAP: pump follows the hand exactly - hand present = water ON,
  // hand removed = water OFF immediately. No dose, no latch.
  digitalWrite(8, near ? HIGH : LOW);
  arm.write(near ? 95 : 0); digitalWrite(10, near ? HIGH : LOW);
  if (near != wasNear) Serial.println(near ? "Hand under tap - water ON" : "Hand removed - water OFF");
  wasNear = near;
  delay(200);
  return;` : ""}
  ${n === 18 ? `// DUSTBIN: lid stays OPEN while the hand is present, closes
  // 1 s after the hand leaves. Holding never re-triggers.
  if (near) { arm.write(95); digitalWrite(10, HIGH); if (!wasNear) Serial.println("Hand near - lid OPEN (stays open while hand is here)"); }
  else if (wasNear) { delay(1000); arm.write(0); digitalWrite(10, LOW); Serial.println("Hand gone - lid closed"); }
  wasNear = near;
  delay(200);
  return;` : ""}
  if (near && !wasNear) {
    ${n === 21 ? `if (tankMl <= 0) { Serial.println("Tank EMPTY - refill needed, pump stays OFF"); wasNear = near; delay(200); return; }
    tankMl = tankMl - 30;
    Serial.print("One measured 30 ml dose - tank left "); Serial.print(tankMl); Serial.println(" ml");` : n === 28 ? `if (millis() < cooldownUntil) { Serial.println("Cooldown - wait for the next sanitizer dose"); wasNear = near; delay(200); return; }
    if (sanitizerMl <= 0) { Serial.println("Sanitizer EMPTY - refill needed"); wasNear = near; delay(200); return; }
    sanitizerMl = sanitizerMl - 10; cooldownUntil = millis() + 5000;
    Serial.print("One 10 ml sanitizer dose - bottle left "); Serial.print(sanitizerMl); Serial.println(" ml, 5 s cooldown");` : `Serial.println("Detected - opening / dispensing");`}
    arm.write(95); digitalWrite(10, HIGH);
    ${n === 21 ? "digitalWrite(8, HIGH); delay(1200); digitalWrite(8, LOW);" : n === 28 ? "delay(900);" : "delay(1200);"}
    ${n === 43 ? `int wet = map(1023 - analogRead(A1), 0, 1023, 0, 100);
    bool metal = digitalRead(3) == LOW;
    display.clearDisplay(); display.setCursor(0, 0);
    if (metal) { arm.write(150); display.println("METAL bin"); Serial.println("Metal waste -> metal bin"); }
    else if (wet > 50) { arm.write(110); display.println("WET bin"); Serial.println("Wet waste -> wet bin"); }
    else { arm.write(30); display.println("DRY bin"); Serial.println("Dry waste -> dry bin"); }
    display.display(); delay(800);` : ""}
    arm.write(0); digitalWrite(10, LOW);
    Serial.println("Done - closed again. Slide sensor back to reset");
  }
  wasNear = near;
  delay(200);
}
`;
      return finish(t, meta, code, [n === 13 ? "Tap logic: hand present = pump ON, hand removed = pump OFF immediately. Slide the IR Hand Sensor up and back down to feel it."
        : n === 18 ? "Dustbin logic: lid opens under 25 cm and STAYS open while your hand is there; slide distance back above 25 cm and it closes after 1 s."
        : n === 21 ? "Dispenser logic: one measured 30 ml dose per hand from a 300 ml tank; Serial counts the tank down and locks out at EMPTY."
        : n === 28 ? "Sanitizer logic: one 10 ml dose, then a 5 s cooldown lockout; bottle counts down to EMPTY. Slide hand away and back after cooldown."
        : "Clear at Run. Slide the sensor to trigger one sort cycle, then slide back before the next."]);
    }
    case 15: {
      t = bench();
      sensor(t, "ldr", "Light Sensor", 2.7, -2.15, 700, "% light", 0, 100);
      ultrasonic(t, 2.7, -0.75, 90);
      button(t, "D2", 2.7, 0.55, "Test Button");
      led(t, "D9", "amber", 4.15, -1.5, "Sensor LED");
      buzzer(t, "D8", 4.15, 0.1);
      oled(t, 4.05, 1.55);
      const code = `// #15 Introduction to Sensors — light + distance + button
${OLED_DECLS}
int lastLight = -1;
bool wasButton = false;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); pinMode(2, INPUT_PULLUP); pinMode(7, OUTPUT); pinMode(6, INPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Day + far now - slide light down, distance near, press Test Button"); }
void loop() {
  int light = map(analogRead(A0), 0, 1023, 0, 100);
${ULTRA_READ}
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Light: "); display.print(light); display.println("%");
  if (known) { display.print("Dist: "); display.print(distance); display.println(" cm"); } else { display.println("Dist: UNKNOWN"); }
  display.display();
  if (light != lastLight) { lastLight = light; Serial.print("Light "); Serial.print(light); Serial.print("%  Distance "); if (known) { Serial.print(distance); Serial.println(" cm"); } else { Serial.println("UNKNOWN"); } }
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasButton) { tone(8, 990); Serial.println("Button pressed!"); delay(250); noTone(8); }
  wasButton = pressed;
  digitalWrite(9, light < 40 ? HIGH : LOW);
  delay(350);
}
`;
      return finish(t, meta, code, ["Three different sensors report to OLED + Serial; dark light switches the LED, the button beeps."]);
    }
    case 19: case 42: {
      t = bench();
      sensor(t, "keypad", "Keypad (key slider)", 2.95, -2.0, 0, "key", 0, 9, "D11");
      if (n === 19) button(t, "D2", 2.95, -0.55, "Enter Button");
      servo(t, "D9", 4.15, -0.9, "Lock Servo");
      buzzer(t, "D8", 4.15, 0.85);
      oled(t, 4.05, 2.0);
      const code = n === 19
        ? `// #19 Smart Door Lock — key 5 + Enter (teaching model)
#include <Servo.h>
Servo lock;
TTP229 keypad(12, 11);
${OLED_DECLS}
int lastKey = 0;
bool wasEnter = false;
void setup() { lock.attach(9); lock.write(0); pinMode(8, OUTPUT); pinMode(2, INPUT_PULLUP); pinMode(12, OUTPUT); pinMode(11, INPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("LOCKED"); display.display(); Serial.println("LOCKED - slide key to 5, press Enter"); }
void loop() {
  int key = keypad.getKey() - '0';
  if (key != lastKey) {
    lastKey = key;
    display.clearDisplay(); display.setCursor(0, 0); display.print("Key: "); display.println(key); display.display();
  }
  bool enter = digitalRead(2) == LOW;
  if (enter && !wasEnter) {
    if (key == 5) {
      Serial.println("Correct key - UNLOCKED");
      display.clearDisplay(); display.setCursor(0, 0); display.println("UNLOCKED"); display.display();
      lock.write(95); tone(8, 1320); delay(300); noTone(8); delay(1500); lock.write(0);
      Serial.println("Locked again");
    } else {
      Serial.println("Wrong key - stays locked");
      display.clearDisplay(); display.setCursor(0, 0); display.println("WRONG KEY"); display.display();
      tone(8, 220); delay(400); noTone(8);
    }
  }
  wasEnter = enter;
  delay(150);
}
`
        : `// #42 Digital Password Lock — PIN 7 then 3, lockout after 3 wrong
#include <Servo.h>
Servo lock;
TTP229 keypad(12, 11);
${OLED_DECLS}
int step = 0;
int wrong = 0;
int lastKey = 0;
long lockoutUntil = 0;
void setup() { lock.attach(9); lock.write(0); pinMode(8, OUTPUT); pinMode(12, OUTPUT); pinMode(11, INPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("LOCKED"); display.display(); Serial.println("LOCKED - PIN is 7 then 3: slide key to 7, then 3"); }
void loop() {
  int key = keypad.getKey() - '0';
  if (millis() < lockoutUntil) { delay(300); return; }
  if (key != lastKey && key != 0) {
    if ((step == 0 && key == 7) || (step == 1 && key == 3)) {
      step++;
      tone(8, 880); delay(100); noTone(8);
      if (step >= 2) {
        wrong = 0; lock.write(95);
        display.clearDisplay(); display.setCursor(0, 0); display.println("UNLOCKED"); display.display();
        Serial.println("PIN 7-3 correct - UNLOCKED");
        delay(1500); lock.write(0); step = 0;
        Serial.println("Locked again");
      } else Serial.println("First PIN key correct - now slide to 3");
    } else {
      step = 0; wrong++; lock.write(0);
      tone(8, 220); delay(250); noTone(8);
      Serial.print("Wrong PIN key - failed attempt "); Serial.println(wrong);
      if (wrong >= 3) { lockoutUntil = millis() + 8000; wrong = 0; Serial.println("3 wrong attempts - LOCKOUT 8 seconds"); }
    }
  }
  lastKey = key;
  delay(150);
}
`;
      return finish(t, meta, code, [n === 19 ? "Locked at Run. Slide keypad to 5, press Enter once to unlock; wrong key buzzes and stays locked. TTP229 SCL D12 + SDO D11 serial model." : "Locked at Run. PIN sequence 7 then 3 unlocks; wrong sequences count toward an 8s lockout."]);
    }
    case 22: case 26: case 40: {
      t = bench();
      ultrasonic(t, 2.95, -2.0, n === 22 ? 60 : 90);
      oled(t, 4.05, -0.7);
      if (n !== 40) { led(t, "D9", "red", 4.15, 0.85, "Alert LED"); buzzer(t, "D8", 4.15, 2.0); }
      const code = n === 22
        ? `// #22 Ultrasonic Height Measurement — sensor mounted 200 cm high
${OLED_DECLS}
int lastHeight = -9999;
void setup() { pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Mount height 200 cm - slide distance to head"); }
void loop() {
${ULTRA_READ}
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) {
    digitalWrite(9, HIGH); noTone(8);
    display.println("Height UNKNOWN");
    if (lastHeight != -1) { lastHeight = -1; Serial.println("Height UNKNOWN - no echo, never guess"); }
  } else {
    int height = 200 - distance;
    digitalWrite(9, HIGH); // measured OK indicator
    if (height >= 170) { tone(8, 988); } else { noTone(8); } // tall-object alert
    display.print("Height: "); display.print(height); display.println(" cm");
    display.print("Head dist: "); display.print(distance); display.println(" cm");
    if (height != lastHeight) { lastHeight = height; Serial.print("Mount 200 - head distance "); Serial.print(distance); Serial.print(" = height "); Serial.print(height); Serial.println(" cm"); }
  }
  display.display();
  delay(400);
}
`
        : n === 26
        ? `// #26 Obstacle Detection — clear now, slide near for alert
${OLED_DECLS}
int lastDistance = -9999;
void setup() { pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("All clear - slide distance below 25 cm"); }
void loop() {
${ULTRA_READ}
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) {
    digitalWrite(9, HIGH); noTone(8);
    display.println("Distance UNKNOWN");
    if (lastDistance != -1) { lastDistance = -1; Serial.println("Distance UNKNOWN - alert LED, never assume clear"); }
  } else {
    bool near = distance < 25;
    digitalWrite(9, near ? HIGH : LOW);
    if (near) { tone(8, 880); } else { noTone(8); }
    display.print("Distance: "); display.print(distance); display.println(" cm");
    display.println(near ? "TOO CLOSE!" : "All clear");
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance: "); Serial.print(distance); Serial.println(near ? " cm TOO CLOSE" : " cm all clear"); }
  }
  display.display();
  delay(350);
}
`
        : `// #40 Digital Distance Measurement — OLED ruler, no alarm
${OLED_DECLS}
int lastDistance = -9999;
void setup() { pinMode(7, OUTPUT); pinMode(6, INPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Slide distance - OLED shows centimetres and metres"); }
void loop() {
${ULTRA_READ}
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) {
    display.println("Distance UNKNOWN");
    if (lastDistance != -1) { lastDistance = -1; Serial.println("Distance UNKNOWN - no echo"); }
  } else {
    float metres = distance / 100.0;
    display.print(distance); display.println(" cm");
    display.print(metres); display.println(" m");
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance: "); Serial.print(distance); Serial.print(" cm = "); Serial.print(metres); Serial.println(" m"); }
  }
  display.display();
  delay(400);
}
`;
      return finish(t, meta, code, [n === 22 ? "Height = 200 cm mount − distance to head. Slide distance: smaller distance = taller person." : "HC-SR04 TRIG D7, ECHO D6. UNKNOWN never means clear."]);
    }
    case 23: case 53: {
      t = bench();
      sensor(t, "ldr", "Light Sensor", 2.7, -2.15, 700, "% light", 0, 100);
      sensor(t, "pir_sensor", "Motion Sensor", 2.7, -0.75, 120, "% motion", 0, 100, "D2");
      led(t, "D9", "white", 4.15, -1.7, "Step Light 1");
      if (n === 53) {
        const roomRelay = actuator(t, "relay", "Room Light Relay", "D8", 4.15, 0.85);
        relayLed(t, roomRelay, "white", 4.15, -0.45, "Step Light 2 (relay-switched)");
      } else {
        led(t, "D10", "white", 4.15, -0.45, "Step Light 2");
        led(t, "D11", "white", 4.15, 0.8, "Step Light 3");
      }
      const code = `// #${n} ${meta.title} — lights only when dark AND someone is there
bool wasOn = false;
void setup() { pinMode(9, OUTPUT); pinMode(2, INPUT); ${n === 23 ? "pinMode(10, OUTPUT); pinMode(11, OUTPUT);" : "pinMode(8, OUTPUT);"} Serial.begin(9600); Serial.println("Day + empty, lights OFF - slide light down AND motion up"); }
void loop() {
  int light = map(analogRead(A0), 0, 1023, 0, 100);
  bool motion = digitalRead(2) == HIGH;
  bool on = light < 40 && motion;
  if (on && !wasOn) {
    Serial.println("Occupied and dark - lights ON in sequence");
    digitalWrite(9, HIGH); delay(250);
    ${n === 23 ? "digitalWrite(10, HIGH); delay(250); digitalWrite(11, HIGH);" : "digitalWrite(8, HIGH); // relay contact powers Room Light 2"}
  }
  if (!on && wasOn) {
    digitalWrite(9, LOW); ${n === 23 ? "digitalWrite(10, LOW); digitalWrite(11, LOW);" : "digitalWrite(8, LOW);"}
    Serial.println("Lights OFF - saving energy");
  }
  wasOn = on;
  delay(250);
}
`;
      return finish(t, meta, code, ["Two conditions must both be true (dark + motion) before lights switch on — slide each sensor and predict."]);
    }
    case 24: case 33: case 14: {
      t = bench();
      sensor(t, "ldr", "LDR Light Sensor", 2.95, -2.0, 700, "% light", 0, 100);
      led(t, "D9", "white", 4.15, -0.7, n === 24 ? "Street Light LED" : "Night Lamp LED");
      const code = n === 24
        ? `// #24 Automatic Street Light — ON at dusk, OFF at dawn (hysteresis)
bool lampOn = false;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Day, street light OFF - slide light below 30%"); }
void loop() {
  int light = map(analogRead(A0), 0, 1023, 0, 100);
  if (!lampOn && light < 30) { lampOn = true; Serial.println("Dusk - street light ON"); }
  if (lampOn && light > 45) { lampOn = false; Serial.println("Dawn - street light OFF"); }
  digitalWrite(9, lampOn ? HIGH : LOW);
  delay(300);
}
`
        : n === 33 ? `// #33 Smart Night Lamp — slow gentle fade, never snaps on/off
int brightness = 0;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Day, night lamp OFF - slide light down, it fades in slowly"); }
void loop() {
  int light = map(analogRead(A0), 0, 1023, 0, 100);
  int target = light < 25 ? 200 : light > 50 ? 0 : 90;
  if (brightness < target) brightness = brightness + 5;
  if (brightness > target) brightness = brightness - 5;
  analogWrite(9, brightness);
  if (brightness == target && target > 0) { Serial.print("Night lamp settled at PWM "); Serial.println(brightness); delay(900); }
  delay(120);
}
`
        : `// #14 Photo-Sensitive Lamp — brightness follows light instantly (PWM)
int lastBrightness = -1;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Day, lamp dim/off - slide light down"); }
void loop() {
  int light = map(analogRead(A0), 0, 1023, 0, 100);
  int brightness = map(light, 0, 100, 255, 0);
  analogWrite(9, brightness);
  if (brightness != lastBrightness) { lastBrightness = brightness; Serial.print("Light "); Serial.print(light); Serial.print("%  Lamp PWM "); Serial.println(brightness); }
  delay(350);
}
`;
      return finish(t, meta, code, [n === 24 ? "Hysteresis: ON below 30% light, OFF above 45%, so dawn/dusk flicker cannot chatter the lamp."
        : n === 33 ? "Night lamp fades slowly (5 PWM steps at a time) to a gentle level in the dark and fades out in daylight — no sudden snap."
        : "Photo-sensitive lamp: PWM brightness follows the LDR instantly — darker room, brighter lamp, in proportion."]);
    }
    case 27: {
      t = bench();
      sensor(t, "water_level", "Water Level", 2.95, -2.0, 550, "% full", 0, 100);
      led(t, "D9", "green", 4.15, -1.8, "Level Low LED");
      led(t, "D10", "amber", 4.15, -0.6, "Level Mid LED");
      led(t, "D11", "red", 4.15, 0.6, "Tank Full LED");
      buzzer(t, "D8", 4.15, 1.85);
      oled(t, 4.05, 0.6);
      const code = `// #27 Water-Level Indicator — LED bar graph + OLED
${OLED_DECLS}
int lastLevel = -1;
void setup() { pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(11, OUTPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Tank half full - slide level up past 92% for full alarm"); }
void loop() {
  int level = map(analogRead(A0), 0, 1023, 0, 100);
  digitalWrite(9, level > 20 ? HIGH : LOW);
  digitalWrite(10, level > 55 ? HIGH : LOW);
  digitalWrite(11, level > 85 ? HIGH : LOW);
  if (level > 92) { tone(8, 1046); } else noTone(8);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Tank: "); display.print(level); display.println("%");
  display.println(level > 92 ? "FULL - stop pump" : "Filling OK");
  display.display();
  if (level != lastLevel) { lastLevel = level; Serial.print("Tank level: "); Serial.print(level); Serial.println(level > 92 ? "% TANK FULL - stop the pump!" : "%"); }
  delay(400);
}
`;
      return finish(t, meta, code, ["LED bar fills with tank level; above 92% the buzzer warns to stop filling."]);
    }
    case 29: case 35: {
      t = bench();
      if (n === 29) { button(t, "D2", 2.7, -2.0, "Vote A Button"); button(t, "D3", 2.7, -0.7, "Vote B Button"); }
      else sensor(t, "ir_sensor", "Door Beam Sensor", 2.95, -2.0, 120, "% beam broken", 0, 100, "D2");
      oled(t, 4.05, -0.9);
      led(t, "D9", "green", 4.15, 0.7, "Count LED");
      buzzer(t, "D8", 4.15, 1.95);
      const code = n === 29
        ? `// #29 Electronic Voting Machine — one press, one vote
${OLED_DECLS}
int votesA = 0; int votesB = 0;
bool wasA = false; bool wasB = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(3, INPUT_PULLUP); pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("A: 0"); display.println("B: 0"); display.display(); Serial.println("Press Vote A or Vote B once per vote"); }
void show() { display.clearDisplay(); display.setCursor(0, 0); display.print("A: "); display.println(votesA); display.print("B: "); display.println(votesB); display.display(); Serial.print("Votes A="); Serial.print(votesA); Serial.print(" B="); Serial.println(votesB); }
void loop() {
  bool a = digitalRead(2) == LOW;
  bool b = digitalRead(3) == LOW;
  if (a && !wasA) { votesA = votesA + 1; digitalWrite(9, HIGH); tone(8, 880); show(); delay(250); digitalWrite(9, LOW); noTone(8); }
  if (b && !wasB) { votesB = votesB + 1; digitalWrite(9, HIGH); tone(8, 660); show(); delay(250); digitalWrite(9, LOW); noTone(8); }
  wasA = a; wasB = b;
  delay(80);
}
`
        : `// #35 Visitor Counter — slide beam broken, then clear, to count one visitor
${OLED_DECLS}
int count = 0; bool wasBroken = false;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); pinMode(2, INPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("Visitors: 0"); display.display(); Serial.println("Beam clear - slide Door Beam Sensor up, then back down"); }
void loop() {
  bool broken = digitalRead(2) == LOW;
  if (broken && !wasBroken) {
    count = count + 1;
    digitalWrite(9, HIGH); tone(8, 990);
    display.clearDisplay(); display.setCursor(0, 0); display.print("Visitors: "); display.println(count); display.display();
    Serial.print("Visitor counted! Total: "); Serial.println(count);
    delay(300); digitalWrite(9, LOW); noTone(8);
  }
  wasBroken = broken;
  delay(150);
}
`;
      return finish(t, meta, code, [n === 29 ? "Each button press adds exactly one vote and updates the OLED tally." : "Edge detection counts once per beam break — holding the beam broken does not inflate the count."]);
    }
    case 32: {
      t = bench();
      button(t, "D2", 2.95, -2.0, "Emergency Button");
      led(t, "D9", "red", 4.15, -1.2, "Alarm LED");
      buzzer(t, "D8", 4.15, 0.1);
      oled(t, 4.05, 1.45);
      const code = `// #32 Emergency Alarm System — press once, alarm latches; press again to reset
${OLED_DECLS}
bool alarm = false;
bool wasPressed = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("ALL SAFE"); display.display(); Serial.println("All safe - press Emergency Button once"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    alarm = !alarm;
    Serial.println(alarm ? "EMERGENCY! Alarm ON - press again to reset" : "Reset - all safe");
    display.clearDisplay(); display.setCursor(0, 0); display.println(alarm ? "EMERGENCY!" : "ALL SAFE"); display.display();
  }
  wasPressed = pressed;
  if (alarm) {
    digitalWrite(9, HIGH); tone(8, 1200); delay(220);
    digitalWrite(9, LOW); tone(8, 800); delay(220);
  } else { digitalWrite(9, LOW); noTone(8); delay(120); }
}
`;
      return finish(t, meta, code, ["Alarm latches on first press (strobe + siren + OLED), second press resets — like a real alarm panel."]);
    }
    case 36: case 64: {
      t = bench(n === 64 ? "esp32" : "arduino_uno");
      const dhtPart = sensor(t, "temp_humidity", "DHT22 Weather", 2.7, -2.15, 532, "°C", 0, 50, "D4");
      dhtPart.props.value2 = 562;
      if (n === 36) {
        const bmp = t.b.add("bmp280", 2.7, -0.75, { label: "BMP280 Pressure", value: 512, unit: "hPa", vmin: 900, vmax: 1100 });
        t.b.wire(t.ard, "3.3V", bmp, "VCC", "#e63946"); // BMP280 3.3V only
        t.b.wire(t.ard, "A4", bmp, "SDA", "#2d7bff");
        t.b.wire(t.ard, "A5", bmp, "SCL", "#9b5de5");
        t.b.wire(bmp, "GND", t.bb, `-${nextRail()}`, "#111111");
      } else {
        module_(t, "lora_module", "LoRa Radio (virtual)", 2.7, -0.55, 720, "D10");
      }
      oled(t, 4.05, -0.9);
      led(t, "D9", "blue", 4.15, 0.85, "Status LED");
      const uart = uartReadCode(0, 100);
      const code = `// #${n} ${meta.title}${n === 64 ? " — virtual LoRa packets, no real radio" : " — DHT22 + BMP280"}
#include <DHT.h>
DHT dht(4, DHT22);
${n === 36 ? "#include <Wire.h>\n#include <Adafruit_BMP280.h>\nAdafruit_BMP280 bmp;\n" : uart.decls + "\n"}${OLED_DECLS}
int lastTemp = -9999;
void setup() { pinMode(9, OUTPUT); dht.begin(); ${n === 36 ? "bmp.begin(0x76); " : uart.setup + "\n  "}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${n === 36 ? "Weather normal - slide DHT22 temperature/humidity or BMP280 pressure" : "Weather normal - slide DHT22 or LoRa signal"}"); }
void loop() {
  float tempF = dht.readTemperature();
  float humF = dht.readHumidity();
  ${n === 36 ? "int pressure = (int)(bmp.readPressure() / 100);" : `int signal = ${uart.expr};`}
  display.clearDisplay(); display.setCursor(0, 0);
  if (isnan(tempF) || isnan(humF)) {
    display.println("DHT UNKNOWN"); display.display();
    Serial.println("DHT UNKNOWN - check DATA D4 wiring/power");
    delay(700); return;
  }
  int temp = (int)tempF;
  int hum = (int)humF;
  display.print("Temp: "); display.print(temp); display.println(" C");
  display.print("Hum: "); display.print(hum); display.println(" %");
  ${n === 36 ? `display.print("Press: "); display.print(pressure); display.println(" hPa");` : `display.print("LoRa: "); display.print(signal); display.println("%");`}
  display.display();
  ${n === 64 ? "digitalWrite(9, signal > 30 ? HIGH : LOW);" : "digitalWrite(9, temp > 35 ? HIGH : LOW);"}
  if (temp != lastTemp) {
    lastTemp = temp;
    Serial.print("Temp "); Serial.print(temp); Serial.print("C  Humidity "); Serial.print(hum); Serial.print("%");
    ${n === 36 ? `Serial.print("  Pressure "); Serial.print(pressure); Serial.println(" hPa");` : `Serial.print("  LoRa packet (simulated) signal "); Serial.print(signal); Serial.println("%");`}
    ${n === 36 ? `if (temp > 35) Serial.println("Heat alert!");` : ""}
  }
  delay(600);
}
`;
      return finish(t, meta, code, [n === 36 ? "One DHT22 (DATA D4) gives temperature + humidity; BMP280 pressure shares I2C SDA A4/SCL A5 with the OLED." : "One DHT22 (DATA D4) + LoRa UART packet model (M0/M1 LOW transparent mode, AUX D12). No real radio."]);
    }
    case 37: {
      t = bench();
      const joy = t.b.add("joystick", 2.95, -1.6, { label: "Joystick", value: 512, value2: 512, unit: "%", vmin: 0, vmax: 100 });
      t.b.wire(t.bb, `+${nextRail()}`, joy, "VCC", "#e63946");
      t.b.wire(joy, "X", t.ard, "A0", "#ffd60a");
      t.b.wire(joy, "Y", t.ard, "A1", "#f4a261");
      t.b.wire(joy, "SW", t.ard, "D2", "#2d7bff");
      t.b.wire(joy, "GND", t.bb, `-${nextRail()}`, "#111111");
      servo(t, "D9", 4.15, -1.2, "Base Servo");
      servo(t, "D10", 4.15, 0.35, "Arm Servo");
      led(t, "D11", "green", 4.15, 1.35, "Gripper LED");
      oled(t, 4.05, 2.05);
      const code = `// #37 Robotic Arm — joystick X = base, Y = arm lift, SW = gripper
#include <Servo.h>
Servo base;
Servo arm;
${OLED_DECLS}
int lastX = -1;
bool gripper = false;
bool wasSw = false;
void setup() { base.attach(9); arm.attach(10); pinMode(2, INPUT_PULLUP); pinMode(11, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Arm centred - slide joystick X/Y, press SW for gripper"); }
void loop() {
  int x = map(analogRead(A0), 0, 1023, 0, 180);
  int y = map(analogRead(A1), 0, 1023, 0, 180);
  base.write(x); arm.write(y);
  bool sw = digitalRead(2) == LOW;
  if (sw && !wasSw) { gripper = !gripper; digitalWrite(11, gripper ? HIGH : LOW); Serial.println(gripper ? "Gripper CLOSED" : "Gripper OPEN"); }
  wasSw = sw;
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Base: "); display.println(x);
  display.print("Arm: "); display.println(y);
  display.println(gripper ? "Gripper closed" : "Gripper open");
  display.display();
  if (x != lastX) { lastX = x; Serial.print("Base "); Serial.print(x); Serial.print(" deg  Arm "); Serial.print(y); Serial.println(" deg"); }
  delay(300);
}
`;
      return finish(t, meta, code, ["Joystick X/Y sliders steer the two servos live; angles show on the OLED."]);
    }
    case 38: {
      t = bench();
      const pot = t.b.add("potentiometer", 2.95, -2.0, { label: "Launch Angle Knob", value: 512 });
      t.b.wire(t.bb, `+${nextRail()}`, pot, "VCC", "#e63946");
      t.b.wire(pot, "OUT", t.ard, "A0", "#ffd60a");
      t.b.wire(pot, "GND", t.bb, `-${nextRail()}`, "#111111");
      button(t, "D2", 2.95, -0.55, "Launch Button");
      servo(t, "D9", 4.15, -0.9, "Launcher Arm (sim)");
      led(t, "D10", "red", 4.15, 0.85, "Countdown LED");
      oled(t, 4.05, 2.0);
      const code = `// #38 Object Launcher — PROJECTILE SANDBOX (simulation only, nothing is launched)
#include <Servo.h>
Servo arm;
${OLED_DECLS}
int lastAngle = -1;
void setup() { arm.attach(9); pinMode(10, OUTPUT); pinMode(2, INPUT_PULLUP); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Set angle, press Launch Button once - physics calculated, nothing flies"); }
void loop() {
  int angle = map(analogRead(A0), 0, 1023, 10, 80);
  arm.write(angle);
  if (angle != lastAngle) { lastAngle = angle; display.clearDisplay(); display.setCursor(0, 0); display.print("Angle: "); display.println(angle); display.display(); }
  if (digitalRead(2) == LOW) {
    Serial.println("Countdown 3...2...1...");
    for (int i = 0; i < 3; i++) { digitalWrite(10, HIGH); delay(300); digitalWrite(10, LOW); delay(200); }
    float rad = angle * 3.14159 / 180;
    float range = 100 * sin(2 * rad) / 9.8;
    Serial.print("Simulated range at "); Serial.print(angle); Serial.print(" deg: ");
    Serial.print(range); Serial.println(" m (soft projectile, sandbox only)");
    display.clearDisplay(); display.setCursor(0, 0); display.print("Range: "); display.print(range); display.println(" m"); display.display();
    while (digitalRead(2) == LOW) { delay(60); }
  }
  delay(200);
}
`;
      return finish(t, meta, code, ["Simulation-only sandbox: angle knob + launch button calculate projectile range (v=10 m/s). No real launcher is built or fired."]);
    }
    case 41: {
      // Thin-lens optics simulator (2026-12-23 fix-all; was
      // "not simulated"): magnifying lens f=8cm, phone screen
      // (object) u=10cm from the lens inside the shoebox, so the
      // real image forms at v = f*u/(u-f) = 40cm with magnification
      // m = v/u = 4.0x, inverted. The Lens Distance Knob moves the
      // screen 20-60cm: sharp only near 40cm, blur grows away from
      // it, and image brightness falls with distance squared.
      t = bench();
      module_(t, "smartphone", "Smartphone (virtual)", 2.95, -1.7, 800, "D10");
      const pot = t.b.add("potentiometer", 2.95, 0.35, { label: "Brightness Knob", value: 560 });
      t.b.wire(t.bb, `+${nextRail()}`, pot, "VCC", "#e63946");
      t.b.wire(pot, "OUT", t.ard, "A1", "#ffd60a");
      t.b.wire(pot, "GND", t.bb, `-${nextRail()}`, "#111111");
      const lensPot = t.b.add("potentiometer", 2.95, 1.55, { label: "Lens Distance Knob", value: 512 });
      t.b.wire(t.bb, `+${nextRail()}`, lensPot, "VCC", "#e63946");
      t.b.wire(lensPot, "OUT", t.ard, "A2", "#2d7bff");
      t.b.wire(lensPot, "GND", t.bb, `-${nextRail()}`, "#111111");
      led(t, "D9", "white", 4.15, -1.2, "Projector Lamp LED");
      oled(t, 4.05, 0.55, "lcd", "Projection Screen (model)");
      const uart = uartReadCode(0, 100);
      const code = `// #41 Shoebox Projector - thin-lens optics simulator (lens model)
// Lens f=8cm, phone u=10cm from lens: image v=f*u/(u-f)=40cm,
// magnification m=v/u=4.0x inverted. Screen sharp only near 40cm.
${uart.decls}
${LCD_DECLS}
int lastKey = -9999;
void setup() { pinMode(9, OUTPUT); ${uart.setup}
  ${LCD_SETUP}
  Serial.begin(9600); Serial.println("Sharp at Run: image 4.0x inverted at 40cm - slide Lens Distance Knob away to blur"); }
void loop() {
  int phone = ${uart.expr};
  int screenCm = map(analogRead(A2), 0, 1023, 20, 60);
  int blurCm = screenCm > 40 ? screenCm - 40 : 40 - screenCm;
  bool sharp = blurCm <= 2;
  int brightPct = phone > -900 ? phone * 1600 / (screenCm * screenCm) : 0;
  if (brightPct > 100) brightPct = 100;
  int lamp = map(analogRead(A1), 0, 1023, 0, 255);
  analogWrite(9, phone > -900 ? lamp * brightPct / 100 : 0);
  lcd.clear(); lcd.setCursor(0, 0);
  if (phone < -900) { lcd.print("Phone UNKNOWN"); }
  else {
    lcd.print("Img 4.0x inv "); lcd.print(screenCm); lcd.println("cm");
    lcd.setCursor(0, 1);
    lcd.print(!sharp ? "Blurry move lens" : brightPct > 45 ? "Sharp + bright" : "Sharp but dim");
  }
  int key = phone * 1000 + screenCm;
  if (key != lastKey) {
    lastKey = key;
    if (phone < -900) Serial.println("Phone link UNKNOWN - check virtual app wiring");
    else {
      Serial.print("Screen "); Serial.print(screenCm);
      Serial.print("cm, image 4.0x inverted (28cm wide), brightness ");
      Serial.print(brightPct); Serial.print("% - ");
      Serial.println(sharp ? "SHARP focus" : "BLURRY, move screen toward 40cm");
    }
  }
  delay(450);
}
`;
      return finish(t, meta, code, [
        "Sharp at Run: thin lens f=8cm, phone 10cm from lens, image forms at 40cm, 4.0x and inverted. Slide the Lens Distance Knob away from 40cm to blur it; slide Smartphone brightness down to dim it.",
        "Optics simulated with the thin-lens equation; the real shoebox + magnifying-glass craft is teacher-led, dark room, no laser.",
      ]);
    }
    case 44: {
      t = bench();
      sensor(t, "ir_sensor", "Left Line Sensor", 2.7, -2.15, 820, "% line", 0, 100, "D2");
      sensor(t, "ir_sensor", "Right Line Sensor", 2.7, -0.75, 820, "% line", 0, 100, "D3");
      driverAndMotors(t);
      oled(t, 4.05, -1.9);
      const code = `// #44 Line-Following Robot — SAFER LOGIC: line lost = STOP (PWM 0/0)
// IR OUT is LOW on the black line, HIGH on bright floor.
${OLED_DECLS}
int lastState = -1;
void setup() { pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(2, INPUT); pinMode(3, INPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("On line, driving - slide one Line Sensor down"); }
void loop() {
  bool leftLine = digitalRead(2) == LOW;
  bool rightLine = digitalRead(3) == LOW;
  int state = leftLine && rightLine ? 0 : leftLine ? 1 : rightLine ? 2 : 3;
  if (state == 0) { analogWrite(9, 180); analogWrite(10, 180); }
  else if (state == 1) { analogWrite(9, 60); analogWrite(10, 200); }
  else if (state == 2) { analogWrite(9, 200); analogWrite(10, 60); }
  else { analogWrite(9, 0); analogWrite(10, 0); }
  if (state != lastState) {
    lastState = state;
    display.clearDisplay(); display.setCursor(0, 0);
    display.println(state == 0 ? "TRACKING straight" : state == 1 ? "Steer LEFT" : state == 2 ? "Steer RIGHT" : "LINE LOST - STOP");
    display.display();
    Serial.println(state == 0 ? "Both on line - forward" : state == 1 ? "Line under left - steer left" : state == 2 ? "Line under right - steer right" : "LINE LOST - STOP, motors 0/0 (fail-safe)");
  }
  delay(300);
}
`;
      return finish(t, meta, code, ["Safer logic: both sensors off the line = LINE LOST — STOP, both motors PWM 0. Motors run from a separate battery through the driver."]);
    }
    case 45: {
      t = bench("esp32");
      sensor(t, "flame_smoke", "Flame Sensor (sim)", 2.7, -2.15, 150, "% hazard", 0, 100);
      module_(t, "gsm_module", "Alert Module (virtual, offline)", 2.7, -0.65, 720, "D10");
      led(t, "D9", "red", 4.15, -1.6, "Fire Alert LED");
      buzzer(t, "D8", 4.15, -0.3);
      oled(t, 4.05, 1.15);
      const uart = uartReadCode(0, 100);
      const code = `// #45 Fire Detection — SIMULATION ONLY, offline alert, no Telegram/network
${uart.decls}
${OLED_DECLS}
int lastHazard = -1;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${uart.setup}
  ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Normal air (simulated) - slide Flame Sensor up. Nothing is sent anywhere"); }
void loop() {
  int hazard = map(1023 - analogRead(A0), 0, 1023, 0, 100);
  int signal = ${uart.expr};
  bool alert = hazard > 60;
  digitalWrite(9, alert ? HIGH : LOW);
  if (alert) { tone(8, 1400); } else { noTone(8); }
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Hazard: "); display.print(hazard); display.println("%");
  display.println(alert ? "ALERT (offline)" : "Normal air");
  display.display();
  if (hazard != lastHazard) {
    lastHazard = hazard;
    Serial.print("Hazard "); Serial.print(hazard); Serial.print("%  Alert-link signal "); Serial.print(signal);
    Serial.println(alert ? "% - ALERT local buzzer+LED only, nothing sent" : "% - normal (simulated)");
  }
  delay(450);
}
`;
      return finish(t, meta, code, ["Safe redesign: simulated flame sensor (AO falls with flame, code inverts), local LED/buzzer/OLED alert only. Catalogue title mentions Telegram — no Telegram, network, account or message exists in this model."]);
    }
    case 46: case 57: {
      t = bench(n === 57 ? "esp32" : "arduino_uno");
      module_(t, "bluetooth_module", "Bluetooth App Command (virtual)", 2.7, -2.15, 120, "D10");
      driverAndMotors(t);
      // Driver IN3 was D10 = Bluetooth TX pin (output conflict):
      // move right-motor logic to D5 in wire + code below.
      for (const w of t.b.wires) if (w.to.pin === "IN3") w.from.pin = "D5";
      if (n === 57) ultrasonic(t, 4.05, -2.0, 90);
      const uart = uartReadCode(0, 3);
      const code = `// #${n} ${meta.title} — virtual app command packet (0 stop,1 fwd,2 left,3 right)
${uart.decls}
int lastCmd = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(5, OUTPUT); ${n === 57 ? "pinMode(7, OUTPUT); pinMode(6, INPUT);" : ""} ${uart.setup}
  Serial.begin(9600); Serial.println("STOP now - slide Bluetooth App Command up"); }
void loop() {
  int cmd = ${uart.expr};
  ${n === 57 ? `${ULTRA_READ}\n  if (!known || distance < 20) { cmd = 0; }` : ""}
  if (cmd < -900) { analogWrite(9, 0); analogWrite(5, 0); }
  else if (cmd == 0) { analogWrite(9, 0); analogWrite(5, 0); }
  else if (cmd == 1) { analogWrite(9, 200); analogWrite(5, 200); }
  else if (cmd == 2) { analogWrite(9, 60); analogWrite(5, 200); }
  else { analogWrite(9, 200); analogWrite(5, 60); }
  if (cmd != lastCmd) {
    lastCmd = cmd;
    Serial.println(cmd < -900 ? "No command packet - STOP (safe)" : cmd == 0 ? "STOP" : cmd == 1 ? "FORWARD" : cmd == 2 ? "LEFT" : "RIGHT");
    ${n === 57 ? `if (!known) Serial.println("Distance UNKNOWN - auto STOP"); else if (distance < 20) Serial.println("Obstacle close - auto STOP");` : ""}
  }
  delay(400);
}
`;
      return finish(t, meta, code, ["Virtual Bluetooth UART packet drives both motors through the driver on a separate motor battery. No real pairing or network." + (n === 57 ? " Obstacle/UNKNOWN auto-stops." : "")]);
    }
    case 47: case 70: {
      t = bench(n === 70 ? "esp32" : "arduino_uno");
      if (n === 70) module_(t, "lidar", "LiDAR TFmini (virtual)", 2.7, -2.15, 650, "D10");
      else ultrasonic(t, 2.7, -2.0, 90);
      servo(t, "D11", 2.7, -0.55, "Scanner Servo");
      driverAndMotors(t);
      if (n === 70) for (const w of t.b.wires) if (w.to.pin === "IN3") w.from.pin = "D5"; // D10 = LiDAR TXD
      const uart = uartReadCode(0, 400);
      const sense = n === 70
        ? `  int distance = ${uart.expr};\n  bool known = distance > -900;`
        : ULTRA_READ;
      const code = `// #${n} ${meta.title}${n === 70 ? " — virtual LiDAR UART scan model, no map is built" : ""}
#include <Servo.h>
Servo scanner;
${n === 70 ? uart.decls + "\n" : ""}int lastDistance = -9999;
void setup() { scanner.attach(11); pinMode(9, OUTPUT); pinMode(${n === 70 ? 5 : 10}, OUTPUT); ${n === 47 ? "pinMode(7, OUTPUT); pinMode(6, INPUT);" : uart.setup + "\n  "}Serial.begin(9600); Serial.println("Path clear, driving - slide obstacle distance near"); }
void loop() {
  scanner.write(45); delay(180); scanner.write(135); delay(180); scanner.write(90);
${sense}
  if (!known || distance < 30) {
    analogWrite(9, 0); analogWrite(${n === 70 ? 5 : 10}, 0);
    if (distance != lastDistance) { lastDistance = distance; Serial.println(known ? "Too close - STOP, turn away" : "Obstacle UNKNOWN - STOP (fail-safe)"); }
    delay(500);
    analogWrite(9, 60); analogWrite(${n === 70 ? 5 : 10}, 200); delay(450);
  } else {
    analogWrite(9, 190); analogWrite(${n === 70 ? 5 : 10}, 190);
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Obstacle: "); Serial.print(distance); Serial.println(" cm - path clear, forward"); }
  }
  delay(350);
}
`;
      return finish(t, meta, code, [n === 70 ? "LiDAR TFmini UART packet model (TXD/RXD crossed): scanner sweeps, distance stops/turns the robot. No mapping output is claimed or built." : "Scanner servo sweeps, ultrasonic distance decides: clear = forward, close/UNKNOWN = stop and turn."]);
    }
    case 48: {
      t = bench();
      sensor(t, "soil_moisture", "Soil Moisture", 2.95, -2.0, 620, "% wet", 0, 100);
      const pumpRelay = actuator(t, "relay", "Pump Relay", "D8", 2.95, -0.55);
      const pumpBat = t.b.add("battery", 2.95, 0.85, { label: "Pump Battery Pack (separate)" });
      t.b.wire(pumpBat, "+", pumpRelay, "COM", "#e63946");
      t.b.wire(pumpBat, "-", t.bb, `-${nextRail()}`, "#111111");
      const pump = t.b.add("water_pump", 4.15, -0.9, { label: "Water Pump + Reservoir" });
      t.b.wire(pumpRelay, "NO", pump, "+", "#f4a261");
      t.b.wire(pump, "-", t.bb, `-${nextRail()}`, "#111111");
      led(t, "D9", "blue", 4.15, 0.85, "Watering LED");
      oled(t, 4.05, 2.0);
      const code = `// #48 Automatic Plant Watering — SAFER LOGIC
// Pump OFF by default. Dry (<30%) starts, wet (>=55%) stops,
// hard 10 s max run, then 60 s cooldown. Invalid = OFF + FAULT (panel).
${OLED_DECLS}
float soilSim = -1; // simulated soil: wets while watering, dries after
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); digitalWrite(8, LOW); ${OLED_SETUP}
  Serial.begin(9600); display.println("Pump OFF"); display.display(); Serial.println("Moist now, pump OFF. Slide soil moisture down to water"); }
void loop() {
  int sliderSoil = map(1023 - analogRead(A0), 0, 1023, 0, 100);
  if (soilSim < 0 || sliderSoil > soilSim + 25) soilSim = sliderSoil;
  int soil = (int)soilSim;
  display.clearDisplay(); display.setCursor(0, 0); display.print("Soil: "); display.print(soil); display.println("%");
  Serial.print("Soil moisture: "); Serial.print(soil); Serial.println("%");
  if (soil < 30) {
    Serial.println("Dry - watering, max 10 s cutoff");
    digitalWrite(8, HIGH); digitalWrite(9, HIGH);
    for (int s = 1; s <= 10; s++) {
      delay(1000);
      soilSim = soilSim + 7; if (soilSim > 95) soilSim = 95; // watering wets the soil
      int now = (int)soilSim;
      display.clearDisplay(); display.setCursor(0, 0);
      display.print("Soil: "); display.print(now); display.println("%");
      display.println("WATERING"); display.display();
      Serial.print("Watering "); Serial.print(s); Serial.print("s, soil "); Serial.print(now); Serial.println("%");
      if (now >= 55) { Serial.println("Wet enough - pump OFF early"); break; }
      if (s == 10) Serial.println("10 s cutoff reached - pump OFF (safety)");
    }
    digitalWrite(8, LOW); digitalWrite(9, LOW);
    Serial.println("Cooldown 60 s - pump cannot restart (use Speed 4x to fast-forward)");
    for (int s = 0; s < 60; s++) {
      delay(1000);
      soilSim = soilSim - 0.4; if (soilSim < 5) soilSim = 5; // soil slowly dries
      if (s % 5 == 0) {
        display.clearDisplay(); display.setCursor(0, 0);
        display.print("Soil: "); display.print((int)soilSim); display.println("%");
        display.print("Cooldown "); display.print(60 - s); display.println("s");
        display.display();
      }
    }
    Serial.println("Cooldown done");
  } else {
    digitalWrite(8, LOW); digitalWrite(9, LOW);
    display.println("Soil OK - pump OFF"); display.display();
    delay(600);
  }
}
`;
      return finish(t, meta, code, ["Safer logic: pump starts OFF, dry soil waters with a hard 10 s cutoff and 60 s cooldown; wet soil stops early. Use Speed 4× to fast-forward the cooldown.", "The #48 safer panel in Lessons also tests invalid-sensor / unknown-tank = OFF + FAULT."]);
    }
    case 49: case 56: {
      t = bench();
      const solar = t.b.add("solar_panel", 2.7, -2.1, { label: "Solar Panel", value: 650, unit: "% sun", vmin: 0, vmax: 100 });
      const batt = t.b.add("battery", 2.7, -0.7, { label: "Battery Pack" });
      const ctrl = t.b.add("relay", 2.7, 0.65, { label: n === 49 ? "Charge Controller (relay model)" : "USB Regulator (relay model)", variant: "5V coil" });
      t.b.wire(t.ard, "D8", ctrl, "SIG", "#ffd60a");
      t.b.wire(t.bb, `+${nextRail()}`, ctrl, "VCC", "#e63946");
      t.b.wire(ctrl, "GND", t.bb, `-${nextRail()}`, "#111111");
      const curr = t.b.add("current_sensor", 4.05, -2.0, { label: "Charge Current ACS712" });
      t.b.wire(t.bb, `+${nextRail()}`, curr, "VCC", "#e63946");
      t.b.wire(curr, "OUT", t.ard, "A1", "#2ec46b");
      t.b.wire(curr, "GND", t.bb, `-${nextRail()}`, "#111111");
      // Charge path: solar+ -> controller COM/NO -> ACS712 IP+/IP- -> battery+
      t.b.wire(solar, "+", ctrl, "COM", "#e63946");
      t.b.wire(ctrl, "NO", curr, "IP+", "#f4a261");
      t.b.wire(curr, "IP-", batt, "+", "#f4a261");
      t.b.wire(batt, "-", t.bb, `-${nextRail()}`, "#111111");
      t.b.wire(solar, "-", t.bb, `-${nextRail()}`, "#111111");
      const divTop = t.b.add("resistor", 4.05, -0.85, { resistance: 10000, label: "Divider 10k" });
      const divBot = t.b.add("resistor", 4.05, -0.05, { resistance: 10000, label: "Divider 10k" });
      t.b.wire(solar, "+", divTop, "A", "#e63946");
      t.b.wire(divTop, "B", t.ard, "A0", "#ffd60a");
      t.b.wire(divTop, "B", divBot, "A", "#ffd60a");
      t.b.wire(divBot, "B", t.bb, `-${nextRail()}`, "#111111");
      led(t, "D9", "green", 4.15, 0.85, "Charging LED");
      oled(t, 4.05, 1.9);
      const code = `// #${n} ${meta.title} — simulated energy model, charge current derived from sun
${OLED_DECLS}
int lastSun = -1;
float stored = ${n === 49 ? 45 : 30}; // ${n === 49 ? "battery SOC %" : "phone charge %"} integrates over time
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Sunshine now - slide Solar Panel down to stop charging"); }
void loop() {
  int sun = map(constrain(analogRead(A0) * 2, 0, 1023), 0, 1023, 0, 100);
  bool charging = sun > 25;
  digitalWrite(8, charging ? HIGH : LOW);
  int ma = charging ? ${n === 56 ? "min(sun * 8, 500)" : "sun * 8"} : 0; // ${n === 56 ? "USB 500 mA current limit" : "charge current from sun"}
  stored = stored + ma * 0.00004; if (stored > 100) stored = 100;
  if (!charging && stored > 0) stored = stored - 0.01; // slow self-discharge / phone use
  float watts = 5.0 * ma / 1000;
  analogWrite(9, map(sun, 0, 100, 0, 255));
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Sun: "); display.print(sun); display.println("%");
  display.print("Charge: "); display.print(ma); display.println(" mA");
  display.print("${n === 49 ? "Battery: " : "Phone: "}"); display.print((int)stored); display.println("%");
  display.println(charging ? "CHARGING" : "Controller OFF");
  display.display();
  if (sun != lastSun) { lastSun = sun; Serial.print("Sun "); Serial.print(sun); Serial.print("%  Charging "); Serial.print(ma); Serial.print(" mA = "); Serial.print(watts); Serial.println(charging ? " W (derived, simulated)" : " W - controller OFF, no charge"); }
  delay(550);
}
`;
      return finish(t, meta, code, [n === 49
        ? "Solar battery charger: solar → charge controller → ACS712 in series → battery. Battery SOC % on the OLED integrates up while charging and self-discharges slowly in the dark; sun 0% = 0 mA, 0 W."
        : "Solar phone charger: solar → USB regulator (500 mA current limit) → phone. Phone charge % integrates up while the sun shines; sun 0% = 0 mA and the phone slowly drains."]);
    }
    case 50: {
      t = bench();
      const dhtPart = sensor(t, "temp_humidity", "Greenhouse DHT22", 2.95, -2.0, 532, "°C", 0, 50, "D4");
      dhtPart.props.value2 = 562;
      actuator(t, "fan", "Ventilation Fan", "D9", 4.15, -1.2);
      servo(t, "D10", 4.15, 0.35, "Vent Servo");
      oled(t, 4.05, 1.8);
      const code = `// #50 Automatic Greenhouse Ventilation — DHT22 temp + humidity
#include <Servo.h>
#include <DHT.h>
Servo vent;
DHT dht(4, DHT22);
${OLED_DECLS}
int lastTemp = -9999;
float coolOffset = 0; // fan cooling: grows while fan runs, fades after
void setup() { vent.attach(10); vent.write(0); pinMode(9, OUTPUT); dht.begin(); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Cool now, vent closed - slide Greenhouse temperature up"); }
void loop() {
  float tempF = dht.readTemperature();
  float humF = dht.readHumidity();
  display.clearDisplay(); display.setCursor(0, 0);
  if (isnan(tempF) || isnan(humF)) {
    analogWrite(9, 0); vent.write(0);
    display.println("DHT UNKNOWN"); display.display();
    Serial.println("DHT UNKNOWN - fan OFF, vent closed (safe)");
    delay(700); return;
  }
  int rawTemp = (int)tempF;
  int temp = rawTemp - (int)coolOffset;
  int hum = (int)humF;
  if (temp > 24) { coolOffset = coolOffset + 0.35; if (coolOffset > 8) coolOffset = 8; }
  else if (coolOffset > 0) coolOffset = coolOffset - 0.15;
  display.print("Temp: "); display.print(temp); display.println(" C");
  display.print("Hum: "); display.print(hum); display.println(" %");
  if (temp > 30) { analogWrite(9, 220); vent.write(110); display.println("HOT - vent open"); }
  else if (temp > 24) { analogWrite(9, 110); vent.write(55); display.println("Warm - vent half"); }
  else { analogWrite(9, 0); vent.write(0); display.println("Cool - vent closed"); }
  display.display();
  if (temp != lastTemp) { lastTemp = temp; Serial.print("Outside "); Serial.print(rawTemp); Serial.print("C, inside "); Serial.print(temp); Serial.print("C (fan cooling -"); Serial.print((int)coolOffset); Serial.print("C) Hum "); Serial.print(hum); Serial.println(temp > 30 ? "% HOT - vent open, fan ON" : temp > 24 ? "% Warm - vent half" : "% Cool - vent closed, fan OFF"); }
  delay(550);
}
`;
      return finish(t, meta, code, ["One DHT22 gives temperature + humidity. The fan really cools the simulated greenhouse: inside temperature falls while the fan runs (watch Serial cooling offset), then recovers when cool."]);
    }
    case 51: case 54: case 67: { // Storage cap decision: 1000uF 16V electrolytic + 100nF ceramic, sim model only, discharge via 1k ohm, never short.
      t = bench();
      button(t, "D2", 2.7, -2.0, n === 51 ? "Brake Button" : "Footstep Pad Button");
      const cap = t.b.add("capacitor", 2.7, -0.65, { label: "Storage Capacitor" });
      t.b.wire(t.bb, `+${nextRail()}`, cap, "A", "#e63946");
      t.b.wire(cap, "B", t.bb, `-${nextRail()}`, "#111111");
      if (n === 51) actuator(t, "dc_motor", "Flywheel Motor", "D9", 4.15, -1.6);
      led(t, "D10", "amber", 4.15, -0.1, "Energy LED");
      oled(t, 4.05, 1.35);
      const code = `// #${n} ${meta.title} — simulated harvesting model (piezo/flywheel = pad button)
${OLED_DECLS}
int events = 0;
int charge = 0;
${n === 51 ? "int flywheelPwm = 170; // braking visibly slows the flywheel\n" : ""}${n === 67 ? "float energyWh = 0; int peakMa = 0; // power monitoring totals\n" : ""}bool wasPressed = false;
void setup() { pinMode(2, INPUT_PULLUP); ${n === 51 ? "pinMode(9, OUTPUT); analogWrite(9, 170);" : ""} pinMode(10, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("Pulses: 0"); display.println("Press the pad"); display.display(); Serial.println("${n === 51 ? "Flywheel spinning - press Brake Button to harvest" : "Press Footstep Pad Button once per step"}"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    events = events + 1;
    charge = constrain(charge + 18, 0, 100);
    int ma = 120 + charge * 2;
    ${n === 51 ? `flywheelPwm = constrain(flywheelPwm - 45, 0, 255);
    analogWrite(9, flywheelPwm);
    Serial.print("Braking! Flywheel PWM now "); Serial.println(flywheelPwm);` : ""}${n === 67 ? `energyWh = energyWh + ma * 5.0 / 3600000 * 60;
    if (ma > peakMa) peakMa = ma;` : ""}
    digitalWrite(10, HIGH);
    display.clearDisplay(); display.setCursor(0, 0);
    display.print("Pulses: "); display.println(events);
    display.print("Stored: "); display.print(charge); display.println("%");
    ${n === 67 ? `display.print("Energy mWh: "); display.println((int)(energyWh * 1000));` : ""}
    display.display();
    ${n === 67
      ? `Serial.print("Step "); Serial.print(events); Serial.print(" power "); Serial.print(ma * 5 / 1000); Serial.print("W peak "); Serial.print(peakMa); Serial.print("mA energy "); Serial.print(energyWh * 1000); Serial.println(" mWh total (monitored, simulated)");`
      : `Serial.print("Energy pulse "); Serial.print(events); Serial.print(" stored "); Serial.print(charge); Serial.print("%, harvest "); Serial.print(ma); Serial.println(" mA (derived, simulated)");`}
    delay(350); digitalWrite(10, LOW);
  }
  wasPressed = pressed;
  ${n === 51 ? `if (!pressed && flywheelPwm < 170) { flywheelPwm = flywheelPwm + 3; analogWrite(9, flywheelPwm); } // motor spins back up` : ""}
  delay(100);
}
`;
      return finish(t, meta, code, [n === 51 ? "Regenerative braking: each Brake press harvests a pulse AND visibly slows the flywheel motor (PWM drops); release and it spins back up. Stored charge rises in the capacitor model."
        : n === 67 ? "Footstep power MONITORING: each step reports power (W), peak current and total energy (mWh) on OLED + Serial — measuring, not just generating."
        : "Footstep generation: one press = one harvested pulse; stored charge % rises in the capacitor model and harvest mA is derived in code."]);
    }
    case 52: case 66: {
      t = bench();
      const pot = t.b.add("potentiometer", 2.7, -2.1, { label: "Throttle Knob", value: 250 });
      t.b.wire(t.bb, `+${nextRail()}`, pot, "VCC", "#e63946");
      t.b.wire(pot, "OUT", t.ard, "A0", "#ffd60a");
      t.b.wire(pot, "GND", t.bb, `-${nextRail()}`, "#111111");
      const batt = t.b.add("battery", 2.7, -0.7, { label: n === 66 ? "EV Battery Pack (voltage slider)" : "EV Battery Pack", value: 780, unit: "V x10", vmin: 30, vmax: 50 });
      t.b.wire(batt, "-", t.bb, `-${nextRail()}`, "#111111");
      const curr = t.b.add("current_sensor", 2.7, 0.65, { label: "Motor Current ACS712" });
      t.b.wire(t.bb, `+${nextRail()}`, curr, "VCC", "#e63946");
      t.b.wire(curr, "OUT", t.ard, "A1", "#2ec46b");
      t.b.wire(curr, "GND", t.bb, `-${nextRail()}`, "#111111");
      // Battery+ -> ACS712 IP+/IP- (series) -> MOSFET VIN+ via actuator
      // battery is replaced by this pack: wire IP- to a driver manually.
      const drv = t.b.add("mosfet_module_irf520", 2.65, -1.2, { label: "MOSFET Driver" });
      const motor = t.b.add("dc_motor", 4.15, -1.2, { label: "EV Motor + Wheel" });
      t.b.wire(t.ard, "D9", drv, "SIG", "#ffd60a");
      t.b.wire(t.bb, `+${nextRail()}`, drv, "VCC", "#e63946");
      t.b.wire(batt, "+", curr, "IP+", "#e63946");
      t.b.wire(curr, "IP-", drv, "VIN+", "#f4a261");
      t.b.wire(drv, "VIN-", batt, "-", "#111111");
      t.b.wire(drv, "GND", t.bb, `-${nextRail()}`, "#111111");
      t.b.wire(drv, "OUT+", motor, "+", "#f4a261");
      t.b.wire(motor, "-", drv, "OUT-", "#111111");
      const divTop = t.b.add("resistor", 4.05, -0.1, { resistance: 10000, label: "Divider 10k" });
      const divBot = t.b.add("resistor", 4.05, 0.7, { resistance: 10000, label: "Divider 10k" });
      t.b.wire(batt, "+", divTop, "A", "#e63946");
      t.b.wire(divTop, "B", t.ard, "A2", "#ffd60a");
      t.b.wire(divTop, "B", divBot, "A", "#ffd60a");
      t.b.wire(divBot, "B", t.bb, `-${nextRail()}`, "#111111");
      if (n === 66) {
        const dhtPart = sensor(t, "temp_humidity", "Battery Temp DHT22", 2.7, 1.6, 532, "°C", 0, 50, "D4");
        dhtPart.props.value2 = 562;
      }
      oled(t, 4.05, 1.6);
      const code = `// #${n} ${meta.title} — simulated EV/BMS model, current derived from throttle
${n === 66 ? "#include <DHT.h>\nDHT dht(4, DHT22);\n" : ""}${OLED_DECLS}
int lastThrottle = -1; int lastSoc = -1;
float socState = -1; // depletes while driving, faster at full throttle
void setup() { pinMode(9, OUTPUT); ${n === 66 ? "dht.begin(); " : ""}${OLED_SETUP}
  Serial.begin(9600); Serial.println("Slow now - turn Throttle Knob up${n === 66 ? ", slide battery voltage down for protection" : ""}"); }
void loop() {
  int throttle = map(analogRead(A0), 0, 1023, 0, 100);
  float volts = analogRead(A2) * 2 * 5.0 / 1023;
  int packSoc = constrain(map((int)(volts * 10), 34, 50, 0, 100), 0, 100);
  if (socState < 0 || packSoc < socState - 20) socState = packSoc;
  int amps = throttle * 12 / 100;
  socState = socState - amps * 0.004; if (socState < 0) socState = 0;
  int soc = (int)socState;
  ${n === 66 ? `float tempF = dht.readTemperature();
  int battTemp = isnan(tempF) ? -1 : (int)tempF;
  bool protect = volts < 3.6 || battTemp > 45;
  analogWrite(9, protect ? 0 : map(throttle, 0, 100, 0, 255));` : `analogWrite(9, map(throttle, 0, 100, 0, 255));`}
  int range = soc * 120 / 100; // estimate: 120 km at 100% SOC, shown as estimate
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("SOC: "); display.print(soc); display.println("%");
  display.print("Range est: "); display.print(range); display.println(" km");
  ${n === 66 ? `display.println(protect ? "PROTECT: motor OFF" : "BMS normal");` : ""}
  display.display();
  if (throttle != lastThrottle || soc != lastSoc) {
    lastThrottle = throttle; lastSoc = soc;
    Serial.print("Throttle "); Serial.print(throttle); Serial.print("%  Current "); Serial.print(amps);
    Serial.print("A  Pack "); Serial.print(volts); Serial.print("V SOC "); Serial.print(soc);
    Serial.print("%  Range estimate "); Serial.print(range); Serial.println(" km (= SOC% x 1.2, simulated)");
    ${n === 66 ? `if (protect) Serial.println("BMS PROTECTION: low voltage or hot battery - motor OFF");` : ""}
  }
  delay(550);
}
`;
      return finish(t, meta, code, [n === 66 ? "BMS model: pack voltage via divider → SOC, throttle → derived current, DHT battery temperature, protection cuts the motor on low voltage/heat. ACS712 IP+/IP− in series with the motor supply." : "Throttle drives motor PWM; current and range are derived from throttle + pack SOC (no independent current slider). Battery never parallels the board rail."]);
    }
    case 55: case 65: {
      t = bench("esp32");
      if (n === 55) sensor(t, "sound_sensor", "Microphone (voice level)", 2.7, -2.1, 180, "% voice", 0, 100);
      else module_(t, "smartphone", "Mobile App (virtual)", 2.7, -2.0, 150, "D10");
      const dhtPart = sensor(t, "temp_humidity", "Room DHT22", 2.7, -0.65, 532, "°C", 0, 50, "D4");
      dhtPart.props.value2 = 562;
      const lightRelay = actuator(t, "relay", "Light Relay", "D8", 4.15, -1.5);
      relayLed(t, lightRelay, "white", 4.15, -0.1, "Room LED");
      actuator(t, "speaker", "Speaker", "D10", 4.15, 1.25);
      // Speaker pin conflict on 65 (app UART D10/D11): move speaker D12.
      const uart = uartReadCode(0, 100);
      const code = `// #${n} ${meta.title} — simulated commands, no real voice/app/network
#include <DHT.h>
DHT dht(4, DHT22);
${n === 65 ? uart.decls + "\n" : ""}int lastCmd = -9999;
void setup() { pinMode(8, OUTPUT); pinMode(${n === 65 ? 12 : 10}, OUTPUT); dht.begin(); ${n === 65 ? uart.setup + "\n  " : ""}Serial.begin(9600); Serial.println("${n === 55 ? "Quiet, light OFF - slide voice level up" : "App OFF - slide Mobile App command up"}"); }
void loop() {
  int cmd = ${n === 55 ? "map(analogRead(A0), 0, 1023, 0, 100)" : uart.expr};
  float tempF = dht.readTemperature();
  int temp = isnan(tempF) ? -1 : (int)tempF;
  bool on = cmd > 35;
  digitalWrite(8, on ? HIGH : LOW);
  if (cmd > 75) { tone(${n === 65 ? 12 : 10}, 1046); } else { noTone(${n === 65 ? 12 : 10}); }
  if (cmd != lastCmd) {
    lastCmd = cmd;
    Serial.print("Command level "); Serial.print(cmd); Serial.print("%  Room "); Serial.print(temp); Serial.print("C - ");
    Serial.println(cmd < -900 ? "no app packet, light OFF" : cmd > 75 ? "LIGHTS ON + speaker (simulated)" : on ? "light ON" : "no command, light OFF");
    if (temp > 32 && on) Serial.println("Room hot - consider ventilation");
  }
  delay(500);
}
`;
      // Fix speaker wire pin for 65 after build: actuator used D10.
      if (n === 65) {
        const spkWire = t.b.wires.find((w) => w.to.pin === "+" && t.b.components.find((c) => c.id === w.to.comp)?.type === "speaker");
        if (spkWire) spkWire.from.pin = "D12";
      }
      return finish(t, meta, code, ["Simulated command levels switch relay + room LED with speaker feedback; room DHT22 reports temperature. No real voice recognition, app or network."]);
    }
    case 58: case 61: { // Arena GPIO27 correction: real ESP32 build uses GPIO27 (sim logical D12, code pin 12 in sim only; real code pin 27), never GPIO12 strapping pin.
      t = bench("esp32");
      sensor(t, "imu", "IMU / Gyro (sim)", 2.7, -2.1, 512, "° tilt", -45, 45);
      module_(t, "smartphone", "Controller App (virtual)", 2.7, -0.6, 300, "D10");
      actuator(t, "fan", "Rotor 1 (sim)", "D9", 4.15, -2.05);
      actuator(t, "fan", "Rotor 2 (sim)", "D10", 4.15, -0.85);
      actuator(t, "fan", "Rotor 3 (sim)", "D11", 4.15, 0.35);
      actuator(t, "fan", "Rotor 4 (sim)", "D5", 4.15, 1.55);
      // Rotor pins D10/D11 conflict with app UART: move rotors to D12/D13 in code+wires.
      // ESP32 wires carry native GPIO names: D10=GPIO17, D11=GPIO14,
      // D12=GPIO27, D13=GPIO26. (Matching "D10" never fired — rotors
      // stayed on the UART pins and D13 was unwired.)
      for (const w of t.b.wires) {
        const to = t.b.components.find((c) => c.id === w.to.comp);
        if (to?.type === "mosfet_module_irf520" && w.to.pin === "SIG") {
          if (w.from.pin === "GPIO17" || w.from.pin === "D10") w.from.pin = "GPIO27";
          else if (w.from.pin === "GPIO14" || w.from.pin === "D11") w.from.pin = "GPIO18"; // D4 PWM
        }
      }
      // IMU INT (GPIO27) would fight rotor 2 on D12: INT is unused
      // by the ready code, so leave it unwired.
      t.b.wires = t.b.wires.filter((w) => w.from.pin !== "INT" && w.to.pin !== "INT");
      const uart = uartReadCode(0, 200);
      const code = `// #${n} ${meta.title} — FLIGHT SIMULATION ONLY. No drone is built or flown.
#include <Wire.h>
#include <Adafruit_BNO055.h>
Adafruit_BNO055 imu;
${uart.decls}
int lastTilt = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(12, OUTPUT); pinMode(4, OUTPUT); pinMode(5, OUTPUT); Wire.begin(); imu.begin(); ${uart.setup}
  Serial.begin(9600); Serial.println("Level + low throttle - slide IMU tilt, rotors correct it"); }
void loop() {
  int tilt = (int)imu.getTilt();
  int throttle = ${uart.expr};
  if (throttle < -900) throttle = 0;
  int left = constrain(throttle - tilt * 2, 0, 255);
  int right = constrain(throttle + tilt * 2, 0, 255);
  analogWrite(9, left); analogWrite(4, left);
  analogWrite(12, right); analogWrite(5, right);
  ${n === 61 ? `int altitude = throttle / 2;
  bool failsafe = throttle > 170;
  if (failsafe) { analogWrite(9, 120); analogWrite(4, 120); analogWrite(12, 120); analogWrite(5, 120); }
  if (tilt != lastTilt || failsafe) {
    lastTilt = tilt;
    Serial.print("Altitude hold "); Serial.print(altitude); Serial.print(" m (sim)  Tilt "); Serial.print(tilt);
    Serial.println(failsafe ? " deg - BATTERY FAILSAFE: throttle capped, auto-land" : " deg - holding altitude, rotors correcting");
    if (failsafe) delay(900);
  }` : `if (tilt != lastTilt) {
    lastTilt = tilt;
    Serial.print("Tilt "); Serial.print(tilt); Serial.print(" deg  Left rotors "); Serial.print(left);
    Serial.print("  Right rotors "); Serial.print(right); Serial.println(" (stabilising, simulated)");
  }`}
  delay(500);
}
`;
      return finish(t, meta, code, [n === 58
        ? "Simulation only: RC throttle + BNO055 IMU tilt correction — left/right rotors counter-correct against tilt. No drone build, no flight, no LiPo."
        : "Simulation only: ESP32 altitude-hold model — throttle sets held altitude, tilt is corrected, and pushing throttle past the limit triggers a battery failsafe cap + auto-land message. No drone build or flight."]);
    }
    case 59: case 60: {
      t = bench("esp32");
      if (n === 60) sensor(t, "imu", "Crash Sensor IMU (sim)", 2.7, -2.15, 512, "° tilt", -45, 45);
      module_(t, "gps_module", "GPS (virtual)", 2.7, n === 60 ? -0.8 : -2.0, 720, "D10");
      module_(t, "gsm_module", "GSM Alert (virtual)", 2.7, 0.55, 680, "D12");
      // IMU INT (GPIO27/D12) would fight GSM TXD on D12: unused, unwire.
      if (n === 60) t.b.wires = t.b.wires.filter((w) => w.from.pin !== "INT" && w.to.pin !== "INT");
      oled(t, 4.05, -1.2);
      led(t, "D9", "red", 4.15, 0.55, "Alert LED");
      buzzer(t, "D8", 4.15, 1.8);
      const code = n === 59
        ? `// #59 GPS Vehicle Tracking — virtual GPS, no real location or network
#include <SoftwareSerial.h>
SoftwareSerial gpsLink(10, 11);
SoftwareSerial gsmLink(12, 13);
${OLED_DECLS}
int lastSats = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); gpsLink.begin(9600); gsmLink.begin(9600); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("GPS fix locked (simulated) - slide GPS signal down to lose fix"); }
void loop() {
  int sats = -999;
  if (gpsLink.available()) { sats = map(constrain(gpsLink.read(), 0, 255), 0, 255, 0, 12); }
  int gsm = -999;
  if (gsmLink.available()) { gsm = map(constrain(gsmLink.read(), 0, 255), 0, 255, 0, 100); }
  display.clearDisplay(); display.setCursor(0, 0);
  if (sats < -900) {
    digitalWrite(9, LOW); tone(8, 880);
    display.println("GPS UNKNOWN");
    if (lastSats != -999) { lastSats = -999; Serial.println("GPS UNKNOWN - no packet, position never guessed"); }
  } else {
    bool fix = sats >= 4;
    digitalWrite(9, fix ? HIGH : LOW);
    if (fix) { noTone(8); } else { tone(8, 880); }
    display.print("Sats: "); display.println(sats);
    display.println(fix ? "FIX OK (sim)" : "NO FIX");
    display.print("GSM: "); display.print(gsm); display.println("%");
    if (sats != lastSats) { lastSats = sats; Serial.print("Simulated fix: "); Serial.print(sats); Serial.print(" sats, GSM "); Serial.print(gsm); Serial.println(fix ? "% FIX OK - LED on" : "% NO FIX - buzzer alert, no coordinates invented"); }
  }
  display.display();
  delay(650);
}
`
        : `// #60 Accident Detection — simulated impact, virtual alert, nothing sent
#include <Wire.h>
#include <Adafruit_BNO055.h>
Adafruit_BNO055 imu;
#include <SoftwareSerial.h>
SoftwareSerial gpsLink(10, 11);
SoftwareSerial gsmLink(12, 13);
${OLED_DECLS}
int lastTilt = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); Wire.begin(); imu.begin(); gpsLink.begin(9600); gsmLink.begin(9600); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Driving normal - slide Crash Sensor tilt hard"); }
void loop() {
  int tilt = (int)imu.getTilt();
  int impact = map(constrain(abs(tilt), 0, 45), 0, 45, 0, 100);
  int gps = -999;
  if (gpsLink.available()) { gps = map(constrain(gpsLink.read(), 0, 255), 0, 255, 0, 100); }
  bool crash = impact > 70;
  digitalWrite(9, crash ? HIGH : LOW);
  if (crash) { tone(8, 1500); } else { noTone(8); }
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Impact: "); display.print(impact); display.println("%");
  display.println(crash ? "CRASH ALERT (sim)" : "Driving normal");
  display.display();
  if (tilt != lastTilt) {
    lastTilt = tilt;
    Serial.print("Impact "); Serial.print(impact); Serial.print("% GPS signal "); Serial.print(gps);
    Serial.println(crash ? "% - CRASH (simulated), virtual alert prepared, nothing sent" : "% - normal driving (simulated)");
  }
  delay(550);
}
`;
      return finish(t, meta, code, ["Virtual GPS/GSM UART packet models only — no real location, coordinates, network or message. GPS D10/D11, GSM D12/D13."]);
    }
    case 62: {
      t = bench();
      sensor(t, "ir_sensor", "Conveyor Item Sensor", 2.7, -2.15, 120, "% item", 0, 100, "D2");
      actuator(t, "dc_motor", "Conveyor Motor", "D9", 2.7, -0.65);
      servo(t, "D10", 4.15, -1.5, "Sorter Arm Servo");
      oled(t, 4.05, 0.15);
      led(t, "D11", "green", 4.15, 1.6, "Factory Status LED");
      const code = `// #62 Digital Twin of a Mini Factory — simulated twin dashboard
#include <Servo.h>
Servo sorter;
${OLED_DECLS}
int items = 0; bool wasItem = false;
void setup() { sorter.attach(10); sorter.write(20); pinMode(9, OUTPUT); pinMode(11, OUTPUT); pinMode(2, INPUT); ${OLED_SETUP}
  Serial.begin(9600); display.println("Items: 0"); display.println("Twin: waiting"); display.display(); Serial.println("Conveyor stopped - slide Item Sensor up"); }
void loop() {
  bool present = digitalRead(2) == LOW;
  analogWrite(9, present ? 170 : 0);
  digitalWrite(11, present ? HIGH : LOW);
  if (present && !wasItem) {
    items = items + 1;
    sorter.write(110); delay(450); sorter.write(20);
    display.clearDisplay(); display.setCursor(0, 0);
    display.print("Items: "); display.println(items);
    display.println("Twin: sorted OK");
    display.display();
    Serial.print("Digital twin: item "); Serial.print(items); Serial.println(" counted and sorted (simulated)");
  }
  wasItem = present;
  delay(200);
}
`;
      return finish(t, meta, code, ["Conveyor stopped at Run; item sensor starts it, counts and sorts — OLED is the digital-twin dashboard model (simulated, no real factory link)."]);
    }
    case 63: { // Arena GPIO27 correction: token button real ESP32 = GPIO27 (sim logical D12), never GPIO12.
      t = bench("esp32");
      // Trig/echo on D4/D5 so OLED keeps real I2C GPIO21/22.
      ultrasonic(t, 2.55, -2.15, 160, "D4", "D5");
      button(t, "D12", 2.7, -0.6, "Access Token Button");
      servo(t, "D9", 4.2, -1.35, "Gate Servo");
      led(t, "D10", "green", 4.15, -0.35, "FREE LED");
      led(t, "D11", "red", 4.15, 0.85, "FULL LED");
      oled(t, 4.05, 2.05);
      const code = `// #63 Smart Parking — SAFER LOGIC: unknown/full never opens the gate.
// Slot free (distance > 80 cm) + token button = gate opens.
#include <Servo.h>
Servo gate;
${OLED_DECLS}
int lastDistance = -9999;
bool wasToken = false;
void setup() { gate.attach(9); gate.write(0); pinMode(10, OUTPUT); pinMode(11, OUTPUT); pinMode(12, INPUT_PULLUP); pinMode(4, OUTPUT); pinMode(5, INPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Slot FREE, gate closed - press Access Token Button"); }
void loop() {
${ULTRA_READ.replaceAll("7", "4").replaceAll("6", "5")}
  bool freeSlot = known && distance > 80;
  display.clearDisplay(); display.setCursor(0, 0);
  if (known) { display.print("Slot: "); display.print(distance); display.println(" cm"); } else { display.println("Slot: UNKNOWN"); }
  display.println(!known ? "UNKNOWN" : freeSlot ? "FREE" : "FULL");
  display.display();
  digitalWrite(10, freeSlot ? HIGH : LOW);
  digitalWrite(11, freeSlot ? LOW : HIGH);
  if (distance != lastDistance) {
    lastDistance = distance;
    if (known) { Serial.print("Slot "); Serial.print(distance); Serial.print(" cm - "); Serial.println(freeSlot ? "FREE" : "FULL"); }
    else { Serial.println("Slot UNKNOWN - no echo, gate CLOSED + inhibited (never FREE)"); }
  }
  bool token = digitalRead(12) == LOW;
  if (token && !wasToken) {
    if (freeSlot) {
      Serial.println("Valid token + free slot - GATE OPEN");
      gate.write(95); delay(1800); gate.write(0);
      Serial.println("Gate closed again");
    } else {
      Serial.println(known ? "Token presented but slot FULL - gate stays CLOSED (inhibited)" : "Token presented but slot UNKNOWN - gate stays CLOSED (inhibited)");
    }
  }
  wasToken = token;
  delay(350);
}
`;
      return finish(t, meta, code, ["Safer logic: gate opens only for a known-free slot plus token; full/unknown keeps it closed and inhibited. The #63 safer panel tests no-echo UNKNOWN."]);
    }
    case 68: {
      t = bench("esp32");
      const ina = t.b.add("ina219_current", 2.7, -2.15, { label: "INA219 Energy Monitor", value: 400, unit: "mA", vmin: 0, vmax: 3000 });
      t.b.wire(t.bb, `+${nextRail()}`, ina, "VCC", "#e63946");
      t.b.wire(t.ard, "GPIO21", ina, "SDA", "#2d7bff");
      t.b.wire(t.ard, "GPIO22", ina, "SCL", "#9b5de5");
      t.b.wire(ina, "GND", t.bb, `-${nextRail()}`, "#111111");
      const loadBat = t.b.add("battery", 2.7, -0.75, { label: "Load Battery Pack" });
      const loadLed = t.b.add("led", 4.15, -1.6, { color: "white", label: "Monitored Load LED" });
      const loadRes = t.b.add("resistor", 2.85, -1.6, { resistance: 220 });
      t.b.wire(loadBat, "+", ina, "VIN+", "#e63946");
      t.b.wire(ina, "VIN-", loadRes, "A", "#f4a261");
      t.b.wire(loadRes, "B", loadLed, "anode", "#f4a261");
      t.b.wire(loadLed, "cathode", t.bb, `-${nextRail()}`, "#111111");
      t.b.wire(loadBat, "-", t.bb, `-${nextRail()}`, "#111111");
      module_(t, "lora_module", "IoT Link (virtual)", 2.7, 0.6, 720, "D10");
      oled(t, 4.05, -0.15);
      led(t, "D9", "amber", 4.15, 1.15, "High Usage LED");
      const uart = uartReadCode(0, 100);
      const code = `// #68 IoT Smart Energy Monitoring — low-voltage INA219 model, virtual link
#include <Wire.h>
#include <Adafruit_INA219.h>
Adafruit_INA219 ina219;
${uart.decls}
${OLED_DECLS}
int lastMa = -1;
void setup() { pinMode(9, OUTPUT); Wire.begin(); ina219.begin(); ${uart.setup}
  ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Normal use - slide INA219 current up. Low-voltage model, never mains"); }
void loop() {
  int ma = (int)ina219.getCurrent_mA();
  float volts = ina219.getBusVoltage_V();
  float watts = volts * ma / 1000;
  int signal = ${uart.expr};
  bool high = watts > 8;
  digitalWrite(9, high ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Power: "); display.print(watts); display.println(" W");
  display.println(high ? "HIGH USAGE" : "Normal use");
  display.display();
  if (ma != lastMa) {
    lastMa = ma;
    Serial.print("Energy: "); Serial.print(volts); Serial.print("V x "); Serial.print(ma);
    Serial.print("mA = "); Serial.print(watts); Serial.print(" W, IoT signal "); Serial.print(signal);
    Serial.println("% (simulated low-voltage model)");
  }
  delay(600);
}
`;
      return finish(t, meta, code, ["INA219 shunt VIN+/VIN− in series with the load measures current; bus voltage × current = watts. Low-voltage simulated model only — never mains measurement."]);
    }
    case 69: {
      t = bench("esp32");
      button(t, "D13", 2.7, -2.0, "SOS Button"); // D13: LoRa AUX owns D12
      module_(t, "lora_module", "LoRa Radio (virtual)", 2.7, -0.6, 780, "D10");
      buzzer(t, "D8", 4.15, -1.4);
      led(t, "D9", "red", 4.15, -0.05, "SOS LED");
      oled(t, 4.05, 1.35);
      const uart = uartReadCode(0, 100);
      const code = `// #69 LoRa Emergency Communication — virtual radio, nothing transmitted
${uart.decls}
${OLED_DECLS}
bool wasPressed = false;
void setup() { pinMode(13, INPUT_PULLUP); pinMode(8, OUTPUT); pinMode(9, OUTPUT); ${uart.setup}
  ${OLED_SETUP}
  Serial.begin(9600); display.println("LoRa ready (sim)"); display.display(); Serial.println("Press SOS Button once"); }
void loop() {
  bool pressed = digitalRead(13) == LOW;
  if (pressed && !wasPressed) {
    int signal = ${uart.expr};
    display.clearDisplay(); display.setCursor(0, 0);
    display.println(signal >= 20 ? "SOS SENT (sim)" : "SOS QUEUED");
    display.print("Signal: "); display.print(signal); display.println("%");
    display.display();
    Serial.print(signal >= 20 ? "SOS packet sent via virtual LoRa, signal " : "SOS FAILED - signal too weak, packet QUEUED not sent, signal ");
    Serial.print(signal); Serial.println("% - nothing really transmitted");
    for (int i = 0; i < 3; i++) { digitalWrite(9, HIGH); tone(8, 1200); delay(250); digitalWrite(9, LOW); noTone(8); delay(180); }
  }
  wasPressed = pressed;
  delay(120);
}
`;
      return finish(t, meta, code, ["One SOS press sends one simulated LoRa packet only if signal is 20% or more; at 0% signal the SOS fails and queues — it is never shown as sent. Slide the LoRa signal down and press to see the failure. No real radio transmission."]);
    }
    case 71: {
      t = bench("esp32");
      sensor(t, "soil_moisture", "Soil Moisture", 2.7, -2.15, 620, "% wet", 0, 100);
      ultrasonic(t, 2.7, -0.7, 90);
      actuator(t, "water_pump", "Irrigation Pump", "D8", 4.15, -2.0);
      driverAndMotors(t);
      const code = `// #71 Autonomous Smart Agriculture Rover — simulated rover model
int lastState = -1;
bool watered = false;
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(10, OUTPUT); pinMode(7, OUTPUT); pinMode(6, INPUT); Serial.begin(9600); Serial.println("Soil OK, rover driving - slide soil down or distance near"); }
void loop() {
  int soil = map(1023 - analogRead(A0), 0, 1023, 0, 100);
${ULTRA_READ}
  if (soil >= 50) watered = false;
  int state = (!known || distance < 30) ? 0 : (soil < 35 && !watered) ? 1 : 2;
  if (state == 0) {
    analogWrite(9, 0); analogWrite(10, 0); digitalWrite(8, LOW);
    if (state != lastState) { Serial.println(known ? "Obstacle - rover STOP (fail-safe)" : "Distance UNKNOWN - rover STOP (fail-safe)"); }
  } else if (state == 1) {
    analogWrite(9, 0); analogWrite(10, 0); digitalWrite(8, HIGH);
    Serial.print("Dry soil "); Serial.print(soil); Serial.println("% - watering this spot (3 s burst)");
    delay(3000); digitalWrite(8, LOW);
    watered = true;
    Serial.println("Watered - rover moves on");
  } else {
    digitalWrite(8, LOW);
    analogWrite(9, 170); analogWrite(10, 170);
    if (state != lastState) { Serial.print("Soil "); Serial.print(soil); Serial.println("% OK - rover drives to next row"); }
  }
  lastState = state;
  delay(500);
}
`;
      return finish(t, meta, code, ["Rover logic: obstacle = stop, dry soil = water, else drive. Slide soil + distance to see each state (simulated rover)."]);
    }
    default:
      return null;
  }
}

const SENSOR_SPECS: Record<number, SensorSpec> = {
  8: { type: "ldr", label: "Light Sensor", unit: "% light", min: 0, max: 100, threshold: 25, below: true, initial: 700, onMsg: "DARK - alert!", offMsg: "Safe light" },
  9: { type: "sound_sensor", label: "Sound Sensor", unit: "% sound", min: 0, max: 100, threshold: 60, below: false, initial: 180, onMsg: "CLAP! Light ON", offMsg: "Quiet" },
  10: { type: "mq2_gas", label: "Smoke Sensor MQ-2 (sim)", unit: "% smoke", min: 0, max: 100, threshold: 55, below: false, initial: 200, onMsg: "Smoke found - alert", offMsg: "No smoke" },
  11: { type: "ir_sensor", label: "IR Visitor Sensor", unit: "% near", min: 0, max: 100, threshold: 60, below: false, initial: 120, onMsg: "WOOF WOOF!", offMsg: "No visitor" },
  16: { type: "soil_moisture", label: "Soil Moisture", unit: "% wet", min: 0, max: 100, threshold: 30, below: true, initial: 620, onMsg: "Soil DRY - water!", offMsg: "Soil happy" },
  17: { type: "ldr", label: "Beam Receiver LDR (safe model)", unit: "% beam", min: 0, max: 100, threshold: 35, below: true, initial: 800, onMsg: "BEAM BROKEN!", offMsg: "Beam intact" },
  25: { type: "rain_sensor", label: "Rain Sensor", unit: "% wet", min: 0, max: 100, threshold: 50, below: false, initial: 150, onMsg: "RAINING!", offMsg: "No rain" },
  30: { type: "temp_humidity", label: "Temperature", unit: "C", min: 0, max: 50, threshold: 35, below: false, initial: 532, onMsg: "TOO HOT!", offMsg: "Temp normal" },
  34: { type: "pir_sensor", label: "PIR Motion", unit: "% motion", min: 0, max: 100, threshold: 55, below: false, initial: 120, onMsg: "MOTION!", offMsg: "All quiet" },
  39: { type: "photodiode_sensor", label: "Turbidity Optical Sensor (model)", unit: "% clear", min: 0, max: 100, threshold: 45, below: true, initial: 800, onMsg: "Water murky", offMsg: "Water clear" },
};

export function buildLessonProject(no: number): Project {
  const meta = CATALOGUE71.find((l) => l.no === no) ?? CATALOGUE71[0]!;
  const spec = SENSOR_SPECS[no];
  // Lessons are authored in logical roles; ESP32 lessons land on native
  // GPIO pins via migration (Uno lessons unchanged).
  if (spec) return migrateProjectPins(sensorLesson(meta, spec));
  const built = custom(meta);
  if (built) return migrateProjectPins(built);
  // Fallback (should not happen): honest sensor model, never a dead button.
  return migrateProjectPins(sensorLesson(meta, { type: "ir_sensor", label: "Sensor", unit: "%", min: 0, max: 100, threshold: 60, below: false, initial: 300, onMsg: "Triggered", offMsg: "Normal" }));
}

export function lessonWiringSteps(project: Project): string[] {
  const byId = new Map(project.components.map((c) => [c.id, c]));
  return project.wires.map((w) => {
    const f = byId.get(w.from.comp);
    const t = byId.get(w.to.comp);
    return `${f ? compLabel(f) : "?"} ${w.from.pin} → ${t ? compLabel(t) : "?"} ${w.to.pin}`;
  });
}

export const LESSONS71: Lesson71[] = CATALOGUE71.map((meta) => {
  const sim = SIMULATED.has(meta.no);
  const hold = meta.priority.startsWith("HOLD");
  // Lesson-specific Mentor text derived from the ACTUAL bench build:
  // real part labels, the lesson's own explanation (default state +
  // exact interaction + threshold), never a generic template and
  // never catalogue parts that are not on the bench.
  const probe = buildLessonProject(meta.no);
  // Exact variant first (boss 2026-12-24): goal/reflect name the
  // exact take-this-part variant (Breadboard · full-size 830pt,
  // Buzzer · active 5V, Resistor 220 ohm), never a bare generic.
  const benchParts = [...new Set(probe.components.map((c) => exactPartName(c)))];
  const inputs = probe.components
    .filter((c) => c.props.unit !== undefined || ["pushbutton", "switch", "toggle_switch", "potentiometer", "solar_panel", "ultrasonic_hcsr04"].includes(c.type))
    .map((c) => compLabel(c));
  const outputs = probe.components
    .filter((c) => ["led", "buzzer", "speaker", "servo", "dc_motor", "fan", "water_pump", "oled_ssd1306", "relay", "electromagnet"].includes(c.type))
    .map((c) => compLabel(c));
  const how = (probe.explanation ?? []).filter((line) => !line.startsWith("Simulated model:") && !line.startsWith("Move the sliders"));
  const interaction = how[0] ?? "Press Run, watch the normal state, then change one input.";
  const inputList = [...new Set(inputs)].join(", ") || "the bench control";
  const outputList = [...new Set(outputs)].join(", ") || "Serial Monitor";
  return {
    // Stored/search parts are the exact bench names too — the
    // static catalogue71 labels stay as source metadata only.
    meta: { ...meta, parts: benchParts },
    model: sim ? "simulated" : "wired",
    goal: `“${meta.title}”: build it with ${benchParts.slice(0, 5).join(", ")}. ${interaction}`,
    predict: `Before Run: “${meta.title}” starts in its normal state. Predict what ${outputList} will do when you change ${inputList} — and at what point it switches.`,
    reflect: `In “${meta.title}”, what exactly changed when ${inputList} crossed its threshold? Which part on your bench (${benchParts.slice(0, 4).join(", ")}) proved it, and what must a teacher check before powering the real hardware?`,
    assessment: [
      { question: `Which parts on your bench sense the input in "${meta.title}"?`, answer: `${inputList}. These are the actual bench parts; the slider/button stands in for the real-world change.` },
      { question: `What output proves "${meta.title}" is working?`, answer: `${outputList} changes exactly as the wiring and ready code say, and Serial Monitor names the same state. ${interaction}` },
      { question: hold || sim ? "Why is this lesson a simulated model?" : "What safety rule applies before a real build?", answer: hold || sim ? `Safety: ${meta.safety}. The simulation teaches the logic without the hazard, network or account — nothing connects to a real service.` : `${meta.safety}. Low-voltage only, teacher-supervised, check polarity and resistor before power.` },
    ],
    build: () => buildLessonProject(meta.no),
  };
});
