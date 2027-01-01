// Part catalogue organisation: functional groups, 3D shape archetypes and
// real-world variant options for every one of the 207 part types.
// Original clean-room organisation — generic part names and behaviour only.

import {
  BATTERY_TYPES, COMP_META, compLabel, supplyVolts,
  type Comp, type CompType,
} from "./circuit";
import { bodyColor } from "./partVisuals";

// ---------------------------------------------------------------- groups
export const PART_GROUPS = [
  "Microcontrollers",
  "Single-board Computers",
  "Breadboards & Wires",
  "LEDs & Lights",
  "Passives",
  "Sensors",
  "Inputs",
  "Actuators & Motors",
  "Displays",
  "Power",
  "Logic & ICs",
  "Communication",
] as const;
export type PartGroup = (typeof PART_GROUPS)[number];

export const GROUP_MEMBERS: Record<PartGroup, CompType[]> = {
  // Beginner-first (boss 11:47 defaults): Uno, Nano, ESP32, ESP8266,
  // Mega first; advanced boards after — never STM32/Teensy first.
  Microcontrollers: [
    "arduino_uno", "arduino_nano", "esp32", "esp8266_wifi", "arduino_mega",
    "raspberry_pi_pico", "stm32_bluepill", "teensy_board", "attiny85_board",
    "esp32_s3_board", "arduino_micro",
  ],
  "Single-board Computers": ["raspberry_pi_4", "raspberry_pi_5"],
  "Breadboards & Wires": ["breadboard"],
  "LEDs & Lights": [
    "led", "rgb_led", "neopixel_strip", "led_bar_graph", "traffic_light_module",
    "led_ring_12", "led_ring_16", "led_strip_sk6812", "laser_module_ky008",
  ],
  Passives: [
    "resistor", "capacitor", "diode_1n4007", "transistor_2n2222", "mosfet_2n7000",
    "capacitor_ceramic_104", "capacitor_electrolytic_100uf", "inductor_10uh",
    "fuse_glass", "diode_1n4148", "diode_zener_5v1", "transistor_bc547",
    "transistor_tip120", "mosfet_irf540n", "optocoupler_pc817",
  ],
  Sensors: [
    "ultrasonic_hcsr04", "pir_sensor", "ir_sensor", "ldr", "temp_humidity",
    "soil_moisture", "water_level", "rain_sensor", "flame_smoke", "sound_sensor",
    "imu", "lidar", "current_sensor", "dht11", "lm35", "ntc_thermistor", "mq2_gas",
    "vibration_sensor_sw420", "hall_sensor", "mpu6050", "bmp280", "tcs3200",
    "pulse_sensor", "ds18b20", "mq135_air", "dust_sensor", "load_cell_hx711",
    "flex_sensor", "force_sensor_fsr", "uv_sensor", "co2_sensor", "tcrt5000_line",
    "water_flow_yfs201", "max30102_spo2", "apds9960_gesture", "ina219_current",
    "tsl2561_lux", "sht31_temp_humidity", "bme280_env", "vl53l0x_tof",
    "tcs34725_color", "sgp30_air", "veml7700_lux", "as7341_spectral", "tmp36_temp",
    "thermocouple_max6675", "ultrasonic_us100", "ultrasonic_jsnsr04t", "pir_hcsr505",
    "microwave_rcwl0516", "sound_ky038", "knock_sensor", "ecg_ad8232", "gsr_sensor",
    "alcohol_mq3", "methane_mq4", "pm25_pms5003", "wind_speed_sensor",
    "compass_hmc5883l", "accel_adxl345", "capacitive_soil_v2", "photodiode_sensor",
    "break_beam_sensor", "mlx90614_ir_thermometer",
  ],
  Inputs: [
    "pushbutton", "potentiometer", "switch", "touch_sensor", "joystick", "keypad",
    "tilt_switch", "reed_switch", "rotary_encoder", "keypad_4x4", "toggle_switch",
    "dip_switch", "ttp223_touch", "ir_receiver", "arcade_button", "limit_switch",
    "microswitch", "float_switch", "magnetic_door_sensor", "slide_potentiometer",
    "trimmer_potentiometer", "rotary_switch", "membrane_keypad_4x3", "capacitive_button",
  ],
  "Actuators & Motors": [
    "buzzer", "servo", "speaker", "dc_motor", "motor_driver", "relay", "water_pump",
    "fan", "stepper_motor", "solenoid", "vibration_motor", "peltier_module",
    "electromagnet", "motor_driver_l298n", "dc_gear_motor", "stepper_nema17",
    "servo_mg996r", "servo_fs90r", "brushless_motor", "esc_30a", "water_pump_12v",
    "air_pump", "peristaltic_pump", "relay_2channel", "relay_4channel",
    "mosfet_module_irf520", "motor_driver_tb6612", "motor_driver_a4988",
    "pca9685_servo_driver", "dfplayer_mini_mp3",
  ],
  Displays: [
    "oled_ssd1306", "lcd", "seven_segment", "led_matrix_8x8", "tft_display",
    "oled_sh1106", "lcd_20x4", "epaper_29", "tft_st7735", "seven_seg_4digit",
    "dot_matrix_4x",
  ],
  Power: [
    "battery", "solar_panel", "voltage_regulator_7805", "regulator_ams1117_33",
    "buck_lm2596", "boost_mt3608", "tp4056_charger", "lipo_battery_37v",
    "aa_battery_pack", "nine_volt_battery", "usb_c_power_module",
  ],
  "Logic & ICs": [
    "rfid_rc522", "rtc_ds3231", "fingerprint_sensor", "camera_module", "sd_card_module",
    "shift_register_74hc595", "timer_ne555", "opamp_lm358", "ads1115_adc",
    "mcp3008_adc", "ic_74hc165", "ic_74hc08_and", "ic_74hc04_not",
    "ic_cd4017_counter", "eeprom_at24c32", "dac_mcp4725",
  ],
  Communication: [
    "gps_module", "lora_module", "bluetooth_module", "gsm_module", "smartphone",
    "hc05_bluetooth", "wifi_esp01", "bluetooth_hm10", "nrf24l01_radio",
    "can_mcp2515", "rs485_max485", "gps_neo6m", "ir_transmitter_ky005",
  ],
};

export const GROUP_OF = {} as Record<CompType, PartGroup>;
export const UNGROUPED: CompType[] = [];
for (const group of PART_GROUPS) {
  for (const type of GROUP_MEMBERS[group]) GROUP_OF[type] = group;
}
for (const type of Object.keys(COMP_META) as CompType[]) {
  if (!GROUP_OF[type]) {
    UNGROUPED.push(type);
    GROUP_OF[type] = "Sensors";
  }
}

// ------------------------------------------------------- 3D shape archetypes
export type PartShape =
  | "board" | "breadboard" | "led" | "rgb_led" | "axial" | "cap_can" | "cap_ceramic"
  | "to92" | "to220" | "dip_ic" | "pushbutton" | "arcade" | "slide_switch" | "toggle"
  | "dip_switch" | "pot" | "slide_pot" | "trimmer" | "encoder" | "joystick" | "keypad"
  | "membrane" | "buzzer" | "speaker" | "servo" | "motor_wheel" | "gear_motor"
  | "stepper" | "nema" | "brushless" | "fan" | "pump" | "peristaltic" | "solenoid"
  | "relay" | "battery_pack" | "aa_pack" | "nine_volt" | "lipo" | "solar"
  | "ultrasonic" | "pir_dome" | "gas_can" | "probe" | "soil_fork" | "rain_plate"
  | "flex_strip" | "load_bar" | "flow" | "wind_cups" | "lidar" | "camera"
  | "fingerprint" | "rfid_plate" | "antenna" | "gps_patch" | "smartphone"
  | "lcd" | "oled" | "tft" | "epaper" | "seven_seg" | "dot_matrix" | "led_matrix"
  | "led_bar" | "led_strip" | "led_ring" | "traffic" | "laser" | "sd_module"
  | "rtc_coin" | "peltier" | "coil" | "vibration_coin" | "heatsink_module"
  | "terminal_module" | "usb_module" | "charger" | "converter"
  | "dht_box" | "mic_capsule" | "touch_pad" | "limit_arm" | "float_ball"
  | "door_contact" | "glass_fuse" | "inductor" | "dfplayer" | "esc"
  // Named sensing-organ shapes (sensorSignature.ts) — the old generic
  // "sensor_module" archetype is deleted: no part may resolve to a
  // label-swap box. Each of these names its organ builder.
  | "ir_corner_dots" | "ldr_disc" | "flame_teardrop" | "imu_chip"
  | "vibration_spring" | "baro_lid" | "colour_window" | "ir_dome"
  | "uv_disc" | "line_track" | "gesture_window" | "lux_window"
  | "humidity_window" | "tof_frame" | "air_slot" | "spectral_slit"
  | "adc_pads" | "microwave_patch" | "compass_chip" | "accel_chip"
  | "photodiode_dome" | "break_beam_fork" | "mlx_can" | "dac_pad";

const SHAPE_MEMBERS: Partial<Record<PartShape, CompType[]>> = {
  board: [...GROUP_MEMBERS.Microcontrollers, ...GROUP_MEMBERS["Single-board Computers"]],
  breadboard: ["breadboard"],
  led: ["led"],
  rgb_led: ["rgb_led"],
  axial: ["resistor", "diode_1n4007", "diode_1n4148", "diode_zener_5v1"],
  cap_can: ["capacitor", "capacitor_electrolytic_100uf"],
  cap_ceramic: ["capacitor_ceramic_104", "ntc_thermistor", "knock_sensor"],
  to92: ["transistor_2n2222", "transistor_bc547", "mosfet_2n7000", "lm35", "tmp36_temp", "hall_sensor"],
  to220: ["mosfet_irf540n", "transistor_tip120", "voltage_regulator_7805", "regulator_ams1117_33"],
  dip_ic: [
    "shift_register_74hc595", "timer_ne555", "opamp_lm358", "optocoupler_pc817",
    "ic_74hc165", "ic_74hc08_and", "ic_74hc04_not", "ic_cd4017_counter",
    "eeprom_at24c32", "mcp3008_adc",
  ],
  pushbutton: ["pushbutton", "capacitive_button"],
  arcade: ["arcade_button"],
  slide_switch: ["switch", "tilt_switch", "reed_switch"],
  toggle: ["toggle_switch", "rotary_switch"],
  dip_switch: ["dip_switch"],
  pot: ["potentiometer"],
  slide_pot: ["slide_potentiometer"],
  trimmer: ["trimmer_potentiometer"],
  encoder: ["rotary_encoder"],
  joystick: ["joystick"],
  keypad: ["keypad", "keypad_4x4"],
  membrane: ["membrane_keypad_4x3"],
  buzzer: ["buzzer"],
  speaker: ["speaker"],
  servo: ["servo", "servo_mg996r", "servo_fs90r"],
  motor_wheel: ["dc_motor"],
  gear_motor: ["dc_gear_motor"],
  stepper: ["stepper_motor"],
  nema: ["stepper_nema17"],
  brushless: ["brushless_motor"],
  fan: ["fan"],
  pump: ["water_pump", "water_pump_12v", "air_pump"],
  peristaltic: ["peristaltic_pump"],
  solenoid: ["solenoid"],
  relay: ["relay", "relay_2channel", "relay_4channel"],
  battery_pack: ["battery"],
  aa_pack: ["aa_battery_pack"],
  nine_volt: ["nine_volt_battery"],
  lipo: ["lipo_battery_37v"],
  solar: ["solar_panel"],
  ultrasonic: ["ultrasonic_hcsr04", "ultrasonic_us100", "ultrasonic_jsnsr04t"],
  pir_dome: ["pir_sensor", "pir_hcsr505"],
  gas_can: ["mq2_gas", "mq135_air", "alcohol_mq3", "methane_mq4", "co2_sensor", "pm25_pms5003", "dust_sensor"],
  probe: ["ds18b20", "thermocouple_max6675", "soil_moisture", "capacitive_soil_v2", "water_level"],
  rain_plate: ["rain_sensor"],
  flex_strip: ["flex_sensor", "force_sensor_fsr", "gsr_sensor"],
  load_bar: ["load_cell_hx711"],
  flow: ["water_flow_yfs201"],
  wind_cups: ["wind_speed_sensor"],
  lidar: ["lidar"],
  camera: ["camera_module"],
  fingerprint: ["fingerprint_sensor"],
  rfid_plate: ["rfid_rc522"],
  antenna: [
    "lora_module", "bluetooth_module", "gsm_module", "hc05_bluetooth", "wifi_esp01",
    "bluetooth_hm10", "nrf24l01_radio",
  ],
  gps_patch: ["gps_module", "gps_neo6m"],
  smartphone: ["smartphone"],
  lcd: ["lcd", "lcd_20x4"],
  oled: ["oled_ssd1306", "oled_sh1106"],
  tft: ["tft_display", "tft_st7735"],
  epaper: ["epaper_29"],
  seven_seg: ["seven_segment", "seven_seg_4digit"],
  dot_matrix: ["dot_matrix_4x"],
  led_matrix: ["led_matrix_8x8"],
  led_bar: ["led_bar_graph"],
  led_strip: ["neopixel_strip", "led_strip_sk6812"],
  led_ring: ["led_ring_12", "led_ring_16"],
  traffic: ["traffic_light_module"],
  laser: ["laser_module_ky008"],
  sd_module: ["sd_card_module"],
  rtc_coin: ["rtc_ds3231"],
  peltier: ["peltier_module"],
  coil: ["electromagnet"],
  vibration_coin: ["vibration_motor"],
  heatsink_module: ["motor_driver", "motor_driver_l298n", "motor_driver_tb6612", "motor_driver_a4988", "mosfet_module_irf520"],
  terminal_module: ["pca9685_servo_driver", "can_mcp2515", "rs485_max485", "current_sensor", "ina219_current"],
  usb_module: ["usb_c_power_module"],
  charger: ["tp4056_charger"],
  converter: ["buck_lm2596", "boost_mt3608"],
  dht_box: ["dht11", "temp_humidity"],
  mic_capsule: ["sound_sensor", "sound_ky038"],
  touch_pad: ["touch_sensor", "ttp223_touch", "pulse_sensor", "max30102_spo2", "ecg_ad8232"],
  limit_arm: ["limit_switch", "microswitch"],
  float_ball: ["float_switch"],
  door_contact: ["magnetic_door_sensor"],
  glass_fuse: ["fuse_glass"],
  inductor: ["inductor_10uh"],
  dfplayer: ["dfplayer_mini_mp3"],
  esc: ["esc_30a"],
  // Ex-sensor_module types, each on its named organ shape.
  ir_corner_dots: ["ir_sensor"],
  ldr_disc: ["ldr"],
  flame_teardrop: ["flame_smoke"],
  imu_chip: ["imu", "mpu6050"],
  vibration_spring: ["vibration_sensor_sw420"],
  baro_lid: ["bmp280", "bme280_env"],
  colour_window: ["tcs3200", "tcs34725_color"],
  ir_dome: ["ir_receiver", "ir_transmitter_ky005"],
  uv_disc: ["uv_sensor"],
  line_track: ["tcrt5000_line"],
  gesture_window: ["apds9960_gesture"],
  lux_window: ["tsl2561_lux", "veml7700_lux"],
  humidity_window: ["sht31_temp_humidity"],
  tof_frame: ["vl53l0x_tof"],
  air_slot: ["sgp30_air"],
  spectral_slit: ["as7341_spectral"],
  adc_pads: ["ads1115_adc"],
  microwave_patch: ["microwave_rcwl0516"],
  compass_chip: ["compass_hmc5883l"],
  accel_chip: ["accel_adxl345"],
  photodiode_dome: ["photodiode_sensor"],
  break_beam_fork: ["break_beam_sensor"],
  mlx_can: ["mlx90614_ir_thermometer"],
  dac_pad: ["dac_mcp4725"],
};

export const SHAPE_OF = {} as Record<CompType, PartShape>;
export const UNSHAPED: CompType[] = [];
for (const [shape, types] of Object.entries(SHAPE_MEMBERS) as [PartShape, CompType[]][]) {
  for (const type of types) SHAPE_OF[type] = shape;
}
for (const type of Object.keys(COMP_META) as CompType[]) {
  if (!SHAPE_OF[type]) {
    // No generic fallback archetype exists any more. An unshaped type is a
    // catalogue bug: it is recorded in UNSHAPED (contact sheet + selftest
    // flag it) and drawn as a plain DIP only so the bench never crashes.
    UNSHAPED.push(type);
    SHAPE_OF[type] = "dip_ic";
  }
}

// Accent colour per part = its natural PCB/body colour from the identity
// table (partVisuals.ts) — Pico green, Blue Pill blue, ESP32 black, Uno
// teal. No hash colours: colour is identification, not decoration.
export function partAccent(type: CompType, variant?: string): string {
  return bodyColor(type, variant);
}

// ---------------------------------------------------------------- variants
export interface VariantDef {
  label: string;
  options: string[];
}

const V = (label: string, options: string[]): VariantDef => ({ label, options });

export const VARIANTS: Partial<Record<CompType, VariantDef>> = {
  rgb_led: V("Common leg", ["Common cathode", "Common anode"]),
  led: V("Colour", ["red", "amber", "yellow", "green", "blue", "cyan", "purple", "pink", "white", "orange"]),
  resistor: V("Value", ["220Ω", "100Ω", "330Ω", "470Ω", "1kΩ", "2kΩ", "4.7kΩ", "10kΩ", "47kΩ", "10Ω"]),
  capacitor: V("Value", ["1µF", "100µF", "10µF", "470µF", "1000µF"]),
  capacitor_ceramic_104: V("Value", ["100nF (104)", "10nF (103)", "1µF (105)"]),
  // Lane B passives: every listed form keeps the same real pin order
  // (diodes anode/cathode; 2N2222 E-B-C; BC547 C-B-E; TIP120 B-C-E;
  // MOSFETs G-D-S; PC817 A/K/C/E), so changing variant never rewires
  // the student's circuit into a different pinout.
  diode_1n4007: V("Model", ["1N4007 1000V", "1N4004 400V", "1N4001 50V"]),
  diode_1n4148: V("Model", ["1N4148", "1N4448"]),
  diode_zener_5v1: V("Zener voltage", ["5.1V", "3.3V", "9.1V"]),
  transistor_2n2222: V("Model", ["2N2222 E-B-C", "PN2222 E-B-C"]),
  transistor_bc547: V("Model", ["BC547 C-B-E", "BC337 C-B-E"]),
  transistor_tip120: V("Model", ["TIP120 B-C-E", "TIP122 B-C-E"]),
  mosfet_2n7000: V("Package", ["2N7000 S-G-D", "2N7000 SMD S-G-D"]),
  mosfet_irf540n: V("Model", ["IRF540N G-D-S", "IRFZ44N G-D-S"]),
  optocoupler_pc817: V("Package", ["PC817", "PC817 SMD"]),
  capacitor_electrolytic_100uf: V("Value", ["100µF 25V", "10µF 25V", "470µF 16V", "1000µF 16V"]),
  inductor_10uh: V("Value", ["10µH", "100µH", "1mH"]),
  fuse_glass: V("Rating", ["1A", "0.5A", "2A", "5A"]),
  potentiometer: V("Resistance", ["10kΩ", "1kΩ", "5kΩ", "50kΩ", "100kΩ"]),
  slide_potentiometer: V("Resistance", ["10kΩ", "50kΩ", "100kΩ"]),
  trimmer_potentiometer: V("Resistance", ["10kΩ", "1kΩ", "100kΩ"]),
  battery: V("Voltage", ["5V", "3V", "6V", "9V", "12V"]),
  aa_battery_pack: V("Cells", ["4×AA · 6V", "2×AA · 3V", "6×AA · 9V"]),
  lipo_battery_37v: V("Capacity", ["500mAh", "1000mAh", "2000mAh"]),
  solar_panel: V("Model", ["5V 1W", "6V 2W", "12V 5W"]),
  buzzer: V("Type", ["active 5V", "passive (tone)"]),
  speaker: V("Model", ["0.5W 8Ω", "1W 8Ω", "3W 4Ω"]),
  servo: V("Gear", ["plastic gear", "metal gear"]),
  servo_fs90r: V("Model", ["FS90R continuous · 90° stop", "FS90 positional 0–180°"]),
  stepper_motor: V("Voltage", ["28BYJ-48 5V", "28BYJ-48 12V"]),
  motor_driver: V("Model", ["dual H-bridge", "dual H-bridge + heatsink"]),
  mosfet_module_irf520: V("Model", ["IRF520 module", "IRF540 module"]),
  servo_mg996r: V("Torque", ["MG996R 10kg", "MG995 12kg"]),
  dc_motor: V("Voltage", ["3V", "6V", "12V"]),
  dc_gear_motor: V("Gear ratio", ["1:48", "1:90", "1:120"]),
  fan: V("Voltage", ["5V", "12V"]),
  water_pump: V("Voltage", ["3–5V", "6V", "12V"]),
  water_pump_12v: V("Flow", ["240L/h", "600L/h"]),
  relay: V("Coil", ["5V coil", "12V coil"]),
  relay_2channel: V("Coil", ["5V coil", "12V coil"]),
  relay_4channel: V("Coil", ["5V coil", "12V coil"]),
  solenoid: V("Voltage", ["5V", "12V"]),
  // Stick 8 and Ring 12 are fixed-count parts. The larger LED Ring
  // tile defaults to 24 pixels (16-pixel variant), and the SK6812
  // strip is a 60-pixels-per-metre strip cut to the chosen count.
  led_ring_16: V("Pixels", ["24 pixels", "16 pixels"]),
  led_strip_sk6812: V("Pixels", ["30 pixels · 60/m", "10 pixels · 60/m", "20 pixels · 60/m"]),
  led_bar_graph: V("Colour", ["red", "green", "yellow", "mixed"]),
  oled_ssd1306: V("Model / interface", ["0.96\" I2C", "1.3\" I2C", "0.96\" SPI"]),
  oled_sh1106: V("Model / interface", ["1.3\" I2C", "1.3\" SPI"]),
  lcd: V("Backlight", ["blue I2C", "green I2C", "parallel"]),
  lcd_20x4: V("Backlight", ["blue I2C", "green I2C"]),
  tft_display: V("Model", ["ILI9341 2.4in SPI"]),
  tft_st7735: V("Model", ["1.44\" SPI", "1.8\" SPI"]),
  epaper_29: V("Colour", ["black/white", "black/white/red"]),
  seven_segment: V("Type", ["common cathode", "common anode"]),
  seven_seg_4digit: V("Colour", ["red", "green", "blue"]),
  led_matrix_8x8: V("Colour", ["red", "green", "blue"]),
  dot_matrix_4x: V("Modules", ["4 modules", "8 modules"]),
  breadboard: V("Board", ["full-size 830pt", "half-size 400pt", "mini 170pt", "perfboard 5×7cm"]),
  pushbutton: V("Cap colour", ["red", "black", "blue", "yellow", "green"]),
  arcade_button: V("Colour", ["red", "blue", "green", "yellow"]),
  keypad_4x4: V("Type", ["membrane", "hard keys"]),
  membrane_keypad_4x3: V("Layout", ["4×3", "4×4"]),
  joystick: V("Type", ["analog XY + button", "analog XY"]),
  rotary_encoder: V("Detents", ["20 detents", "24 detents"]),
  toggle_switch: V("Type", ["SPDT", "DPDT"]),
  dip_switch: V("Ways", ["4-way", "2-way", "8-way"]),
  ultrasonic_hcsr04: V("Range", ["2–200cm", "2–400cm"]),
  dht11: V("Model", ["DHT11", "DHT22 (AM2302)"]),
  soil_moisture: V("Type", ["resistive fork", "capacitive"]),
  ds18b20: V("Cable", ["1m probe", "3m probe"]),
  load_cell_hx711: V("Capacity", ["1kg", "5kg", "10kg", "20kg"]),
  flex_sensor: V("Length", ["5.5cm", "11cm"]),
  force_sensor_fsr: V("Model", ["round 12mm", "square 38mm"]),
  water_flow_yfs201: V("Model", ["1/2 inch", "3/4 inch"]),
  wind_speed_sensor: V("Type", ["3-cup", "5-cup"]),
  gps_module: V("Antenna", ["patch antenna", "external antenna"]),
  gps_neo6m: V("Antenna", ["patch antenna", "external antenna"]),
  lora_module: V("Band", ["433MHz", "868MHz", "915MHz"]),
  nrf24l01_radio: V("Antenna", ["PCB antenna", "external SMA"]),
  bluetooth_module: V("Model", ["HC-06 slave"]),
  esp8266_wifi: V("Board", ["NodeMCU V1.0/V2 30-pin"]),
  arduino_uno: V("Board", ["Arduino Uno R3"]),
  arduino_nano: V("Board", ["Nano classic V3"]),
  esp32: V("Board", ["ESP32 DevKit V1 30-pin"]),
  raspberry_pi_pico: V("Board", ["Pico", "Pico W (Wi-Fi)"]),
  raspberry_pi_4: V("RAM", ["4GB RAM", "1GB RAM", "2GB RAM", "8GB RAM"]),
  raspberry_pi_5: V("RAM", ["4GB RAM", "2GB RAM", "8GB RAM", "16GB RAM"]),
  stm32_bluepill: V("Pill", ["Blue Pill F103C8"]),
  arduino_mega: V("Board", ["Mega 2560 Rev3", "Mega + Wi-Fi"]),
  arduino_micro: V("Board", ["Micro", "Micro USB HID"]),
  teensy_board: V("Board", ["Teensy 4.0"]),
  attiny85_board: V("Board", ["ATtiny85 board P0–P5"]),
  motor_driver_l298n: V("Channels", ["dual H-bridge", "dual + heatsink"]),
  motor_driver_a4988: V("Microstep", ["full step", "1/16 microstep"]),
  stepper_nema17: V("Torque", ["NEMA17 0.4Nm", "NEMA17 0.59Nm"]),
  brushless_motor: V("KV rating", ["1000KV", "1400KV", "2300KV"]),
  esc_30a: V("Rating", ["30A", "20A", "40A"]),
  pca9685_servo_driver: V("I2C address", ["16 channels · 0x40", "chained ×2 · 0x40+0x41"]),
  buck_lm2596: V("Output", ["adjustable", "5V fixed", "3.3V fixed"]),
  boost_mt3608: V("Output", ["5V", "9V", "12V"]),
  tp4056_charger: V("Type", ["USB-C", "micro-USB", "with protection"]),
  usb_c_power_module: V("Output", ["5V", "9V trigger", "12V trigger"]),
  camera_module: V("Lens", ["OV7670 VGA"]),
  fingerprint_sensor: V("Type", ["optical", "capacitive"]),
  rfid_rc522: V("Tag", ["card", "key fob"]),
  sd_card_module: V("Card", ["microSD", "SD"]),
  dfplayer_mini_mp3: V("Storage", ["microSD", "USB drive"]),
  laser_module_ky008: V("Colour", ["red 650nm", "green 532nm"]),
  peltier_module: V("Model", ["TEC1-12706", "TEC1-12710"]),
  electromagnet: V("Voltage", ["5V", "12V"]),
  vibration_motor: V("Type", ["coin", "cylinder"]),
  float_switch: V("Type", ["vertical", "horizontal"]),
  limit_switch: V("Actuator", ["roller lever", "straight lever"]),
  magnetic_door_sensor: V("Type", ["wired reed", "surface mount"]),
  ir_receiver: V("Frequency", ["38kHz", "56kHz"]),
  pir_sensor: V("Lens", ["standard dome", "wide dome"]),
  lidar: V("Range", ["4m", "12m", "40m"]),
  smartphone: V("App", ["command slider", "dashboard"]),
};

export function variantOf(type: CompType): VariantDef | null {
  return VARIANTS[type] ?? null;
}

/**
 * Category-tile defaults = the variant Mentor most often demands
 * (lane14: 1kΩ resistor default was wrong for most projects).
 */
export const DEFAULT_VARIANTS: Partial<Record<CompType, string>> = {
  arduino_uno: "Arduino Uno R3",
  esp32: "ESP32 DevKit V1 30-pin",
  breadboard: "full-size 830pt",
  led: "red",
  resistor: "220Ω",
  capacitor: "1000µF",
  capacitor_ceramic_104: "100nF (104)",
  capacitor_electrolytic_100uf: "100µF 25V",
  potentiometer: "10kΩ",
  oled_ssd1306: "0.96\" I2C",
  dht11: "DHT11",
  servo: "plastic gear",
  buzzer: "active 5V",
  // Default form must match the modelled pins (I2C backpack
  // GND/VCC/SDA/SCL); the parallel 16-pin header is the OPEN form
  // and Checks names it when chosen (evidence v3, OPEN resolution).
  lcd: "blue I2C",
  // Battery Pack tile default matches its spec ("5V supply") and
  // supplyVolts() for a label-only pack; 9V is a chosen variant,
  // never the silent default (2026-12-24 shared fix).
  battery: "5V",
  relay: "5V coil",
  relay_2channel: "5V coil",
  relay_4channel: "5V coil",
  diode_1n4007: "1N4007 1000V",
  diode_1n4148: "1N4148",
  diode_zener_5v1: "5.1V",
  transistor_2n2222: "2N2222 E-B-C",
  transistor_bc547: "BC547 C-B-E",
  transistor_tip120: "TIP120 B-C-E",
  mosfet_2n7000: "2N7000 S-G-D",
  mosfet_irf540n: "IRF540N G-D-S",
  optocoupler_pc817: "PC817",
  servo_fs90r: "FS90R continuous · 90° stop",
  stepper_motor: "28BYJ-48 5V",
  pca9685_servo_driver: "16 channels · 0x40",
  dip_switch: "8-way",
  led_ring_16: "24 pixels",
  led_strip_sk6812: "30 pixels · 60/m",
  solar_panel: "6V 2W",
  raspberry_pi_5: "8GB RAM",
  buck_lm2596: "5V fixed",
  boost_mt3608: "5V",
};

export function defaultVariantOf(type: CompType): string | undefined {
  return DEFAULT_VARIANTS[type] ?? variantOf(type)?.options[0];
}

/** Variant-expanded catalogue total: every listed variant counts once,
 *  and a part with no variants counts as its one real form. */
export const VARIANT_EXPANDED_TOTAL = (Object.keys(COMP_META) as CompType[])
  .reduce((sum, type) => sum + Math.max(1, variantOf(type)?.options.length ?? 1), 0);

/** Manifest reconciliation (Arena 2026-12-20, verified by import;
 *  +7 exact-collect options 2026-12-24 — LED amber/cyan/pink/purple,
 *  resistor 10Ω/2kΩ/47kΩ — so every variant Mentor demands is
 *  pickable in Parts): 207 part types = 116 with variants (293
 *  variant options) + 91 single-form; 293 + 91 = 384 total forms.
 *  Projects: 71 lessons +
 *  30 classic + 100 new + 100 more + 7 examples + 10 Pi = 318. */
export const MANIFEST_COUNTS = {
  partTypes: Object.keys(COMP_META).length,
  variantOptions: (Object.keys(COMP_META) as CompType[])
    .reduce((sum, type) => sum + (variantOf(type)?.options.length ?? 0), 0),
  forms: VARIANT_EXPANDED_TOTAL,
  // 568 = 250 Non-Microcontroller + 71 Lessons + 100 New + 100 More
  // + 30 Classic + 7 Examples + 10 Raspberry Pi.
  projects: 568,
} as const;

export interface CommonPartPreset {
  id: string;
  label: string;
  type: CompType | null; // null is the jumper-wire tool, not a placed part
  variant?: string;
}

/** The twelve beginner presets shown first, in this exact order. */
export const COMMON_PART_PRESETS: CommonPartPreset[] = [
  { id: "uno", label: "Arduino Uno R3", type: "arduino_uno", variant: "Arduino Uno R3" },
  { id: "esp32-devkit", label: "ESP32 DevKit", type: "esp32", variant: "ESP32 DevKit V1 30-pin" },
  { id: "full-breadboard", label: "Full breadboard", type: "breadboard", variant: "full-size 830pt" },
  { id: "wire", label: "Wire", type: null },
  { id: "resistor-220", label: "Resistor 220Ω", type: "resistor", variant: "220Ω" },
  { id: "led-red", label: "LED Red", type: "led", variant: "red" },
  { id: "push-button", label: "Push Button", type: "pushbutton", variant: "red" },
  { id: "pot-10k", label: "Pot 10kΩ", type: "potentiometer", variant: "10kΩ" },
  { id: "oled-ssd1306", label: "OLED SSD1306", type: "oled_ssd1306", variant: "0.96\" I2C" },
  { id: "dht22", label: "DHT22", type: "dht11", variant: "DHT22 (AM2302)" },
  { id: "sg90", label: "SG90 Servo", type: "servo", variant: "plastic gear" },
  { id: "piezo", label: "Piezo Buzzer", type: "buzzer", variant: "passive (tone)" },
];

/** Short tile name; the selected variant is shown separately in grey. */
export function tileDisplayName(type: CompType, variant?: string): string {
  const v = variant ?? defaultVariantOf(type);
  switch (type) {
    case "led": return "LED · 5 mm";
    case "dht11": return v?.includes("DHT22") ? "DHT22 Temp + Humidity" : "DHT11 Temp + Humidity";
    case "dot_matrix_4x": return "Dot Matrix · MAX7219";
    case "dip_switch": return "DIP Switch";
    case "breadboard": return v?.includes("perfboard") ? "Perfboard" : "Breadboard";
    case "led_ring_16": return "LED Ring";
    case "capacitor_ceramic_104": return "Ceramic Capacitor";
    case "capacitor_electrolytic_100uf": return "Electrolytic Capacitor";
    case "inductor_10uh": return "Inductor";
    case "fuse_glass": return "Glass Fuse";
    case "sd_card_module": return v === "SD" ? "SD Card Module (sim)" : "microSD Module (sim)";
    default: return COMP_META[type].name;
  }
}

const searchNormalise = (value: string): string => value
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[µμ]/g, "u")
  // toLowerCase turns Ω into ω — replace both (was Ω only, so the
  // ohm symbol was stripped and "220Ω" never matched "220 ohm").
  .replace(/[Ωω]/g, " ohm ")
  .replace(/[^a-z0-9]+/g, " ")
  // ASCII unit forms both ways: "1000uf" = "1000 uf",
  // "10k" = "10000" (so "10000 ohm" finds the 10k resistor).
  .replace(/(\d+(?:\.\d+)?)k\b/g, (_m, n: string) => `${Number(n) * 1000} ${n}k`)
  .replace(/(\d+(?:\.\d+)?)(uf|nf|pf|ohm|kohm|mm)\b/g, "$1$2 $1 $2")
  .replace(/\s+/g, " ")
  .trim();

/**
 * Tokenised part search. Every query word must match somewhere in the
 * tile's real name/spec/group/variants/aliases, so multi-word searches
 * such as "red led", "servo sg90" and "full breadboard" stay precise
 * instead of matching the first word only.
 */
export function partMatchesSearch(
  type: CompType,
  query: string,
  group: string,
  aliases = "",
): boolean {
  const tokens = searchNormalise(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [
    canonicalTileName(type),
    tileDisplayName(type),
    COMP_META[type].name,
    COMP_META[type].spec,
    group,
    type.replace(/_/g, " "),
    variantOf(type)?.label ?? "",
    variantOf(type)?.options.join(" ") ?? "",
    aliases,
  ].join(" ");
  const words = searchNormalise(haystack).split(/\s+/).filter(Boolean);
  // Exact word, word-start (letters), or a joined pair ("220ohm",
  // "esp32" style) — never a substring inside another word, so
  // "led" cannot match OLED and "32" cannot match ESP32.
  const joined = new Set<string>();
  for (let i = 0; i + 1 < words.length; i++) joined.add(`${words[i]}${words[i + 1]}`);
  return tokens.every((token) =>
    /^\d+$/.test(token)
      ? words.includes(token) || joined.has(token)
      : words.some((word) => word === token || (token.length >= 2 && word.startsWith(token)))
        || joined.has(token));
}

export interface NumericVariantHelp {
  label: string;
  placeholder: string;
  hint: string;
}

const NUMERIC_VARIANT_HELP: Partial<Record<CompType, NumericVariantHelp>> = {
  resistor: { label: "Custom resistance", placeholder: "e.g. 330 or 4.7k", hint: "Ω, kΩ or MΩ" },
  potentiometer: { label: "Custom resistance", placeholder: "e.g. 20k", hint: "Ω, kΩ or MΩ" },
  slide_potentiometer: { label: "Custom resistance", placeholder: "e.g. 20k", hint: "Ω, kΩ or MΩ" },
  trimmer_potentiometer: { label: "Custom resistance", placeholder: "e.g. 20k", hint: "Ω, kΩ or MΩ" },
  capacitor: { label: "Custom capacitance", placeholder: "e.g. 2.2u or 100n", hint: "pF, nF or µF" },
  capacitor_ceramic_104: { label: "Custom capacitance", placeholder: "e.g. 100n or 1u", hint: "pF, nF or µF" },
  capacitor_electrolytic_100uf: { label: "Custom capacitance", placeholder: "e.g. 220u", hint: "µF (pF/nF also accepted)" },
  inductor_10uh: { label: "Custom inductance", placeholder: "e.g. 47u or 2.2m", hint: "µH or mH" },
  battery: { label: "Custom voltage", placeholder: "e.g. 7.4", hint: "volts, 1–24V" },
  fuse_glass: { label: "Custom fuse rating", placeholder: "e.g. 1.5", hint: "amps, 0.05–20A" },
  led_strip_sk6812: { label: "Custom pixel count", placeholder: "e.g. 24", hint: "1–300 pixels" },
  dot_matrix_4x: { label: "Custom module count", placeholder: "e.g. 6", hint: "1–16 modules" },
  dip_switch: { label: "Custom switch ways", placeholder: "e.g. 6", hint: "1–8 ways" },
  load_cell_hx711: { label: "Custom capacity", placeholder: "e.g. 2.5", hint: "kilograms" },
  ultrasonic_hcsr04: { label: "Custom maximum range", placeholder: "e.g. 300", hint: "centimetres" },
  lidar: { label: "Custom maximum range", placeholder: "e.g. 8", hint: "metres" },
};

export function numericVariantHelp(type: CompType): NumericVariantHelp | null {
  return NUMERIC_VARIANT_HELP[type] ?? null;
}

const trimNumber = (value: number): string =>
  Number.isInteger(value) ? String(value) : String(Number(value.toFixed(3)));

export function formatResistance(ohms: number): string {
  if (ohms >= 1_000_000) return `${trimNumber(ohms / 1_000_000)}MΩ`;
  if (ohms >= 1000) return `${trimNumber(ohms / 1000)}kΩ`;
  return `${trimNumber(ohms)}Ω`;
}

export function parseResistanceOhms(value: string | undefined): number | null {
  if (!value) return null;
  // toLowerCase turns Ω into ω — accept both, or every palette
  // resistor except 220Ω (the fallback) fails to tick exact
  // (2027-01-01 repeat: 182 exact-variant failures).
  const v = value.trim().toLowerCase().replace(/ω/g, "Ω");
  if (v.startsWith("-") || /\de[+-]?\d/.test(v)) return null; // -220 / 1e3 are not resistances
  // EIA shorthand: 4k7 = 4.7kΩ, 2m2 = 2.2MΩ, 0r47 = 0.47Ω.
  const eia = /^(\d+)([kmr])(\d+)\s*(?:Ω|ohm)?$/.exec(v);
  if (eia) {
    const mult = eia[2] === "m" ? 1_000_000 : eia[2] === "k" ? 1000 : 1;
    return (Number(eia[1]) + Number(eia[3]) / 10 ** (eia[3]?.length ?? 1)) * mult;
  }
  const match = /^(\d+(?:\.\d+)?)\s*([km]?)\s*(?:Ω|ohm)?$/.exec(v);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base) || base <= 0) return null;
  const suffix = (match[2] ?? "").toLowerCase();
  return base * (suffix === "m" ? 1_000_000 : suffix === "k" ? 1000 : 1);
}

/**
 * Parse a student's free numeric entry into the same variant string the
 * placed part carries. Returns a plain correction instead of guessing
 * when the value is missing, malformed or outside a safe real range.
 */
export function parseCustomVariant(
  type: CompType,
  raw: string,
): { variant: string } | { error: string } {
  const help = numericVariantHelp(type);
  if (!help) return { error: "This part uses the listed variants only." };
  const input = raw.trim().toLowerCase().replace(/,/g, ".").replace(/\s+/g, "");
  if (!input) return { error: `Type a value first (${help.hint}).` };

  if (type === "resistor" || type === "potentiometer"
    || type === "slide_potentiometer" || type === "trimmer_potentiometer") {
    const ohms = parseResistanceOhms(input.replace(/ohms?$/, ""));
    if (ohms === null || ohms < 1 || ohms > 10_000_000) {
      return { error: "Use a resistance from 1Ω to 10MΩ, like 330 or 4.7k." };
    }
    return { variant: formatResistance(ohms) };
  }

  if (type === "capacitor" || type === "capacitor_ceramic_104"
    || type === "capacitor_electrolytic_100uf") {
    // Ceramic code 104 = 10 x 10^4 pF = 100nF (never 104µF).
    if (/^\d{3}$/.test(input) && type === "capacitor_ceramic_104") {
      const pf = Number(input.slice(0, 2)) * 10 ** Number(input[2]);
      return { variant: pf >= 1000 ? `${trimNumber(pf / 1000)}nF (${input})` : `${pf}pF (${input})` };
    }
    if (/mf$/.test(input)) {
      return { error: "mF is ambiguous — type u for microfarads (2.2u) or n for nanofarads (100n)." };
    }
    const match = /^(\d+(?:\.\d+)?)(pf|nf|uf|µf|p|n|u|µ)?$/.exec(input);
    if (!match) return { error: "Use a capacitance like 100n, 2.2u or 220u." };
    const value = Number(match[1]);
    const unit = match[2] ?? "uf";
    const picoFarads = value * (unit.startsWith("p") ? 1
      : unit.startsWith("n") ? 1_000
        : unit.startsWith("m") ? 1_000_000_000
          : 1_000_000);
    if (!Number.isFinite(picoFarads) || picoFarads < 1 || picoFarads > 100_000_000_000) {
      return { error: "Use a capacitance from 1pF to 100,000µF." };
    }
    if (picoFarads >= 1_000_000) return { variant: `${trimNumber(picoFarads / 1_000_000)}µF` };
    if (picoFarads >= 1_000) return { variant: `${trimNumber(picoFarads / 1_000)}nF` };
    return { variant: `${trimNumber(picoFarads)}pF` };
  }

  if (type === "inductor_10uh") {
    const match = /^(\d+(?:\.\d+)?)(uh|µh|mh|h|u|µ|m)?$/.exec(input);
    if (!match) return { error: "Use an inductance like 47u or 2.2m." };
    const value = Number(match[1]);
    const unit = match[2] ?? "uh";
    const microHenries = value * (unit === "h" ? 1_000_000 : unit.startsWith("m") ? 1000 : 1);
    if (!Number.isFinite(microHenries) || microHenries <= 0 || microHenries > 1_000_000) {
      return { error: "Use an inductance from 1µH to 1H." };
    }
    return { variant: microHenries >= 1000
      ? `${trimNumber(microHenries / 1000)}mH`
      : `${trimNumber(microHenries)}µH` };
  }

  const plain = Number(input.replace(/(v|a|kg|cm|m|pixels?|modules?|ways?)$/, ""));
  if (!Number.isFinite(plain) || plain <= 0) {
    return { error: `Type a number (${help.hint}).` };
  }
  switch (type) {
    case "battery":
      return plain >= 1 && plain <= 24
        ? { variant: `${trimNumber(plain)}V` }
        : { error: "Use a battery voltage from 1V to 24V." };
    case "fuse_glass":
      return plain >= 0.05 && plain <= 20
        ? { variant: `${trimNumber(plain)}A` }
        : { error: "Use a fuse rating from 0.05A to 20A." };
    case "led_strip_sk6812":
      return Number.isInteger(plain) && plain <= 300
        ? { variant: `${plain} pixels · 60/m` }
        : { error: "Use a whole pixel count from 1 to 300." };
    case "dot_matrix_4x":
      return Number.isInteger(plain) && plain <= 16
        ? { variant: `${plain} modules` }
        : { error: "Use a whole module count from 1 to 16." };
    case "dip_switch":
      return Number.isInteger(plain) && plain <= 8
        ? { variant: `${plain}-way` }
        : { error: "Use a whole switch count from 1 to 8 ways." };
    case "load_cell_hx711":
      return plain <= 100
        ? { variant: `${trimNumber(plain)}kg` }
        : { error: "Use a capacity up to 100kg." };
    case "ultrasonic_hcsr04":
      return plain >= 10 && plain <= 1000
        ? { variant: `2–${trimNumber(plain)}cm` }
        : { error: "Use a maximum range from 10cm to 1000cm." };
    case "lidar":
      return plain <= 100
        ? { variant: `${trimNumber(plain)}m` }
        : { error: "Use a maximum range up to 100m." };
    default:
      return { error: "This part uses the listed variants only." };
  }
}

/** Functional effect of a chosen variant on the part's simulated props:
 *  measurement ranges, clamps and electrical values — not just a label.
 *  (Voltage variants act in the solver via supplyVolts/rated voltage;
 *  count/size/colour variants act in the 3D model builders.) */
export function applyVariantProps(
  type: CompType,
  variant: string | undefined,
): Partial<import("./circuit").Comp["props"]> {
  if (!variant) return {};
  const patch: Partial<import("./circuit").Comp["props"]> = { variant };
  const num = /(\d+(?:\.\d+)?)/.exec(variant);
  const n = num ? Number(num[1]) : NaN;
  switch (type) {
    case "led":
      patch.color = variant;
      break;
    case "resistor":
    case "potentiometer":
    case "slide_potentiometer":
    case "trimmer_potentiometer":
      patch.resistance = parseResistanceOhms(variant) ?? 220;
      break;
    case "load_cell_hx711":
      if (Number.isFinite(n)) { patch.vmax = n * 1000; patch.unit = "g"; patch.vmin = 0; }
      break;
    case "dht11": {
      // DHT22 variant measures a wider range than DHT11. Keep the
      // classroom default physical in both forms: 25°C on the
      // temperature channel and 50% RH on the independent humidity
      // channel (value2), never one slider pretending to be both.
      const dht22 = variant.includes("DHT22");
      patch.vmax = dht22 ? 80 : 50;
      patch.vmin = dht22 ? -40 : 0;
      patch.unit = "°C";
      patch.value = Math.round(((25 - patch.vmin) / (patch.vmax - patch.vmin)) * 1023);
      patch.value2 = 512;
      break;
    }
    case "ultrasonic_hcsr04": {
      const range = /–\s*(\d+(?:\.\d+)?)cm/.exec(variant);
      patch.vmax = range ? Number(range[1]) : variant.includes("400") ? 400 : 200;
      patch.vmin = 2;
      patch.unit = "cm";
      break;
    }
    case "lidar":
      if (Number.isFinite(n)) { patch.vmax = n; patch.vmin = 0; patch.unit = "m"; }
      break;
    case "dip_switch":
      if (Number.isFinite(n)) { patch.vmax = 2 ** n - 1; patch.unit = "mask"; patch.vmin = 0; }
      break;
    case "flex_sensor":
      patch.vmax = variant.includes("11") ? 180 : 90;
      patch.unit = "° bend";
      patch.vmin = 0;
      break;
    case "force_sensor_fsr":
      patch.vmax = variant.includes("38") ? 100 : 50;
      patch.unit = "N";
      patch.vmin = 0;
      break;
    case "water_flow_yfs201":
      patch.vmax = variant.includes("3/4") ? 60 : 30;
      patch.unit = "L/min";
      patch.vmin = 0;
      break;
    case "pca9685_servo_driver":
      // The live slider is the CH0 servo angle. Channel count/address
      // live in the variant name (default 0x40; chained second board
      // 0x41) and must not overwrite the angle unit/range.
      patch.value = 512;
      patch.unit = "° ch0";
      patch.vmin = 0;
      patch.vmax = 180;
      break;
    case "dot_matrix_4x":
      patch.vmax = Number.isFinite(n) ? n : 4;
      patch.unit = "modules";
      patch.vmin = 0;
      break;
    case "led_ring_16":
      patch.vmax = Number.isFinite(n) ? n : 24;
      patch.unit = "pixels";
      patch.vmin = 0;
      break;
    case "led_strip_sk6812":
      patch.vmax = Number.isFinite(n) ? n : 30;
      patch.unit = "pixels";
      patch.vmin = 0;
      break;
    default:
      break;
  }
  return patch;
}

/**
 * Canonical tile name: count / colour / size / model / value is part
 * identity and lives in the name itself — never only in a filter axis
 * label under a generic title. One tile, one clear name, for all 206
 * types. (LED count families are separate types: Stick 8, Ring 12,
 * Ring 16, Traffic 3 — their names already carry the count once.)
 */
export function canonicalTileName(type: CompType, variant?: string): string {
  const meta = COMP_META[type];
  const v = variant ?? defaultVariantOf(type);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  switch (type) {
    case "led": return `LED · ${cap(v ?? "red")} · 5 mm`;
    case "led_strip_sk6812": return `LED Strip · ${v ?? "30 pixels · 60/m"} · SK6812 RGBW`;
    case "led_ring_16": return `LED Ring · ${v ?? "24 pixels"} · RGB`;
    case "dip_switch": return `DIP Switch · ${v ?? "8-way"}`;
    case "breadboard":
      return v?.includes("perfboard") ? "Perfboard · 5×7cm · isolated pads" : `Breadboard · ${v ?? "full-size 830pt"}`;
    case "led_bar_graph": return `LED Bar Graph · 10 Segments · ${cap(v ?? "red")}`;
    case "led_matrix_8x8": return `LED Matrix · 64 LEDs · 8×8 · ${cap(v ?? "red")}`;
    case "dot_matrix_4x": return `Dot Matrix · ${v ?? "4 modules"} · MAX7219`;
    case "dht11":
      return v?.includes("DHT22") ? "DHT22 (AM2302) Temp + Humidity" : meta.name;
    case "bluetooth_module":
      return `Bluetooth ${v ?? "HC-06 slave"} (virtual)`;
    case "sd_card_module": return `${v ?? "microSD"} Card Module (sim)`;
    case "laser_module_ky008":
      return `Laser Module KY-008 · ${cap(v ?? "red 650nm")}`;
    default: break;
  }
  if (!v) return meta.name;
  // Append the variant spec unless the name already carries it.
  const core = v.replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();
  if (core && meta.name.toLowerCase().includes(core)) return meta.name;
  return `${meta.name} · ${v}`;
}

/** Count badge for LED-family tiles (count-the-dots identity). */
export function ledCountBadge(type: CompType, variant?: string): string | null {
  switch (type) {
    case "neopixel_strip": return "×8";
    case "led_ring_12": return "×12";
    case "led_ring_16": {
      const n = /(\d+)/.exec(variant ?? "")?.[1];
      return `×${n ?? "24"}`;
    }
    case "traffic_light_module": return "×3";
    case "led_bar_graph": return "×10";
    case "led_matrix_8x8": return "×64";
    case "led_strip_sk6812": {
      const n = /(\d+)/.exec(variant ?? "")?.[1];
      return n ? `×${n}` : null;
    }
    default: return null;
  }
}

export const LED_FAMILY = new Set<CompType>([
  "led", "rgb_led", "neopixel_strip", "led_bar_graph",
  "traffic_light_module", "led_ring_12", "led_ring_16",
  "led_strip_sk6812", "led_matrix_8x8", "dot_matrix_4x",
]);

// ---------------------------------------------------------------------------
// Exact take-this-part identity for ALL parts (boss 2026-12-24: "variant
// also should come like resistor 220 ohm battery ?V so first only students
// can take correct components at the beginning" + "do this for all parts").
//
// Every part a student is told to collect — Mentor "Get these parts",
// "Still to collect", Place/Wire steps, catalogue-card parts lists, the
// selected-part card — carries its exact variant: resistor ohm, battery
// volts/cells, LED colour, switch contact rating, relay coil volts,
// capacitor µF, motor/fan/pump volts, OLED/LCD interface, RGB common leg,
// sensor model, board model/RAM… for all 207 part types, not only the
// five in the boss screenshot. Derived from the instance's real props
// (resistance / colour / variant / supply volts) plus the palette
// default variant the tile actually places, never from the decorative
// label, which hides the variant ("LED Resistor", "Light Sensor").
// partMatchesExact ticks the checklist only for that exact variant;
// pure cosmetics (button cap colour, cable length, lens dome…) never
// block a student, and truly interchangeable forms (LCD/OLED I2C size,
// TT motor 3V/6V) are named as such in the spec line.
// ---------------------------------------------------------------------------

const CONTACT_RATED = new Set<CompType>([
  "switch", "toggle_switch", "microswitch", "limit_switch",
  "float_switch", "reed_switch", "tilt_switch", "pushbutton",
  "arcade_button", "magnetic_door_sensor",
]);

/** Variant is cosmetic for these: shown when the instance carries one,
 *  never required to tick the Mentor checklist. */
const COSMETIC_VARIANT = new Set<CompType>([
  "pushbutton", "arcade_button", "led_bar_graph", "led_matrix_8x8",
  "seven_seg_4digit", "keypad_4x4", "ds18b20", "gps_module",
  "gps_neo6m", "rfid_rc522", "pir_sensor", "rotary_encoder",
  "smartphone", "wind_speed_sensor", "epaper_29", "sd_card_module",
  "dfplayer_mini_mp3",
]);

const fmtVolts = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)}V`;
const capWord = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Capacitor value identity: the storage lessons model a 1000µF 16V
 *  electrolytic (lessons71 storage-cap decision) and the NE555 astable
 *  timing capacitor is 10µF with R1 10k / R2 47k (≈1.4Hz); a bare
 *  palette capacitor defaults to 1µF. */
function capacitorValue(c: Comp): string {
  if (c.props.variant) return c.props.variant;
  const label = c.props.label ?? "";
  if (/storage/i.test(label)) return "1000µF";
  if (/timing/i.test(label)) return "10µF";
  return defaultVariantOf("capacitor") ?? "1µF";
}

/** The variant this instance effectively is: its own chosen variant,
 *  else the palette default the tile places (cosmetics excluded). */
export function effectiveVariant(c: Comp): string | undefined {
  if (c.type === "capacitor") return capacitorValue(c);
  // A label-only Battery Pack really delivers supplyVolts() (5V
  // unless a variant/slider says otherwise) — its effective
  // variant must say the same volts everywhere, never the old
  // 9V tile default (2026-12-24: 135/187 battery comps disagreed).
  if (c.type === "battery" && !c.props.variant) return fmtVolts(supplyVolts(c));
  if (c.type === "solar_panel" && !c.props.variant) {
    const v = supplyVolts(c);
    return v === 5 ? "5V 1W" : v === 12 ? "12V 5W" : "6V 2W";
  }
  if (c.props.variant) return c.props.variant;
  if (COSMETIC_VARIANT.has(c.type)) return undefined;
  return defaultVariantOf(c.type);
}

const isSliderPack = (c: Comp) =>
  c.type === "battery" && c.props.unit === "V x10"
  && c.props.vmin !== undefined && c.props.vmax !== undefined;

export function exactPartName(c: Comp): string {
  const meta = COMP_META[c.type];
  if (!meta) return compLabel(c);
  const variant = effectiveVariant(c);
  switch (c.type) {
    case "resistor": {
      const ohms = c.props.resistance ?? parseResistanceOhms(variant) ?? 220;
      // Palette says 10kΩ, boss style says "220 ohm": show both
      // forms at kΩ values so name, palette and spec agree.
      return ohms >= 1000
        ? `Resistor ${formatResistance(ohms)} (${ohms} ohm)`
        : `Resistor ${ohms} ohm`;
    }
    case "led":
      return `LED · ${capWord(c.props.color ?? variant ?? "red")} · 5 mm`;
    case "battery":
      return isSliderPack(c)
        ? `EV Battery Pack · ${(c.props.vmin ?? 30) / 10}–${(c.props.vmax ?? 50) / 10}V slider`
        : `Battery Pack ${fmtVolts(supplyVolts(c))}`;
    case "aa_battery_pack": {
      const v = supplyVolts(c);
      const cells = variant ?? (v === 3 ? "2×AA · 3V" : v === 9 ? "6×AA · 9V" : "4×AA · 6V");
      return `AA Battery Pack ${cells}`;
    }
    case "nine_volt_battery":
      return "9V Battery (PP3)";
    case "lipo_battery_37v":
      return `LiPo Battery 3.7V · ${variant ?? "500mAh"}`;
    case "solar_panel": {
      const v = supplyVolts(c);
      const model = variant ?? (v === 5 ? "5V 1W" : v === 12 ? "12V 5W" : "6V 2W");
      return `Solar Panel ${model}`;
    }
    case "breadboard":
      return variant?.includes("perfboard")
        ? "Perfboard · 5×7cm · isolated pads"
        : `Breadboard · ${variant ?? "full-size 830pt"}`;
    case "buzzer":
      return `Buzzer · ${variant ?? "active 5V"}`;
    case "capacitor":
      return `Capacitor ${capacitorValue(c)}`;
    case "dc_motor":
      return `DC Motor + Wheel · TT ${variant ?? "3V"} (3–6V)`;
    case "dc_gear_motor":
      return `DC Gear Motor + Wheel · TT ${variant ?? "1:48"} · 3–6V`;
    case "lcd":
      return `LCD 16×2 · ${variant ?? "blue I2C"}`;
    case "oled_ssd1306":
      return `OLED SSD1306 · ${variant ?? "0.96\" I2C"} · 128×64`;
    case "current_sensor":
      return "Current ACS712 · 5A";
    case "ina219_current":
      return "INA219 Current Monitor · I2C";
    case "peristaltic_pump":
      return "Peristaltic Pump · dosing +/−";
    case "photodiode_sensor":
      return "Photodiode · 2-leg";
    case "pulse_sensor":
      return "Pulse Heart Sensor · analog SIG";
    case "ldr":
      return "LDR Light Module · AO/DO";
    case "break_beam_sensor":
      return "IR Break-Beam Receiver · 3mm";
    case "timer_ne555":
      return "NE555 Timer IC · DIP-8";
    case "esp32":
      return "ESP32 DevKit V1 30-pin Board (virtual)";
    case "potentiometer":
    case "slide_potentiometer":
    case "trimmer_potentiometer":
      return `${meta.name.replace(/\s*\d+(?:\.\d+)?kΩ?$/, "")} ${variant ?? "10kΩ"}`;
    case "fuse_glass":
      return `Glass Fuse ${variant ?? "1A"}`;
    case "stepper_motor":
      return `Stepper Motor ${variant ?? "28BYJ-48 5V"}`;
    case "camera_module":
      return `Camera ${variant ?? "OV7670 VGA"} (sim)`;
    case "mosfet_module_irf520":
      return `MOSFET Driver Module ${(variant ?? "IRF520 module").replace(/ module$/, "")}`;
    case "toggle_switch":
      return `Toggle Switch ${variant ?? "SPDT"} · contacts ≥1A/50VDC`;
    case "tft_display":
      return `TFT ${variant ?? "ILI9341 2.4in SPI"} (sim)`;
    case "tft_st7735":
      return `TFT ST7735 · ${variant ?? "1.44\" SPI"} (sim)`;
    case "oled_sh1106":
      return `OLED SH1106 · ${variant ?? "1.3\" I2C"}`;
    case "lcd_20x4":
      return `LCD 20×4 · ${variant ?? "blue I2C"}`;
    case "stepper_nema17":
      return `Stepper ${variant ?? "NEMA17 0.4Nm"}`;
    case "servo_mg996r":
      return `Servo ${variant ?? "MG996R 10kg"} · metal gear`;
    case "servo_fs90r":
      return `Servo ${variant ?? "FS90R continuous · 90° stop"}`;
    case "esc_30a":
      return `ESC ${variant ?? "30A"} Controller`;
    case "capacitor_electrolytic_100uf":
      return `Electrolytic Capacitor ${variant ?? "100µF 25V"}`;
    case "capacitor_ceramic_104":
      return `Ceramic Capacitor ${variant ?? "100nF (104)"}`;
    case "inductor_10uh":
      return `Inductor ${variant ?? "10µH"}`;
    case "peltier_module":
      return `Peltier ${variant ?? "TEC1-12706"}`;
    case "mosfet_2n7000":
    case "mosfet_irf540n":
      return `MOSFET ${variant ?? meta.name.replace(/^MOSFET /, "")}`;
    case "membrane_keypad_4x3":
      return `Membrane Keypad ${variant ?? "4×3"}`;
    case "led_matrix_8x8":
      return `LED Matrix · 64 LEDs · 8×8 · MAX7219${c.props.variant ? ` · ${capWord(c.props.variant)}` : ""}`;
    case "esp32_s3_board":
      return "ESP32-S3 DevKitC-1 Board (virtual)";
    case "dac_mcp4725":
      return "DAC MCP4725 · I2C";
    case "air_pump":
      return "Air Pump · DC +/−";
    case "diode_1n4007":
    case "diode_1n4148":
    case "diode_zener_5v1":
      return variant ? `Diode ${variant}` : meta.name;
    case "transistor_2n2222":
    case "transistor_bc547":
    case "transistor_tip120":
      return variant ? `Transistor ${variant} NPN` : meta.name;
    default:
      break;
  }
  const base = COSMETIC_VARIANT.has(c.type) && !c.props.variant
    ? meta.name
    : canonicalTileName(c.type, variant);
  return CONTACT_RATED.has(c.type) && !base.includes("contacts")
    ? `${base} · contacts ≥1A/50VDC`
    : base;
}

/** Exact buy/take spec line shown under the exact name. */
export function exactPartSpec(c: Comp): string {
  const meta = COMP_META[c.type];
  const variant = effectiveVariant(c);
  switch (c.type) {
    case "resistor": {
      const ohms = c.props.resistance ?? parseResistanceOhms(variant) ?? 220;
      return `${ohms >= 1000 ? `${formatResistance(ohms)} (${ohms} ohm)` : `${ohms} ohm`}, 1/4W, 5% carbon film — check the colour bands`;
    }
    case "led":
      return `${capWord(c.props.color ?? variant ?? "red")}, 5mm diffused, 20mA max, long leg anode +`;
    case "battery":
      return isSliderPack(c)
        ? `EV pack model, voltage slider ${(c.props.vmin ?? 30) / 10}–${(c.props.vmax ?? 50) / 10}V (starts ≈${fmtVolts(supplyVolts(c))}) · take a ${fmtVolts(Math.round(supplyVolts(c) * 2) / 2)} pack · + red, − black · never short + to −`
        : `${fmtVolts(supplyVolts(c))} DC · + red, − black · never short + to −`;
    case "aa_battery_pack":
    case "nine_volt_battery":
    case "lipo_battery_37v":
    case "usb_c_power_module":
      return `${exactPartName(c)} · ${fmtVolts(supplyVolts(c))} DC · + red, − black · never short + to −`;
    case "solar_panel":
      return `${variant ?? "6V 2W"} · + / − · teacher checks voltage before wiring`;
    case "breadboard":
      return variant?.includes("perfboard")
        ? "5×7cm perfboard, isolated pads — soldered build, teacher only"
        : `${variant ?? "full-size 830pt"} solderless breadboard · +/− rails run the full length`;
    case "buzzer":
      return variant?.includes("passive")
        ? "Passive piezo element, tone() AC drive, 100 ohm series resistor — NOT active buzzer"
        : "Active buzzer 5V, DC +/− polarity — NOT passive piezo";
    case "capacitor": {
      const value = capacitorValue(c);
      return /storage/i.test(c.props.label ?? "")
        ? `${value} 16V electrolytic, + leg to + rail, − leg to − rail · discharge via 1k ohm, never short`
        : /timing/i.test(c.props.label ?? "")
          ? `${value} electrolytic timing capacitor, + leg to TRIG/THRESH, − leg to GND · R1 10k / R2 47k sets ≈1.4Hz`
          : `${value} capacitor · check polarity if electrolytic (+/− legs)`;
    }
    case "dc_motor":
    case "dc_gear_motor":
      return "TT DC motor 3–6V (3V or 6V variant) · driver/relay/MOSFET only, never a GPIO pin direct";
    case "lcd":
      return "16×2 LCD with I2C backpack (blue or green backlight both wire SDA/SCL the same) — NOT the parallel 16-pin form";
    case "oled_ssd1306":
    case "oled_sh1106":
      return `${variant ?? "0.96\" I2C"} OLED, I2C SDA/SCL (0.96\" or 1.3\" I2C both wire the same) — NOT SPI · read the silkscreen, power-swapped batches exist`;
    case "current_sensor":
      return "ACS712-05B 5A module, 185mV/A, OUT = 2.5V at 0A · VCC/OUT/GND + IP+/IP− screw terminals in series with the load · 5V only";
    case "ina219_current":
      return "INA219 I2C current/power monitor, 26V / 3.2A max · shunt in series with the load";
    case "peristaltic_pump":
      return "Dosing peristaltic pump, +/− DC · driver/relay/MOSFET only, never a GPIO pin direct · teacher checks the rated volts printed on the pump";
    case "rgb_led":
      return `${variant ?? "Common cathode"} RGB LED 5mm · one 220 ohm resistor per colour channel · not addressable`;
    case "seven_segment":
      return `${variant ?? "common cathode"} bare digit DIP-10 · each segment via 220 ohm · COM to ${variant?.includes("anode") ? "5V" : "GND"}`;
    case "relay":
    case "relay_2channel":
    case "relay_4channel":
      return `${variant ?? "5V coil"} relay module · contacts switch a separate low-voltage load — never mains`;
    case "servo":
      return `SG90 servo, ${variant ?? "plastic gear"}, 0–180° · SIG/VCC/GND · external 5V for loaded/multiple servos`;
    case "speaker":
      return `${variant ?? "0.5W 8Ω"} speaker · tone() drive through a transistor/100 ohm if loud`;
    default:
      break;
  }
  if (CONTACT_RATED.has(c.type))
    return `${meta.name}${variant ? ` · ${variant}` : ""}, contacts rated ≥1A/50VDC${COSMETIC_VARIANT.has(c.type) ? " · cap colour any" : ""}`;
  const heavy = ["fan", "water_pump", "water_pump_12v", "solenoid",
    "electromagnet", "vibration_motor", "air_pump", "brushless_motor"]
    .includes(c.type);
  const base = variant && !meta.spec.toLowerCase().includes(variant.toLowerCase())
    ? `${variant} · ${meta.spec}` : meta.spec;
  return heavy ? `${base} · driver/relay/MOSFET only, never a GPIO pin direct` : base;
}

/** Palette tile variant Mentor pre-sets so one tap places the exact
 *  part (resistor ohm, battery volts, LED colour, capacitor µF…). */
export function exactPaletteVariant(c: Comp): string | undefined {
  if (!variantOf(c.type)) return undefined;
  switch (c.type) {
    case "resistor":
      return formatResistance(c.props.resistance ?? parseResistanceOhms(effectiveVariant(c)) ?? 220);
    case "led":
      return (c.props.color ?? effectiveVariant(c) ?? "red").toLowerCase();
    case "battery":
      return isSliderPack(c)
        ? `${Math.round(supplyVolts(c) * 2) / 2}V`
        : `${fmtVolts(supplyVolts(c))}`;
    case "aa_battery_pack":
    case "solar_panel":
    case "lipo_battery_37v":
      return effectiveVariant(c);
    case "capacitor":
      return capacitorValue(c);
    default:
      return effectiveVariant(c);
  }
}

/** True when a placed bench part is the exact variant Mentor asked
 *  for. Electrical identity must match (220 ohm ≠ 1k ohm, red LED ≠
 *  green, 9V ≠ 5V, 12V coil ≠ 5V coil, SPI OLED ≠ I2C OLED, common
 *  anode ≠ common cathode); cosmetics never block. */
export function partMatchesExact(live: Comp, sol: Comp): boolean {
  if (live.type !== sol.type) return false;
  if (sol.type === "resistor")
    return (live.props.resistance ?? parseResistanceOhms(effectiveVariant(live)) ?? 220)
      === (sol.props.resistance ?? 220);
  if (sol.type === "led")
    return (live.props.color ?? live.props.variant ?? "red").toLowerCase()
      === (sol.props.color ?? sol.props.variant ?? "red").toLowerCase();
  if (isSliderPack(sol)) {
    const v = supplyVolts(live);
    return v >= (sol.props.vmin ?? 30) / 10 - 0.05
      && v <= (sol.props.vmax ?? 50) / 10 + 0.05;
  }
  if (BATTERY_TYPES.has(sol.type) || sol.type === "solar_panel")
    return Math.abs(supplyVolts(live) - supplyVolts(sol)) < 0.05
      && (sol.type !== "lipo_battery_37v"
        || effectiveVariant(live) === effectiveVariant(sol));
  if (sol.type === "lcd" || sol.type === "oled_ssd1306" || sol.type === "oled_sh1106") {
    const iface = (x: Comp) => (effectiveVariant(x) ?? "").includes("SPI") ? "SPI"
      : (effectiveVariant(x) ?? "").includes("parallel") ? "parallel" : "I2C";
    return iface(live) === iface(sol);
  }
  if (sol.type === "dc_motor") {
    const volts = (x: Comp) => Number(/(\d+(?:\.\d+)?)V/.exec(effectiveVariant(x) ?? "")?.[1] ?? 3);
    return volts(sol) > 6 ? volts(live) === volts(sol) : volts(live) <= 6;
  }
  if (COSMETIC_VARIANT.has(sol.type)) return true;
  if (variantOf(sol.type))
    return effectiveVariant(live) === effectiveVariant(sol);
  return true;
}

/** Grouped exact parts list for catalogue cards: "2× Resistor 220 ohm". */
export function exactPartsList(components: Comp[]): string[] {
  const counts = new Map<string, number>();
  for (const c of components) {
    const name = exactPartName(c);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].map(([name, n]) => (n > 1 ? `${n}× ${name}` : name));
}
