// Per-part visual identity — ONE table drives the 2D bench, palette tiles,
// 3D bench and 360° inspector so a part looks like itself everywhere.
// Original clean-room drawings from generic factual form factors: natural
// PCB/body colours, true relative proportions, signature features (antenna
// keep-out, shield can, castellated edge, barrel jack, yellow jumpers…).
// No competitor source, assets, logos or trade dress; board short names are
// identification text only, silkscreen wording is our own.

import { COMP_META, displayPinName, type CompType } from "./circuit";

export type UsbKind = "usb-b" | "mini" | "micro" | "usb-c" | "usb-a" | "dual-c";
export type HeaderKind = "female" | "male" | "castellated" | "pads";

export interface BoardIdentity {
  /** Short silkscreen name printed on the board itself. */
  short: string;
  /** Natural PCB colour. */
  pcb: string;
  /** Darker edge/shadow tone of the PCB. */
  pcbDark: string;
  /** Silkscreen ink. */
  silk: string;
  usb: UsbKind;
  headers: HeaderKind;
  /** Main silicon presentation. */
  chip: "dip" | "qfp" | "shield" | "square" | "tiny";
  antenna: boolean;
  barrel: boolean;
  caps: boolean;
  /** Small push-buttons beside the USB port (EN/BOOT, BOOTSEL, RESET). */
  buttons: string[];
  /** Yellow jumper caps (Blue Pill signature). */
  jumpers: boolean;
  /** Extra double header block at the far end (Mega signature). */
  doubleHeader: boolean;
  logic: "5V" | "3.3V";
  /** One-line distinguisher for palette tiles / inspector. */
  tagline: string;
}

export const BOARD_IDENTITY: Partial<Record<CompType, BoardIdentity>> = {
  arduino_uno: {
    short: "UNO R3", pcb: "#0e7c86", pcbDark: "#0a5a61", silk: "#ffffff",
    usb: "usb-b", headers: "female", chip: "dip", antenna: false,
    barrel: true, caps: true, buttons: ["RESET"], jumpers: false,
    doubleHeader: false, logic: "5V",
    tagline: "large teal · USB-B + barrel jack · 5V logic",
  },
  arduino_mega: {
    short: "MEGA 2560", pcb: "#0d6e78", pcbDark: "#094e55", silk: "#ffffff",
    usb: "usb-b", headers: "female", chip: "qfp", antenna: false,
    barrel: true, caps: true, buttons: ["RESET"], jumpers: false,
    doubleHeader: true, logic: "5V",
    tagline: "extra-long teal · double header end · 5V logic",
  },
  arduino_nano: {
    short: "NANO", pcb: "#0e7c86", pcbDark: "#0a5a61", silk: "#ffffff",
    usb: "mini", headers: "male", chip: "qfp", antenna: false,
    barrel: false, caps: false, buttons: ["RESET"], jumpers: false,
    doubleHeader: false, logic: "5V",
    tagline: "narrow teal strip · mini-USB · breadboard pins",
  },
  arduino_micro: {
    short: "MICRO", pcb: "#12808c", pcbDark: "#0b5e66", silk: "#ffffff",
    usb: "micro", headers: "male", chip: "qfp", antenna: false,
    barrel: false, caps: false, buttons: ["RESET"], jumpers: false,
    doubleHeader: false, logic: "5V",
    tagline: "narrow teal strip · micro-USB · USB HID model",
  },
  attiny85_board: {
    short: "ATtiny85", pcb: "#17191d", pcbDark: "#0c0d10", silk: "#ffd60a",
    usb: "usb-a", headers: "male", chip: "tiny", antenna: false,
    barrel: false, caps: false, buttons: [], jumpers: false,
    doubleHeader: false, logic: "5V",
    tagline: "tiny black · USB-A plug tongue · few pins",
  },
  esp32: {
    short: "ESP32", pcb: "#17191d", pcbDark: "#0c0d10", silk: "#ffffff",
    usb: "micro", headers: "male", chip: "shield", antenna: true,
    barrel: false, caps: false, buttons: ["EN", "BOOT"], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "black narrow · shield can + antenna · 3.3V logic",
  },
  esp32_s3_board: {
    short: "ESP32-S3", pcb: "#1b1e26", pcbDark: "#101218", silk: "#ffffff",
    usb: "dual-c", headers: "male", chip: "shield", antenna: true,
    barrel: false, caps: false, buttons: ["RST", "BOOT"], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "black narrow · twin USB-C · antenna · 3.3V logic",
  },
  raspberry_pi_pico: {
    short: "PICO", pcb: "#1e7a46", pcbDark: "#145c34", silk: "#ffffff",
    usb: "micro", headers: "castellated", chip: "square", antenna: false,
    barrel: false, caps: false, buttons: ["BOOTSEL"], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "green · gold castellated edges · BOOTSEL · 3.3V",
  },
  stm32_bluepill: {
    short: "STM32 PILL", pcb: "#2456c8", pcbDark: "#183d8f", silk: "#ffffff",
    usb: "micro", headers: "male", chip: "qfp", antenna: false,
    barrel: false, caps: false, buttons: ["RESET"], jumpers: true,
    doubleHeader: false, logic: "3.3V",
    tagline: "blue pill · yellow jumpers · micro-USB · 3.3V",
  },
  teensy_board: {
    short: "TEENSY-FORM", pcb: "#1a6b3c", pcbDark: "#114d2a", silk: "#ffffff",
    usb: "micro", headers: "pads", chip: "qfp", antenna: false,
    barrel: false, caps: false, buttons: ["PROG"], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "short green strip · gold edge pads · fast model",
  },
  esp8266_wifi: {
    short: "ESP8266", pcb: "#17191d", pcbDark: "#0c0d10", silk: "#ffffff",
    usb: "micro", headers: "male", chip: "shield", antenna: true,
    barrel: false, caps: false, buttons: ["RST", "FLASH"], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "wide black NodeMCU-form · antenna · 3.3V logic",
  },
  raspberry_pi_4: {
    short: "PI 4", pcb: "#14632f", pcbDark: "#0d4a23", silk: "#ffffff",
    usb: "usb-c", headers: "male", chip: "square", antenna: false,
    barrel: false, caps: false, buttons: [], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "85×56 green · Ethernet + 4 USB · 40-pin GPIO · Linux/Python",
  },
  raspberry_pi_5: {
    short: "PI 5", pcb: "#176b34", pcbDark: "#0f5026", silk: "#ffffff",
    usb: "usb-c", headers: "male", chip: "square", antenna: false,
    barrel: false, caps: false, buttons: ["POWER"], jumpers: false,
    doubleHeader: false, logic: "3.3V",
    tagline: "85×56 green · power button + PCIe FPC · 40-pin GPIO · Linux/Python",
  },
};

export function boardIdentity(type: CompType): BoardIdentity | null {
  return BOARD_IDENTITY[type] ?? null;
}

/** Variant-aware board identity: hardware variants redraw, not just relabel. */
export function boardIdentityFor(type: CompType, variant?: string): BoardIdentity | null {
  const base = BOARD_IDENTITY[type];
  if (!base) return null;
  const v = (variant ?? "").toLowerCase();
  if (type === "stm32_bluepill" && v.includes("black")) {
    return { ...base, short: "STM32 BLACK PILL", pcb: "#17191d", pcbDark: "#0c0d10", usb: "usb-c", jumpers: false, buttons: ["BOOT", "RESET"], tagline: "black pill · USB-C · BOOT+RESET · 3.3V" };
  }
  if (type === "esp8266_wifi" && v.includes("wemos")) {
    return { ...base, short: "D1 MINI", pcb: "#1d3557", pcbDark: "#132440", tagline: "small near-square blue-black · antenna corner · 3.3V" };
  }
  if (type === "raspberry_pi_pico" && v.includes("pico w")) {
    return { ...base, short: "PICO W-FORM", antenna: true, tagline: "green castellated · wireless can · BOOTSEL · 3.3V" };
  }
  if (type === "esp32" && v.includes("cam")) {
    return { ...base, short: "ESP32-CAM", tagline: "black · camera lens + shield can · 3.3V logic" };
  }
  if (type === "arduino_uno" && v.includes("r4 wifi")) {
    return { ...base, short: "UNO R4 WIFI", antenna: true, tagline: "Uno headers · USB-C · Wi-Fi can · 5V logic" };
  }
  if (type === "arduino_uno" && v.includes("r4 minima")) {
    return { ...base, short: "UNO R4 MINIMA", tagline: "Uno headers · USB-C · 5V logic" };
  }
  if (type === "arduino_uno" && v.includes("wi-fi")) {
    return { ...base, short: "UNO+WI-FI", antenna: true, tagline: "large teal · USB-B + barrel + Wi-Fi can · 5V" };
  }
  if (type === "arduino_nano" && v.includes("every")) {
    return { ...base, short: "NANO EVERY", usb: "micro", tagline: "narrow teal strip · micro-USB · Every model" };
  }
  return base;
}

/** Pin silk label: pins themselves are now native (GPIO/GP/PA/PB/D/A),
 *  so the label is the pin name. Kept as the single display entry point. */
export function nativePinLabel(_type: CompType, pin: string): string {
  // One canonical name everywhere (pill/tooltip/Mentor/Checks/BOM/360).
  return displayPinName(pin);
}

// ------------------------------------------------------------ module colours
// Real breakout/module PCB colours students meet in kits. Anything not
// listed falls back to a deterministic pick from realistic PCB colours —
// combined with its motif + printed code, never a bare identical box.
const PCB_COLORS: Partial<Record<CompType, string>> = {
  ultrasonic_hcsr04: "#1450a0", ultrasonic_us100: "#7a1e2b", ultrasonic_jsnsr04t: "#232833",
  pir_sensor: "#1e7a46", pir_hcsr505: "#2456c8", ir_sensor: "#232833",
  ldr: "#1d4e89", temp_humidity: "#5db9ff", dht11: "#2456c8",
  soil_moisture: "#17233b", capacitive_soil_v2: "#232833", water_level: "#1450a0",
  rain_sensor: "#17233b", flame_smoke: "#7a1e2b", sound_sensor: "#1450a0",
  sound_ky038: "#1d4e89", imu: "#4a2d82", mpu6050: "#4a2d82", accel_adxl345: "#2456c8",
  compass_hmc5883l: "#2456c8", bmp280: "#4a2d82", bme280_env: "#5b3a8a",
  sht31_temp_humidity: "#2456c8", vl53l0x_tof: "#3b2a6b", tcs3200: "#14666b",
  tcs34725_color: "#232833", as7341_spectral: "#4a2d82", tsl2561_lux: "#2456c8",
  veml7700_lux: "#4a2d82", uv_sensor: "#4a2d82", apds9960_gesture: "#5b3a8a",
  sgp30_air: "#4a2d82", ina219_current: "#2456c8", current_sensor: "#7a1e2b",
  ads1115_adc: "#2456c8", dac_mcp4725: "#4a2d82", mlx90614_ir_thermometer: "#7a1e2b",
  max30102_spo2: "#232833", ecg_ad8232: "#a41623", gsr_sensor: "#14666b",
  pulse_sensor: "#232833", vibration_sensor_sw420: "#1d4e89",
  microwave_rcwl0516: "#1e7a46", tcrt5000_line: "#232833", break_beam_sensor: "#17233b",
  photodiode_sensor: "#1d4e89", knock_sensor: "#b5532a", dust_sensor: "#6b7280",
  pm25_pms5003: "#39415a", co2_sensor: "#8a6d1a", lidar: "#39415a",
  rfid_rc522: "#1450a0", rtc_ds3231: "#1d4e89", fingerprint_sensor: "#232833",
  camera_module: "#14666b", sd_card_module: "#1450a0", dfplayer_mini_mp3: "#4a2d82",
  gps_module: "#1450a0", gps_neo6m: "#1d4e89", lora_module: "#7a1e2b",
  bluetooth_module: "#1450a0", hc05_bluetooth: "#1d4e89", bluetooth_hm10: "#2456c8",
  gsm_module: "#14666b", wifi_esp01: "#17191d", nrf24l01_radio: "#1e7a46",
  can_mcp2515: "#1450a0", rs485_max485: "#7a1e2b", smartphone: "#232833",
  motor_driver: "#1450a0", motor_driver_l298n: "#a41623", motor_driver_tb6612: "#2456c8",
  motor_driver_a4988: "#7a1e2b", mosfet_module_irf520: "#1450a0",
  pca9685_servo_driver: "#14666b", relay: "#1450a0", relay_2channel: "#1450a0",
  relay_4channel: "#1450a0", tp4056_charger: "#2456c8", buck_lm2596: "#1e7a46",
  boost_mt3608: "#7a1e2b", usb_c_power_module: "#232833",
  oled_ssd1306: "#101418", oled_sh1106: "#17233b", lcd: "#1d4e89", lcd_20x4: "#14666b",
  tft_display: "#a41623", tft_st7735: "#232833", epaper_29: "#f2f0e9",
  seven_segment: "#14060a", seven_seg_4digit: "#232833", led_matrix_8x8: "#101418",
  dot_matrix_4x: "#232833", traffic_light_module: "#232833",
  joystick: "#232833", keypad: "#232833", keypad_4x4: "#17233b",
  membrane_keypad_4x3: "#39415a", rotary_encoder: "#1450a0",
  touch_sensor: "#a41623", ttp223_touch: "#a41623", capacitive_button: "#2456c8",
  wind_speed_sensor: "#39415a", thermocouple_max6675: "#7a1e2b",
  eeprom_at24c32: "#2456c8", load_cell_hx711: "#14666b",
};

const FALLBACK_PCB = ["#1450a0", "#14666b", "#4a2d82", "#7a1e2b", "#1e7a46", "#232833", "#1d4e89", "#8a5a12"];

export function hashOf(type: string): number {
  let h = 0;
  for (const ch of type) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Body/PCB colour for any part — boards from identity, modules from the
 *  realistic colour table, never a brand-hash navy for everything. */
export function bodyColor(type: CompType, variant?: string): string {
  const board = boardIdentityFor(type, variant);
  if (board) return board.pcb;
  return PCB_COLORS[type] ?? FALLBACK_PCB[hashOf(type) % FALLBACK_PCB.length] ?? "#1450a0";
}

/** Short printed code for silkscreen / tile (model number when there is one). */
const SHORT_CODES: Partial<Record<CompType, string>> = {
  arduino_uno: "UNO R3", arduino_mega: "MEGA 2560", arduino_nano: "NANO",
  arduino_micro: "MICRO", attiny85_board: "ATtiny85", esp32: "ESP32",
  esp32_s3_board: "ESP32-S3", raspberry_pi_pico: "PICO",
  stm32_bluepill: "STM32", teensy_board: "TEENSY", esp8266_wifi: "ESP8266",
  raspberry_pi_4: "PI 4", raspberry_pi_5: "PI 5",
  breadboard: "400PT", led: "5mm LED", rgb_led: "RGB", resistor: "RESISTOR",
  pushbutton: "TACT", potentiometer: "POT 10k", buzzer: "BUZZER", speaker: "SPEAKER",
  servo: "SG90", servo_mg996r: "MG996R", servo_fs90r: "FS90R",
  battery: "BATTERY", aa_battery_pack: "4×AA", nine_volt_battery: "9V",
  lipo_battery_37v: "LiPo 3.7V", solar_panel: "SOLAR", capacitor: "CAP",
  capacitor_ceramic_104: "104", capacitor_electrolytic_100uf: "100µF",
  switch: "SLIDE", toggle_switch: "SPDT", dip_switch: "DIP×4",
  rotary_switch: "ROTARY×4", slide_potentiometer: "SLIDE POT",
  trimmer_potentiometer: "TRIM 10k", arcade_button: "30mm", limit_switch: "LIMIT",
  microswitch: "MICRO SW", float_switch: "FLOAT", magnetic_door_sensor: "REED DOOR",
  tilt_switch: "TILT", reed_switch: "REED", keypad: "KEYPAD", keypad_4x4: "4×4 KEYS",
  membrane_keypad_4x3: "4×3 MEMBRANE", joystick: "XY JOY", rotary_encoder: "KY-040",
  lcd: "LCD 16×2", lcd_20x4: "LCD 20×4", oled_ssd1306: "SSD1306", oled_sh1106: "SH1106",
  tft_display: "TFT", tft_st7735: "ST7735", epaper_29: "E-PAPER 2.9\"",
  seven_segment: "7-SEG", seven_seg_4digit: "TM1637", led_matrix_8x8: "MAX7219 8×8",
  dot_matrix_4x: "MAX7219 ×4", led_bar_graph: "BAR×10", neopixel_strip: "WS2812 ×8",
  led_strip_sk6812: "SK6812", led_ring_12: "RING ×12", led_ring_16: "RING ×24",
  traffic_light_module: "R/Y/G", laser_module_ky008: "KY-008",
};

export function shortCode(type: CompType): string {
  const known = SHORT_CODES[type];
  if (known) return known;
  const name = COMP_META[type].name.replace(/\s*\([^)]*\)/g, "").trim();
  // Prefer the model token (contains a digit) — that's what's printed on
  // real modules: BMP280, HC-SR04, MQ-2, NE555, 74HC595…
  const tokens = name.split(/\s+/);
  const model = tokens.find((t) => /\d/.test(t) && t.length >= 3);
  if (model) return model.toUpperCase().slice(0, 14);
  return tokens.slice(0, 2).join(" ").toUpperCase().slice(0, 14);
}

// ------------------------------------------------------------- sensing motif
export type Motif =
  | "lens" | "dual-window" | "vents" | "hole-grid" | "antenna" | "shield"
  | "heart" | "axes" | "chip-pins" | "coil" | "fork" | "dome" | "mesh"
  | "screen" | "keys" | "dial" | "blades" | "terminals" | "generic";

const MOTIF_RULES: [RegExp, Motif][] = [
  [/ultrasonic|tof|lidar|break_beam/, "dual-window"],
  [/pir|microwave/, "dome"],
  [/mq\d|gas|air|dust|pm25|co2|flame/, "mesh"],
  [/soil|water_level|rain|capacitive_soil/, "fork"],
  [/dht|temp_humidity|sht31/, "vents"],
  [/bmp|bme|pressure|env/, "hole-grid"],
  [/ldr|light|lux|uv|color|colour|spectral|photodiode|gesture|apds|tsl|veml|as7341|tcs/, "lens"],
  [/pulse|heart|spo2|ecg|gsr|max30102/, "heart"],
  [/imu|mpu|accel|compass|gyro/, "axes"],
  [/gps|lora|bluetooth|gsm|wifi|radio|nrf|can_|rs485|hc05|hm10|esp01/, "antenna"],
  [/rfid/, "coil"],
  [/oled|lcd|tft|epaper|seven|matrix|display/, "screen"],
  [/keypad|membrane/, "keys"],
  [/potentiometer|encoder|joystick|trimmer|slide_pot/, "dial"],
  [/fan|brushless|wind/, "blades"],
  [/relay|driver|converter|charger|regulator|buck|boost|pca9685|mosfet_module/, "terminals"],
  [/adc|dac|eeprom|shift|timer|opamp|ic_|optocoupler/, "chip-pins"],
];

export function motifOf(type: CompType): Motif {
  for (const [re, motif] of MOTIF_RULES) if (re.test(type)) return motif;
  return "generic";
}

/** Deterministic per-type detail seed (chip offset, cap side, LED dot…)
 *  so sibling modules differ in layout as well as colour/code/motif. */
export function detailSeed(type: CompType): number {
  return hashOf(type) % 4;
}

/** Artwork identity signature — used by verification to prove no two part
 *  types share identical artwork (shape + size + colour + motif + code). */
export function artworkSignature(type: CompType, shape: string, variant?: string): string {
  const meta = COMP_META[type];
  const board = boardIdentityFor(type, variant);
  return [
    shape,
    `${meta.w}x${meta.d}`,
    bodyColor(type, variant),
    motifOf(type),
    shortCode(type),
    board ? `${board.usb}/${board.headers}/${board.chip}/${board.antenna ? "ant" : ""}${board.barrel ? "barrel" : ""}${board.jumpers ? "jump" : ""}${board.doubleHeader ? "dbl" : ""}` : `seed${detailSeed(type)}`,
    variant ?? "",
  ].join("|");
}

/** Native board facts shown in the 360° inspector. Logical pin IDs on the
 *  bench stay D0–D13/A0–A5 (lessons/saves unchanged); these facts name the
 *  real-world silkscreen, logic voltage and ADC so students learn the
 *  true board. Wireless is a simulated model — no real network/account. */
export interface BoardFacts {
  logic: string;
  adc: string;
  pinNames: string;
  caution: string;
}
export const BOARD_FACTS: Partial<Record<CompType, BoardFacts>> = {
  arduino_uno: { logic: "5V logic", adc: "10-bit ADC (0–1023)", pinNames: "D0–D13 digital, A0–A5 analog, USB-B + barrel jack", caution: "D0/D1 are the USB serial pins — avoid them for sensors while using Serial." },
  arduino_mega: { logic: "5V logic", adc: "10-bit ADC (0–1023)", pinNames: "Mega 2560 Rev3: D0–D21 top, D22–D53 end header, A0–A15 bottom", caution: "Same 5V rules as Uno; the long end header carries the extra pins." },
  arduino_nano: { logic: "5V logic", adc: "10-bit ADC (0–1023)", pinNames: "Nano classic V3 rows: D13/3.3V/AREF/A0–A7/5V/RESET/GND/VIN and D12–D2/GND/RESET/D0/D1", caution: "Plugs straight into a breadboard; keep the USB end clear of wires." },
  arduino_micro: { logic: "5V logic", adc: "10-bit ADC (0–1023)", pinNames: "Narrow strip, micro-USB, D/A silk", caution: "USB HID model only in this lab — no real keyboard/mouse output." },
  attiny85_board: { logic: "5V logic (USB)", adc: "10-bit ADC (0–1023)", pinNames: "Tiny black board, USB-A tongue, P0–P5 silk", caution: "Very few pins — plan wiring before adding parts." },
  esp32: { logic: "3.3V logic — NOT 5V tolerant", adc: "12-bit ADC (0–4095) on real hardware", pinNames: "ESP32 DevKit V1 30-pin (DOIT) order, shield can + antenna keep-out, GPIO silk", caution: "GPIO34–39 are input-only on real ESP32. Never feed 5V into a GPIO. Wi-Fi here is a simulated model." },
  esp32_s3_board: { logic: "3.3V logic — NOT 5V tolerant", adc: "12-bit ADC (0–4095) on real hardware", pinNames: "Black narrow board, twin USB-C, antenna, GPIO silk", caution: "Keep 5V away from GPIO pins. Wireless is a simulated model." },
  esp8266_wifi: { logic: "3.3V logic — NOT 5V tolerant", adc: "10-bit ADC, one analog pin (A0)", pinNames: "NodeMCU V1.0/V2 (Amica) 30-pin order, shield can + antenna, D0–D8 silk (D1=GPIO5, D2=GPIO4)", caution: "Power from 3V3 only. Wi-Fi here is a simulated model, no real network." },
  raspberry_pi_pico: { logic: "3.3V logic — NOT 5V tolerant", adc: "12-bit ADC (0–4095) on real hardware", pinNames: "Pico 40-pin order, GND every 5th hole, gold castellated edges, GP silk, BOOTSEL", caution: "GP26–28 are the ADC pins. Never feed 5V into a GP pin." },
  stm32_bluepill: { logic: "3.3V logic (some pins 5V tolerant)", adc: "12-bit ADC (0–4095) on real hardware", pinNames: "Blue Pill F103C8 order: VBAT/PC13–15/PA/PB/NRST, yellow boot jumpers, micro-USB", caution: "Yellow jumpers select boot mode — leave them as drawn for normal runs." },
  teensy_board: { logic: "3.3V logic", adc: "13-bit ADC on real hardware", pinNames: "Teensy 4.0 edge order: GND/0–12 and VIN/AGND/3.3V/23–13", caution: "Small and fast; check pin numbers twice before wiring." },
  raspberry_pi_4: { logic: "3.3V GPIO — NOT 5V tolerant", adc: "NO analog input — add ADS1115/MCP3008 ADC module", pinNames: "85×56mm green, BCM2711 quad Cortex-A72 1.8GHz, RAM 1/2/4/8GB, 2×micro-HDMI, USB-C 5V/3A, 2×USB3+2×USB2, Gigabit Ethernet, 40-pin GPIO header, CSI+DSI, microSD", caution: "Linux/Python board (gpiozero), not an Arduino sketch. 5V into a GPIO pin can damage it. Shut down before removing power." },
  raspberry_pi_5: { logic: "3.3V GPIO — NOT 5V tolerant", adc: "NO analog input — add ADS1115/MCP3008 ADC module", pinNames: "85×56mm green, BCM2712 quad Cortex-A76 2.4GHz, RAM 2/4/8/16GB, USB-C PD 5V/5A, power button, RTC battery connector, PCIe FPC, dual camera/display connectors, 40-pin GPIO header", caution: "Linux/Python board (gpiozero), not an Arduino sketch. 5V into a GPIO pin can damage it. Use the power button / shutdown, never just pull the plug." },
};
