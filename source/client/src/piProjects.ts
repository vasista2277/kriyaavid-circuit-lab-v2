// Raspberry Pi pack — 10 projects, Std 9–12, simulated Linux/Python.
// Separate labelled pack: NOT counted inside the 100 new projects;
// catalogue total 71 + 30 + 100 + 100 + 7 + 10 = 318. Simulated gpiozero + kriyaavid_sim helpers only — no real
// network, GPIO, camera or student data. GPIO is 3.3V logic; Pi has
// NO analog input, so analog sensors go through an MCP3008 ADC and
// 5V echo signals go through a divider. Std 3–12 overall lab;
// Bengaluru, Karnataka, India · kriyaavid@gmail.com · contact for price.

import { Builder, type Comp, type Project } from "./circuit";
import { withBenchParts, type Project30 } from "./projects30";

export type PiProject = Project30;

interface Bench { b: Builder; pi: Comp; bb: Comp; rail: number }
function bench(board: "raspberry_pi_4" | "raspberry_pi_5", ram: string): Bench {
  const b = new Builder();
  const pi = b.add(board, -2.55, -1.15, { label: board === "raspberry_pi_5" ? "Raspberry Pi 5" : "Raspberry Pi 4 Model B", variant: ram });
  const bb = b.add("breadboard", -0.45, 1.8, { label: "Breadboard" });
  b.wire(pi, "GND", bb, "-1", "#111111");
  b.wire(pi, "5V", bb, "+1", "#e63946");
  return { b, pi, bb, rail: 3 };
}
function rail(t: Bench): number { t.rail = t.rail >= 14 ? 3 : t.rail + 1; return t.rail; }
function power(t: Bench, c: Comp, volts?: "3.3V"): void {
  // MCP3008 on Pi: VDD+VREF from Pi 3.3V so DOUT is 3.3V logic
  // (5V VDD would drive 5V into GPIO9); AGND+DGND both grounded.
  if (c.type === "mcp3008_adc") {
    t.b.wire(t.pi, "3.3V", c, "VDD", "#e63946");
    t.b.wire(t.pi, "3.3V", c, "VREF", "#e63946");
    t.b.wire(c, "AGND", t.bb, `-${rail(t)}`, "#111111");
    t.b.wire(c, "DGND", t.bb, `-${rail(t)}`, "#111111");
    return;
  }
  // OV7670 is 3.3V only: 3V3 from Pi 3.3V pin, never the 5V rail.
  if (c.type === "camera_module") t.b.wire(t.pi, "3.3V", c, "3V3", "#e63946");
  else if (c.type === "bme280_env" || volts === "3.3V") t.b.wire(t.pi, "3.3V", c, "VCC", "#e63946");
  else t.b.wire(t.bb, `+${rail(t)}`, c, "VCC", "#e63946");
  t.b.wire(c, "GND", t.bb, `-${rail(t)}`, "#111111");
}
function led(t: Bench, gpio: string, color: string, x: number, z: number, label: string): Comp {
  return t.b.ledCircuit(t.pi, t.bb, gpio, x, z, color, rail(t), label);
}
function button(t: Bench, gpio: string, x: number, z: number, label: string): Comp {
  const c = t.b.add("pushbutton", x, z, { label });
  t.b.wire(t.pi, gpio, c, "A", "#2d7bff");
  t.b.wire(c, "B", t.bb, `-${rail(t)}`, "#111111");
  return c;
}
function buzzer(t: Bench, gpio: string, x: number, z: number): Comp {
  const c = t.b.add("buzzer", x, z, { label: "Buzzer" });
  t.b.wire(t.pi, gpio, c, "+", "#2ec46b");
  t.b.wire(c, "-", t.bb, `-${rail(t)}`, "#111111");
  return c;
}
function i2cPart(t: Bench, type: "bme280_env" | "camera_module", label: string, x: number, z: number, value: number, unit?: string): Comp {
  const c = t.b.add(type, x, z, unit ? { label, value, unit, vmin: 0, vmax: 100 } : { label, value });
  power(t, c);
  t.b.wire(t.pi, "GPIO2", c, "SDA", "#2d7bff");
  t.b.wire(t.pi, "GPIO3", c, "SCL", "#9b5de5");
  return c;
}
/** MCP3008 SPI ADC: Pi has no analog input, so analog sensors feed the ADC. */
function adc(t: Bench, x: number, z: number): Comp {
  const c = t.b.add("mcp3008_adc", x, z, { label: "MCP3008 ADC" });
  power(t, c);
  t.b.wire(t.pi, "GPIO11", c, "CLK", "#ffd60a");
  t.b.wire(c, "DOUT", t.pi, "GPIO9", "#2ec46b");
  t.b.wire(t.pi, "GPIO10", c, "DIN", "#2d7bff");
  t.b.wire(t.pi, "GPIO8", c, "CS", "#9b5de5");
  return c;
}
function finish(t: Bench, title: string, code: string, how: string[]): Project {
  return t.b.finish(title, code, [
    ...how,
    "Press ▶ Run: simulated Linux boots, then Python runs against your wired bench. Move sliders / tap buttons while it runs.",
  ]);
}
const head = (title: string) =>
  `# ${title} — KRIYAAVID Raspberry Pi pack (simulated Linux/Python, no real network/GPIO/camera)\n`;

const PI_PROJECTS_RAW: PiProject[] = [
  {
    title: "Pi GPIO Blink & Button (Linux First Steps)",
    band: "Std 9–10",
    goal: "First Linux steps: boot log, gpiozero LED on GPIO17, button on GPIO27.",
    parts: ["Raspberry Pi 4 Model B", "Breadboard", "LED", "220Ω Resistor", "Pushbutton"],
    wiring: ["LED · Green · 5 mm: GPIO17 → Resistor 220 ohm 1/4W 5% → anode, cathode → GND rail.", "Pushbutton · contacts ≥1A/50VDC: GPIO27 → leg A, leg B → GND (internal pull-up in gpiozero model)."],
    challenge: "Blink faster while the button is held.",
    expected: "Run → simulated boot log, LED blinks, terminal prints button presses when you tap.",
    build: () => {
      const t = bench("raspberry_pi_4", "4GB RAM");
      led(t, "GPIO17", "green", 3.6, -0.8, "GPIO17 LED");
      button(t, "GPIO27", 3.6, 0.7, "Button GPIO27");
      return finish(t, "Pi GPIO Blink & Button (Linux First Steps)", `${head("Pi GPIO Blink & Button")}
from gpiozero import LED, Button
import time

led = LED(17)
button = Button(27)
presses = 0
was_pressed = False
print("GPIO ready: LED blinking, tap Button GPIO27 (pin 13), 3.3V logic")
while True:
    led.toggle()
    pressed = button.is_pressed
    if pressed and not was_pressed:
        presses = presses + 1
        print(f"Button pressed {presses} time(s)")
    was_pressed = pressed
    time.sleep(0.6)
`, ["BCM numbering: GPIO17 is physical pin 11, GPIO27 is pin 13."]);
    },
  },
  {
    title: "Pi PWM LED Dimmer & Servo Sweep",
    band: "Std 9–10",
    goal: "PWM duty cycle dims an LED while a servo sweeps on GPIO18.",
    parts: ["Raspberry Pi 5", "Breadboard", "LED", "220Ω Resistor", "Servo SG90"],
    wiring: ["LED · Amber · 5 mm: GPIO17 → Resistor 220 ohm 1/4W 5% → anode, cathode → GND.", "Servo SG90 · plastic gear SIG → GPIO18, VCC → 5V rail, GND → GND (small SG90 model; real servos prefer separate supply)."],
    challenge: "Sweep only -45° to +45° for a camera pan.",
    expected: "Run → brightness and servo angle sweep together; duty % prints each step.",
    build: () => {
      const t = bench("raspberry_pi_5", "8GB RAM");
      led(t, "GPIO17", "amber", 3.4, -1.1, "PWM LED");
      const servo = t.b.add("servo", 3.7, 0.5, { label: "Servo SG90", angle: 0 });
      t.b.wire(t.pi, "GPIO18", servo, "SIG", "#ffd60a");
      power(t, servo);
      return finish(t, "Pi PWM LED Dimmer & Servo Sweep", `${head("Pi PWM LED Dimmer & Servo Sweep")}
from gpiozero import PWMLED, AngularServo
import time

led = PWMLED(17)
servo = AngularServo(18)
step = 0
while True:
    duty = (step % 10) / 10
    led.value = duty
    servo.angle = -90 + duty * 180
    print(f"PWM duty {duty * 100:.0f}%  Servo angle {servo.angle:.0f} deg")
    step = step + 1
    time.sleep(0.5)
`, ["Hardware PWM pins on Pi: GPIO12/13/18/19."]);
    },
  },
  {
    title: "Pi Weather Station (BME280 + CSV Log)",
    band: "Std 9–10",
    goal: "Simulated BME280 on I2C (GPIO2/GPIO3) logged as CSV with summary stats.",
    parts: ["Raspberry Pi 4 Model B", "Breadboard", "BME280", "LED", "220Ω Resistor"],
    wiring: ["BME280 VCC → Pi 3.3V (never 5V), GND rail, SDA → GPIO2, SCL → GPIO3.", "Status LED · Blue · 5 mm on GPIO17 through Resistor 220 ohm 1/4W 5%."],
    challenge: "Log only when temperature changes by 1°C.",
    expected: "Run → weather.csv lines print with temperature/humidity/pressure and running average.",
    build: () => {
      const t = bench("raspberry_pi_4", "4GB RAM");
      i2cPart(t, "bme280_env", "BME280 (sim)", 3.2, -1.2, 512, "°C");
      led(t, "GPIO17", "blue", 3.8, 0.6, "Log LED");
      return finish(t, "Pi Weather Station (BME280 + CSV Log)", `${head("Pi Weather Station")}
from kriyaavid_sim import BME280
from gpiozero import LED
import time

sensor = BME280()
led = LED(17)
sample = 0
total = 0
print("sample,temperature_c,humidity_pct,pressure_hpa")
while True:
    temp = sensor.temperature
    sample = sample + 1
    total = total + temp
    led.toggle()
    print(f"{sample},{temp:.1f},{sensor.humidity:.0f},{sensor.pressure:.0f}  avg_temp={total / sample:.1f}C (simulated sensor)")
    time.sleep(0.8)
`, ["Slide the BME280 temperature slider: humidity is its second slider, pressure derives from temperature. VCC is 3.3V only."]);
    },
  },
  {
    title: "Pi Camera Motion Snapshot (Simulated)",
    band: "Std 10–11",
    goal: "PIR motion on GPIO17 triggers a simulated camera snapshot with timestamp log.",
    parts: ["Raspberry Pi 5", "Breadboard", "Camera Module (sim)", "PIR Motion Sensor", "LED", "220Ω Resistor"],
    wiring: ["Camera VCC/GND rails, SDA → GPIO2, SCL → GPIO3 (simulated CSI).", "PIR Motion HC-SR501 VCC/GND rails, OUT → GPIO17. Snapshot LED · Red · 5 mm on GPIO27 through Resistor 220 ohm 1/4W 5%."],
    challenge: "Ignore motion shorter than 2 seconds (debounce).",
    expected: "Run → motion events save timestamped simulated snapshots; log lists each event.",
    build: () => {
      const t = bench("raspberry_pi_5", "8GB RAM");
      i2cPart(t, "camera_module", "Camera (sim)", 3.1, -1.3, 512);
      const pir = t.b.add("pir_sensor", 3.1, 0.1, { label: "PIR Motion", value: 120, unit: "% motion", vmin: 0, vmax: 100 });
      power(t, pir);
      t.b.wire(pir, "OUT", t.pi, "GPIO17", "#ffd60a");
      led(t, "GPIO27", "red", 4.1, 1.2, "Snapshot LED");
      return finish(t, "Pi Camera Motion Snapshot (Simulated)", `${head("Pi Camera Motion Snapshot")}
from kriyaavid_sim import Camera
from gpiozero import MotionSensor, LED
import time

camera = Camera()
pir = MotionSensor(17)
led = LED(27)
events = 0
was_motion = False
print("No motion - camera idle. Slide PIR motion up (simulated)")
while True:
    motion = pir.motion_detected
    if motion:
        led.on()
        if not was_motion:
            events = events + 1
            camera.capture(f"motion_{events}.jpg")
            print(f"MOTION event {events} - snapshot saved (simulated)")
    else:
        led.off()
        if was_motion:
            print("Motion cleared - camera idle (simulated)")
    was_motion = motion
    time.sleep(0.4)
`, ["Slide PIR up for a snapshot, down to clear; no real camera or images exist."]);
    },
  },
  {
    title: "Pi Colour-Blob Tracker (Simulated Camera)",
    band: "Std 10–11",
    goal: "Centroid maths on a simulated camera scene: track the coloured blob x/y.",
    parts: ["Raspberry Pi 4 Model B", "Breadboard", "Camera Module (sim)", "LED", "220Ω Resistor"],
    wiring: ["Camera VCC/GND rails, SDA → GPIO2, SCL → GPIO3 (simulated CSI).", "Centre LED · Green · 5 mm on GPIO17 through Resistor 220 ohm 1/4W 5%."],
    challenge: "Steer a servo to follow blob_x.",
    expected: "Run → centroid (x,y) prints per frame; LED lights near frame centre.",
    build: () => {
      const t = bench("raspberry_pi_4", "4GB RAM");
      i2cPart(t, "camera_module", "Camera (sim)", 3.2, -1.1, 560, "% blob x");
      led(t, "GPIO17", "green", 3.9, 0.7, "Centre LED");
      return finish(t, "Pi Colour-Blob Tracker (Simulated Camera)", `${head("Pi Colour-Blob Tracker")}
from kriyaavid_sim import Camera
from gpiozero import LED
import time

camera = Camera()
led = LED(17)
last_x = -1
print("Slide camera blob x - LED lights near centre")
while True:
    x = camera.blob_x
    y = camera.blob_y
    centred = x > 260 and x < 380
    if centred:
        led.on()
    else:
        led.off()
    if x != last_x:
        last_x = x
        print(f"Centroid x={x} y={y} {'CENTRED' if centred else 'tracking'} (simulated scene, pure Python maths)")
    time.sleep(0.4)
`, ["Slide the camera value to move the simulated blob."]);
    },
  },
  {
    title: "Pi Plant Monitor with Camera + Soil Sensor",
    band: "Std 10–11",
    goal: "Soil moisture through MCP3008 ADC (Pi has no analog pins) plus simulated photo log.",
    parts: ["Raspberry Pi 5", "Breadboard", "Soil Moisture Sensor", "MCP3008 ADC", "Camera Module (sim)", "LED", "220Ω Resistor"],
    wiring: ["Soil VCC from Pi 3.3V (never 5V into the ADC), GND rail, AO → MCP3008 CH0 (analog channel 0).", "MCP3008 CLK→GPIO11, DOUT→GPIO9, DIN→GPIO10, CS→GPIO8, VDD+VREF from Pi 3.3V, AGND+DGND to GND rail.", "Camera SDA→GPIO2, SCL→GPIO3. Alert LED · Amber · 5 mm on GPIO17 through Resistor 220 ohm 1/4W 5%."],
    challenge: "Water only after two dry readings in a row.",
    expected: "Run → moisture % prints; dry soil raises alert + simulated snapshot.",
    build: () => {
      const t = bench("raspberry_pi_5", "8GB RAM");
      const soil = t.b.add("soil_moisture", 2.7, -1.7, { label: "Soil Moisture", value: 620, unit: "% moisture", vmin: 0, vmax: 100 });
      power(t, soil, "3.3V");
      const adcPart = adc(t, 3.9, -0.7);
      t.b.wire(soil, "AO", adcPart, "CH0", "#ffd60a");
      i2cPart(t, "camera_module", "Camera (sim)", 2.8, 0.5, 512);
      led(t, "GPIO17", "amber", 4.2, 1.1, "Dry Alert LED");
      return finish(t, "Pi Plant Monitor with Camera + Soil Sensor", `${head("Pi Plant Monitor")}
from gpiozero import MCP3008, LED
from kriyaavid_sim import Camera
import time

soil = MCP3008(channel=0)
camera = Camera()
led = LED(17)
last_moisture = -1
was_dry = False
print("Moist now - Pi has NO analog input, soil via MCP3008. Slide soil down")
while True:
    moisture = (1 - soil.value) * 100
    dry = moisture < 35
    if dry:
        led.on()
        if not was_dry:
            camera.capture("dry_plant.jpg")
    else:
        led.off()
    was_dry = dry
    if int(moisture) != last_moisture:
        last_moisture = int(moisture)
        if dry:
            print(f"Soil {moisture:.0f}% DRY - alert + snapshot (simulated)")
        else:
            print(f"Soil {moisture:.0f}% OK")
    time.sleep(0.5)
`, ["Soil AO falls as moisture rises, so Python inverts the ADC value. Starts moist."]);
    },
  },
  {
    title: "Pi Ultrasonic Distance + Buzzer (3.3V Safe)",
    band: "Std 9–10",
    goal: "HC-SR04 on GPIO23/24 with a resistor divider so 5V ECHO never hits the Pi.",
    parts: ["Raspberry Pi 4 Model B", "Breadboard", "Ultrasonic HC-SR04", "2× Resistor (divider)", "Buzzer", "LED", "220Ω Resistor"],
    wiring: ["HC-SR04 VCC → 5V rail, GND → GND, TRIG → GPIO23.", "ECHO → Resistor 1000 ohm 1/4W 5% → GPIO24, and GPIO24 → Resistor 2000 ohm 1/4W 5% → GND (divider: 5V echo becomes ≈3.3V).", "Buzzer · active 5V + → GPIO18, − → GND. Warning LED · Red · 5 mm on GPIO17 through Resistor 220 ohm 1/4W 5%."],
    challenge: "Remove the divider in Checks and see the 5V→GPIO hard warning.",
    expected: "Run → distance prints in cm; buzzer/LED warn when close; no echo = UNKNOWN.",
    build: () => {
      const t = bench("raspberry_pi_4", "4GB RAM");
      const ultra = t.b.add("ultrasonic_hcsr04", 3.0, -1.5, { label: "Ultrasonic Sensor", distance: 90 });
      power(t, ultra);
      t.b.wire(t.pi, "GPIO23", ultra, "TRIG", "#ffd60a");
      const r1 = t.b.add("resistor", 3.3, -0.35, { resistance: 1000 });
      const r2 = t.b.add("resistor", 4.15, -0.35, { resistance: 2000 });
      t.b.wire(ultra, "ECHO", r1, "A", "#2ec46b");
      t.b.wire(r1, "B", t.pi, "GPIO24", "#2ec46b");
      t.b.wire(t.pi, "GPIO24", r2, "A", "#8d99ae");
      t.b.wire(r2, "B", t.bb, `-${rail(t)}`, "#111111");
      buzzer(t, "GPIO18", 4.1, 0.85);
      led(t, "GPIO17", "red", 3.3, 1.45, "Close LED");
      return finish(t, "Pi Ultrasonic Distance + Buzzer (3.3V Safe)", `${head("Pi Ultrasonic Distance")}
from gpiozero import DistanceSensor, Buzzer, LED
import time

sensor = DistanceSensor(echo=24, trigger=23)
buzzer = Buzzer(18)
led = LED(17)
last_cm = -999
print("Clear now - slide distance below 35 cm")
while True:
    distance = sensor.distance
    if distance is None:
        led.on()
        buzzer.off()
        if last_cm != -1:
            last_cm = -1
            print("Distance UNKNOWN - no echo (never assume clear)")
    elif distance < 0.35:
        led.on()
        buzzer.on()
        cm = int(distance * 100)
        if cm != last_cm:
            last_cm = cm
            print(f"Distance {cm} cm CLOSE - buzzer warning")
    else:
        led.off()
        buzzer.off()
        cm = int(distance * 100)
        if cm != last_cm:
            last_cm = cm
            print(f"Distance {cm} cm clear")
    time.sleep(0.4)
`, ["Divider keeps ECHO at 3.3V — direct 5V into GPIO24 would damage the Pi."]);
    },
  },
  {
    title: "Pi RFID Attendance Register (Simulated SPI)",
    band: "Std 10–11",
    goal: "Simulated RC522 attendance with duplicate-scan guard and CSV-style log.",
    parts: ["Raspberry Pi 5", "Breadboard", "RFID RC522 (sim)", "LED", "220Ω Resistor", "Buzzer"],
    wiring: ["RFID 3V3 → 3.3V (never 5V), GND → GND, SDA → GPIO8, SCK → GPIO11, MOSI → GPIO10, MISO → GPIO9, RST → GPIO25, IRQ → GPIO24.", "Accepted LED · Green · 5 mm on GPIO17 through Resistor 220 ohm 1/4W 5%. Buzzer · active 5V on GPIO18."],
    challenge: "Reject a second scan of the same card within the session.",
    expected: "Run → simulated card scans append to the register; duplicates are rejected with a message.",
    build: () => {
      const t = bench("raspberry_pi_5", "8GB RAM");
      const rfid = t.b.add("rfid_rc522", 3.1, -1.35, { label: "RFID Reader (sim)", value: 120, unit: "% card", vmin: 0, vmax: 100 });
      t.b.wire(t.pi, "3.3V", rfid, "3V3", "#e63946");
      t.b.wire(rfid, "GND", t.bb, `-${rail(t)}`, "#111111");
      t.b.wire(t.pi, "GPIO8", rfid, "SDA", "#ffd60a");
      t.b.wire(t.pi, "GPIO11", rfid, "SCK", "#111111");
      t.b.wire(t.pi, "GPIO10", rfid, "MOSI", "#9b5de5");
      t.b.wire(rfid, "MISO", t.pi, "GPIO9", "#2ec46b");
      t.b.wire(t.pi, "GPIO25", rfid, "RST", "#f4a261");
      t.b.wire(rfid, "IRQ", t.pi, "GPIO24", "#2d7bff");
      led(t, "GPIO17", "green", 4.1, 0.55, "Accepted LED");
      buzzer(t, "GPIO18", 4.1, 1.6);
      return finish(t, "Pi RFID Attendance Register (Simulated SPI)", `${head("Pi RFID Attendance")}
from kriyaavid_sim import RFIDReader
from gpiozero import LED, Buzzer
import time

reader = RFIDReader()
led = LED(17)
buzzer = Buzzer(18)
seen = 0
last = "none"
was_waiting = False
was_duplicate = False
print("Waiting for card (simulated) - slide card up")
while True:
    card = reader.last_card
    if card is None:
        led.off()
        buzzer.off()
        last = "none"
        was_duplicate = False
        if not was_waiting:
            was_waiting = True
            print("Waiting for card (simulated)")
    elif card == last:
        if not was_duplicate:
            was_duplicate = True
            print(f"DUPLICATE scan rejected: {card} - slide card down then up")
    else:
        seen = seen + 1
        last = card
        was_waiting = False
        was_duplicate = False
        led.on()
        buzzer.beep(0.12)
        print(f"{card},{seen} PRESENT (simulated)")
    time.sleep(0.5)
`, ["Slide the RFID value to change/remove the simulated card."]);
    },
  },
  {
    title: "Pi Home Energy Dashboard (Simulated Data)",
    band: "Std 11–12",
    goal: "Simulated CT-clamp feed via MCP3008 aggregated into an energy dashboard log.",
    parts: ["Raspberry Pi 4 Model B", "Breadboard", "Potentiometer (CT feed sim)", "MCP3008 ADC", "LED", "220Ω Resistor"],
    wiring: ["CT feed knob ends to rails, WIPER → MCP3008 CH0 (analog channel 0).", "MCP3008 CLK→GPIO11, DOUT→GPIO9, DIN→GPIO10, CS→GPIO8.", "Peak LED · Amber · 5 mm on GPIO17 through Resistor 220 ohm 1/4W 5%."],
    challenge: "Add a daily budget and warn at 80%.",
    expected: "Run → watts and cumulative kWh print; peak-load warning above threshold.",
    build: () => {
      const t = bench("raspberry_pi_4", "4GB RAM");
      const knob = t.b.add("potentiometer", 2.7, -1.6, { label: "CT Feed (sim)", value: 400 });
      t.b.wire(t.pi, "3.3V", knob, "A", "#e63946");
      t.b.wire(knob, "B", t.bb, `-${rail(t)}`, "#111111");
      const adcPart = adc(t, 3.9, -0.7);
      t.b.wire(knob, "WIPER", adcPart, "CH0", "#ffd60a");
      led(t, "GPIO17", "amber", 3.8, 0.9, "Peak LED");
      return finish(t, "Pi Home Energy Dashboard (Simulated Data)", `${head("Pi Home Energy Dashboard")}
from gpiozero import MCP3008, LED
import time

ct = MCP3008(channel=0)
led = LED(17)
energy_kwh = 0
hour = 0
while True:
    watts = ct.value * 2400
    hour = hour + 1
    energy_kwh = energy_kwh + watts / 1000
    peak = watts > 1800
    if peak:
        led.on()
    else:
        led.off()
    print(f"Hour {hour}: {watts:.0f} W  total {energy_kwh:.2f} kWh {'PEAK LOAD warning' if peak else 'normal'} (simulated feed, local dashboard file)")
    time.sleep(0.8)
`, ["Turn the CT knob to change simulated load. No real meter/network."]);
    },
  },
  {
    title: "Pi Edge-AI Concept: Sound Classifier Thresholds",
    band: "Std 11–12",
    goal: "Feature thresholds (energy/ZCR) classify simulated sound clips with honest accuracy.",
    parts: ["Raspberry Pi 5", "Breadboard", "Sound Sensor", "MCP3008 ADC", "3× LED", "3× 220Ω Resistors"],
    wiring: ["Sound sensor VCC from Pi 3.3V, GND rail, OUT → MCP3008 CH0 (analog channel 0).", "MCP3008 CLK→GPIO11, DOUT→GPIO9, DIN→GPIO10, CS→GPIO8.", "Class LEDs · Green/Blue/Amber · 5 mm on GPIO17/GPIO27/GPIO22 through Resistor 220 ohm 1/4W 5% each."],
    challenge: "Tune thresholds and watch UNSURE rate change.",
    expected: "Run → energy/ZCR features, class or UNSURE, running accuracy prints. Concept model, not trained ML.",
    build: () => {
      const t = bench("raspberry_pi_5", "8GB RAM");
      const sound = t.b.add("sound_sensor", 2.7, -1.6, { label: "Sound Sensor", value: 250, unit: "% sound", vmin: 0, vmax: 100 });
      power(t, sound, "3.3V");
      const adcPart = adc(t, 3.9, -0.8);
      t.b.wire(sound, "OUT", adcPart, "CH0", "#ffd60a");
      led(t, "GPIO17", "green", 3.2, 0.8, "Class A LED");
      led(t, "GPIO27", "blue", 4.1, 0.8, "Class B LED");
      led(t, "GPIO22", "amber", 3.65, 1.75, "Unsure LED");
      return finish(t, "Pi Edge-AI Concept: Sound Classifier Thresholds", `${head("Pi Edge-AI Sound Concept")}
from kriyaavid_sim import SoundFeed
from gpiozero import LED
import time

feed = SoundFeed()
led_a = LED(17)
led_b = LED(27)
led_unsure = LED(22)
clips = 0
confident = 0
while True:
    energy = feed.energy
    zcr = feed.zcr
    clips = clips + 1
    if energy > 65:
        led_a.on()
        led_b.off()
        led_unsure.off()
        confident = confident + 1
        label = "A loud event"
    elif energy > 40:
        led_a.off()
        led_b.on()
        led_unsure.off()
        confident = confident + 1
        label = "B speech-like"
    else:
        led_a.off()
        led_b.off()
        led_unsure.on()
        label = "UNSURE (never forced)"
    print(f"Clip {clips} energy={energy} zcr={zcr} -> {label}  confident {confident}/{clips} (concept thresholds, not trained ML)")
    time.sleep(0.8)
`, ["Slide sound level: quiet clips stay UNSURE."]);
    },
  },
];

export const PI_PROJECTS: PiProject[] = withBenchParts(PI_PROJECTS_RAW);
