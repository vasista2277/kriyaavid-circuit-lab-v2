// Real-world spec sheet per part for the 360° inspector: size (mm),
// supply voltage, pins, capacity/range and warnings. Board/Pi entries
// are exact published form-factor facts; other parts derive size from
// their true relative bench footprint (Uno 68.6mm = 4.9 bench units)
// and supply/range from their pin set + catalogue spec, labelled as
// modelled where derived. Original clean-room text; identification
// names only, no copied datasheets.

import { COMP_META, PI_TYPES, pinDefs, type CompType } from "./circuit";
import { BOARD_FACTS } from "./partVisuals";

export interface PartSpecSheet {
  sizeMm: string;
  supply: string;
  pins: string;
  capacity: string;
  warnings: string[];
}

const MM_PER_UNIT = 68.6 / 4.9; // Uno length anchor

const EXACT_SIZE: Partial<Record<CompType, string>> = {
  arduino_uno: "68.6 × 53.4 mm",
  arduino_mega: "101.6 × 53.3 mm",
  arduino_nano: "45 × 18 mm",
  arduino_micro: "48 × 18 mm",
  raspberry_pi_pico: "51 × 21 mm",
  raspberry_pi_4: "85 × 56 mm",
  raspberry_pi_5: "85 × 56 mm",
  esp32: "≈51 × 28 mm (DevKit form)",
  esp32_s3_board: "62.7 × 25.4 mm (DevKitC-1)",
  esp8266_wifi: "≈58 × 31 mm (NodeMCU form)",
  stm32_bluepill: "≈53 × 23 mm",
  teensy_board: "≈36 × 18 mm",
  attiny85_board: "≈26 × 18 mm",
  breadboard: "≈82 × 55 mm (half-size 400pt)",
  led: "5 mm dome, ≈8.6 mm tall",
  servo: "≈23 × 12 × 29 mm (SG90)",
  servo_mg996r: "≈40 × 20 × 43 mm",
  ultrasonic_hcsr04: "≈45 × 20 mm",
  oled_ssd1306: "≈27 × 27 mm module, 0.96\" screen",
  lcd: "≈80 × 36 mm, 16×2 characters",
  dht11: "≈16 × 12 mm sensor block",
  relay: "≈50 × 26 mm module (typical)",
  keypad_4x4: "≈69 × 76 mm membrane",
};

const EXACT_SUPPLY: Partial<Record<CompType, string>> = {
  raspberry_pi_4: "USB-C 5V/3A · GPIO 3.3V logic",
  raspberry_pi_5: "USB-C PD 5V/5A · GPIO 3.3V logic",
  arduino_uno: "USB/barrel 7–12V in · 5V logic",
  arduino_mega: "USB/barrel 7–12V in · 5V logic",
  arduino_nano: "USB 5V · 5V logic",
  esp32: "USB 5V in, 3.3V regulator · 3.3V logic",
  raspberry_pi_pico: "USB 5V in · 3.3V logic",
  rfid_rc522: "3.3V only — never 5V",
  servo_mg996r: "4.8–7.2V, separate supply (stall ≈2.5A)",
  servo: "4.8–6V (SG90, ≈650mA stall) — external regulated 5V 2A, common GND, 470uF across supply",
  neopixel_strip: "5V external regulated 2A (8px ≈480mA full white), common GND, 1000uF across 5V-GND, 330-470 ohm DIN resistor",
  buzzer: "Exact type: active module = DC +/−; passive piezo = AC/tone drive — not interchangeable",
  relay: "5V coil module only; bare coil = 1N4007 across coil (band +) + transistor, never GPIO direct; contacts low-voltage, no mains",
  capacitor: "Exact uF/voltage/polarity; storage model = 1000uF 16V electrolytic + 100nF ceramic, discharge via 1k ohm",
};

function derivedSupply(type: CompType): string {
  const pins = pinDefs(type);
  if (EXACT_SUPPLY[type]) return EXACT_SUPPLY[type] ?? "";
  if (pins.includes("3V3")) return "3.3V only — never 5V";
  if (pins.includes("VCC")) return "3.3–5V module supply (VCC/GND)";
  if (pins.includes("+") && pins.includes("-")) return "Low-voltage DC (see variant rating)";
  if (COMP_META[type].kind === "passive") return "Passive — no supply; mind current/voltage rating";
  if (COMP_META[type].kind === "input") return "No supply — switch/contact input";
  return "Low-voltage DC (bench model)";
}

function warningsFor(type: CompType): string[] {
  const meta = COMP_META[type];
  const out: string[] = [];
  if (PI_TYPES.has(type)) {
    out.push("5V into a GPIO pin can damage the board — GPIO is 3.3V only.");
    out.push("No analog input: use an ADC module (ADS1115/MCP3008) for analog sensors.");
    out.push("Linux/Python board: shut down cleanly before removing power.");
  }
  if (type === "breadboard") {
    out.push("In this lab the + and − power rails run the full length (continuous). Some real breadboards split each rail in the middle — check yours and add rail jumpers if it is split. The centre gap always separates rows a–e from f–j.");
  }
  if (type === "led" || type === "rgb_led") out.push("Series resistor mandatory: 220Ω at 5V, 470Ω at 9V, 1kΩ from CD40xx output — bare/too-low ohm burns LED.");
  if (type === "servo" || type === "servo_mg996r") out.push("External 5V 2A supply + common GND for loaded/multiple servos; never ESP32/Pi/3.3V rail.");
  if (type === "neopixel_strip") out.push("External 5V 2A, 1000uF across supply, 330-470Ω DIN resistor, brightness cap; DIN→DOUT exact.");
  if (type === "buzzer") out.push("Active vs passive exact type; transistor driver if >20mA or ESP32/Pi/CD40xx pin; 1N4007 across magnetic buzzer band to +.");
  if (type === "esp32") out.push("GPIO12 is a strapping pin — catalogue builds use GPIO27 (sim logical D12); never hold GPIO12 high at reset.");
  if (meta.kind === "board" && !PI_TYPES.has(type)) {
    const facts = BOARD_FACTS[type];
    if (facts) out.push(facts.caution);
  }
  if (/relay/.test(type)) out.push("Contacts switch a separate low-voltage load in this lab — never mains.");
  if (/motor|pump|fan|solenoid|electromagnet/.test(type)) out.push("Drive through a driver/relay with its own supply — never direct from a signal pin.");
  if (/mq\d|gas|flame|smoke/.test(type)) out.push("Simulated sensor — educational model, never real gas/fire protection.");
  if (/gps|gsm|bluetooth|lora|wifi|camera|fingerprint|rfid/.test(type)) out.push("Simulated module — no real network, account, card or location data.");
  if (type === "battery" || /lipo|nine_volt|aa_battery/.test(type)) out.push("Check polarity before connecting; never short + to −.");
  if (out.length === 0) out.push("Low-voltage bench model — teacher checks polarity and wiring before real power.");
  return out;
}

export function specSheet(type: CompType, variant?: string): PartSpecSheet {
  const meta = COMP_META[type];
  const pins = pinDefs(type);
  const sizeMm = EXACT_SIZE[type]
    ?? `≈${Math.round(meta.w * MM_PER_UNIT)} × ${Math.round(meta.d * MM_PER_UNIT)} mm (modelled from bench footprint)`;
  const facts = BOARD_FACTS[type];
  return {
    sizeMm,
    supply: derivedSupply(type),
    pins: `${pins.length} modelled pins: ${pins.slice(0, 14).join(" · ")}${pins.length > 14 ? ` · …+${pins.length - 14} more` : ""}`,
    capacity: variant ? `${meta.spec} · variant: ${variant}` : meta.spec,
    warnings: facts && PI_TYPES.has(type)
      ? [...warningsFor(type)]
      : warningsFor(type),
  };
}
