// 30 ready projects for the KRIYAAVID Circuit Lab Project Library.
// Original clean-room code. Each project loads a pre-wired circuit +
// matching sketch.ino using the existing part types, runs
// with truthful Serial/output, and is simulated safely (virtual
// sensors/modules, no real network, accounts or student data).
// Std 3–12 · Bengaluru, Karnataka, India · kriyaavid@gmail.com.

import { Builder, LCD_DECLS, LCD_SETUP, OLED_DECLS, OLED_SETUP, pinDefs, type Comp, type CompType, type Project } from "./circuit";
import { exactPartName } from "./partCatalog";

export interface Project30 {
  title: string;
  band: string;
  goal: string;
  parts: string[];
  wiring: string[];
  challenge: string;
  /** Card promise: what Run visibly does. */
  expected?: string;
  build: () => Project;
}

interface Bench { b: Builder; ard: Comp; bb: Comp; rail: number }
function bench(): Bench {
  const b = new Builder();
  const { arduino, breadboard } = b.base();
  return { b, ard: arduino, bb: breadboard, rail: 3 };
}
function rail(t: Bench): number { t.rail = t.rail >= 14 ? 3 : t.rail + 1; return t.rail; }
function power(t: Bench, c: Comp): void {
  // OV7670 3V3 pin takes board 3.3V only; other named modules take the
  // 5V rail on their real power silk (VCC/VIN/VDD/VS/+5V/+ via alias).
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
  return c;
}
function i2cDisplay(t: Bench, type: CompType, label: string, x: number, z: number): Comp {
  const c = t.b.add(type, x, z, { label });
  power(t, c);
  t.b.wire(t.ard, "A4", c, "SDA", "#2d7bff");
  t.b.wire(t.ard, "A5", c, "SCL", "#9b5de5");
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
  // Real H-bridge wiring: PWM logic D9/D10 -> IN1/IN3 (speed),
  // IN2/IN4 LOW (forward), OUT1-OUT4 carry motor current.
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
function finish(t: Bench, title: string, code: string, how: string[]): Project {
  return t.b.finish(title, code, [
    ...how,
    "Press ▶ Run, move the sliders / tap the buttons under the bench while it runs, then edit sketch.ino and Run again.",
  ]);
}

const PROJECTS30_RAW: Project30[] = [
  {
    title: "Blink Star LED", band: "Std 3–5",
    goal: "Make an LED blink like a star and print every blink to Serial.",
    parts: ["Controller Board", "Breadboard", "LED", "220Ω Resistor"],
    wiring: ["D9 → 220Ω resistor → LED anode (+).", "LED cathode (−) → breadboard − rail → GND."],
    challenge: "Change delay(500) to make a fast blink, then a slow blink. Which is easier to count?",
    expected: "Run → the yellow star LED blinks ON/OFF every half second and Serial prints Star ON / Star OFF.",
    build: () => {
      const t = bench();
      led(t, "D9", "yellow", 4.15, -1.0, "Star LED");
      return finish(t, "Blink Star LED", `// Blink Star LED — KRIYAAVID (Std 3-5)
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Star ready"); }
void loop() {
  digitalWrite(9, HIGH); Serial.println("Star ON");
  delay(500);
  digitalWrite(9, LOW); Serial.println("Star OFF");
  delay(500);
}
`, ["The resistor limits current so the LED cannot burn out."]);
    },
  },
  {
    title: "Button Torch", band: "Std 3–5",
    goal: "Press the button to light the torch LED; release to switch it off.",
    parts: ["Controller Board", "Breadboard", "LED", "220Ω Resistor", "Pushbutton"],
    wiring: ["Button: D2 → leg A, leg B → GND (INPUT_PULLUP).", "LED: D9 → 220Ω → anode, cathode → GND."],
    challenge: "Make the torch stay ON after one press and OFF after the next (a latch).",
    expected: "Run → torch LED is OFF at rest; hold the torch button and it lights, release and it goes OFF. Serial names each change.",
    build: () => {
      const t = bench();
      led(t, "D9", "white", 4.15, -1.2, "Torch LED");
      button(t, "D2", 4.15, 0.8, "Torch Button");
      return finish(t, "Button Torch", `// Button Torch — KRIYAAVID (Std 3-5)
bool wasPressed = false;
void setup() { pinMode(9, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Torch OFF - hold the torch button"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  digitalWrite(9, pressed ? HIGH : LOW);
  if (pressed != wasPressed) { wasPressed = pressed; Serial.println(pressed ? "Torch ON" : "Torch OFF - hold the button"); }
  delay(80);
}
`, ["INPUT_PULLUP keeps D2 HIGH until the button pulls it to GND."]);
    },
  },
  {
    title: "Pot Dimmer Lamp", band: "Std 3–5",
    goal: "Turn the potentiometer knob to dim and brighten the lamp with PWM.",
    parts: ["Controller Board", "Breadboard", "Potentiometer", "LED", "220Ω Resistor"],
    wiring: ["Potentiometer VCC → 5V rail, OUT → A0, GND → GND rail.", "LED: D9 (PWM) → 220Ω → anode, cathode → GND."],
    challenge: "Print the brightness percent and make the lamp fully OFF below 10%.",
    expected: "Run → Serial prints knob and brightness; turn the dimmer knob and the amber lamp dims and brightens smoothly.",
    build: () => {
      const t = bench();
      const pot = t.b.add("potentiometer", 3.0, -1.8, { label: "Dimmer Knob", value: 560 });
      power(t, pot);
      t.b.wire(pot, "OUT", t.ard, "A0", "#ffd60a");
      led(t, "D9", "amber", 4.15, 0.4, "Lamp LED");
      return finish(t, "Pot Dimmer Lamp", `// Pot Dimmer Lamp — KRIYAAVID (Std 3-5)
int lastBrightness = -1;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Turn the dimmer knob"); }
void loop() {
  int knob = analogRead(A0);
  int brightness = map(knob, 0, 1023, 0, 255);
  analogWrite(9, brightness);
  if (brightness != lastBrightness) { lastBrightness = brightness; Serial.print("Knob "); Serial.print(knob); Serial.print("  Brightness "); Serial.println(brightness); }
  delay(150);
}
`, ["analogWrite PWM switches the LED very fast; more ON-time looks brighter."]);
    },
  },
  {
    title: "Buzzer Doorbell", band: "Std 3–5",
    goal: "Ring a two-note doorbell when the button is pressed.",
    parts: ["Controller Board", "Breadboard", "Pushbutton", "Buzzer", "LED", "220Ω Resistor"],
    wiring: ["Button D2 → GND when pressed.", "Buzzer + → D8, − → GND. LED on D9 through 220Ω."],
    challenge: "Compose a 4-note tune with tone() frequencies you choose.",
    expected: "Run → quiet at rest; press the doorbell button for a two-note ring, door LED ON, and Serial names the ring.",
    build: () => {
      const t = bench();
      button(t, "D2", 3.0, -1.8, "Doorbell Button");
      buzzer(t, "D8", 4.15, -0.4);
      led(t, "D9", "green", 4.15, 1.2, "Door LED");
      return finish(t, "Buzzer Doorbell", `// Buzzer Doorbell — KRIYAAVID (Std 3-5)
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Press the doorbell"); }
void loop() {
  if (digitalRead(2) == LOW) {
    Serial.println("Ding-dong! Someone is at the door");
    digitalWrite(9, HIGH);
    tone(8, 880); delay(300);
    tone(8, 659); delay(450);
    noTone(8); digitalWrite(9, LOW);
    while (digitalRead(2) == LOW) { delay(60); }
    Serial.println("Doorbell ready - press again");
  }
  delay(80);
}
`, ["tone(pin, frequency) makes the buzzer sing; noTone stops it."]);
    },
  },
  {
    title: "Traffic Light Mini", band: "Std 3–5",
    goal: "Run a red–amber–green traffic sequence in the right order.",
    parts: ["Controller Board", "Breadboard", "Traffic Light Module"],
    wiring: ["Module R → D8, Y → D9, G → D10, GND → GND rail.", "In real life each colour also needs a 220Ω resistor."],
    challenge: "Add a pedestrian phase: all red for 3 seconds every cycle.",
    expected: "Run → traffic LEDs cycle GREEN → AMBER → RED in order, with Serial naming each phase.",
    build: () => {
      const t = bench();
      const tl = t.b.add("traffic_light_module", 3.6, -0.8, { label: "Traffic Light" });
      t.b.wire(t.ard, "D8", tl, "R", "#e63946");
      t.b.wire(t.ard, "D9", tl, "Y", "#ffd60a");
      t.b.wire(t.ard, "D10", tl, "G", "#2ec46b");
      t.b.wire(tl, "GND", t.bb, `-${rail(t)}`, "#111111");
      return finish(t, "Traffic Light Mini", `// Traffic Light Mini — KRIYAAVID (Std 3-5)
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(10, OUTPUT); Serial.begin(9600); }
void loop() {
  digitalWrite(10, HIGH); digitalWrite(9, LOW); digitalWrite(8, LOW);
  Serial.println("GREEN - go"); delay(2000);
  digitalWrite(10, LOW); digitalWrite(9, HIGH);
  Serial.println("AMBER - slow down"); delay(800);
  digitalWrite(9, LOW); digitalWrite(8, HIGH);
  Serial.println("RED - stop"); delay(2000);
}
`, ["Only one colour is ON at a time — the code switches the others OFF."]);
    },
  },
  {
    title: "Rainbow RGB Mixer", band: "Std 3–5",
    goal: "Mix red, green and blue light to make new colours.",
    parts: ["Controller Board", "Breadboard", "RGB LED", "3× 220Ω Resistors"],
    wiring: ["D3 → 220Ω → R, D5 → 220Ω → G, D6 → 220Ω → B (all PWM).", "RGB common GND → GND rail."],
    challenge: "Mix your school colour and write down its R, G, B numbers.",
    expected: "Run → the RGB LED cycles mixed colours and Serial prints each colour with its R, G, B numbers.",
    build: () => {
      const t = bench();
      const rgb = t.b.add("rgb_led", 4.15, -0.6, { label: "RGB LED" });
      const chans: Array<[string, string, number]> = [["D3", "R", -1.9], ["D5", "G", -0.6], ["D6", "B", 0.7]];
      for (const [pin, chan, z] of chans) {
        const res = t.b.add("resistor", 2.8, z, { resistance: 220 });
        t.b.wire(t.ard, pin, res, "A", "#ffd60a");
        t.b.wire(res, "B", rgb, chan, "#f4a261");
      }
      t.b.wire(rgb, "GND", t.bb, `-${rail(t)}`, "#111111");
      return finish(t, "Rainbow RGB Mixer", `// Rainbow RGB Mixer — KRIYAAVID (Std 3-5)
void colour(int r, int g, int b, String name) {
  analogWrite(3, r); analogWrite(5, g); analogWrite(6, b);
  Serial.print(name); Serial.print("  R="); Serial.print(r);
  Serial.print(" G="); Serial.print(g); Serial.print(" B="); Serial.println(b);
  delay(900);
}
void setup() { Serial.begin(9600); Serial.println("Mixing colours"); }
void loop() {
  colour(255, 0, 0, "Red");
  colour(255, 140, 0, "Orange");
  colour(0, 255, 0, "Green");
  colour(0, 120, 255, "Sky blue");
  colour(160, 0, 255, "Purple");
  colour(255, 255, 255, "White");
}
`, ["Each channel is a tiny LED; PWM mixes their brightness."]);
    },
  },
  {
    title: "Night Lamp (LDR)", band: "Std 6–8",
    goal: "Switch the lamp ON automatically when it gets dark.",
    parts: ["Controller Board", "Breadboard", "LDR Light Sensor", "LED", "220Ω Resistor", "OLED"],
    wiring: ["LDR VCC → 5V, OUT → A0, GND → GND.", "Lamp LED D9 through 220Ω. OLED SDA → A4, SCL → A5."],
    challenge: "Make the lamp fade in slowly as light falls instead of snapping ON.",
    expected: "Run → lamp OFF in daylight at rest; slide light down past the dark threshold and the lamp switches ON, OLED + Serial show the light level.",
    build: () => {
      const t = bench();
      sensor(t, "ldr", "Light Sensor", 2.95, -2.0, 700, "% light", 0, 100);
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.05, -0.55);
      led(t, "D9", "amber", 4.15, 0.95, "Night Lamp");
      return finish(t, "Night Lamp (LDR)", `// Night Lamp — KRIYAAVID (Std 6-8)
${OLED_DECLS}
int lastLight = -1;
void setup() { pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Day now, lamp OFF - slide light below 35%"); }
void loop() {
  int light = map(analogRead(A0), 0, 1023, 0, 100);
  bool dark = light < 35;
  digitalWrite(9, dark ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Light: "); display.print(light); display.println("%");
  display.println(dark ? "NIGHT - lamp ON" : "DAY - lamp OFF");
  display.display();
  if (light != lastLight) { lastLight = light; Serial.print("Light "); Serial.print(light); Serial.println(dark ? "% - NIGHT lamp ON" : "% - DAY lamp OFF"); }
  delay(350);
}
`, ["Starts in daylight with lamp OFF; slide light down to switch it on."]);
    },
  },
  {
    title: "Thirsty Plant Watering", band: "Std 6–8",
    goal: "Water the plant only when the soil is dry, with a safety cutoff.",
    parts: ["Controller Board", "Breadboard", "Soil Moisture Sensor", "Water Pump", "LED", "220Ω Resistor"],
    wiring: ["Soil sensor OUT → A0, VCC/GND to rails.", "Pump runs from a separate battery through a MOSFET driver; D9 only sends the signal. LED D8."],
    challenge: "Add a 10-second maximum watering time and a cooldown, like a safe real system.",
    expected: "Run → pump OFF when soil is moist at rest; slide soil moisture down to dry and the pump + watering LED run, with Serial naming soil %.",
    build: () => {
      const t = bench();
      sensor(t, "soil_moisture", "Soil Moisture", 2.95, -2.0, 620, "% moisture", 0, 100);
      plusLoad(t, "water_pump", "Water Pump", "D9", 4.15, -0.4);
      led(t, "D8", "blue", 4.15, 1.1, "Watering LED");
      return finish(t, "Thirsty Plant Watering", `// Thirsty Plant — KRIYAAVID (Std 6-8)
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); digitalWrite(9, LOW); Serial.begin(9600); Serial.println("Pump OFF (safe default). Slide soil moisture"); }
void loop() {
  int soil = map(1023 - analogRead(A0), 0, 1023, 0, 100);
  bool dry = soil < 35;
  digitalWrite(9, dry ? HIGH : LOW);
  digitalWrite(8, dry ? HIGH : LOW);
  static int lastSoil = -1;
  if (soil != lastSoil) { lastSoil = soil; Serial.print("Soil "); Serial.print(soil); Serial.println(dry ? "% - DRY, watering" : "% - moist enough, pump OFF"); }
  delay(400);
}
`, ["Soil AO falls as moisture rises, so code inverts it. Starts moist, pump OFF; slide moisture down to water."]);
    },
  },
  {
    title: "Ultrasonic Parking Helper", band: "Std 6–8",
    goal: "Beep faster as the car gets closer to the wall; UNKNOWN never means clear.",
    parts: ["Controller Board", "Breadboard", "Ultrasonic HC-SR04", "Buzzer", "LED", "220Ω Resistor"],
    wiring: ["Ultrasonic VCC/GND to rails, TRIG → D7, ECHO → D6.", "Buzzer + → D8. Warning LED D9 through 220Ω."],
    challenge: "Add three zones: far (silent), near (slow beep), stop (steady tone).",
    expected: "Run → clear and quiet at a safe distance; slide distance closer and beeps quicken with the stop LED, Serial prints distance in cm.",
    build: () => {
      const t = bench();
      ultrasonic(t, 3.0, -2.0, 90);
      buzzer(t, "D8", 4.15, -0.3);
      led(t, "D9", "red", 4.15, 1.1, "Stop LED");
      return finish(t, "Ultrasonic Parking Helper", `// Parking Helper — KRIYAAVID (Std 6-8)
int lastDistance = -9999;
void setup() { pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Clear now - slide distance below 25 cm"); }
void loop() {
${ULTRA_READ}
  if (!known) {
    digitalWrite(9, HIGH); noTone(8);
    if (lastDistance != -1) { lastDistance = -1; Serial.println("Distance UNKNOWN - STOP (never assume clear)"); }
    delay(300);
  } else if (distance < 25) {
    digitalWrite(9, HIGH); tone(8, 1000);
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance "); Serial.print(distance); Serial.println(" cm - STOP!"); }
    delay(250);
  } else {
    digitalWrite(9, LOW); noTone(8);
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance "); Serial.print(distance); Serial.println(" cm - keep coming"); }
    delay(350);
  }
}
`, ["pulseIn returns 0 = UNKNOWN when unwired; the helper fails safe and says STOP."]);
    },
  },
  {
    title: "PIR Room Light", band: "Std 6–8",
    goal: "Turn the room light ON when motion is detected.",
    parts: ["Controller Board", "Breadboard", "PIR Motion Sensor", "LED", "220Ω Resistor"],
    wiring: ["PIR VCC/GND to rails, OUT → D2.", "Room LED D9 through 220Ω."],
    challenge: "Keep the light ON for 5 seconds after the last motion.",
    expected: "Run → room light OFF with no motion; trigger the PIR motion slider and the light turns ON, Serial names motion/empty.",
    build: () => {
      const t = bench();
      sensor(t, "pir_sensor", "PIR Motion", 2.95, -2.0, 120, "% motion", 0, 100, "D2");
      led(t, "D9", "white", 4.15, 0.2, "Room Light");
      return finish(t, "PIR Room Light", `// PIR Room Light — KRIYAAVID (Std 6-8)
bool wasMotion = false;
void setup() { pinMode(2, INPUT); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Empty room, light OFF - slide PIR motion up"); }
void loop() {
  bool motion = digitalRead(2) == HIGH;
  digitalWrite(9, motion ? HIGH : LOW);
  if (motion != wasMotion) { wasMotion = motion; Serial.println(motion ? "Motion detected - light ON" : "No motion - light OFF"); }
  delay(150);
}
`, ["PIR OUT is digital: HIGH means movement (simulated by the slider)."]);
    },
  },
  {
    title: "Temperature Fan Controller", band: "Std 6–8",
    goal: "Start the fan when the room gets hot and show temperature on OLED.",
    parts: ["Controller Board", "Breadboard", "LM35 Temperature", "Fan", "OLED"],
    wiring: ["LM35 VCC/GND to rails, OUT → A0.", "Fan + → D9 (PWM), − → GND. OLED SDA A4, SCL A5."],
    challenge: "Make fan speed rise with temperature instead of only ON/OFF.",
    expected: "Run → fan OFF at a cool temperature; slide temperature up past the hot threshold and the fan starts, OLED + Serial show temperature.",
    build: () => {
      const t = bench();
      sensor(t, "lm35", "Temperature", 2.95, -2.0, 512, "°C", 0, 50);
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.05, -0.55);
      plusLoad(t, "fan", "Cooling Fan", "D9", 4.15, 1.0);
      return finish(t, "Temperature Fan Controller", `// Temperature Fan — KRIYAAVID (Std 6-8)
${OLED_DECLS}
int lastTemp = -1;
void setup() { pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Cool now, fan OFF - slide temperature above 32C"); }
void loop() {
  int temp = map(analogRead(A0), 0, 1023, 0, 50);
  bool hot = temp >= 32;
  analogWrite(9, hot ? 220 : 0);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Temp: "); display.print(temp); display.println(" C");
  display.println(hot ? "HOT - fan ON" : "Cool - fan OFF");
  display.display();
  if (temp != lastTemp) { lastTemp = temp; Serial.print("Temp "); Serial.print(temp); Serial.println(hot ? "C - HOT fan ON" : "C - cool fan OFF"); }
  delay(400);
}
`, ["Fan load runs from a separate battery through a MOSFET; D9 is only the signal. Starts cool."]);
    },
  },
  {
    title: "Servo Gate Opener", band: "Std 6–8",
    goal: "Open and close a gate smoothly with a servo motor.",
    parts: ["Controller Board", "Breadboard", "Servo SG90", "Pushbutton"],
    wiring: ["Servo SIG → D9, VCC → 5V rail, GND → GND rail.", "Button D2 → GND when pressed."],
    challenge: "Open the gate only while the button is held, close it on release.",
    expected: "Run → gate closed at rest; press the gate button and the servo sweeps smoothly open, waits, then closes. Serial prints Gate OPEN / Gate CLOSED.",
    build: () => {
      const t = bench();
      servo(t, "D9", 4.15, -1.2, "Gate Servo");
      button(t, "D2", 3.0, 0.6, "Gate Button");
      return finish(t, "Servo Gate Opener", `// Servo Gate — KRIYAAVID (Std 6-8)
#include <Servo.h>
Servo gate;
void setup() { gate.attach(9); pinMode(2, INPUT_PULLUP); Serial.begin(9600); gate.write(0); Serial.println("Gate closed - press button"); }
void loop() {
  if (digitalRead(2) == LOW) {
    Serial.println("Opening gate...");
    for (int a = 0; a <= 90; a += 5) { gate.write(a); delay(40); }
    Serial.println("Gate OPEN");
    delay(1200);
    for (int a = 90; a >= 0; a -= 5) { gate.write(a); delay(40); }
    Serial.println("Gate CLOSED - press again");
    while (digitalRead(2) == LOW) { delay(60); }
  }
  delay(80);
}
`, ["Servo angle is set with write(0..180); small steps make smooth motion."]);
    },
  },
  {
    title: "NeoPixel Party Strip", band: "Std 6–8",
    goal: "Light an addressable LED strip and cycle party patterns.",
    parts: ["Controller Board", "Breadboard", "LED Stick · 8 RGB Pixels", "Pushbutton"],
    wiring: ["Strip +5V (VCC) → 5V rail, DIN → D6, GND → GND rail.", "Button D2 changes pattern."],
    challenge: "Make a chasing pattern that moves one LED at a time.",
    expected: "Run → the 8-pixel LED stick cycles party patterns and Serial names the pattern; the pattern button changes it.",
    build: () => {
      const t = bench();
      const strip = t.b.add("neopixel_strip", 3.7, -1.4, { label: "LED Stick · 8 RGB Pixels" });
      power(t, strip);
      t.b.wire(t.ard, "D6", strip, "DIN", "#2ec46b");
      button(t, "D2", 3.0, 0.7, "Pattern Button");
      return finish(t, "NeoPixel Party Strip", `// NeoPixel Party Strip — KRIYAAVID (Std 6-8)
void setup() { pinMode(6, OUTPUT); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Party strip ready"); }
int lastPattern = 0;
void loop() {
  int pattern = digitalRead(2) == LOW ? 2 : 1;
  analogWrite(6, pattern == 1 ? 150 : 255);
  if (pattern != lastPattern) { lastPattern = pattern; Serial.println(pattern == 1 ? "Pattern 1: rainbow wave (simulated strip)" : "Pattern 2: bright party flash - hold button"); }
  delay(150);
}
`, ["DIN carries data to every LED in the strip; brightness here is PWM-simulated."]);
    },
  },
  {
    title: "LCD Weather Station", band: "Std 6–8",
    goal: "Show temperature and humidity on an LCD and Serial.",
    parts: ["Controller Board", "Breadboard", "Temp + Humidity Sensor", "LCD 16x2"],
    wiring: ["DHT22 sensor VCC/GND to rails, DATA → D2.", "LCD VCC/GND to rails, SDA → A4, SCL → A5."],
    challenge: "Add a heat alert LED when temperature passes 35°C.",
    expected: "Run → LCD and Serial both show live temperature and humidity from the DHT22 sliders; disconnect would read UNKNOWN, never a fake value.",
    build: () => {
      const t = bench();
      const weather = sensor(t, "temp_humidity", "Weather Sensor", 2.95, -2.0, 532, "°C", 0, 50, "D2", "DATA"); weather.props.value2 = 562;
      i2cDisplay(t, "lcd", "LCD 16x2", 4.05, -0.2);
      return finish(t, "LCD Weather Station", `// LCD Weather Station — KRIYAAVID (Std 6-8)
#include <DHT.h>
DHT dht(2, DHT22);
${LCD_DECLS}
int lastTemp = -999;
void setup() { Serial.begin(9600); dht.begin(); ${LCD_SETUP}
  Serial.println("Weather station ready - one DHT22 reads temp + humidity"); }
void loop() {
  float tempF = dht.readTemperature();
  float humF = dht.readHumidity();
  if (isnan(tempF) || isnan(humF)) { lcd.clear(); lcd.setCursor(0, 0); lcd.print("DHT UNKNOWN"); Serial.println("DHT UNKNOWN - check DATA D2 wiring/power"); delay(700); return; }
  int temp = (int)tempF;
  int hum = (int)humF;
  lcd.clear(); lcd.setCursor(0, 0);
  lcd.print("Temp: "); lcd.print(temp); lcd.print(" C");
  lcd.setCursor(0, 1);
  lcd.print("Hum: "); lcd.print(hum); lcd.print(" %");
  if (temp != lastTemp) { lastTemp = temp; Serial.print("Temp "); Serial.print(temp); Serial.print("C  Humidity "); Serial.print(hum); Serial.println("%"); }
  delay(600);
}
`, ["Temperature and humidity sliders under the bench are the DHT22 readings — LCD, Serial and sliders always agree."]);
    },
  },
  {
    title: "Keypad Door Lock", band: "Std 6–8",
    goal: "Unlock the servo bolt only when the correct key is chosen.",
    parts: ["Controller Board", "Breadboard", "Keypad", "Servo SG90", "Buzzer"],
    wiring: ["Keypad VCC/GND to rails, SCL → D12, SDO → D11 (2-wire serial; slider chooses the key).", "Servo SIG → D9. Buzzer + → D8."],
    challenge: "Lock again after 3 wrong keys and sound an alarm.",
    expected: "Run → bolt locked at rest; choose the correct key with the slider to unlock the servo bolt and beep, wrong keys stay locked in Serial.",
    build: () => {
      const t = bench();
      sensor(t, "keypad", "Keypad (key slider)", 2.95, -2.0, 0, "key", 0, 9, "D11");
      servo(t, "D9", 4.15, -0.5, "Lock Servo");
      buzzer(t, "D8", 4.15, 1.3);
      return finish(t, "Keypad Door Lock", `// Keypad Door Lock — KRIYAAVID (Std 6-8)
#include <Servo.h>
Servo lock;
TTP229 keypad(12, 11);
int lastKey = 0;
void setup() { lock.attach(9); lock.write(0); pinMode(8, OUTPUT); pinMode(12, OUTPUT); pinMode(11, INPUT); Serial.begin(9600); Serial.println("LOCKED - slide keypad to key 5"); }
void loop() {
  int key = keypad.getKey() - '0';
  if (key != lastKey && key != 0) {
    Serial.print("Key chosen: "); Serial.println(key);
    if (key == 5) {
      lock.write(90);
      tone(8, 1046, 180);
      Serial.println("Correct key - UNLOCKED");
    } else {
      lock.write(0);
      tone(8, 220, 180);
      Serial.println("Wrong key - stays LOCKED");
    }
  }
  lastKey = key;
  delay(150);
}
`, ["Starts LOCKED; slide to key 5 to unlock, another key re-locks."]);
    },
  },
  {
    title: "Joystick Crane", band: "Std 6–8",
    goal: "Steer two servos (base + arm) with a joystick.",
    parts: ["Controller Board", "Breadboard", "Joystick", "2× Servo SG90"],
    wiring: ["Joystick VCC/GND to rails, X → A0, Y → A1, SW → D2.", "Base servo SIG → D9, arm servo SIG → D10."],
    challenge: "Use the joystick button to open/close a gripper LED.",
    expected: "Run → move the joystick and the base + arm servos follow; Serial prints joystick X/Y and servo angles.",
    build: () => {
      const t = bench();
      const joy = t.b.add("joystick", 2.95, -1.7, { label: "Joystick", value: 512, value2: 512, unit: "%", vmin: 0, vmax: 100 });
      power(t, joy);
      t.b.wire(joy, "X", t.ard, "A0", "#ffd60a");
      t.b.wire(joy, "Y", t.ard, "A1", "#f4a261");
      t.b.wire(joy, "SW", t.ard, "D2", "#2d7bff");
      servo(t, "D9", 4.15, -0.6, "Base Servo");
      servo(t, "D10", 4.15, 0.9, "Arm Servo");
      return finish(t, "Joystick Crane", `// Joystick Crane — KRIYAAVID (Std 6-8)
#include <Servo.h>
Servo base;
Servo arm;
void setup() { base.attach(9); arm.attach(10); pinMode(2, INPUT_PULLUP); Serial.begin(9600); Serial.println("Move the joystick sliders"); }
void loop() {
  int x = map(analogRead(A0), 0, 1023, 0, 180);
  int y = map(analogRead(A1), 0, 1023, 0, 180);
  base.write(x); arm.write(y);
  static int lastX = -1;
  if (x != lastX) { lastX = x; Serial.print("Base "); Serial.print(x); Serial.print(" deg  Arm "); Serial.print(y); Serial.println(" deg"); }
  delay(250);
}
`, ["X steers the base, Y lifts the arm — two analog axes, two servos."]);
    },
  },
  {
    title: "Encoder Volume Knob", band: "Std 9–10",
    goal: "Read a rotary encoder direction and show level on a 7-segment display.",
    parts: ["Controller Board", "Breadboard", "Rotary Encoder", "7-Segment Display"],
    wiring: ["Encoder CLK → D2, DT → D3, SW → D4, VCC/GND to rails.", "7-segment segment a → D9 through 220Ω in real life, COM → GND rail (common cathode; a bare digit has no VCC/SIG pins)."],
    challenge: "Clamp the level between 0 and 9 and beep at the limits.",
    expected: "Run → turn the encoder knob/slider and the 7-segment level changes with direction, Serial prints the level.",
    build: () => {
      const t = bench();
      const enc = t.b.add("rotary_encoder", 2.95, -1.8, { label: "Encoder Knob", value: 560, unit: "%", vmin: 0, vmax: 100 });
      power(t, enc);
      t.b.wire(enc, "CLK", t.ard, "D2", "#ffd60a");
      t.b.wire(enc, "DT", t.ard, "D3", "#f4a261");
      t.b.wire(enc, "SW", t.ard, "D4", "#2d7bff");
      const seg = t.b.add("seven_segment", 4.15, 0.2, { label: "Level Display" });
      t.b.wire(t.ard, "D9", seg, "a", "#2ec46b");
      t.b.wire(seg, "COM", t.bb, `-${rail(t)}`, "#111111");
      return finish(t, "Encoder Volume Knob", `// Encoder Volume Knob — KRIYAAVID (Std 9-10)
Encoder knob(2, 3);
int lastLevel = -1;
bool wasSw = false;
void setup() { pinMode(2, INPUT); pinMode(3, INPUT); pinMode(4, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Turn the encoder (slider); press SW to reset"); }
void loop() {
  int level = map(constrain(knob.read(), 0, 1023), 0, 1023, 0, 9);
  bool sw = digitalRead(4) == LOW;
  if (sw && !wasSw) { Serial.println("Encoder button: level reset note (slide back to centre)"); }
  wasSw = sw;
  analogWrite(9, map(level, 0, 9, 0, 255));
  if (level != lastLevel) { lastLevel = level; Serial.print("Volume level "); Serial.println(level); }
  delay(200);
}
`, ["CLK/DT phase order tells the code which way the knob turned."]);
    },
  },
  {
    title: "Relay Smart Lamp", band: "Std 9–10",
    goal: "Switch a lamp load safely through a relay module.",
    parts: ["Controller Board", "Breadboard", "Relay Module", "LED Lamp", "220Ω Resistor", "Pushbutton"],
    wiring: ["Relay SIG → D8, VCC/GND to rails, COM → 5V rail.", "NO → 220Ω → LED anode, cathode → GND. Button D2."],
    challenge: "Add auto-off after 10 seconds, like a staircase timer.",
    expected: "Run → lamp OFF at rest; press the lamp button and the relay clicks the lamp load ON/OFF, Serial names the relay state.",
    build: () => {
      const t = bench();
      button(t, "D2", 2.9, -2.0, "Lamp Button");
      const relay = t.b.add("relay", 3.2, -0.4, { label: "Relay Module", variant: "5V coil" });
      t.b.wire(t.ard, "D8", relay, "SIG", "#ffd60a");
      power(t, relay);
      t.b.wire(t.bb, `+${rail(t)}`, relay, "COM", "#e63946");
      const lamp = t.b.add("led", 4.35, 1.15, { color: "white", label: "Lamp" });
      const res = t.b.add("resistor", 3.15, 1.15, { resistance: 220 });
      t.b.wire(relay, "NO", res, "A", "#f4a261");
      t.b.wire(res, "B", lamp, "anode", "#f4a261");
      t.b.wire(lamp, "cathode", t.bb, `-${rail(t)}`, "#111111");
      return finish(t, "Relay Smart Lamp", `// Relay Smart Lamp — KRIYAAVID (Std 9-10)
bool lampOn = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(8, OUTPUT); digitalWrite(8, LOW); Serial.begin(9600); Serial.println("Relay OFF - press button"); }
void loop() {
  if (digitalRead(2) == LOW) {
    lampOn = !lampOn;
    digitalWrite(8, lampOn ? HIGH : LOW);
    Serial.println(lampOn ? "Relay clicked - lamp ON" : "Relay released - lamp OFF");
    while (digitalRead(2) == LOW) { delay(60); }
  }
  delay(80);
}
`, ["The board only drives the relay coil; the contact switches the lamp load."]);
    },
  },
  {
    title: "Gas Safety Alarm", band: "Std 9–10",
    goal: "Warn with buzzer + LED when simulated gas level is dangerous.",
    parts: ["Controller Board", "Breadboard", "MQ-2 Gas Sensor (sim)", "Buzzer", "LED", "220Ω Resistor"],
    wiring: ["MQ-2 VCC/GND to rails, AO → A0, DO → D2.", "Buzzer + → D8. Alarm LED D9 through 220Ω."],
    challenge: "Add a ventilation fan that starts before the alarm threshold.",
    expected: "Run → safe and quiet at a low gas level; slide gas up past the danger threshold for buzzer + alarm LED and a Serial warning.",
    build: () => {
      const t = bench();
      const gas = t.b.add("mq2_gas", 2.95, -2.0, { label: "Gas Sensor (sim)", value: 200, unit: "% gas", vmin: 0, vmax: 100 });
      power(t, gas);
      t.b.wire(gas, "AO", t.ard, "A0", "#ffd60a");
      t.b.wire(gas, "DO", t.ard, "D2", "#2d7bff");
      buzzer(t, "D8", 4.15, -0.3);
      led(t, "D9", "red", 4.15, 1.1, "Alarm LED");
      return finish(t, "Gas Safety Alarm", `// Gas Safety Alarm (simulated sensor) — KRIYAAVID (Std 9-10)
int lastGas = -1;
void setup() { pinMode(9, OUTPUT); pinMode(2, INPUT); Serial.begin(9600); Serial.println("Safe now - slide simulated gas above 60%"); }
void loop() {
  int gas = map(analogRead(A0), 0, 1023, 0, 100);
  bool danger = gas > 60;
  digitalWrite(9, danger ? HIGH : LOW);
  if (danger) { tone(8, 1400); } else { noTone(8); }
  if (gas != lastGas) { lastGas = gas; Serial.print("Gas "); Serial.print(gas); Serial.println(danger ? "% - DANGER! Ventilate (simulated)" : "% - safe"); }
  delay(350);
}
`, ["Simulated sensor only — never test real gas with a school circuit."]);
    },
  },
  {
    title: "Rain Alert Window", band: "Std 9–10",
    goal: "Close the window servo and beep when rain is detected.",
    parts: ["Controller Board", "Breadboard", "Rain Sensor", "Servo SG90", "Buzzer", "OLED"],
    wiring: ["Rain sensor OUT → A0, VCC/GND to rails.", "Servo SIG → D9, buzzer + → D8, OLED SDA A4 SCL A5."],
    challenge: "Re-open automatically only after 10 dry seconds.",
    expected: "Run → window open and quiet when dry; slide rain up and the window servo closes with a beep, OLED + Serial name the rain state.",
    build: () => {
      const t = bench();
      sensor(t, "rain_sensor", "Rain Sensor", 2.95, -2.0, 150, "% rain", 0, 100);
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.05, -0.55);
      servo(t, "D9", 4.15, 0.75, "Window Servo");
      buzzer(t, "D8", 3.0, 1.55);
      return finish(t, "Rain Alert Window", `// Rain Alert Window — KRIYAAVID (Std 9-10)
#include <Servo.h>
Servo windowServo;
${OLED_DECLS}
int lastRain = -1;
void setup() { windowServo.attach(9); windowServo.write(90); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Dry now, window open - slide rain above 50%"); }
void loop() {
  int rain = map(1023 - analogRead(A0), 0, 1023, 0, 100);
  bool raining = rain > 50;
  windowServo.write(raining ? 0 : 90);
  if (raining) { tone(8, 990); } else { noTone(8); }
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Rain: "); display.print(rain); display.println("%");
  display.println(raining ? "RAIN - window CLOSED" : "Dry - window open");
  display.display();
  if (rain != lastRain) { lastRain = rain; Serial.print("Rain "); Serial.print(rain); Serial.println(raining ? "% - window CLOSED" : "% - dry, window open"); }
  delay(400);
}
`, ["Rain AO falls as wetness rises, so code inverts it. Starts dry, window open."]);
    },
  },
  {
    title: "Line Follower Brain", band: "Std 9–10",
    goal: "Steer two motors from two line sensors; line lost means STOP.",
    parts: ["Controller Board", "Breadboard", "2× TCRT5000 Line Sensor", "Motor Driver", "2× DC Motor"],
    wiring: ["Left line sensor OUT → A0, right OUT → A1, VCC/GND to rails.", "Driver IN1 ← D9 (PWM speed), IN2 ← D4 LOW, IN3 ← D10 (PWM), IN4 ← D8 LOW; motors on OUT1/OUT2 and OUT3/OUT4 — never straight off board pins."],
    challenge: "Add a slow search turn when the line is lost for 2 seconds — but never drive blind.",
    expected: "Run → both motors steer from the two line sensors and Serial names the direction; line lost on both sensors means STOP.",
    build: () => {
      const t = bench();
      sensor(t, "tcrt5000_line", "Left Line Sensor", 2.7, -2.1, 820, "% line", 0, 100, "A0");
      sensor(t, "tcrt5000_line", "Right Line Sensor", 2.7, -0.9, 820, "% line", 0, 100, "A1");
      drivers(t);
      return finish(t, "Line Follower Brain", `// Line Follower Brain — KRIYAAVID (Std 9-10)
int lastState = -1;
void setup() { pinMode(9, OUTPUT); pinMode(4, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); Serial.begin(9600); Serial.println("On line, driving - slide a line sensor down"); }
void loop() {
  int left = map(analogRead(A0), 0, 1023, 0, 100);
  int right = map(analogRead(A1), 0, 1023, 0, 100);
  digitalWrite(4, LOW); digitalWrite(8, LOW); // IN2/IN4 LOW = forward; speed is PWM on IN1 (D9) / IN3 (D10)
  if (left > 50 && right > 50) {
    analogWrite(9, 180); analogWrite(10, 180);
    if (lastState != 0) { lastState = 0; Serial.println("Both on line - forward"); }
  } else if (left > 50) {
    analogWrite(9, 60); analogWrite(10, 180);
    if (lastState != 1) { lastState = 1; Serial.println("Line under left - steer LEFT"); }
  } else if (right > 50) {
    analogWrite(9, 180); analogWrite(10, 60);
    if (lastState != 2) { lastState = 2; Serial.println("Line under right - steer RIGHT"); }
  } else {
    analogWrite(9, 0); analogWrite(10, 0);
    if (lastState != 3) { lastState = 3; Serial.println("LINE LOST - STOP, motors 0/0 (fail-safe)"); }
  }
  delay(400);
}
`, ["Fail-safe: no line under either sensor stops both motors."]);
    },
  },
  {
    title: "Water Tank Level Guard", band: "Std 9–10",
    goal: "Fill the tank when level is low and stop before overflow.",
    parts: ["Controller Board", "Breadboard", "Water Level Sensor", "Water Pump", "LED", "220Ω Resistor"],
    wiring: ["Level sensor OUT → A0, VCC/GND to rails.", "Pump + → D9, − → GND. Full LED D8 through 220Ω."],
    challenge: "Add low/high hysteresis so the pump does not chatter at one level.",
    expected: "Run → pump fills only when tank level is low and stops before overflow; tank-full LED and Serial name the level state.",
    build: () => {
      const t = bench();
      sensor(t, "water_level", "Tank Level", 2.95, -2.0, 600, "% full", 0, 100);
      plusLoad(t, "water_pump", "Fill Pump", "D9", 4.15, -0.4);
      led(t, "D8", "green", 4.15, 1.1, "Tank Full LED");
      return finish(t, "Water Tank Level Guard", `// Water Tank Guard — KRIYAAVID (Std 9-10)
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); digitalWrite(9, LOW); Serial.begin(9600); Serial.println("Slide tank level"); }
void loop() {
  int level = map(analogRead(A0), 0, 1023, 0, 100);
  bool fill = level < 40;
  bool full = level > 85;
  digitalWrite(9, fill ? HIGH : LOW);
  digitalWrite(8, full ? HIGH : LOW);
  static int lastLevel = -1;
  if (level != lastLevel) { lastLevel = level; Serial.print("Tank "); Serial.print(level); Serial.println(full ? "% - FULL, pump OFF" : fill ? "% - low, filling" : "% - OK, pump OFF"); }
  delay(400);
}
`, ["Starts OK, pump OFF; slide level down to fill, up past 85% for FULL. Pump load has its own battery + driver."]);
    },
  },
  {
    title: "Solar Charger Monitor", band: "Std 9–10",
    goal: "Measure solar panel output and light the charging LED in sunshine.",
    parts: ["Controller Board", "Breadboard", "Solar Panel", "LED", "220Ω Resistor", "OLED"],
    wiring: ["Solar + → 10k/10k divider → A0 (panel voltage halved, safe to measure), − → GND rail (common ground).", "Charge LED D9 through 220Ω. OLED SDA A4 SCL A5."],
    challenge: "Estimate charging current and print watt-hours over time.",
    expected: "Run → OLED + Serial show solar panel volts; in sunshine the charging LED lights, in shade it goes OFF.",
    build: () => {
      const t = bench();
      const solar = t.b.add("solar_panel", 3.0, -1.9, { label: "Solar Panel", value: 650, unit: "% sun", vmin: 0, vmax: 100 });
      const divTop = t.b.add("resistor", 2.8, -0.75, { resistance: 10000, label: "Divider 10k" });
      const divBot = t.b.add("resistor", 2.8, 0.15, { resistance: 10000, label: "Divider 10k" });
      t.b.wire(solar, "+", divTop, "A", "#e63946");
      t.b.wire(divTop, "B", t.ard, "A0", "#ffd60a");
      t.b.wire(divTop, "B", divBot, "A", "#ffd60a");
      t.b.wire(divBot, "B", t.bb, `-${rail(t)}`, "#111111");
      t.b.wire(solar, "-", t.bb, `-${rail(t)}`, "#111111");
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.05, -0.4);
      led(t, "D9", "green", 4.15, 1.05, "Charging LED");
      return finish(t, "Solar Charger Monitor", `// Solar Charger Monitor — KRIYAAVID (Std 9-10)
${OLED_DECLS}
int lastSun = -1;
void setup() { pinMode(9, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Sunshine now - slide sun down to stop charging"); }
void loop() {
  int sun = map(constrain(analogRead(A0) * 2, 0, 1023), 0, 1023, 0, 100);
  bool charging = sun > 45;
  digitalWrite(9, charging ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Sun: "); display.print(sun); display.println("%");
  display.println(charging ? "CHARGING" : "Too dim");
  display.display();
  if (sun != lastSun) { lastSun = sun; Serial.print("Sun "); Serial.print(sun); Serial.println(charging ? "% - CHARGING" : "% - too dim to charge"); }
  delay(400);
}
`, ["The panel voltage on A0 is the real simulated supply level."]);
    },
  },
  {
    title: "Air Quality Monitor", band: "Std 9–10",
    goal: "Grade classroom air quality and warn when ventilation is needed.",
    parts: ["Controller Board", "Breadboard", "MQ-135 Air Quality (sim)", "OLED", "LED", "220Ω Resistor"],
    wiring: ["MQ-135 VCC/GND to rails, AO → A0, DO → D2.", "OLED SDA A4 SCL A5. Warning LED D9."],
    challenge: "Log a 10-reading average so one spike does not trigger the warning.",
    expected: "Run → OLED + Serial grade the air quality; slide air quality worse and the ventilate LED warns when ventilation is needed.",
    build: () => {
      const t = bench();
      const air = t.b.add("mq135_air", 2.95, -2.0, { label: "Air Quality (sim)", value: 300, unit: "% pollution", vmin: 0, vmax: 100 });
      power(t, air);
      t.b.wire(air, "AO", t.ard, "A0", "#ffd60a");
      t.b.wire(air, "DO", t.ard, "D2", "#2d7bff");
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.05, -0.55);
      led(t, "D9", "amber", 4.15, 0.95, "Ventilate LED");
      return finish(t, "Air Quality Monitor", `// Air Quality Monitor (simulated) — KRIYAAVID (Std 9-10)
${OLED_DECLS}
int lastAir = -1;
void setup() { pinMode(9, OUTPUT); pinMode(2, INPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Air OK now - slide simulated pollution above 55%"); }
void loop() {
  int air = map(analogRead(A0), 0, 1023, 0, 100);
  bool bad = air > 55;
  digitalWrite(9, bad ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  display.print("Air: "); display.print(air); display.println("%");
  display.println(bad ? "VENTILATE room" : "Air OK");
  display.display();
  if (air != lastAir) { lastAir = air; Serial.print("Air pollution "); Serial.print(air); Serial.println(bad ? "% - VENTILATE (simulated)" : "% - air OK"); }
  delay(450);
}
`, ["Simulated sensor: readings come from the slider, labelled as such."]);
    },
  },
  {
    title: "Heart Pulse Monitor", band: "Std 9–10",
    goal: "Blink and beep with each simulated heartbeat and estimate BPM.",
    parts: ["Controller Board", "Breadboard", "Pulse Heart Sensor", "LED", "220Ω Resistor", "Buzzer"],
    wiring: ["Pulse sensor VCC/GND to rails, SIG → A0.", "Heart LED D9 through 220Ω, buzzer + → D8."],
    challenge: "Count beats for 15 seconds and multiply by 4 for BPM.",
    expected: "Run → heart LED blinks and buzzer beeps with each simulated heartbeat; Serial prints beats and estimated BPM.",
    build: () => {
      const t = bench();
      sensor(t, "pulse_sensor", "Pulse Sensor", 2.95, -2.0, 650, "% pulse", 0, 100, "A0", "SIG");
      led(t, "D9", "red", 4.15, -0.4, "Heart LED");
      buzzer(t, "D8", 4.15, 1.1);
      return finish(t, "Heart Pulse Monitor", `// Heart Pulse Monitor (simulated) — KRIYAAVID (Std 9-10)
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("Simulated pulse - slide strength"); }
void loop() {
  int pulse = map(analogRead(A0), 0, 1023, 0, 100);
  if (pulse > 50) {
    digitalWrite(9, HIGH); tone(8, 1200);
    Serial.print("Beat! strength "); Serial.print(pulse); Serial.println("% - about 75 BPM (simulated)");
    delay(180);
    digitalWrite(9, LOW); noTone(8);
    delay(620);
  } else {
    digitalWrite(9, LOW); noTone(8);
    static bool wasNoBeat = false;
    if (!wasNoBeat) { wasNoBeat = true; Serial.println("No beat detected - adjust sensor (simulated)"); }
    delay(400);
  }
}
`, ["Simulated pulse only — not a medical device."]);
    },
  },
  {
    title: "Smart Parking Gate", band: "Std 11–12",
    goal: "Open the gate for a near car, show distance, and fail safe on UNKNOWN.",
    parts: ["Controller Board", "Breadboard", "Ultrasonic HC-SR04", "Servo SG90", "OLED", "LED", "220Ω Resistor"],
    wiring: ["Ultrasonic TRIG D7 ECHO D6 VCC/GND rails.", "Gate servo SIG D9, OLED SDA A4 SCL A5, alert LED D8."],
    challenge: "Count cars in/out and show free slots on the OLED.",
    expected: "Run → gate stays closed with no car near; slide distance closer and the gate servo opens with distance on OLED, UNKNOWN fails safe (gate held, alert shown).",
    build: () => {
      const t = bench();
      ultrasonic(t, 2.9, -2.05, 90);
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.05, -0.7);
      servo(t, "D9", 4.15, 0.55, "Gate Servo");
      led(t, "D8", "red", 3.0, 1.35, "Alert LED");
      return finish(t, "Smart Parking Gate", `// Smart Parking Gate — KRIYAAVID (Std 11-12)
#include <Servo.h>
Servo gate;
${OLED_DECLS}
int lastDistance = -9999;
void setup() { gate.attach(9); gate.write(0); pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(8, OUTPUT); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("No car, gate closed - slide car below 30 cm"); }
void loop() {
${ULTRA_READ}
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) {
    gate.write(0); digitalWrite(8, HIGH);
    display.println("Dist UNKNOWN");
    display.println("Gate CLOSED");
    if (lastDistance != -1) { lastDistance = -1; Serial.println("UNKNOWN distance - gate stays CLOSED (never FREE/clear)"); }
  } else if (distance < 30) {
    gate.write(90);
    // Alert LED also warns "too close" (<15 cm) — UNKNOWN alone is
    // unreachable with the distance slider in range, so the LED
    // could never light in normal use (deep-318 sweep).
    digitalWrite(8, distance < 15 ? HIGH : LOW);
    display.print("Car: "); display.print(distance); display.println(" cm");
    display.println(distance < 15 ? "TOO CLOSE!" : "Gate OPEN");
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Car at "); Serial.print(distance); Serial.println(distance < 15 ? " cm - TOO CLOSE, alert LED on, gate OPEN" : " cm - gate OPEN"); }
  } else {
    gate.write(0); digitalWrite(8, LOW);
    display.print("Dist: "); display.print(distance); display.println(" cm");
    display.println("No car - closed");
    if (distance != lastDistance) { lastDistance = distance; Serial.print("Distance "); Serial.print(distance); Serial.println(" cm - no car, gate closed"); }
  }
  display.display();
  delay(450);
}
`, ["UNKNOWN distance never opens the gate and never reports FREE. Starts with no car."]);
    },
  },
  {
    title: "Weather + Pressure Lab", band: "Std 11–12",
    goal: "Combine an I2C pressure sensor with temperature on one OLED bus.",
    parts: ["Controller Board", "Breadboard", "BMP280 Pressure (I2C)", "Temp + Humidity Sensor", "OLED"],
    wiring: ["BMP280 + OLED share I2C: SDA → A4, SCL → A5, VCC/GND rails.", "DHT22 DATA → D4 (digital protocol, temp + humidity from one part)."],
    challenge: "Predict rain from falling pressure over 10 readings.",
    expected: "Run → OLED + Serial show BMP280 pressure with temperature on the same I2C bus; slide the sensors and both readings update live.",
    build: () => {
      const t = bench();
      const bmp = t.b.add("bmp280", 2.8, -2.05, { label: "BMP280 Pressure", value: 640, unit: "hPa", vmin: 900, vmax: 1100 });
      power(t, bmp);
      t.b.wire(t.ard, "A4", bmp, "SDA", "#2d7bff");
      t.b.wire(t.ard, "A5", bmp, "SCL", "#9b5de5");
      const wth = sensor(t, "temp_humidity", "Temperature", 2.8, -0.75, 532, "°C", 0, 50, "D4", "DATA"); wth.props.value2 = 562;
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.1, -0.9);
      return finish(t, "Weather + Pressure Lab", `// Weather + Pressure Lab — KRIYAAVID (Std 11-12)
#include <Wire.h>
#include <Adafruit_BMP280.h>
#include <DHT.h>
Adafruit_BMP280 bmp;
DHT dht(4, DHT22);
${OLED_DECLS}
int lastPressure = -1;
void setup() { bmp.begin(0x76); dht.begin(); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("I2C weather lab ready - BMP280 + OLED share SDA/SCL"); }
void loop() {
  float tempF = dht.readTemperature();
  int pressure = (int)(bmp.readPressure() / 100);
  display.clearDisplay(); display.setCursor(0, 0);
  if (isnan(tempF) || pressure < 300) {
    display.println("Sensor UNKNOWN");
    Serial.println("Weather UNKNOWN - check I2C/DHT wiring");
    display.display(); delay(700); return;
  }
  int temp = (int)tempF;
  display.print("Temp: "); display.print(temp); display.println(" C");
  display.print("Press: "); display.print(pressure); display.println(" hPa");
  display.display();
  if (pressure != lastPressure) { lastPressure = pressure; Serial.print("Temp "); Serial.print(temp); Serial.print("C  Pressure "); Serial.print(pressure); Serial.println(" hPa"); }
  delay(600);
}
`, ["Two I2C devices share SDA/SCL; the simulated pressure value rides the bus."]);
    },
  },
  {
    title: "Bluetooth Robot (Virtual)", band: "Std 11–12",
    goal: "Drive a two-motor robot from a simulated Bluetooth command slider.",
    parts: ["Controller Board", "Breadboard", "Bluetooth Module (virtual)", "Motor Driver", "2× DC Motor"],
    wiring: ["Bluetooth VCC/GND rails, TX → D12, RX ← D13 through 1kΩ/2kΩ divider (RX logic is 3.3V; virtual link; D10 drives a motor).", "Driver IN1 ← D9 (PWM speed), IN2 ← D4 LOW, IN3 ← D10 (PWM), IN4 ← D8 LOW; motors on OUT1/OUT2 and OUT3/OUT4."],
    challenge: "Add command letters F/B/L/R/S sent through Serial input.",
    expected: "Run → move the virtual Bluetooth command slider and both robot motors drive/turn/stop; Serial names each command (simulated, no real Bluetooth).",
    build: () => {
      const t = bench();
      const bt = t.b.add("bluetooth_module", 2.85, -2.05, { label: "Bluetooth (virtual)", value: 120, unit: "% command", vmin: 0, vmax: 100 });
      power(t, bt);
      t.b.wire(bt, "TX", t.ard, "D12", "#2d7bff");
      // HC-06 RX logic is 3.3V: 1k/2k divider from board TX (D13).
      const d1 = t.b.add("resistor", 3.7, -1.5, { resistance: 1000, label: "RX Divider 1k" });
      const d2 = t.b.add("resistor", 4.55, -1.5, { resistance: 2000, label: "RX Divider 2k" });
      t.b.wire(t.ard, "D13", d1, "A", "#9b5de5");
      t.b.wire(d1, "B", bt, "RX", "#9b5de5");
      t.b.wire(bt, "RX", d2, "A", "#8d99ae");
      t.b.wire(d2, "B", t.bb, `-${rail(t)}`, "#111111");
      drivers(t);
      return finish(t, "Bluetooth Robot (Virtual)", `// Bluetooth Robot (VIRTUAL link, simulated) — KRIYAAVID (Std 11-12)
#include <SoftwareSerial.h>
SoftwareSerial link(12, 13);
int lastCmd = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(4, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); link.begin(9600);
  Serial.begin(9600); Serial.println("Virtual Bluetooth - no real pairing. STOP now, slide command up"); }
void loop() {
  int cmd = -999;
  if (link.available()) { cmd = map(constrain(link.read(), 0, 255), 0, 255, 0, 100); }
  digitalWrite(4, LOW); digitalWrite(8, LOW); // IN2/IN4 LOW = forward; speed is PWM on IN1 (D9) / IN3 (D10)
  if (cmd < -900) {
    analogWrite(9, 0); analogWrite(10, 0);
    if (lastCmd != -999) { lastCmd = -999; Serial.println("No Bluetooth packet - motors STOP (safe)"); }
  } else if (cmd > 65) {
    analogWrite(9, 200); analogWrite(10, 200);
    if (cmd != lastCmd) { lastCmd = cmd; Serial.println("Virtual command FORWARD - both motors ON"); }
  } else if (cmd > 35) {
    analogWrite(9, 70); analogWrite(10, 200);
    if (cmd != lastCmd) { lastCmd = cmd; Serial.println("Virtual command TURN - slow left motor"); }
  } else {
    analogWrite(9, 0); analogWrite(10, 0);
    if (cmd != lastCmd) { lastCmd = cmd; Serial.println("Virtual command STOP - motors OFF"); }
  }
  delay(400);
}
`, ["Virtual Bluetooth: simulated command only, no real radio or pairing."]);
    },
  },
  {
    title: "RFID Attendance (Simulated)", band: "Std 11–12",
    goal: "Read a simulated RFID card over SPI and log attendance to Serial.",
    parts: ["Controller Board", "Breadboard", "RFID RC522 (sim)", "LED", "220Ω Resistor", "Buzzer"],
    wiring: ["RFID 3V3 → 3.3V (never 5V), GND → GND, SDA → D10, RST → D9, IRQ → D2.", "MISO → D12, MOSI → D11, SCK → D13. LED D8, buzzer D7."],
    challenge: "Keep a count of present students and reject unknown cards.",
    expected: "Run → slide a simulated RFID card in and the present LED + beep log attendance to Serial; no card means no entry (simulated, no real cards).",
    build: () => {
      const t = bench();
      const rfid = t.b.add("rfid_rc522", 3.0, -1.75, { label: "RFID Reader (sim)", value: 120, unit: "% card", vmin: 0, vmax: 100 });
      t.b.wire(t.ard, "3.3V", rfid, "3V3", "#e63946");
      t.b.wire(rfid, "GND", t.bb, `-${rail(t)}`, "#111111");
      t.b.wire(t.ard, "D10", rfid, "SDA", "#ffd60a");
      t.b.wire(t.ard, "D9", rfid, "RST", "#f4a261");
      t.b.wire(rfid, "IRQ", t.ard, "D2", "#2d7bff");
      t.b.wire(rfid, "MISO", t.ard, "D12", "#2ec46b");
      t.b.wire(t.ard, "D11", rfid, "MOSI", "#9b5de5");
      t.b.wire(t.ard, "D13", rfid, "SCK", "#111111");
      led(t, "D8", "green", 4.2, 0.35, "Present LED");
      buzzer(t, "D7", 4.2, 1.55);
      return finish(t, "RFID Attendance (Simulated)", `// RFID Attendance (SIMULATED card) — KRIYAAVID (Std 11-12)
int present = 0;
bool wasCard = false;
void setup() { pinMode(2, INPUT); pinMode(8, OUTPUT); pinMode(10, OUTPUT); pinMode(9, OUTPUT); pinMode(11, OUTPUT); pinMode(13, OUTPUT); pinMode(12, INPUT); Serial.begin(9600); Serial.println("Waiting for card (simulated) - slide card up"); }
void loop() {
  bool card = digitalRead(2) == HIGH;
  digitalWrite(8, card ? HIGH : LOW);
  if (card && !wasCard) {
    present++;
    tone(7, 1320); delay(150); noTone(7);
    Serial.print("Card accepted (simulated) - present count "); Serial.println(present);
  }
  wasCard = card;
  delay(150);
}
`, ["Simulated RFID: no real card, account or student data is read or stored."]);
    },
  },
  {
    title: "Smart Home Hub", band: "Std 11–12",
    goal: "Combine motion, temperature and a relay lamp into one home controller.",
    parts: ["Controller Board", "Breadboard", "PIR Motion Sensor", "DHT11", "Relay Module", "OLED", "LED", "220Ω Resistor"],
    wiring: ["PIR OUT → D2, DHT11 DATA → D4 (digital protocol), VCC/GND rails.", "Relay SIG → D8, COM → 5V, NO → LED lamp. OLED SDA A4 SCL A5."],
    challenge: "Add a night mode: motion lights only when it is also dark.",
    expected: "Run → OLED + Serial show motion and temperature; motion switches the relay home lamp ON, empty room leaves it OFF.",
    build: () => {
      const t = bench();
      sensor(t, "pir_sensor", "PIR Motion", 2.65, -2.15, 120, "% motion", 0, 100, "D2");
      const dht = t.b.add("dht11", 2.65, -0.95, { label: "DHT11", value: 532, value2: 562, unit: "°C", vmin: 0, vmax: 50 });
      power(t, dht);
      t.b.wire(dht, "DATA", t.ard, "D4", "#ffd60a");
      i2cDisplay(t, "oled_ssd1306", "OLED Display", 4.15, -1.15);
      const relay = t.b.add("relay", 3.05, 0.75, { label: "Relay Module", variant: "5V coil" });
      t.b.wire(t.ard, "D8", relay, "SIG", "#ffd60a");
      power(t, relay);
      t.b.wire(t.bb, `+${rail(t)}`, relay, "COM", "#e63946");
      const lamp = t.b.add("led", 4.4, 1.35, { color: "white", label: "Home Lamp" });
      const res = t.b.add("resistor", 3.45, 1.35, { resistance: 220 });
      t.b.wire(relay, "NO", res, "A", "#f4a261");
      t.b.wire(res, "B", lamp, "anode", "#f4a261");
      t.b.wire(lamp, "cathode", t.bb, `-${rail(t)}`, "#111111");
      return finish(t, "Smart Home Hub", `// Smart Home Hub — KRIYAAVID (Std 11-12)
#include <DHT.h>
DHT dht(4, DHT11);
${OLED_DECLS}
bool wasMotion = false;
void setup() { pinMode(2, INPUT); pinMode(8, OUTPUT); digitalWrite(8, LOW); dht.begin(); ${OLED_SETUP}
  Serial.begin(9600); Serial.println("Empty home, lamp OFF - slide PIR motion up"); }
void loop() {
  bool motion = digitalRead(2) == HIGH;
  float tempF = dht.readTemperature();
  int temp = isnan(tempF) ? -1 : (int)tempF;
  digitalWrite(8, motion ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  if (temp < 0) { display.println("Temp UNKNOWN"); } else { display.print("Temp: "); display.print(temp); display.println(" C"); }
  display.println(motion ? "Motion - lamp ON" : "Empty - lamp OFF");
  display.display();
  if (motion != wasMotion) { wasMotion = motion; Serial.print("Temp "); Serial.print(temp); Serial.println(motion ? "C - motion, relay lamp ON" : "C - empty, lamp OFF"); }
  delay(400);
}
`, ["Motion drives the relay lamp; temperature is reported on OLED + Serial."]);
    },
  },
];

/** Catalogue parts = bench parts (2026-12-23 fix-all): card part
 *  lists are regenerated from the ACTUAL bench build, so a card
 *  can never promise a part that is not on the bench (or hide the
 *  MOSFET driver / load battery that is). Stored names are the
 *  EXACT take-this-part names (2026-12-24 shared fix: no bare
 *  "Breadboard"/"Buzzer" in stored/search text either); lessonsQa
 *  parity compares against the same exact set. */
export function withBenchParts<T extends Project30>(list: T[]): T[] {
  return list.map((p) => ({
    ...p,
    parts: [...new Set(p.build().components.map((c) => exactPartName(c)))],
  }));
}

export const PROJECTS30: Project30[] = withBenchParts(PROJECTS30_RAW);
